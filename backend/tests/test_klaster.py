"""Tests for F3.6-F3.10: Klaster router & AI pipeline endpoints."""

import pytest

from app.core.deps import hash_password
from app.models.user import User
from app.models.klaster import Klaster, StatusLog
from app.models.laporan import Laporan
from app.models.sekolah import Sekolah


def create_test_user(db_session, role="warga_terverifikasi"):
    import uuid
    user = User(
        email=f"test_{role}_{uuid.uuid4().hex[:8]}@example.com",
        password_hash=hash_password("password"),
        role=role,
        nama="Test User",
        status_verifikasi="terverifikasi",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def login(test_client, email):
    resp = test_client.post("/auth/login", json={"email": email, "password": "password"})
    return resp.json()["data"]["access_token"]


class TestKlasterRouter:
    """Test F3.8-F3.10 klaster endpoints."""
    
    def test_get_status_unauthorized(self, test_client):
        response = test_client.get("/ai/status")
        assert response.status_code == 401
    
    def test_trigger_cluster_unauthorized(self, test_client):
        response = test_client.post("/ai/cluster")
        assert response.status_code == 401
    
    def test_verify_klaster_unauthorized(self, test_client):
        response = test_client.put("/klaster/some-id/verifikasi", json={"status": "terverifikasi"})
        assert response.status_code == 401
    
    def test_trigger_cluster_admin(self, test_client, db_session):
        user = create_test_user(db_session, role="admin")
        token = login(test_client, user.email)
        test_client.headers["Authorization"] = f"Bearer {token}"
        
        response = test_client.post("/ai/cluster")
        assert response.status_code == 200
        data = response.json()
        assert "klaster_created" in data["data"]
    
    def test_trigger_cluster_verifikator(self, test_client, db_session):
        user = create_test_user(db_session, role="verifikator_dinas")
        token = login(test_client, user.email)
        test_client.headers["Authorization"] = f"Bearer {token}"
        
        response = test_client.post("/ai/cluster")
        assert response.status_code == 200
    
    def test_trigger_cluster_warga_forbidden(self, test_client, db_session):
        user = create_test_user(db_session, role="warga_terverifikasi")
        token = login(test_client, user.email)
        test_client.headers["Authorization"] = f"Bearer {token}"
        
        response = test_client.post("/ai/cluster")
        assert response.status_code == 403
    
    def test_get_status_admin(self, test_client, db_session):
        user = create_test_user(db_session, role="admin")
        token = login(test_client, user.email)
        test_client.headers["Authorization"] = f"Bearer {token}"
        
        response = test_client.get("/ai/status")
        assert response.status_code == 200
        data = response.json()
        assert "unclustered_laporan" in data["data"]
        assert "total_klaster" in data["data"]
    
    def test_verify_klaster_not_found(self, test_client, db_session):
        user = create_test_user(db_session, role="verifikator_dinas")
        token = login(test_client, user.email)
        test_client.headers["Authorization"] = f"Bearer {token}"
        
        response = test_client.put("/klaster/klaster-id-xyz/verifikasi?status=terverifikasi")
        assert response.status_code == 404
    
    def test_verify_klaster_missing_alasan(self, test_client, db_session):
        user = create_test_user(db_session, role="verifikator_dinas")
        token = login(test_client, user.email)
        test_client.headers["Authorization"] = f"Bearer {token}"
        
        response = test_client.put("/klaster/klaster-id-xyz/verifikasi?status=tidak_terverifikasi")
        assert response.status_code == 400
        assert "alasan wajib" in response.json()["error"]["message"]
    
    def test_verify_klaster_invalid_status(self, test_client, db_session):
        user = create_test_user(db_session, role="verifikator_dinas")
        token = login(test_client, user.email)
        test_client.headers["Authorization"] = f"Bearer {token}"
        
        response = test_client.put("/klaster/klaster-id-xyz/verifikasi?status=invalid_status&alasan=test")
        assert response.status_code == 400

    def test_incremental_attach_laporan_ke_klaster_aktif(self, test_client, db_session):
        """Laporan susulan yang mirip di sekolah yang sama otomatis menempel ke klaster aktif."""
        import uuid

        admin = create_test_user(db_session, role="admin")
        warga = create_test_user(db_session, role="warga_terverifikasi")

        npsn_a = f"INC{uuid.uuid4().hex[:7]}"
        npsn_b = f"INC{uuid.uuid4().hex[:7]}"
        db_session.add_all([
            Sekolah(npsn=npsn_a, nama="SDN Incremental A", jenjang="SD", alamat="Lamongan"),
            Sekolah(npsn=npsn_b, nama="SDN Incremental B", jenjang="SD", alamat="Lamongan"),
        ])
        db_session.commit()

        # Batch 1: 2 laporan atap bocor di Sekolah A -> membentuk 1 klaster aktif
        l1 = Laporan(
            tracking_id=f"TRK-{uuid.uuid4().hex[:8]}",
            user_id=warga.id,
            sekolah_npsn=npsn_a,
            kondisi_dilaporkan="rusak_sedang",
            deskripsi="atap ruang kelas 3 bocor parah saat hujan",
        )
        l2 = Laporan(
            tracking_id=f"TRK-{uuid.uuid4().hex[:8]}",
            user_id=warga.id,
            sekolah_npsn=npsn_a,
            kondisi_dilaporkan="rusak_sedang",
            deskripsi="plafon kelas 3 bocor air menetes",
        )
        db_session.add_all([l1, l2])
        db_session.commit()

        token = login(test_client, admin.email)
        headers = {"Authorization": f"Bearer {token}"}
        r1 = test_client.post("/ai/cluster", headers=headers)
        assert r1.status_code == 200, r1.text
        assert r1.json()["data"]["klaster_created"] >= 1

        db_session.refresh(l1)
        db_session.refresh(l2)
        assert l1.klaster_id is not None
        assert l1.klaster_id == l2.klaster_id
        klaster_id = l1.klaster_id

        # Batch 2: 1 laporan susulan mirip di Sekolah A, 1 anomali di Sekolah A, 1 laporan mirip di Sekolah B
        l3_serupa = Laporan(
            tracking_id=f"TRK-{uuid.uuid4().hex[:8]}",
            user_id=warga.id,
            sekolah_npsn=npsn_a,
            kondisi_dilaporkan="rusak_berat",
            deskripsi="atap kelas 3 bocor lagi parah air masuk",
        )
        l4_anomali = Laporan(
            tracking_id=f"TRK-{uuid.uuid4().hex[:8]}",
            user_id=warga.id,
            sekolah_npsn=npsn_a,
            kondisi_dilaporkan="rusak_ringan",
            deskripsi="kucing liar masuk halaman belakang",
        )
        l5_sekolah_lain = Laporan(
            tracking_id=f"TRK-{uuid.uuid4().hex[:8]}",
            user_id=warga.id,
            sekolah_npsn=npsn_b,
            kondisi_dilaporkan="rusak_berat",
            deskripsi="atap kelas 3 bocor lagi parah air masuk",
        )
        db_session.add_all([l3_serupa, l4_anomali, l5_sekolah_lain])
        db_session.commit()

        r2 = test_client.post("/ai/cluster", headers=headers)
        assert r2.status_code == 200, r2.text
        assert r2.json()["data"]["laporan_attached"] >= 1

        db_session.refresh(l3_serupa)
        db_session.refresh(l4_anomali)
        db_session.refresh(l5_sekolah_lain)
        klaster = db_session.get(Klaster, klaster_id)

        assert l3_serupa.klaster_id == klaster_id
        assert l3_serupa.hasil_klasterisasi == "terklaster"
        assert l4_anomali.klaster_id is None
        assert l4_anomali.hasil_klasterisasi == "noise"
        assert l5_sekolah_lain.klaster_id is None
        assert l5_sekolah_lain.hasil_klasterisasi == "noise"
        assert klaster is not None
        assert klaster.jumlah_vote_terhitung == 3
        # Keparahan: avg(66, 66, 100) * 0.7 = 54.13 (Dapodik 0), prioritas = 54.13 + 3 = 57.13
        assert float(klaster.skor_keparahan or 0) == pytest.approx(54.13, abs=0.05)
        assert float(klaster.skor_prioritas or 0) == pytest.approx(57.13, abs=0.05)

    def test_incremental_attach_abaikan_klaster_selesai_dan_ditolak(self, test_client, db_session):
        """Klaster yang sudah selesai atau tidak_terverifikasi tidak menerima attach baru."""
        import uuid

        admin = create_test_user(db_session, role="admin")
        warga = create_test_user(db_session, role="warga_terverifikasi")
        npsn = f"CLS{uuid.uuid4().hex[:7]}"
        db_session.add(Sekolah(npsn=npsn, nama="SDN Selesai", jenjang="SD", alamat="Lamongan"))
        db_session.commit()

        kl_selesai = Klaster(
            label="atap bocor",
            kategori="ruang_belajar",
            sekolah_npsn=npsn,
            jumlah_vote_terhitung=2,
            status_verifikasi="terverifikasi",
            status_penanganan="selesai",
        )
        kl_ditolak = Klaster(
            label="toilet mampet",
            kategori="sanitasi_air",
            sekolah_npsn=npsn,
            jumlah_vote_terhitung=2,
            status_verifikasi="tidak_terverifikasi",
            status_penanganan=None,
        )
        db_session.add_all([kl_selesai, kl_ditolak])
        db_session.flush()

        db_session.add_all([
            Laporan(
                tracking_id=f"TRK-{uuid.uuid4().hex[:8]}",
                user_id=warga.id,
                sekolah_npsn=npsn,
                deskripsi="atap kelas 3 bocor parah",
                klaster_id=kl_selesai.id,
                hasil_klasterisasi="terklaster",
            ),
            Laporan(
                tracking_id=f"TRK-{uuid.uuid4().hex[:8]}",
                user_id=warga.id,
                sekolah_npsn=npsn,
                deskripsi="toilet siswa mampet bau",
                klaster_id=kl_ditolak.id,
                hasil_klasterisasi="terklaster",
            ),
        ])
        lap_baru_atap = Laporan(
            tracking_id=f"TRK-{uuid.uuid4().hex[:8]}",
            user_id=warga.id,
            sekolah_npsn=npsn,
            deskripsi="atap kelas 3 bocor parah lagi",
        )
        lap_baru_wc = Laporan(
            tracking_id=f"TRK-{uuid.uuid4().hex[:8]}",
            user_id=warga.id,
            sekolah_npsn=npsn,
            deskripsi="toilet siswa mampet bau sekali",
        )
        db_session.add_all([lap_baru_atap, lap_baru_wc])
        db_session.commit()

        token = login(test_client, admin.email)
        r = test_client.post("/ai/cluster", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 200, r.text

        db_session.refresh(lap_baru_atap)
        db_session.refresh(lap_baru_wc)
        assert lap_baru_atap.klaster_id != kl_selesai.id
        assert lap_baru_wc.klaster_id != kl_ditolak.id