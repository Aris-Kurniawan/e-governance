---
name: style-video
description: >-
  Panduan gaya edit dan motion graphics ("Style Video") hasil analisis frame-by-frame
  dan transkrip 4 video referensi (Dexatel, DARSInNAV, 13 Best SaaS Explainer 2026,
  dan Tech Blueprint Explainer). Gunakan skill ini setiap kali pengguna menyebut
  "Style Video" atau meminta merancang naskah, storyboard, komposisi desain, timing
  animasi, atau kode video (misalnya di Remotion) yang mengikuti gaya ini dan
  disesuaikan dengan isi video yang ingin dibuat.
---

# Style Video — Sistem Motion Graphics Tersinkron Naskah

Skill ini merangkum pola edit, arsitektur visual, dan fisika gerak yang diekstrak dari empat referensi di `my-video/Refrensi/` (lihat rincian transkrip kata demi kata dan breakdown frame-by-frame di [transcript-and-frame-analysis.md](./references/transcript-and-frame-analysis.md)).

Prinsip inti **Style Video**: **UI, diagram sistem, dan tipografi kontras bertindak sebagai aktor utama di atas kanvas bersih**, digerakkan langsung oleh ketukan naskah (*script-triggered motion*) dengan masuk yang cepat-mantap (*snappy deceleration*) lalu menjaga keterbacaan — baik lewat **diam stabil (*static hold*)** pada Mode B/D maupun **meluncur *slow-motion* halus (*slow-mo drift*)** pada Mode E (*Beliv8*).

---

## Pilih Mode Sesuai Isi Video Pengguna

Sebelum menulis storyboard atau kode scene, petakan topik video pengguna ke salah satu dari 4 mode (atau kombinasikan Mode A sebagai *hook* pembuka 5–10 detik ke Mode B/C/D):

| Mode | Rujukan Utama | Cocok Untuk Isi Video | FPS | Kanvas & Nuansa Utama |
| :--- | :--- | :--- | :--- | :--- |
| **A. Kinetic Hook** | *Dexatel* | Iklan pendek, pembuka masalah 10–25 detik, *value proposition* cepat tanpa voiceover panjang | `25` | Kontras ekstrem: Brand Solid (`#0052FF`) ↔ Obsidian (`#0A0F1D`) ↔ Off-White (`#F8FAFC`) |
| **B. Clean App Explainer** | *DARSInNAV* | Aplikasi publik/layanan, demo langkah demi langkah (1–2–3), alur sistem & hasil uji kuantitatif | `30` | Off-white klinis (`#F8FAFC`), 1 warna aksen institusional, top bar + bottom progress bar |
| **C. Interactive SaaS UI** | *Burnwe SaaS (#1–#13)* | Demo produk web/dashboard modern, workflow multi-fitur, interaksi AI & analitik | `25–30` | Bento/App window miring 3D ringan, *depth-of-field blur*, kursor berlabel, dark/light modular |
| **D. Blueprint Mechanism** | *Thermal Throttling* | Edukasi teknis, cara kerja mesin/algoritma/arsitektur di balik layar (*deep dive*) | `24–30` | Kertas grid teknik (`#F7F6F2` + marka `+`), line-art/exploded view, 1 aksen oranye (`#E85D2A`) |
| **E. Atmospheric Glass & Signal-Flow** | *Beliv8 / CJM* | Explainer platform AI/data/optimasi, narasi *masalah → shockwave solusi → track-score-act*, pitch produk premium | `30` | Dual-atmosphere: Deep Void Navy (`#030816`) + radial cobalt spotlight ↔ Horizon gradien putih-biru (`#FFFFFF → #2563EB`), kartu *glassmorphic* + *rim-light* |

---

## 1. Penempatan Animasi Terhadap Naskah (*Script-to-Motion*)

Animasi **dilarang bergerak tanpa pemicu kata atau ketukan**. Terapkan 4 aturan sinkronisasi berikut:

1. **1 Klausa Penting = 1 Aksi Visual:**
   - Masalah beruntun (*"gedung besar, lorong sesak, bingung tanya siapa"*) → kartu masalah muncul **satu per satu** tepat pada awal tiap klausa (`0.8s–1.2s` jeda antar kartu).
   - Alur proses (*"ucapan → jadi teks → cari data → susun jawaban"*) → blok sudah tampil, **highlight aktif bergeser** dari kiri ke kanan mengikuti kata kerja yang sedang diucapkan.
   - Angka/dampak (*"91,9%", "10 dari 10", "87%"*) → pemicu **count-up angka** tepat saat angka diucapkan, diakhiri stempel/badge validasi (`TERUJI`, `QUALIFIED`) pada jeda napas setelahnya.
2. **Lead-In Window (`-3f` s/d `+4f`):**
   - Elemen visual masuk maksimal `100–160 ms` **sebelum atau bersamaan** kata pemicunya mulai terucap, supaya gerak selesai saat telinga menangkap maksudnya.
3. **Hold-to-Read Window (`≥ 1.2s – 3.0s`) — Static Hold vs Slow-Mo Drift:**
   - **Mode B / D (Edukatif & Demo UI):** Setelah komponen UI/diagram masuk atau kursor mengklik, layar **berhenti bergerak (static hold)** selama narasi menjelaskan detailnya agar mata penonton fokus membaca rekaman/diagram teknis.
   - **Mode E (*Beliv8 / CJM* — Cinematic Speed-Ramp):** Tidak boleh berhenti kaku (`velocity = 0`). Gunakan kurva **Fast Whip-In (`5–10f`) → Slow-Mo Drift (`1.5–3.0s`)**: setelah mengerem, kamera dan elemen *hero* tetap meluncur halus (`scale ±2–4%`, *pan/dolly* lembut, `rotateX/Y ±1–3°`) sehingga kanvas terasa hidup dan bernapas sepanjang durasi baca.
4. **Penempatan Subtitle / Caption:**
   - **Mode B / D (Edukatif & Institusional):** Gunakan bar subtitle tetap di **kiri bawah** dengan garis aksen vertikal (`|`) atau strip bawah tipis yang tidak menutupi UI tengah.
   - **Mode A / C (Promo & SaaS Cepat):** Teks layar singkat (`2–5 kata` per beat) menjadi headline utama di tengah/sisi kosong — tidak perlu subtitle duplikat di bawah jika teks sudah besar.

---

## 2. Arsitektur Desain & Elemen Penyusun

### A. Tata Letak Kanvas (Staging & Hierarchy)
- **Split Asimetris (40/60 atau 35/65):** Kiri berisi nomor langkah (`1`, `2`, `3`) + judul pendek (`2–4 kata`) + 1 kalimat penjelas; kanan berisi mockup HP/browser atau diagram. Atau sebaliknya saat demo aplikasi.
- **Persistent HUD Shell (untuk Mode B & D):**
  - *Top Header* tipis (logo kiri, label konteks/mitra kanan).
  - *Bottom Progress Bar* tipis (`3–4px`) berjalan linear dari awal hingga akhir video agar penonton tahu posisi alur cerita.
- **Ruang Napas (*Whitespace*) Minimum 30–40%:** Hindari menjejalkan 4 kartu sekaligus sejak frame 0; biarkan kanvas terasa lega agar elemen yang baru masuk langsung menjadi *focal point*.

### B. Sistem Tipografi Kontras
- **Pairing Bobot dalam 1 Kalimat (pola *Dexatel / Ramp*):** Kata pengantar memakai bobot `Light/Regular` (`300–400`), kata kunci memakai `Bold` (`700`) atau warna aksen tunggal (contoh: `Bots are` [Light] `getting smarter` [Bold], atau `KENAPA PONSEL` [Charcoal] `BISA JADI HANGAT?` [Aksen]).
- **Kepadatan Teks per Layar:**
  - Headline beat: **maksimal 6 kata**.
  - Sub-label pin/callout: **2–4 kata** kapital atau mono (`BATERAI 4575 mAh`, `PAPAN LOGIKA`, `Pandu AR`).

### C. Pustaka Elemen Visual Wajib
1. **UI Mockup Frame (2D bersih atau 3D miring halus):** Browser/HP/Kartu bento tanpa bezel berat; boleh diberi kemiringan 3D halus (`rotateY` / `perspective`) plus blur latar (`depth-of-field`) untuk kartu non-fokus (Mode C).
2. **Kursor Interaktif Berlabel:** Panah kursor dengan pill nama peran di sebelahnya (`Warga`, `Verifikator`, `Sistem AI`) untuk menunjukkan aksi nyata (klik dropdown, geser toggle, centang batch).
3. **Diagram Blok 4–5 Node:** Kotak horizontal terhubung garis tipis + panah kecil; node aktif disorot warna solid/gelap sementara node pasif berlatar netral.
4. **Callout Pin dengan *Leader Line*:** Titik aksen kecil + garis siku tipis menuju label komponen (Mode D), atau lingkaran highlight merah untuk menunjuk kerumunan/titik masalah pada ilustrasi (Mode B).
5. **KPI Metric Grid + Stempel:** Kartu metrik angka besar (`tabular-nums`) dengan label satuan di bawahnya + stempel miring berbingkai (`TERUJI` / `TERVERIFIKASI`) sebagai penutup pembuktian.
6. **Pustaka Khas Mode E (*Beliv8 / CJM*):**
   - **5-to-1 Bezier Signal Funnel:** Deretan kartu input kiri terhubung kurva cahaya halus menyatu ke 1 kartu agregasi data di kanan.
   - **3D Depth Score Wall:** Dinding kartu skor kaca bertumpuk di *z-space* (`blur` latar, 1 kartu hero fokus di depan dengan *count-up* real-time & pill status).
   - **Laser Row-Scan Transform:** Garis cahaya menyapu baris tabel 2.5D sehingga status berubah secara visual (`Cold → Hot` / `Menunggu → Terverifikasi`).
   - **Shockwave Problem-to-Solution Flip:** Cincin gelombang biru menyapu elemen masalah merah dan mengubahnya serentak menjadi sistem biru yang menyatu.
   - **3-Beat 3D Coin Flip & 3-Node Orbit Ring:** Koin/ikon 3D berputar cepat untuk 3 manfaat utama (`1.0–1.2s`/beat) + 3 bola konsep mengorbit logo di penutup.

---

## 3. Logika Animasi, Durasi Frame-Exact, & Rasa Gerak

Semua angka di bawah diukur langsung dari video referensi (konversi proporsional bila proyek memakai 30 fps):

### Tabel Durasi Standar

| Jenis Gerak | Durasi Nyata | Di 24–25 fps | Di 30 fps | Penggunaan |
| :--- | :--- | :--- | :--- | :--- |
| **Word / Skew Snap** | `160–240 ms` | `4–6 frame` | `5–7 frame` | Kata kunci masuk, *italic-skew* ke tegak (*Dexatel*, *Ramp*) |
| **Toast / Pill Stagger** | `200–350 ms` | `5–9 frame` | `6–10 frame` | Jarak muncul antar kartu notifikasi / pill fitur |
| **Card Enter (Fade + Slide/Scale)** | `300–400 ms` | `8–10 frame` | `9–12 frame` | Kartu masalah, mockup HP, badge `1/2/3`, popup modal |
| **Scene Transition (Cross-fade / Morph)** | `200–500 ms` | `5–12 frame` | `6–15 frame` | Radius morph, *glow bloom*, *3D carousel flip*, *iris wipe* |
| **Exploded View / Diagram Unfold** | `500–700 ms` | `12–17 frame` | `15–21 frame` | Pemisahan layer komponen, gambar garis jalur |
| **Rhythmic Beat Swap** | `900–1100 ms` | `22–25 frame` | `27–33 frame` | Pergantian kata berirama (*"Fake users? → accounts? → everything"*) |
| **KPI Count-Up** | `1200–1800 ms` | `30–45 frame` | `36–54 frame` | Angka metrik naik menuju nilai akhir |
| **Blur-to-Sharp Text & Laser Row-Scan** | `400–500 ms` | `10–12 frame` | `12–15 frame` | Teks bridge meluncur tajam (*Mode E*), sapuan laser pengubah status baris tabel |
| **Shockwave Color Flip** | `330–400 ms` | `8–10 frame` | `10–12 frame` | Gelombang cincin solusi mengubah tema masalah merah menjadi sistem biru (*Mode E*) |

### Fisika Gerak (*Easing, Speed-Ramp & Camera Rig*)
- **Kesan Utama:** *Tactile, presisi, modern, tidak lembek.* Masuk cepat di awal lalu mengerem halus hingga berhenti sempurna (*snappy ease-out*) untuk Mode B/D, atau melambat ke **ekor *slow-mo drift*** untuk Mode E — bukan gerak linear dan bukan memantul kartun yang berlebihan.
- **Kurva CSS / Bezier:** `cubic-bezier(0.16, 1, 0.3, 1)` (atau `[0.22, 1, 0.36, 1]`).
- **Aturan Kamera & Fokus Khusus Mode E (*Beliv8 / CJM*):**
  - **Sesuaikan Kamera dengan Aset (Asset-Matched Motion):** Efek kamera 3D (`perspective`, `rotateX/rotateY`, *dolly whip-zoom* agresif) **hanya boleh dipakai jika asetnya memang aset 3D/2.5D khusus dengan teks ultra-singkat**. Jika komposisi memakai **kartu informasi 2D, diagram arsitektur, atau teks penjelasan**, jaga panggung tetap **2D bersih tanpa *tilt* 3D berlebihan** agar tidak terasa *lebay* atau mengganggu keterbacaan.
  - **Smooth Focus Interpolation:** Pergantian fokus aktif (`scale`, *glow*, *opacity* elemen non-fokus) **wajib** diinterpolasi halus (`8–12 frame` spring/bezier) — **dilarang** loncat boolean instan `1 frame`.
- **Remotion `spring()` Defaults:**
  - Kartu / Modal / Diagram (`snappy settle`): `{ damping: 22, stiffness: 180, mass: 0.9 }` atau `{ damping: 200 }` dengan durasi `10–15f` untuk gerak tanpa overshoot sama sekali.
  - Micro-pop / Badge / Stempel (`slight crisp snap`): `{ damping: 16, stiffness: 260, mass: 0.7 }` (overshoot < 4%).
  - **Hindari:** Animasi *bounce* tinggi (`damping < 12`), rotasi liar, atau semua elemen bergerak bersamaan tanpa jeda *stagger*.

---

## 4. Workflow Saat Menyesuaikan Style Video ke Isi Video Baru

Setiap kali pengguna meminta membuat video (atau storyboard/Remotion composition) dengan **Style Video** berdasarkan topik/naskah baru:

1. **Klasifikasi Isi & Pilih Mode:**
   - Identifikasi tujuan konten (Hook promo → **Mode A**; Demo sistem/aplikasi/layanan publik → **Mode B**; Dashboard SaaS/interaksi UI → **Mode C**; Penjelasan mekanisme/algoritma teknis → **Mode D**; atau Hybrid A → B/C/D).
   - Sesuaikan palet warna **100% mengikuti identitas produk/topik pengguna** (misalnya untuk proyek SIMAKIS, gunakan token warna & tema di `my-video/src/theme.ts` bukan menyalin warna hijau DARSInNAV atau oranye Foyr secara mentah).
2. **Pecah Naskah menjadi *Beat Sheet* Tersinkron:**
   - Bagi naskah per klausa (`2–6 detik` per beat).
   - Untuk setiap beat, tentukan **Kata Pemicu**, **Elemen Visual** (Kartu / Mockup + Kursor / Diagram Blok / Exploded View / KPI Grid), **Arah Staging**, dan **Durasi Masuk + Hold** sesuai tabel durasi di §3.
3. **Terapkan Blueprint Teknis (Jika Menggunakan Remotion di `my-video/`):**
   - Gunakan `Series` / `Sequence` berdasarkan hitungan frame `Math.round(seconds * fps)` yang terikat ke beat naskah.
   - Bangun komponen reusable sesuai mode terpilih (`KineticWordReveal`, `LabeledCursor`, `PipelineBlockDiagram`, `AnnotatedCalloutPin`, `KpiCountUpCard`, `PersistentProgressHud`).
   - Selalu jaga *safe hold* di setiap beat agar teks & UI terbaca nyaman.
4. **Verifikasi Visual & Keselarasan Naskah:**
   - Pastikan tidak ada elemen yang bergerak tanpa alasan naratif, tidak ada kontras warna/ikon yang tenggelam, dan durasi total selaras dengan tempo baca voiceover (~130–150 kata/menit untuk Bahasa Indonesia edukatif).

---

## 5. Melatih / Menambah Referensi Video Baru ke Skill Ini

Skill ini dapat diperluas atau dikalibrasi ulang kapan saja menggunakan video referensi baru:
1. **Taruh atau lampirkan video** di `my-video/Refrensi/` (atau langsung lampirkan di chat bersama `/style-video`).
2. **Ekstrak *contact sheet* frame (`4–6 fps`) + transkrip/audio**, lalu analisis 3 hal: *Script-to-Motion*, *Desain & Elemen*, dan *Fisika Kamera / Speed-Ramp*.
3. **Simpan hasilnya:** Tambahkan rincian frame-by-frame ke [transcript-and-frame-analysis.md](./references/transcript-and-frame-analysis.md), lalu perbarui mode yang ada atau daftarkan sebagai **Mode baru** (misalnya Mode F) di tabel atas.
