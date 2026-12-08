# SIMAKIS Warga Design System v2.1 (Warga Color + Admin Bento Geometry)

> **Single Source of Truth** antarmuka publik warga SIMAKIS (`Dashboard Wilayah`, `Klaster Isu`, `Direktori Sekolah`, `Riwayat Laporan`).  
> **Prinsip Hybrid:** Warna mempertahankan palet terang **FE Web SIMAKIS Warga** (`#F8FAFC` / `#FFFFFF` / `#0B3052` / `#2563EB` / `#EFF6FF`), sedangkan **geometri kartu, tabel Bento row-card, pill status, dan kapsul filter** disamakan dengan **Dashboard Admin Bento**.  
> Token mesin: [`warga-tokens.json`](./warga-tokens.json) · Kanvas FigCraft: `DS-WARGA-01` s/d `DS-WARGA-03` & `W01` s/d `W04`.

---

## 1. Pemisahan Domain Konten (Warga vs Admin)

Agar tidak terjadi pencampuran konteks antara panel internal Dinas dan portal publik Warga:

| Aspek | Portal Publik Warga (`/laporan/wilayah`, `/klaster`, `/sekolah`, `/laporan/riwayat`) | Panel Dinas / Admin (`/dinas/*`) |
| :--- | :--- | :--- |
| **Navigasi** | Top Navbar Publik (`Home`, `Dashboard Wilayah`, `Klaster Isu`, `Direktori Sekolah`, `Riwayat Laporan`, `+ Buat Laporan`) | Sidebar Kiri Mengambang 262px + Topbar Admin |
| **Bahasa & Aksi** | Partisipasi warga: *Vote 1 NIK 1 Suara*, *Tinjau Klaster*, *Cek Baseline Dapodik*, *Buat Aduan Baru* | Operasional Dinas: *Sahkan/Tolak Klaster*, *Update Progres SPK/BAST*, *Ingest CSV*, *Pipeline AI & Audit PDP* |
| **Warna Canvas & KPI** | Canvas `#F8FAFC`, seluruh **4 KPI Card putih bersih** dengan aksen `#0B3052` + `#EFF6FF` / `#2563EB` (tanpa kartu Hero gelap di strip KPI agar tetap terasa terbuka & publik) | Canvas `#DCE5F0` (Light) / `#0B0C0E` (Dark) dengan Hero Navy KPI Card (`#0B3052` / `#102A4C`) |
| **Geometri Bento** | `rounded-[20px]` card, `1px` border `#E2E8F0`, **Bento Row Table** (`THead` kapsul `#F1F5F9` + baris card terpisah `rounded-[12px]`), kapsul filter `rounded-full` | Sama persis (`BentoPrimitives`) |

---

## 2. Arsitektur Token 3-Tier (`Primitives → Semantic Warga → Component`)

### Semantic Tokens — Warna FE Web SIMAKIS Warga

| Token | Resolved Value | Primitive Ref | Intent / Use On | Do Not Use On | Used By |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `warga.bg.canvas` | `#F8FAFC` | `slate.50` | Latar belakang utama seluruh halaman warga | Latar teks `slate.400` | `DashboardWilayah`, `DaftarKlaster`, `Direktori`, `RiwayatLaporan` |
| `warga.bg.surface` | `#FFFFFF` | `slate.0` | Permukaan `BentoCard`, `KpiCard`, `TableRow`, `Navbar` | — | Semua komponen kartu & baris tabel |
| `warga.bg.surfaceSubtle` | `#F1F5F9` | `slate.100` | Header tabel Bento (`THead`), latar segmented tab | Kartu KPI utama | `BentoTable.Header`, `SegmentedTabs` |
| `warga.bg.tintBlue` | `#EFF6FF` | `blue.50` | Latar kotak ikon KPI, `StatStrip` sekolah, track progress bar | Teks putih | `KpiCard.IconBox`, `SchoolCard.StatStrip` |
| `warga.text.brand` | `#0B3052` | `navy.800` | Heading utama halaman, angka besar KPI, link aksi primer | Latar gelap | `PageHeader`, `KpiCard.Value`, `Button.Primary` |
| `warga.text.primary` | `#0F172A` | `slate.900` | Judul isu, nama sekolah, nilai sel tabel utama | — | `TableRow`, `CardTitle` |
| `warga.text.secondary` | `#475569` | `slate.600` | Subjudul halaman, deskripsi isi, label nav tidak aktif | — | `PageHeader.Subtitle`, `NavLink` |
| `warga.text.muted` | `#64748B` | `slate.500` | Caption di atas `#FFFFFF` (4.76:1) & label kolom header | Latar berwarna gelap | `TableHeader`, `KpiCard.Label` |
| `warga.text.accent` | `#2563EB` | `blue.600` | Eyebrow section (`Portal Resmi Audit Partisipatif`), ikon KPI, progress fill | Teks body panjang <12px di atas `#EFF6FF` | `PageHeader.Eyebrow`, `KpiCard.Icon`, `ProgressBar` |
| `warga.border.card` | `#E2E8F0` | `slate.200` | Garis tepi kartu Bento (`rounded-[20px]`) dan row card (`rounded-[12px]`) | Jangan dipakai untuk border `<input>` interaktif | `BentoCard`, `BentoTable.Row` |
| `warga.action.primary` | `#0B3052` | `navy.800` | Tombol `+ Buat Aduan Baru`, `Vote`, pill filter aktif, navbar active | — | `Button`, `FilterPill.Active` |

### Status Semantik (Sesuai `DashboardWilayah.tsx` & `Direktori.tsx`)

| Status | Background | Text | Border | Contoh Pemakaian |
| :--- | :--- | :--- | :--- | :--- |
| **Terverifikasi / Data Sesuai / Selesai** | `#ECFDF5` (`emerald.50`) | `#065F46` (`emerald.800`) | `#A7F3D0` (`emerald.200`) | `StatusPill` Terverifikasi, Data Sesuai |
| **Menunggu / Sedang / Selisih Minor** | `#FFFBEB` (`amber.50`) | `#92400E` (`amber.800`) | `#FDE68A` (`amber.200`) | `StatusPill` Menunggu Verifikasi, Urgensi Sedang |
| **Kritis / Selisih Kritis / Ditolak** | `#FFF1F2` (`rose.50`) | `#9F1239` (`rose.800`) | `#FECDD3` (`rose.200`) | `StatusPill` Kritis (≥70), Selisih Kritis |
| **Kategori / Info** | `#EFF6FF` (`blue.50`) | `#1E40AF` (`blue.800`) | `#BFDBFE` (`blue.200`) | Badge Kategori (`ruang_belajar`, `sanitasi`), Jenjang (`SD`/`SMP`/`SMA`) |

---

## 3. Audit Kontras & Aksesibilitas (WCAG 2.2 AA)

| Pasangan Warna | Rasio | Ambang AA | Status | Catatan |
| :--- | :---: | :---: | :---: | :--- |
| `#0B3052` / `#FFFFFF` | **13.47:1** | ≥ 4.5:1 | **PASS** | Angka KPI, judul, tombol primer (`#FFFFFF` di atas `#0B3052`) |
| `#0F172A` / `#FFFFFF` | **17.85:1** | ≥ 4.5:1 | **PASS** | Teks tabel & judul kartu |
| `#475569` / `#F8FAFC` | **7.25:1** | ≥ 4.5:1 | **PASS** | Subjudul di atas canvas `#F8FAFC` |
| `#64748B` / `#FFFFFF` | **4.76:1** | ≥ 4.5:1 | **PASS** | Gunakan `#64748B` (hindari `#94A3B8` untuk teks informatif) |
| `#1E40AF` / `#EFF6FF` | **7.74:1** | ≥ 4.5:1 | **PASS** | Pill kategori & badge info |
| `#9F1239` / `#FFF1F2` | **7.32:1** | ≥ 4.5:1 | **PASS** | Pill Kritis / Selisih Kritis |
| `#92400E` / `#FFFBEB` | **6.82:1** | ≥ 4.5:1 | **PASS** | Pill Menunggu / Sedang |
| `#065F46` / `#ECFDF5` | **7.28:1** | ≥ 4.5:1 | **PASS** | Pill Terverifikasi / Data Sesuai |
| Fokus Keyboard (`#2563EB`) & Nav DOM | — | ≥ 3.0:1 | **WARN** | Verifikasi ring `:focus-visible` dan urutan tab saat implementasi DOM |

---

## 4. Kontrak Bentuk Bento (Penyeragaman dengan Dashboard Admin)

1. **`WargaBentoCard`:** `rounded-[20px]`, `bg-white`, `border border-[#E2E8F0]`, `padding: 20px`, `gap: 14px`, tanpa *heavy shadow* dan tanpa strip utilitas berulang di atas halaman.
2. **`WargaBentoKpiCard`:** `rounded-[20px]`, `bg-white`, `border border-[#E2E8F0]`, baris atas = `IconBox (36×36, rounded-[12px], bg-[#EFF6FF], icon #2563EB)` + `StatusPill` opsional; tengah = label `12px Medium`; bawah = angka `26px–28px Bold #0B3052` + sub-label ringkas (tanpa dekorasi `MiniMetricBars`).
3. **`WargaBentoTable`:**
   - **Header (`THead`):** Satu baris kapsul `bg-[#F1F5F9] rounded-[12px] px-3.5 py-2.5 text-[11px] font-bold uppercase text-[#475569]`.
   - **Rows (`TRow`):** Setiap baris adalah kartu terpisah (`bg-white border border-[#E2E8F0] rounded-[12px] px-3.5 py-3`), jarak antar baris `6px`, kolom sel sejajar vertikal penuh.
4. **`SegmentedTabs` & `FilterChips`:** Kapsul `rounded-full` dengan `bg-[#F1F5F9] border-[#E2E8F0] p-1`; item aktif `bg-[#0B3052] text-white`.
5. **`Button` & Target Sentuh:** Tinggi minimum `36px–38px` (`44px` di mobile), radius `12px` (`9999px` untuk pill vote/chip).

---

## 5. Kontrak Ikonografi (Iconify / Lucide)

- Sumber tunggal: koleksi **Lucide** (`lucide:<name>`), `strokeWidth: 2px`, `strokeLinecap="round"`, `strokeLinejoin="round"`.
- Ukuran standar: `14px` (tombol/badge), `16px–18px` (KPI `IconBox`, judul kartu), `24px` (peta/empty state).
- Dekorasi di samping teks menggunakan `aria-hidden="true"`; tombol ikon-saja wajib `aria-label`.
