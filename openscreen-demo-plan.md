# OpenScreen Demo Plan & Script — SIMAKIS (4–5 Menit)

## Ringkasan Durasi & Pembagian
- **Total Durasi Target:** ±4 menit 30 detik (270 detik)
- **Bagian 1 — Portal Warga (Klip 1 & 2):** ±2 menit 20 detik (Dimas Prayoga — `3125521003`)
- **Bagian 2 — Dashboard Pemerintah / Dinas & Admin (Klip 3 & 4):** ±2 menit 10 detik (Aris Kurniawan — `3125521004`)
- **Output Folder:** `my-video/public/` (`1920×1080`, 30 fps, MP4)
- **Gaya OpenScreen:** Cursor OpenScreen aktif, auto-zoom in/out otomatis pada klik, tanpa subtitle overlay.

---

## Bagian 1 — Portal Warga (±2 menit 20 detik)

### Klip 1: `demo-01-warga-lapor.mp4` (±1 menit 40 detik) — Tur Portal Publik, Daftar/Login, Lapor + AI, & Riwayat
| Time | On screen | Fokus Zoom |
|---|---|---|
| 0:00–0:30 | Tur 5 menu tanpa login: `Home` (`/`) → `Dashboard Wilayah` (`/laporan/wilayah`) → `Klaster Isu` (`/klaster`) → `Direktori Sekolah` (`/sekolah` → cari & buka `/sekolah/20505916` 3 kartu) → sekilas `Riwayat Laporan` (`/laporan/riwayat`) | Navbar, peta wilayah, & 3 kartu profil sekolah |
| 0:30–0:55 | Klik `Daftar Akun` (`/registrasi`) → isi Nama, NIK (terenkripsi UU PDP), Email, Password → lanjut `Login` (`/login`) | Form registrasi (info privasi NIK) & login |
| 0:55–1:25 | Klik `Buat Laporan` (`/laporan/baru`) → pilih sekolah, isi lokasi & deskripsi, unggah 1 foto bukti (EXIF GPS otomatis dihapus) → klik `Kirim Laporan` → jawab **Pertanyaan Konfirmasi AI (Severity)** → tiket terbit | Form laporan, area foto, dialog AI, & tiket |
| 1:25–1:40 | Buka `Riwayat Laporan` (`/laporan/riwayat`) → klik tab **Laporan Saya** → tunjukkan laporan baru langsung tercatat lengkap dengan statusnya | Tab Laporan Saya & kartu tiket baru |

### Klip 2: `demo-02-warga-vote.mp4` (±40 detik) — Klaster Isu, Voting 1 NIK 1 Suara, & Status Tindak Lanjut
| Time | On screen | Fokus Zoom |
|---|---|---|
| 0:00–0:15 | Buka `/klaster` → pilih klaster aktif (`>= 2` laporan, mis. SMK Thoriqul Ulum) → masuk `/klaster/:klasterId` (layout 2 kolom: Laporan Anggota di kiri, Vote & Bobot D-07 di kanan) | Header skor prioritas & daftar laporan anggota |
| 0:15–0:30 | Klik `Vote Sekarang` → konfirmasi `Ya, Vote Sekarang` → suara bertambah & tombol terkunci (`Sudah Vote`) | Modal konfirmasi Vote & jumlah dukungan |
| 0:30–0:40 | Klik `Status Tindak Lanjut →` (`/klaster/:id/status`) untuk melihat progres penanganan Dinas secara terbuka | Timeline status tindak lanjut warga |

---

## Bagian 2 — Dashboard Pemerintah / Dinas & Admin (±2 menit 10 detik)

### Klip 3: `demo-03-dinas-validasi.mp4` (±1 menit 10 detik) — Dashboard Kadis, Validasi Sarpras, & Tindak Lanjut
| Time | On screen | Fokus Zoom |
|---|---|---|
| 0:00–0:18 | Buka `/dinas/dashboard` (login Kepala Dinas) → tunjukkan KPI, grafik tren, dan peta **Sebaran Wilayah** (klik pill **Legenda** dinamis & pin koordinat Google Maps) | KPI & peta sebaran wilayah |
| 0:18–0:48 | Buka `/dinas/antrian` (**Validasi Sarpras**) → sorot skor `0.7×lap + 0.3×Dapodik + vote` → klik **Tolak** (tunjukkan modal **Alasan Penolakan** wajib diisi) → klik **Batal** | Panel detail klaster & modal alasan penolakan |
| 0:48–1:10 | Buka `/dinas/status` (**Status Tindak Lanjut**) → ubah status progres klaster → klik **Riwayat Perubahan Status** (timeline append-only) | Dropdown status & modal riwayat append-only |

### Klip 4: `demo-04-admin-sistem.mp4` (±1 menit) — Ingest CSV Infrastruktur-Only, Kontrol AI, & Audit PDP
| Time | On screen | Fokus Zoom |
|---|---|---|
| 0:00–0:22 | Buka `/dinas/ingest` → sorot aturan **Infrastruktur-Only** & tabel **Riwayat Ingest Data Dapodik** | Area unggah Infrastruktur-Only & tabel riwayat |
| 0:22–0:42 | Buka `/dinas/sistem` → sorot **Kontrol Pipeline AI** (`TF-IDF 300 → UMAP 10 → HDBSCAN · Cron 02:00 WIB`) & **Manajemen Akun** (tanpa NIK tampil) | Panel pipeline AI & tabel manajemen akun |
| 0:42–1:00 | Klik tab **Log Audit PDP** di `/dinas/sistem` → tunjukkan catatan `login`, `encrypt_nik`, `akses_pdp_vault` sesuai UU PDP No. 27/2022 | Tabel Log Audit PDP |
