"""Shared DB clustering & incremental attach runner untuk router API dan cron script."""

from datetime import datetime
from decimal import Decimal
from typing import Dict, List

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.ai_pipeline.pipeline import default_pipeline
from app.ai_pipeline.scoring import calculate_score_components, hitung_kondisi_dapodik
from app.models.klaster import Klaster
from app.models.laporan import Laporan

CLOSED_PENANGANAN_STATUSES = ("selesai", "tidak_dapat_ditindaklanjuti")


def _load_active_cluster_texts(
    db: Session,
    sekolah_npsn: str,
) -> tuple[Dict[str, Klaster], Dict[str, List[str]]]:
    """Ambil klaster terbuka di sekolah ini beserta teks laporan anggotanya."""
    active_klasters = db.scalars(
        select(Klaster).where(
            Klaster.sekolah_npsn == sekolah_npsn,
            Klaster.status_verifikasi != "tidak_terverifikasi",
            or_(
                Klaster.status_penanganan.is_(None),
                Klaster.status_penanganan.notin_(CLOSED_PENANGANAN_STATUSES),
            ),
        )
    ).all()

    if not active_klasters:
        return {}, {}

    klaster_by_id: Dict[str, Klaster] = {}
    existing_clusters: Dict[str, List[str]] = {}
    klaster_ids = [k.id for k in active_klasters]
    member_rows = db.scalars(
        select(Laporan).where(
            Laporan.klaster_id.in_(klaster_ids),
            Laporan.deskripsi.is_not(None),
        )
    ).all()

    texts_by_cid: Dict[str, List[str]] = {}
    for member in member_rows:
        if member.klaster_id and member.deskripsi and member.deskripsi.strip():
            texts_by_cid.setdefault(member.klaster_id, []).append(member.deskripsi)

    for klaster in active_klasters:
        member_texts = texts_by_cid.get(klaster.id)
        if member_texts:
            klaster_by_id[klaster.id] = klaster
            existing_clusters[klaster.id] = member_texts

    return klaster_by_id, existing_clusters


def _attach_reports_to_klaster(
    db: Session,
    klaster: Klaster,
    matched_laps: List[Laporan],
    kondisi_dapodik: Dict[str, int],
) -> None:
    """Tempel laporan baru ke klaster yang sudah ada dan hitung ulang skor klaster."""
    for lap in matched_laps:
        lap.klaster_id = klaster.id
        lap.hasil_klasterisasi = "terklaster"
    db.flush()

    klaster.jumlah_vote_terhitung = (klaster.jumlah_vote_terhitung or 0) + len(matched_laps)
    all_members = db.scalars(
        select(Laporan).where(Laporan.klaster_id == klaster.id)
    ).all()
    kondisi_laporan = [
        {"kondisi_dilaporkan": member.kondisi_dilaporkan}
        for member in all_members
    ]
    skor_keparahan, skor_prioritas = calculate_score_components(
        kondisi_laporan=kondisi_laporan,
        kondisi_dapodik=kondisi_dapodik,
        votes=klaster.jumlah_vote_terhitung,
    )
    klaster.skor_keparahan = Decimal(str(skor_keparahan))
    klaster.skor_prioritas = Decimal(str(skor_prioritas))
    klaster.updated_at = datetime.now()


def process_school_clustering(
    db: Session,
    sekolah_npsn: str,
    laporan_list: List[Laporan],
    *,
    enable_incremental: bool = True,
    threshold: float = 0.88,
) -> Dict[str, int]:
    """Proses klasterisasi satu sekolah: incremental attach dulu, lalu batch clustering."""
    valid_laps = [
        lap for lap in laporan_list
        if lap.deskripsi and lap.deskripsi.strip()
    ]
    noise_count = 0
    for lap in laporan_list:
        if not lap.deskripsi or not lap.deskripsi.strip():
            lap.hasil_klasterisasi = "noise"
            noise_count += 1

    if not valid_laps:
        return {"created": 0, "attached": 0, "noise": noise_count}

    kondisi_dapodik = hitung_kondisi_dapodik(db, sekolah_npsn)
    attached_count = 0
    remaining_laps = valid_laps

    # Tahap 1: Incremental attach ke klaster aktif yang sudah ada di sekolah ini
    if enable_incremental:
        klaster_by_id, existing_clusters = _load_active_cluster_texts(db, sekolah_npsn)
        if existing_clusters:
            matches = default_pipeline.match_existing(
                new_texts=[lap.deskripsi for lap in valid_laps],
                existing_clusters=existing_clusters,
                threshold=threshold,
            )
            if matches:
                attached_by_klaster: Dict[str, List[Laporan]] = {}
                for idx, cid in matches.items():
                    attached_by_klaster.setdefault(cid, []).append(valid_laps[idx])

                for cid, matched_laps in attached_by_klaster.items():
                    _attach_reports_to_klaster(
                        db=db,
                        klaster=klaster_by_id[cid],
                        matched_laps=matched_laps,
                        kondisi_dapodik=kondisi_dapodik,
                    )
                    attached_count += len(matched_laps)

                remaining_laps = [
                    lap for idx, lap in enumerate(valid_laps) if idx not in matches
                ]

    # Tahap 2: Batch clustering pada sisa laporan yang belum cocok klaster lama
    created_count = 0
    if remaining_laps:
        texts = [lap.deskripsi for lap in remaining_laps]
        result = default_pipeline.run(texts)
        labels = result["labels"]
        cluster_meta = result["cluster_meta"]

        klaster_map: Dict[int, List[Laporan]] = {}
        for idx, lap in enumerate(remaining_laps):
            cluster_id = int(labels[idx])
            klaster_map.setdefault(cluster_id, []).append(lap)

        for cluster_id_int, laps_in_cluster in klaster_map.items():
            # F4.7 (D-21): noise (-1) atau < 2 laporan tidak jadi record Klaster
            if cluster_id_int == -1 or len(laps_in_cluster) < 2:
                for lap in laps_in_cluster:
                    lap.hasil_klasterisasi = "noise"
                    noise_count += 1
                continue

            meta = cluster_meta.get(str(cluster_id_int), {})
            label_teks = meta.get("label_teks", "")
            kategori = meta.get("kategori", "belum_terklasifikasi")

            kondisi_laporan = [
                {"kondisi_dilaporkan": lap.kondisi_dilaporkan}
                for lap in laps_in_cluster
            ]
            votes_count = len(laps_in_cluster)
            skor_keparahan, skor_prioritas = calculate_score_components(
                kondisi_laporan=kondisi_laporan,
                kondisi_dapodik=kondisi_dapodik,
                votes=votes_count,
            )

            klaster = Klaster(
                label=label_teks if label_teks else None,
                kategori=kategori,
                sekolah_npsn=sekolah_npsn,
                skor_keparahan=Decimal(str(skor_keparahan)),
                jumlah_vote_terhitung=votes_count,
                skor_prioritas=Decimal(str(skor_prioritas)),
                status_verifikasi="menunggu_verifikasi",
            )
            db.add(klaster)
            db.flush()

            for lap in laps_in_cluster:
                lap.klaster_id = klaster.id
                lap.hasil_klasterisasi = "terklaster"

            created_count += 1

    # Fallback guard: pastikan tidak ada laporan sekolah ini yang tertinggal belum_diproses
    for lap in laporan_list:
        if lap.hasil_klasterisasi == "belum_diproses":
            lap.hasil_klasterisasi = "noise"
            noise_count += 1

    return {
        "created": created_count,
        "attached": attached_count,
        "noise": noise_count,
    }
