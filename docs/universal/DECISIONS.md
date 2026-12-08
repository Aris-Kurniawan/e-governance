# DECISIONS.md — SIMAKIS

> Log keputusan penting beserta alasannya dan alternatif yang ditolak.
> Tujuannya supaya keputusan tidak diulang-ulang atau dibalik diam-diam
> tanpa jejak. Setiap keputusan baru yang mengubah requirement di
> `PRD.md`/`ARCHITECTURE.md` **wajib** dicatat di sini.

---

## Klasterisasi & AI

### D-01: HDBSCAN dipilih, bukan K-Means
**Keputusan:** Algoritma clustering laporan menggunakan HDBSCAN.
**Alasan:** Tidak perlu jumlah klaster ditentukan di awal, dan mendukung
outlier (laporan yang tidak masuk klaster manapun tetap valid, tidak
dipaksa masuk ke klaster terdekat seperti K-Means).
**Alternatif ditolak:** K-Means — mengharuskan jumlah klaster (`k`)
ditentukan di muka, tidak realistis untuk volume & variasi laporan warga
yang tidak diketahui sebelumnya.

### D-02: IndoBERT / sentence transformer multilingual untuk embedding
**Keputusan:** Teks laporan diubah jadi vektor pakai IndoBERT atau
`paraphrase-multilingual-MiniLM`.
**Alasan:** Perlu model yang memahami Bahasa Indonesia untuk laporan warga
berbahasa Indonesia; pipeline dibangun konsisten di atas model ini sejak
awal.
**Status:** *(catatan konsistensi)* Sempat ada rencana entry "kenapa gak
pakai IndoBERT" di draft dokumentasi awal — ini **keliru secara penamaan**,
karena pipeline dari awal sampai sekarang konsisten memakai IndoBERT. Entry
yang benar seharusnya menjelaskan kenapa IndoBERT **dipertahankan**
dibanding alternatif (mis. model multibahasa umum tanpa fine-tune Bahasa
Indonesia), bukan alasan penolakan.

### D-03: TF-IDF untuk labeling klaster, bukan generative AI/RAG
**Keputusan:** Label/kata kunci klaster dihasilkan dari TF-IDF sederhana.
**Alasan:** Cukup untuk kebutuhan label ringkas, menghindari kompleksitas
dan biaya generative AI/RAG yang tidak sepadan untuk kasus ini.

### D-04: Skor dampak KBM adalah lapisan terpisah, bukan input clustering
**Keputusan:** Formula Urgensi KBM dihitung **setelah** klaster terbentuk,
bukan sebagai fitur input ke HDBSCAN.
**Alasan:** Sudah dikonfirmasi ke dosen pengajar. Clustering tetap murni
berbasis kemiripan jenis isu sesuai desain PRD awal; skor dampak KBM adalah
lapisan penilaian tambahan di atas hasil klaster.

### D-05 *(belum lengkap — perlu input kamu)*: Penambahan UMAP ke pipeline
**Keputusan:** Diagram arsitektur terbaru menambahkan UMAP (reduksi
dimensi) antara IndoBERT Embedding dan HDBSCAN Clustering.
**Alasan:** *(belum dicatat — kenapa reduksi dimensi diperlukan sebelum
HDBSCAN? mis. performa, mengurangi curse of dimensionality pada embedding
tinggi-dimensi, dsb.)*
**Status:** Terbuka — isi alasannya begitu kamu punya, biar tidak jadi
keputusan tak berdasar seperti kasus Blockchain di D-09.

---

## Voting & Prioritas

### D-06: Skor prioritas = keparahan data + jumlah suara, bukan vote-only
**Keputusan:** Formula prioritas menggabungkan skor keparahan (dari
Dapodik) dan jumlah suara warga.
**Alasan:** Vote-only berisiko isu ringan tapi ramai mengalahkan isu serius
dengan sedikit vote (mis. karena sekolah terpencil dengan sedikit warga
aktif).

### D-07: Tidak ada filter domisili pada voting maupun akses data
**Keputusan:** Warga dari luar Kecamatan Lamongan tetap bisa melihat data
dan memberi vote.
**Alasan:** Filter domisili berpotensi diskriminatif terhadap stakeholder
legitimate di luar wilayah (mis. orang tua yang anaknya sekolah di
kecamatan lain, tapi berdomisili di luar).
**Alternatif ditolak:** Verifikasi domisili sebagai syarat vote —
ditolak karena alasan di atas.

### D-08: Anti-buzzer pakai sinyal perilaku, bukan domisili
**Keputusan:** Deteksi buzzer/vote tidak wajar menggunakan umur akun, rate
limiting, dan deteksi lonjakan vote — bukan verifikasi lokasi.
**Alasan:** Konsisten dengan D-07 — mitigasi buzzer tidak boleh memakai
mekanisme yang secara efektif jadi filter domisili terselubung.
**Turunan:** Vote dari akun baru berstatus **"Pending"** sampai melewati
masa verifikasi, baru jadi **"Terhitung"**.

### D-09: Isu bervote rendah tetap tampil sebagai "Menunggu Prioritas"
**Keputusan:** Tidak ada status "Ditolak" atau penghapusan data untuk isu
dengan vote/skor rendah.
**Alasan:** Prinsip akuntabilitas — semua laporan tetap harus bisa dilacak
publik, tidak boleh hilang begitu saja karena kurang populer.

### D-10: Kepala Dinas punya wewenang override prioritas manual
**Keputusan:** Kepala Dinas bisa mengubah urutan prioritas hasil sistem.
**Alasan:** Keputusan kebijakan kadang perlu mempertimbangkan konteks di
luar data (politis, anggaran, urgensi lapangan yang belum masuk data).
**Syarat wajib:** Setiap override harus disertai **catatan alasan** untuk
audit trail — tidak boleh override tanpa jejak.

---

## Kategori Laporan & Cross-Check Data

### D-11: Kategori laporan dibatasi yang bisa di-cross-check
**Keputusan:** Hanya "Infrastruktur/Sarana" dan "Ketersediaan Tenaga
Pengajar" (kuantitas saja, bukan kualitas mengajar) yang dicek silang
dengan data Dapodik. Kategori "Lainnya" terbuka tanpa cross-check.
**Alasan:** Data resmi (Dapodik) hanya punya granularitas untuk dua area
ini; memaksakan cross-check pada kategori lain akan menghasilkan
perbandingan yang tidak valid.

### D-12: Ekstraksi data Dapodik semi-manual, bukan integrasi API otomatis
**Keputusan:** Data Dapodik diambil dari PDF profil per sekolah dan
diunggah manual sebagai CSV oleh Pemerintah ("Ingest CSV Dapodik"),
diproses lewat Pandas Batch Ingestion.
**Alasan:** Dapodik/Referensi Data Kemendikdasmen tidak menyediakan
unduhan massal per sekolah — hanya PDF per sekolah atau agregat provinsi.
Ini juga alasan utama cakupan proyek dibatasi ke 1 kecamatan.

---

## Desain Visual (UI/UX)

### D-13: Arah desain — referensi portal resmi (Bank Mandiri, BPJS Kesehatan)
**Keputusan:** Visual final mengikuti gaya bankmandiri.co.id /
bpjs-kesehatan.go.id — clean, satu warna aksen dominan, shadow lembut
konsisten, ikon flat secukupnya, background section berselang-seling.
**Alternatif ditolak:**
- **GOV.UK / USWDS** — ditolak, dinilai terlalu polos untuk kebutuhan
  visual proyek ini.
- **"Open Design" / hasil generate model GLM** — ditolak, hasil pertama
  dinilai sebagai "AI slop" (gradient dark banner generik, badge
  berlebihan, kemiripan pola bento-grid) dan gaya "Open Design" dinilai
  terlalu playful/cluttered untuk konteks e-gov.

### D-14: Landing Page terpisah dari Dashboard Warga
**Keputusan:** Ada halaman publik (pre-login) khusus untuk
marketing/trust-building dengan hero + CTA + 3 langkah "Cara Melaporkan",
terpisah dari Dashboard Warga yang perlu login.
**Alasan:** Kebutuhan komunikasi ke publik umum (belum tentu warga
terverifikasi) berbeda dari kebutuhan warga yang sudah pakai sistem —
tidak bisa digabung satu halaman.

### D-15: Dokumentasi mengikuti struktur proyek Pandu
**Keputusan:** Struktur folder dokumentasi (`universal/`, `frontend/`,
`backend/` dengan file-file spesifik di masing-masing) mengikuti pola yang
sudah dipakai di proyek Pandu.
**Alasan:** Konsistensi lintas proyek tim, tidak perlu merancang ulang
struktur dari nol.

---

## Isu Terbuka / Belum Final

### D-16 *(belum diputuskan)*: Komponen "Blockchain/Ledger Integrity" & "Integrity Hash Audit"
**Konteks:** Muncul di mockup Figma halaman Log Audit PDP, tapi:
- Tidak ada dasarnya di `PRD.md` manapun.
- Tidak muncul di `ARCHITECTURE.md` (diagram resmi tidak menyebut
  blockchain sama sekali).
**Kesimpulan sementara:** Kemungkinan besar artefak dari AI generator
desain, bukan keputusan produk.
**Status:** **Tidak diimplementasikan** sampai dikonfirmasi ulang oleh tim
dan (jika memang mau dipakai) alasannya dicatat resmi di sini sebagai
entry baru.

### D-17 *(belum diputuskan)*: Token warna "success" (hijau)
**Konteks:** `PAGE_STATES.md` butuh badge hijau untuk status "Selesai",
tapi `DESIGN_SYSTEM.md` belum punya token warna hijau resmi dari Figma.
**Status:** Terbuka — perlu ditentukan nilai hex-nya sebelum
`StatusBadge.tsx` dibangun penuh.

### D-18 *(belum diputuskan)*: Mapping warna per kategori chart
**Konteks:** `charts/theme.ts` harus pakai token dari `DESIGN_SYSTEM.md`
(`primary`/`danger`/`warning`), tapi belum ada mapping eksplisit warna per
kategori data (mis. warna tiap jenis fasilitas di `IntegrityHeatmap.tsx`).
**Status:** Terbuka.

### D-19 *(perlu konfirmasi)*: Jalur External Data untuk Dapodik vs MinIO/S3
**Konteks:** Di diagram arsitektur, garis "S3 API" tampak menghubungkan
`Backend` ke box `External Data` yang berisi **dua** item (Dapodik +
MinIO/S3), padahal S3 API secara teknis harusnya hanya relevan untuk
MinIO/S3.
**Kesimpulan sementara (lihat D-12):** Dapodik tetap masuk lewat CSV
manual, bukan S3 API.
**Status:** Perlu konfirmasi eksplisit supaya tidak salah asumsi di
`ARCHITECTURE.md`.

---

## Penyesuaian Tampilan Detail Sekolah v1

### D-20: Kartu Rasio Pendidik & Kapasitas Rombel di-hide di detail sekolah v1
**Keputusan:** Frontend **tidak menampilkan** kartu "Rasio Pendidik" dan "Kapasitas Rombel" pada halaman detail sekolah versi v1.
**Alasan:**
1. Data `jumlah_pd`, `jum_ptk`, `jum_guru`, `rombel` tidak di-ingest dari CSV Dapodik per **scope infrastruktur-only** (Fase 2, keputusan 22‑September‑2026).
2. Database tidak punya kolom untuk data tersebut.
3. API `/sekolah/{npsn}` mengembalikan nilai default `0`/`null` untuk field terkait — menampilkan angka nol akan misleading.
4. **PRD FEAT-001** menyebutkan "data siswa, rasio guru" di profil, tetapi di v1 sengaja di-deviate untuk fokus pada **audit sarana/prasarana** yang datanya valid & di‑ingest.

**Alternatif ditolak:**
- **Mengisi backend dengan data csv** → ditolak untuk v1 karena scope sudah final; opsi bisa dipertimbangkan nanti.
- **Menampilkan kartu dengan placeholder "Data tidak tersedia"** → ditolak karena akan menimbulkan pertanyaan dari user.

**Konsekuensi:**
- Detail sekolah hanya menampilkan:
  1. **Audit Sarpras**: donut chart kondisi fisik sarana + ringkasan total unit.
  2. **Profil Dapodik**: akreditasi, nama kepala sekolah, jenjang, status.
  3. **Isu & Klaster Warga**: empty state sampai Fase D (klasterisasi AI).
- **Field API** `rasio_guru_siswa`, `rasio_spm_terpenuhi`, `jumlah_pd`, `jumlah_ptk`, `jumlah_rombel`, `utilitas_kapasitas_belajar` tetap dikirim backend dengan nilai default, namun **tidak dirender** oleh FE.
- **Catatan kontrak**: Lihat `INTERFACES.md` §2 (Catatan penting untuk implementasi v1) untuk daftar field yang di‑hide serta keterangan unimplemented (`data_resmi`, `ada_sanggahan`).

**Status:** Final (2026‑09‑28).


---

### D-21: Laporan tidak ter-cluster bukan klaster — ditangani manual oleh admin/kepala dinas

**Keputusan:** Outlier HDBSCAN (`-1`) **tidak lagi** diubah menjadi record
`Klaster` ber-label `"Belum Terklasifikasi"`. Laporan yang tidak masuk klaster
manapun tetap disimpan apa adanya (tidak dihapus) dan ditangani lewat **endpoint
fallback** yang hanya bisa diakses `admin` + `kepala_dinas`, lengkap dengan aksi
verifikasi manual per laporan.

> **Menggantikan:** Keputusan #5 "Outlier HDBSCAN (-1) → Opsi A: klaster
> `belum_terklasifikasi` + review verifikator" (`docs/backend/CHANGELOG.md`
> §3.3, 23 Sep 2026) dan `TASK_GUIDE.md` F3.3 "Outlier Handling".

**Alasan:**

1. **Data menyimpang dari metodologi ablation.** `experiments/evaluation.py`
   sudah mengecualikan noise dari NMI/ARI/purity
   (`valid_mask = y_pred != -1`) dan tidak menghitungnya sebagai klaster
   (`n_clusters` mengurangi 1); noise hanya dilaporkan sebagai `noise_ratio`.
   Pipeline produksi justru memaksanya menjadi klaster, sehingga praktik
   produksi tidak lagi mencerminkan eksperimen yang jadi dasar pemilihan
   konfigurasi.
2. **Daftar klaster jadi tidak bermakna.** Audit 8 Okt 2026: **75 dari 100**
   klaster ber-kategori `belum_terklasifikasi` (57 noise + 18 label-fallback),
   mencakup **495 dari 600 laporan (82,5%)**. Hanya 25 klaster (105 laporan)
   yang benar-benar punya kategori valid.
3. **"Wadah buangan per sekolah" menyesatkan.** Karena pipeline berjalan
   per sekolah dengan `min_cluster_size=3`, setiap sekolah yang punya laporan
   yang tidak berdekatan menghasilkan satu klaster `"Belum Terklasifikasi"`.
   Klaster seperti ini bukan temuan, hanya tempat sampah.
4. **Verifikasi klaster tidak bisa dipakai untuknya.** Endpoint
   `PUT /klaster/{id}/verifikasi` bekerja di atas klaster; untuk laporan yang
   memang tidak berklaster, tindakan yang tepat adalah **penilaian manual atas
   laporan itu sendiri**, bukan memaksa klaster palsu.
5. **Labeling failure bukan noise.** 18 klaster sisanya adalah klaster
   **nyata** (3–8 laporan, saling mirip, ber-label TF-IDF) yang hanya gagal
   dipetakan ke 5 kategori oleh heuristic `labeling.py`. Menyembunyikan klaster
   ini perlu tugas terpisah (perbaikan keyword mapping), bukan ikut dibongkar di
   sini.

**Keputusan rinci:**

| Aspek | Ketentuan |
|---|---|
| Noise HDBSCAN (`-1`) | Tidak dibuatkan record `Klaster`; laporan ditandai `hasil_klasterisasi = 'noise'` dengan `klaster_id = NULL` |
| Klaster ber-kategori `belum_terklasifikasi` (label fallback) | Record & laporan **dipertahankan**, tetapi **disembunyikan** dari default `GET /klaster`; tetap dapat diakses via `?kategori=belum_terklasifikasi` eksplisit atau `GET /klaster/{id}` |
| Laporan yang perlu ditinjau | `GET /laporan/perlu-review` — `klaster_id IS NULL` **atau** `klaster.kategori = 'belum_terklasifikasi'` |
| Aksi verifikasi manual | `PUT /laporan/{laporan_id}/status` → `status_sanggahan` (`menunggu` / `divalidasi` / `ditolak`) |
| RBAC | `admin` + `kepala_dinas` saja |
| Anti-loop | Kolom `laporan.hasil_klasterisasi` (`belum_diproses` / `terklaster` / `noise`) menjadi penanda "sudah diproses"; query cron memakai penanda ini, **bukan** `klaster_id IS NULL` |
| Laporan | **Tidak pernah dihapus** oleh proses ini |

**Konsekuensi:**

- Ada endpoint baru di kontrak API (`INTERFACES.md` §2) → pembaruan ringan bagi
  FE: semua angka turunan `GET /klaster` berubah (100 → 25 klaster pada data
  dev).
- Field `kategori = belum_terklasifikasi` **tetap ada** di enum DB (dibutuhkan
  untuk klaster label-fallback yang masih tersimpan), tetapi tidak lagi
  dihasilkan oleh noise HDBSCAN.
- Setelah F4.7, cron harian 02:00 WIB hanya memproses laporan dengan
  `hasil_klasterisasi = 'belum_diproses'`.

**Status:** Disetujui (8 Okt 2026) — spesifikasi implementasi di
`docs/backend/TASK_GUIDE.md` **F4.7**.

---

### D-22: Skor dampak KBM per sekolah — formula, level, dan widget pengganti data fiktif

**Status:** Disetujui (Aris, 13 Okt 2026) — implementasi F4.8.

**Masalah:** Halaman `LaporanSkorKbm.tsx` (FE) berisi 3 array hardcoded —
skor per sekolah, "dampak per kategori fasilitas" dengan jumlah siswa fiktif,
dan tren bulanan — yang tidak punya padanan backend. Field `jumlah_pd`/
`jum_ptk` sengaja tidak di-ingest (scope infrastruktur-only, AGENTS.md),
sehingga angka "siswa terdampak" mustahil dihitung.

**Keputusan:**

| Aspek | Ketentuan |
|---|---|
| Formula | `skor_kbm = 0.7 × AVG(severity laporan warga) + 0.3 × Σ(weight × kondisi_rusak) / Σ(jumlah Dapodik)`, skala 0–100 |
| Bobot severity | Sama dengan `scoring.py` (D-07): baik=0, ringan=33, sedang=66, berat=100 |
| Level | ≥70 `kritis`, 50–69 `tinggi`, 40–49 `sedang`, <40 `rendah` |
| Endpoint | `GET /laporan/skor-kbm` (dideklarasikan **sebelum** `GET /laporan/{id}`), respons `{data: {ringkasan, sekolah}}`, `sekolah` urut `skor_kbm` DESC |
| RBAC | `admin`, `verifikator_dinas`, `kepala_dinas` (asumsi awal; Aris dapat memveto) |
| Cakupan | Semua sekolah (62), bukan hanya yang punya laporan; sekolah tanpa laporan → skor 0 |
| Kolom baru DB | **Tidak ada** — dihitung on-the-fly (600 laporan + 304 baris `kondisi_sarana`) |

**Widget FE diganti (data fiktif → data nyata):**

| Widget lama (fiktif) | Pengganti |
|---|---|
| "Siswa terdampak" (KPI) | "Ruang rusak berat (Dapodik)" = 129 |
| "Jam KBM hilang / minggu" (KPI) | "Total laporan warga" = 600 |
| Tren bulanan (AreaTrendChart + badge "+29 poin") | **Distribusi kondisi laporan**: baik 154 / ringan 147 / sedang 145 / berat 154 |
| Badge "NAIK 12%" | **Dihapus** — tidak ada data deret waktu (semua 600 laporan dev dibuat 5 Okt 2026) |
| Pilih semester (3 opsi) | Teks statis "Data per Oktober 2026" |
| Chart "Dampak per Kategori Fasilitas" (jumlah siswa fiktif) | **"Rusak Berat per Jenis Fasilitas"** — 7 nilai `nama_ruang` dari `kondisi_sarana` (ruang_kelas 77, wc_siswa 31, wc_guru 14, uks 2, perpustakaan 2, lab_ipa 2, lab_komputer 1; total 129) |
| Kolom tabel "Jam KBM Hilang" & "Siswa Terdampak" | **"LAPORAN"** (`jumlah_laporan`) & **"RUSAK BERAT"** (`laporan_rusak_berat`) |
| Klaim footer "SIMAKIS-AI v2 … jadwal aktif KBM semester" | Copy jujur: 70% severity laporan warga + 30% kondisi sarpras Dapodik |

**Konsekuensi:**

- `GET /laporan/skor-kbm` masuk kontrak `INTERFACES.md` §4.
- Skor murni on-the-fly — tanpa tabel materialisasi; perubahan laporan/Dapodik
  langsung tercerminkan tanpa migrasi.
- Tren deret waktu sengaja tidak dijanjikan; butuh keputusan terpisah bila
  kelak ada data temporal yang valid.

**Status:** Disetujui (13 Okt 2026) — implementasi F4.8.


### D-23: penanda_masalah & jumlah_isu_aktif — turunan Skor KBM dan laporan aktif

**Status:** Disetujui implisit (Aris, 14 Okt 2026 — instruksi menyelesaikan DBG-007); formula dapat ditinjau ulang.

**Masalah:** `GET /sekolah` selalu mengirim `penanda_masalah="normal"` (di luar kontrak §2) dan `jumlah_isu_aktif=0` — filter Direktori, KPI "Sekolah kritis", dan badge status FE mati; papan hijau padahal ada 129 ruang rusak berat (DBG-007).

**Keputusan:**

| Aspek | Nilai |
|---|---|
| `penanda_masalah` | diturunkan dari level Skor KBM (D-22): `kritis` (≥70) → `kritis`; `tinggi`/`sedang` (40–69) → `perlu_perhatian`; `rendah` (<40) → `aman` |
| `jumlah_isu_aktif` | jumlah laporan warga sekolah dengan `status_sanggahan != 'ditolak'` (menunggu + divalidasi = isu masih berdiri) |
| Sumber perhitungan | identik dengan `GET /laporan/skor-kbm` — on-the-fly, tanpa kolom/migrasi baru |
| Cakupan | `GET /sekolah` (list, per halaman) dan `GET /sekolah/{npsn}` (detail) |

**Konsekuensi:** nilai `"normal"` tidak lagi dikirim; distribusi live (62 sekolah): `perlu_perhatian` 39 · `aman` 22 · `kritis` 1. Update baris Scope FINAL di `AGENTS.md` memerlukan persetujuan terpisah.

### D-24: Shrinkage Skor KBM + Penanda Mismatch — `K = 5` kebijakan, estimasi ulang sebelum produksi

**Status:** ✅ Diimplementasikan (F4.12, 20 Okt 2026). Disetujui Aris, 19 Okt 2026.

**Masalah:** `skor_laporan` (D-22) adalah rata-rata biasa severity, sehingga sekolah berdata sedikit mudah bernilai ekstrem: `SD NEGERI 2 SENDANGREJO` (n=3) mendapat `skor_kbm` **76,4** (peringkat 1, `kritis`) dari `skor_laporan` 66,3, vs `SD MUHAMMADIYAH 1 LAMONGAN` (n=13) `skor_kbm` 52,0. Sampel 3 laporan diperlakukan setara 13 laporan.

**Keputusan:**

| Aspek | Ketentuan |
|---|---|
| Formula laporan | `λ = n/(n+K)`; `skor_laporan = λ × rata-rata severity + (1−λ) × prior` |
| `K` | **5** — **kebijakan** (lihat butir Dasar K), bukan hasil estimasi data |
| `prior` | **dinamis** per request: `Σ(rata-rata_sekolah × n) / Σ n`; live = 49,7 |
| `n = 0` | `skor_laporan = 0` — aturan cakupan D-22 dipertahankan (**bukan** prior) |
| Dapodik, bobot, level | tidak berubah: `0.7/0.3`; ≥70 / 50 / 40 |
| Mismatch | `skor_laporan ≥ 50 AND skor_dapodik == 0` — penanda saja, skor tidak diubah |
| Tampilan mismatch | halaman **Skor KBM** saja; tidak mengubah `penanda_masalah` |
| Sumber kebenaran | dua call site (`routers/laporan.py`, `routers/sekolah.py`) memakai **helper prior yang sama**, dihitung **global** (bukan per halaman) |

**Dasar K (ringkas; lengkap di `AI_PIPELINE_ABLATION_STUDY.md` §10.4.1):**

- Rumus adalah *credibility theory* Bühlmann: `Z = n/(n+K)`, `K = EPV/VHM`; bentuk sama dengan *Bayesian average* IMDb (`m`).
- Tafsir K: titik 50% kredibilitas · jumlah "laporan bayangan" · konservatisme.
- **`K = 5` adalah kebijakan**, analog IMDb `m = 25.000` — bukan angka hasil hitungan.
- Data dev tidak bisa memvalidasi K: `EPV = 1420,8`, `VHM = −2,5` → `K` tak terdefinisi; validasi silang menurun monoton ke "prior saja" (`K=5 → MSE 1485,3` vs `K=∞ → 1415,9`).
- Aturan baku: `VHM ≤ 0` → kredibilitas 0 (tarik penuh ke prior).

**Gate produksi (wajib):**

1. Hitung ulang `K = EPV/VHM` dari laporan riil + bandingkan dengan `K` hasil validasi silang.
2. Bila `VHM ≤ 0`, nyatakan peringkat per-sekolah tidak bermakna (skor = prior) atau dokumentasikan alasan mempertahankan kebijakan.
3. Catat hasil estimasi, tanggal, dan jumlah laporan pada dokumentasi rilis.
4. `K` disimpan sebagai parameter konfigurasi (default 5), bukan literal tersebar di kode.

**Dampak terukur (data live, 62 sekolah, 600 laporan):** 8 sekolah berpindah level; `kritis` 1 → 0; distribusi `rendah 22 · sedang 21 · tinggi 18 · kritis 1` → `22 / 22 / 18 / 0`; kepekaan K=3 → 6, K=5 → 8, K=10 → 16; 13 sekolah `skor_dapodik = 0`, **5** di antaranya mismatch setelah shrinkage (set sama dengan sebelum shrinkage: SDN KEPATIHAN, SMP MUHAMMADIYAH 2, SD MUHAMMADIYAH 1, SMAS MUHAMMADIYAH 4, SD ISLAM ZAWIYAH AL-AZHAR).

**Implementasi (F4.12, 20 Okt 2026):** `SHRINKAGE_K = 5` di `core/config.py`; `compute_prior`, `is_mismatch`, `estimate_k` di `ai_pipeline/scoring.py`; dua call site (`routers/laporan.py`, `routers/sekolah.py`) memakai prior global yang sama. Live: `prior = 49,7`, `k = 5`, `jumlah_mismatch = 5`, `estimate_k() = None` (VHM ≤ 0). 135 test lulus.

**Konsekuensi:** kontrak `INTERFACES.md` bertambah field `prior`, `k`, `mismatch`, `jumlah_mismatch`; tidak ada migrasi DB (tetap on-the-fly); `calculate_priority_score` (level klaster) tidak disentuh.

---

### D-25: Konfirmasi Severity Lapis 1 — bank pertanyaan tetap, kontrak final backend

**Status:** ✅ Backend diimplementasikan (F4.15, 20 Okt 2026). Modal FE menunggu Dimas.

**Keputusan:**

| Aspek | Ketentuan |
|---|---|
| Bentuk pertanyaan | maksimal 4: 1 `bagian` + maksimal 3 `gejala_<komponen>` |
| Bank | 8 komponen nama awam × gejala bertingkat + opsi `g0` "tidak ada gejala" |
| Pemilih | deterministik dari kata kunci deskripsi; AI tidak mengarang kalimat |
| Struktural | `gejala_struktur` hanya bila pemicu §15.5 muncul |
| Ambil pertanyaan | satu `GET` (bukan bertahap) |
| Field | `kode` + `nilai`; kode gejala `gejala_<komponen>` |
| Penyimpanan | `laporan.jawaban_konfirmasi` JSON (audit + fitur lapis 2) |
| Kedaluwarsa | 24 jam, transisi **lazy** saat endpoint diakses |
| Jawaban | severity tertinggi menang; `g0` → `baik`; jawaban warga menang atas teks |
| `sumber_kondisi` | `ai` (AI menerjemahkan jawaban → enum), bukan `warga` |
| Verifikator | tidak dapat mengubah jawaban warga pada endpoint ini |

**Konsekuensi:** laporan lama (`status_konfirmasi IS NULL`) dianggap `dilewati` dan tidak
ditawari konfirmasi ulang; `POST` kedua → `409 CONFLICT`; kode/nilai asing → `422`.

---

### D-26: Sumber label severity — LLM 550 + verifikasi manual 50; K1 sebagai baseline

**Status:** ⏳ Kerangka + ablation K1–K4 selesai (K3 menang 74,00% test set; label LLM);
**verifikasi manual 50 ditunda ke minggu depan (≥ 28 Okt 2026)** — lihat Amandemen di bawah.

**Keputusan:**

| Aspek | Ketentuan |
|---|---|
| Label latih | 550 laporan dari LLM (satu permintaan per laporan) |
| Test set | 50 laporan acak (seed 42), **tidak** dipakai melatih |
| Verifikasi | 50 label LLM diperiksa manual Aris; `label_manual` di `test_50.csv` |
| Prompt | 4 definisi Kemendikbud + alasan + output terkunci + catat model/versi |
| Dilarang | label seed `setup_f300.py` (acak/uniform) |
| Baseline | K1 aturan kata kunci; pembanding K2 LogReg, K3 SVM, K4 IndoBERT |
| Metrik | akurasi, macro-F1, confusion matrix |
| Integrasi cron | guard `kondisi_dilaporkan IS NULL` + `sumber_kondisi != 'warga'`; set `ai` |
| Gate | `SEVERITY_ENABLED=false` sampai ablation selesai — jangan menimpa 600 baris dengan baseline mentah |

**Keterbatasan wajib dilaporkan:** 50 sampel tidak cukup untuk generalisasi; akurasi LLM pada
sampel adalah batas atas classifier, bukan akurasi populasi.

**Amandemen (21 Okt 2026 — keputusan Aris):** verifikasi manual **ditunda ke minggu depan
(≥ 28 Okt 2026)** dan wajib memenuhi 3 syarat agar angka `--labels manual` dapat dipakai:

1. **Rubrik dulu** — buat `docs/backend/RUBRIK_LABEL_MANUAL.md` (definisi `severity.py:25` +
   daftar periksa pengambil keputusan + aturan ambigu + penanda `ragu`); tanpa rubrik penilaian
   subjektif.
2. **Mode blind** — isi lewat `test_50_blind.csv` tanpa kolom `label_llm`; Aris sudah mengetahui
   skor ablation sebelumnya (risiko *anchoring*); isian awal disimpan sebagai `label_manual_v1`
   untuk mengukur anchoring.
3. **Rerun final** — `severity_ablation.py --labels manual --indobert-model app/dataset/severity/models/indobert`
   setelah `50/50`, lalu update `CHANGELOG.md` §3.32 + `ABLATION_SEVERITY_RESULTS.md`.

Dua bias (isi setelah tahu skor; tanpa rubrik) wajib ditulis jujur di bagian metodologi skripsi.

---

### D-27: Penyederhanaan Dashboard Wilayah — Penggantian Matriks Integritas Sekolah dengan Daftar Klaster Isu Terkini

**Status:** ✅ Disetujui (22 Okt 2026 — keputusan Aris)

**Konteks & Masalah:**
Halaman Dashboard Wilayah Warga (`DashboardWilayah.tsx`) sebelumnya menampilkan komponen "Matriks Integritas Sarana Sekolah" (daftar 62 sekolah) di posisi atas sebelum tabel klaster. Banyak sekolah menampilkan data nol/strip (Klaster: 0, Belum Verifikasi: 0, Skor: —, Status: Sesuai), yang tidak informatif dan membingungkan warga karena esensi utama SIMAKIS adalah penanganan isu berbasis klaster AI dan voting partisipatif warga. Tabel isu sarpras aktual justru tertimbun di bagian paling bawah.

**Keputusan:**
1. Mengambil alih frontend untuk menghapus komponen tabel **Matriks Integritas Sarana Sekolah** dari halaman `DashboardWilayah.tsx`.
2. Menjadikan tabel **Daftar Klaster Isu Terkini** sebagai tabel utama dan sentral di dashboard warga.
3. Tabel utama ini berfokus langsung pada klaster masalah sarpras yang ditemukan AI, status verifikasi dinas, tingkat urgensi / skor prioritas, dan tombol aksi partisipasi (Vote Dukungan Warga & Detail).

---

### D-28: Pembukaan Hak Vote untuk Semua Akun Warga Terdaftar (warga_umum)

**Status:** ✅ Disetujui (22 Okt 2026 — keputusan Aris)

**Konteks & Masalah:**
1. Endpoint `POST /vote` dan `GET /vote/status/{id}` sebelumnya dibatasi hanya untuk `warga_terverifikasi` dan `komite_sekolah` (`vote.py:23`).
2. Akun warga baru yang mendaftar secara default memperoleh `role = "warga_umum"` dan `status_verifikasi = "menunggu"` (`models/user.py:28`).
3. Pada panel web admin dinas, **tidak ada halaman maupun endpoint untuk memverifikasi akun warga**.
4. Akibatnya, seluruh warga yang mendaftar dan login tidak pernah bisa memberikan vote (selalu terbentur HTTP 403 Forbidden).

**Keputusan:**
1. **Memperluas otorisasi vote backend**: `require_warga` di `routers/vote.py` mencakup `warga_umum`, `warga_terverifikasi`, dan `komite_sekolah`.
2. **Mempertahankan isolasi staf dinas**: Akun aparatur dinas (`verifikator_dinas`, `kepala_dinas`, `admin`) tetap **tidak diperbolehkan vote** (403 Forbidden) agar skor prioritas murni berasal dari aspirasi warga/komite sekolah.
3. **Penyelarasan frontend**: `ROLE_BOLEH_VOTE` di `DashboardWilayah.tsx` ditambahkan `warga_umum`, sehingga tombol vote langsung aktif saat warga masuk. Pesan error 403 disesuaikan menjadi *"Vote hanya untuk akun warga dan komite sekolah."*
4. **Cakupan terbatas**: Keputusan ini difokuskan pada fitur voting agar partisipasi warga berfungsi tanpa terblokir ketiadaan modul verifikasi identitas warga di web dinas.

---

### D-29: Ekspos Publik Aduan Mandiri Tervalidasi Dinas (DBG-023)

**Status:** ✅ Disetujui (22 Okt 2026 — keputusan Aris)

**Konteks & Masalah:**
Laporan warga yang dikategorikan noise oleh AI HDBSCAN (`klaster_id IS NULL`) tetapi telah diverifikasi dan divalidasi keabsahannya oleh Kepala Dinas (`status_sanggahan = 'divalidasi'`) sebelumnya tidak pernah muncul di tab "Transparansi Publik" `/laporan/riwayat`. Hal ini dikarenakan tab tersebut hanya menampilkan data klaster dari `GET /klaster`. Akibatnya, aduan sah warga non-klaster seolah-olah hilang setelah divalidasi dinas.

**Keputusan:**
1. **Endpoint Baru `GET /laporan/publik`**:
   - Terbuka untuk umum (publik) tanpa autentikasi.
   - Mengambil laporan yang `status_sanggahan = 'divalidasi'` dan `klaster_id IS NULL`.
   - Mengikuti privasi PDP: `user_id` di-deidentifikasi menjadi string kosong agar tidak mengekspos pengenal pelapor.
2. **Pemisahan Tampilan di Frontend (`RiwayatLaporan.tsx`)**:
   - Menambahkan sub-filter switcher pada tab Transparansi Publik: `[Klaster Isu Sarpras]` vs `[Aduan Mandiri Tervalidasi]`.
   - Aduan mandiri tervalidasi ditampilkan dengan badge `✓ Terverifikasi Dinas (Aduan Mandiri)` dan detail sekolah serta sarpras terkait.

---

### D-30: Pemisahan Wewenang Review Aduan: Verifikator Lapangan vs Pengawasan Kepala Dinas (DBG-017)

**Status:** ✅ Disetujui (22 Okt 2026 — keputusan Aris)

**Konteks & Masalah:**
Pada implementasi awal F4.7 (D-21), verifikasi laporan non-klaster / noise di `/dinas/perlu-review` dibebankan kepada `kepala_dinas`. Secara tata kelola pemerintahan daerah (mengacu pada Permendagri No. 8/2023 tentang Pengelolaan Pengaduan Pelayanan Publik dan pedoman SP4N-LAPOR!), verifikasi teknis/lapangan atas berkas laporan fisik adalah kewenangan **Pejabat Pengelola Pengaduan (Verifikator Dinas)**, bukan Pejabat Pembina/Pengarah (Kepala Dinas). Membebankan verifikasi teknis ratusan aduan individu kepada satu orang Kepala Dinas menjadi hambatan (*bottleneck*) operasional. Di sisi lain, Kepala Dinas tetap membutuhkan visibilitas pengawasan terhadap seluruh aduan yang masuk.

**Keputusan:**
1. **Endpoint `GET /laporan/perlu-review` (Read)**:
   - Diperluas untuk: `admin`, `verifikator_dinas`, dan `kepala_dinas`.
   - Mengizinkan staf teknis (verifikator) memantau antrean kerja, serta mengizinkan Kepala Dinas melihat rekap aduan dalam rangka fungsi pengawasan (read-only).
2. **Endpoint `PUT /laporan/{id}/status` (Write / Eksekusi Verifikasi)**:
   - Dibatasi secara tegas untuk: `admin` dan `verifikator_dinas`.
   - Menolak akses `kepala_dinas` (HTTP 403 Forbidden) untuk aksi ubah status aduan mandiri secara teknis, mengembalikan wewenang ke staf verifikator dinas.
3. **Penyelarasan Frontend (`LaporanPerluReview.tsx`)**:
   - Pengecekan izin aksi di antarmuka diselaraskan: `bolehAksi = role === "admin" || role === "verifikator_dinas"`.
   - Untuk pengguna dengan peran `kepala_dinas`, tombol aksi "Validasi" dan "Tolak" disembunyikan/dinonaktifkan dan diganti indikator status *"Mode Pengawasan (Hanya Verifikator Dinas yang berwenang memvalidasi)"*.

---

### D-31: Klasterisasi Adaptif Laporan Sekolah — Fallback Agglomerative Cosine untuk Laporan Mikro (DBG-026)

**Status:** ✅ Disetujui (28 Okt 2026 — keputusan Aris)

**Konteks & Masalah:**
Pada F3.0f, konfigurasi klasterisasi ditetapkan menggunakan HDBSCAN (`min_cluster_size=3, min_samples=2`) hasil ablation. Namun pada implementasi backend `run_clustering_sync`, pengelompokan laporan dilakukan per-sekolah (`sekolah_npsn`). Saat sekolah memiliki sedikit laporan aduan ($n < 10$), reduksi dimensi UMAP dilewati dan HDBSCAN dijalankan langsung pada matriks TF-IDF mentah berdimensi tinggi. Karena ruang vektor TF-IDF pada kalimat pendek bersifat renggang (*sparse*), HDBSCAN menganggap seluruh data tidak memenuhi ambang kepadatan (*density*) dan menandai seluruh laporan sebagai noise (`labels = [-1]`). Akibatnya, pada pengujian E2E di mana terdapat 5 laporan kerusakan plafon/atap pada SD ALAM CITRA INSANI dan 2 laporan toilet di SD NEGERI 1 MADE, tidak ada satupun laporan yang berhasil masuk ke tabel `klaster` (semua terlempar ke noise).

**Keputusan:**
1. **Mempertahankan Prinsip 1 Klaster = 1 Sekolah**:
   - Tetap mengelompokkan laporan per `sekolah_npsn` sebelum proses inferensi AI dijalankan, guna mencegah percampuran isu sarpras antar-sekolah berbeda dan menjaga integritas audit Dapodik per sekolah.
2. **Mekanisme Klasterisasi Adaptif (`cluster_texts_adaptive`)**:
   - **Jika $n \ge 10$ per sekolah**: Jalankan pipeline standar **HDBSCAN** (`min_cluster_size=3, min_samples=2`) karena densitas data mencukupi.
   - **Jika $2 \le n < 10$ per sekolah**: Gunakan fallback **Agglomerative Clustering** berbasis *cosine distance* (`metric="cosine"`, `linkage="average"`, `distance_threshold=0.88`, `n_clusters=None`).
   - Laporan yang tergabung dalam kelompok beranggotakan $\ge 2$ laporan dibentuk menjadi klaster resmi. Laporan tunggal (*singleton*) tanpa pasangan kemiripan otomatis ditandai sebagai noise (`-1`) untuk masuk ke antrean `perlu-review`.
   - **Jika $n = 1$**: Langsung ditandai sebagai `belum_terklasifikasi` / *noise* tanpa klaster.
3. **Penyelarasan Pipeline & Logging**:
   - Memperbarui `app/ai_pipeline/clustering.py` dan `app/ai_pipeline/pipeline.py` agar mengembalikan metadata klaster yang sesuai dengan format ekspektasi router klaster.

---

### D-32: Tindak Lanjut Laporan Non-Klaster & Aduan Mandiri (DBG-027)

**Status:** ✅ Disetujui (03 Nov 2026 — keputusan Aris)

**Konteks & Masalah:**
Laporan warga yang dikategorikan noise oleh AI atau berdiri sebagai aduan tunggal (*singleton*) tetapi telah divalidasi keabsahannya oleh dinas di `/dinas/perlu-review` (`status_sanggahan = 'divalidasi'`) sebelumnya tidak dapat diperbarui status perkembangan penanganan fisiknya. Di sisi lain, sistem tindak lanjut yang ada terikat mutlak pada entitas `klaster_id`. Jika dipaksakan membuat entitas klaster semu beranggotakan 1 laporan, hal ini akan merusak integritas metodologi klasterisasi AI dan membiaskan metrik prioritas publik.

**Keputusan:**
1. **Penerapan Dual-Track Workflow (Tanpa Klaster Semu)**:
   - Laporan non-klaster/aduan mandiri tetap berada pada `klaster_id = NULL`. Sistem dilarang membuat record `Klaster` baru jika jumlah laporan tidak memenuhi syarat konsensus kelompok.
2. **Kolom Penanganan & Tabel Append-Only Khusus Laporan**:
   - Menambahkan kolom `status_penanganan` pada tabel `laporan` bertipe enum (`dalam_antrian_prioritas`, `dalam_proses`, `selesai`, `tidak_dapat_ditindaklanjuti`).
   - Membuat tabel audit append-only `laporan_status_log` untuk mencatat setiap mutasi status penanganan laporan individual beserta alasan dan identitas aktor dinas.
3. **Endpoint Khusus Tindak Lanjut Laporan Non-Klaster**:
   - `POST /laporan/{id}/tindak-lanjut`: Dibatasi untuk `verifikator_dinas` dan `kepala_dinas`.
   - `GET /laporan/{id}/riwayat-tindak-lanjut`: Terbuka untuk jajaran dinas dalam memantau jejak audit penanganan.
   - Guard validasi: Jika laporan sudah terasosiasi dengan `klaster_id`, pembaruan wajib dialihkan ke router klaster guna mencegah tumpang tindih status.

---

### D-33: Incremental Attach Laporan Susulan ke Klaster Aktif

**Status:** ✅ Disetujui (06 Des 2026)

**Konteks & Masalah:**
Pipeline AI hanya menyeleksi laporan berstatus `hasil_klasterisasi = 'belum_diproses'`. Jika pada batch hari ke-1 sudah terbentuk klaster aktif (misalnya 2 laporan atap bocor di Sekolah A), lalu di hari ke-2 masuk 1 laporan susulan dengan topik dan sekolah yang sama, laporan susulan tersebut sebelumnya berdiri sendiri (`n = 1`) sehingga selalu berakhir menjadi `noise` di `/dinas/perlu-review` alih-alih bergabung ke klaster yang sudah ada.

**Keputusan:**
1. **Tahap Incremental Attach Sebelum Batch Clustering:**
   - Setiap laporan baru (`belum_diproses`) dicocokkan terlebih dahulu terhadap klaster terbuka pada `sekolah_npsn` yang sama (`status_verifikasi != 'tidak_terverifikasi'` dan `status_penanganan` belum `selesai` / `tidak_dapat_ditindaklanjuti`).
   - Kemiripan dihitung dengan *average cosine distance* TF-IDF terhadap anggota klaster aktif menggunakan ambang batas yang sama dengan D-31 (`distance_threshold = 0.88`).
2. **Pembaruan Skor & Integritas Klaster:**
   - Laporan yang cocok langsung diikat ke `klaster_id` lama (`hasil_klasterisasi = 'terklaster'`), menambah bobot `jumlah_vote_terhitung`, serta memicu hitung ulang `skor_keparahan` dan `skor_prioritas` (D-07).
   - Laporan yang tidak cocok lanjut ke tahap klasterisasi batch normal (`cluster_texts_adaptive`).
   - Mode `force_reprocess=true` tetap menonaktifkan *incremental attach* dan melakukan klasterisasi ulang penuh.




