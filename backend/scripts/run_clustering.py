"""F3.6 — Cron Script: Run AI clustering job on unclustered laporan per school.

Jalankan: cd backend && ./venv/bin/python scripts/run_clustering.py

Atau tambah ke crontab:
  0 2 * * * cd /path/to/e-goverment/backend && ./venv/bin/python scripts/run_clustering.py >> logs/clustering.log 2>&1
"""

import sys
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import SessionLocal
from app.models.laporan import Laporan
from app.ai_pipeline.runner import process_school_clustering
from app.ai_pipeline.severity import classify_severity
from app.core.pipeline_state import record_pipeline_run


def apply_severity(laporan_list: list[Laporan]) -> int:
    """F4.16 tahap 5 — isi severity hanya bila belum ada dan bukan koreksi warga.

    Guard wajib: ``kondisi_dilaporkan IS NULL`` DAN ``sumber_kondisi != 'warga'``.
    Mengembalikan jumlah baris yang diisi.
    """
    if settings.SEVERITY_METHOD != "k1":
        print(
            f"  ⚠️  SEVERITY_METHOD={settings.SEVERITY_METHOD} belum didukung; dilewati"
        )
        return 0

    kandidat = [
        lap
        for lap in laporan_list
        if lap.kondisi_dilaporkan is None and lap.sumber_kondisi != "warga"
    ]
    if not kandidat:
        return 0

    hasil = classify_severity(
        [
            {
                "deskripsi": lap.deskripsi or "",
                "jawaban": (lap.jawaban_konfirmasi or {}).get("jawaban"),
            }
            for lap in kandidat
        ]
    )
    for lap, kondisi in zip(kandidat, hasil):
        lap.kondisi_dilaporkan = kondisi
        lap.sumber_kondisi = "ai"
    return len(kandidat)


def get_unclustered_laporan_by_school(db: Session) -> dict[str, list[Laporan]]:
    """
    Group laporan yang BELUM diproses (hasil_klasterisasi = 'belum_diproses')
    by sekolah_npsn.

    F4.7 (D-21): kolom hasil_klasterisasi menggantikan klaster_id IS NULL
    sebagai penanda seleksi — klaster_id IS NULL juga cocok dengan laporan
    noise yang sudah diproses, sehingga cron akan me-recluster noise tiap hari.

    Returns: { sekolah_npsn: [Laporan, ...], ... }
    """
    stmt = select(Laporan).where(Laporan.hasil_klasterisasi == "belum_diproses")
    laporan_list = db.execute(stmt).scalars().all()
    
    grouped = {}
    for lap in laporan_list:
        if lap.sekolah_npsn not in grouped:
            grouped[lap.sekolah_npsn] = []
        grouped[lap.sekolah_npsn].append(lap)
    
    return grouped


def run_clustering_job():
    """Main clustering cron job.
    
    FIX (Factor 1): Per-school transaction scoping.
    - Commit after each school succeeds → rollback only affects current school
    - Failed schools are retried in next cron run
    """
    db = SessionLocal()
    start_time = datetime.now()
    total_klaster_created = 0
    total_attached = 0
    total_noise = 0
    
    try:
        print(f"[{start_time}] Starting clustering job...")
        
        grouped = get_unclustered_laporan_by_school(db)
        
        if not grouped:
            print(f"[{datetime.now()}] No unclustered laporan. Exiting.")
            record_pipeline_run("script", "ok", 0, "Tidak ada laporan belum_diproses")
            return
        
        total_laporan = sum(len(laps) for laps in grouped.values())
        print(f"[{datetime.now()}] Found {total_laporan} unclustered laporan across {len(grouped)} schools.")
        
        # Process each school
        for sekolah_npsn, laporan_list in grouped.items():
            print(f"\n[{datetime.now()}] Processing {sekolah_npsn}: {len(laporan_list)} laporan...")
            
            # F4.16 tahap 5: severity dari teks (+ jawaban lapis 1) sebelum
            # scoring klaster. Hanya baris NULL & bukan koreksi warga.
            if settings.SEVERITY_ENABLED:
                diisi = apply_severity(laporan_list)
                if diisi:
                    print(f"  ✓ Severity terisi untuk {diisi} laporan (K1).")

            try:
                stats = process_school_clustering(
                    db=db,
                    sekolah_npsn=sekolah_npsn,
                    laporan_list=laporan_list,
                    enable_incremental=True,
                )
                total_klaster_created += stats["created"]
                total_attached += stats["attached"]
                total_noise += stats["noise"]
                print(
                    f"  ✓ Selesai {sekolah_npsn}: {stats['attached']} attach ke klaster lama, "
                    f"{stats['created']} klaster baru, {stats['noise']} noise."
                )

                # FIX (Factor 1): Commit per sekolah — rollback only affects this school
                db.commit()

            except Exception as e:
                print(f"  ✗ Error processing {sekolah_npsn}: {e}")
                db.rollback()  # ← Only this school is lost; next school proceeds normally
                continue
        
        elapsed = (datetime.now() - start_time).total_seconds()
        print(f"\n[{datetime.now()}] ✓ Clustering job complete!")
        print(
            f"  Created {total_klaster_created} klaster, attached {total_attached} laporan, "
            f"{total_noise} laporan noise in {elapsed:.1f}s"
        )
        record_pipeline_run(
            "script", "ok", total_klaster_created,
            f"Created {total_klaster_created} klaster, attached {total_attached} laporan, {total_noise} noise",
        )
        
    except Exception as e:
        print(f"[{datetime.now()}] ✗ Job failed: {e}")
        record_pipeline_run("script", "error", 0, str(e))
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    run_clustering_job()
