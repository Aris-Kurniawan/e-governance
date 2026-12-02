# SIMAKIS Design System v2.0 (Standar Industri)

> **Single Source of Truth** arsitektur visual, token 3-tier (W3C DTCG 2025.10), matriks state komponen, kontrak ikonografi (Iconify/Lucide), dan audit aksesibilitas **WCAG 2.2 AA** untuk SIMAKIS.  
> Token mesin: [`tokens.json`](./tokens.json) · Kanvas FigCraft: `DS-01` s/d `DS-05`

---

## 1. Arsitektur Token 3-Tier (`Primitives → Semantic → Component`)

1. **Tier 1 — Primitives (`primitive.*`):** Nilai mentah (hex, px, font). **Dilarang dipakai langsung di komponen.**
2. **Tier 2 — Semantic (`semantic.light.*` / `semantic.dark.*`):** Kontrak maksud penggunaan (*intent*) dan mendukung pergantian tema Light/Dark.
3. **Tier 3 — Component (`component.*`):** Pemetaan spesifik per komponen (`button`, `card`, `sidebar`, `input`, `badge`).

### Referensi Token Semantik Utama (Light Mode)

| Token | Resolved Value | Tier Reference | Intent / Use On | Do Not Use On | Used By |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `bg.canvas` | `#F4F7FB` | `slate.75` | Latar belakang utama halaman | Latar teks muted `#64748B` (rasio 4.43:1 < 4.5:1) | `DinasLayout`, `AdminLayout` |
| `bg.surface` | `#FFFFFF` | `slate.0` | Kartu, tabel, sidebar, modal | — | `KpiCard`, `TableCard`, `Sidebar` |
| `bg.darkCard` | `#0B1726` | `navy.950` | Kartu status AI sidebar & tooltip chart | Halaman form umum (hindari lompatan tema) | `SidebarAICard`, `ChartTooltip` |
| `text.primary` | `#0F172A` | `slate.900` | Judul halaman, angka KPI, sel utama | Latar gelap | Semua halaman |
| `text.secondary` | `#475569` | `slate.600` | Deskripsi, subtitle di atas `#F4F7FB` & `#FFFFFF` | — | `PageHeader`, `TableRow` |
| `text.muted` | `#64748B` | `slate.500` | Caption/hint **hanya di atas `#FFFFFF`** (4.76:1) | Di atas `#F4F7FB` atau `#EBF3FC` | `KpiCard.hint`, `TableHeader` |
| `action.primary` | `#0B3052` | `navy.800` | Tombol utama, pill sidebar aktif, Hero KPI | Teks di atas gelap | `Button`, `Sidebar`, `HeroKPI` |
| `action.accent` | `#1D4ED8` | `blue.700` | Tombol aksi di atas `bg.darkCard` (`#0B1726`) | Latar `#0B3052` (terlalu mirip) | `RunAIBtn` |
| `focus.ring` | `#2563EB` | `blue.600` | Outline `:focus-visible` 2px offset 2px (5.17:1) | Border statis dekoratif | Semua elemen interaktif |
| `border.default` | `#E2E8F0` | `slate.200` | Garis pemisah kartu/sidebar dekoratif (1.48:1) | **Jangan dipakai untuk border input!** | `Card`, `Sidebar` |
| `border.input` | `#64748B` | `slate.500` | Border input, select, checkbox (4.76:1 ≥ 3:1) | Garis tabel biasa | `Input`, `Select`, `Checkbox` |

> **Perbaikan Dualisme Brand:** Mengonsolidasikan `--primary` lama (`#123A63`) dan hardcode (`#0B3052`) menjadi satu sumber kebenaran: **`#0B3052`**.

---

## 2. Audit Kontras & Aksesibilitas (WCAG 2.2 AA)

Semua rasio di bawah ini **dihitung secara matematis** dari rumus luminansi relatif WCAG 2.2:

| Pasangan Foreground / Background | Rasio | Ambang AA | Status | Catatan |
| :--- | :---: | :---: | :---: | :--- |
| `text.primary (#0F172A)` / `bg.surface (#FFFFFF)` | **17.85:1** | ≥ 4.5:1 | **PASS** | Lolos AAA |
| `text.secondary (#475569)` / `bg.surface (#FFFFFF)` | **7.58:1** | ≥ 4.5:1 | **PASS** | Aman di `#FFFFFF` dan `#F4F7FB` (7.06:1) |
| `text.muted (#64748B)` / `bg.surface (#FFFFFF)` | **4.76:1** | ≥ 4.5:1 | **PASS** | Menggantikan `slate-400` lama (`2.56:1` FAIL) |
| `text.muted (#64748B)` / `bg.canvas (#F4F7FB)` | **4.43:1** | ≥ 4.5:1 | **WARN** | Gunakan `text.secondary (#475569)` untuk teks di atas `#F4F7FB` |
| `text.onPrimary (#FFFFFF)` / `action.primary (#0B3052)` | **13.47:1** | ≥ 4.5:1 | **PASS** | Lolos AAA |
| `status.success.text (#047857)` / `status.success.bg (#ECFDF5)` | **5.21:1** | ≥ 4.5:1 | **PASS** | Badge Terverifikasi / Selesai |
| `status.warning.text (#B45309)` / `status.warning.bg (#FFFBEB)` | **4.84:1** | ≥ 4.5:1 | **PASS** | Badge Menunggu / Sedang |
| `status.danger.text (#BE123C)` / `status.danger.bg (#FFF1F2)` | **5.72:1** | ≥ 4.5:1 | **PASS** | Badge Kritis / Ditolak |
| `border.input (#64748B)` / `bg.surface (#FFFFFF)` | **4.76:1** | ≥ 3.0:1 | **PASS** | Memenuhi SC 1.4.11 Non-Text Contrast |
| `focus.ring (#2563EB)` / `bg.surface (#FFFFFF)` | **5.17:1** | ≥ 3.0:1 | **PASS** | Memenuhi SC 2.4.7 & 2.4.11 Focus Appearance |
| Keyboard Nav, Focus Trap Modal, Screen Reader | — | — | **WARN** | Wajib diuji live di DOM/Playwright saat implementasi kode |

---

## 3. Matriks State Komponen (State Matrix)

Setiap komponen interaktif wajib mendukung **6 state eksplisit**:

1. **Button (`Primary / Secondary / Danger`):**
   - `Default` → `Hover` (`#0B1E33` / `#F8FAFC`) → `Focus-Visible` (`2px solid #2563EB`, `offset 2px`) → `Active` (`scale(0.98)`) → `Disabled` (`opacity 0.5`, `cursor: not-allowed`) → `Loading` (`spinner` + `aria-busy="true"`).
   - Minimal tinggi target sentuh: **40px** (desktop) / **44px** (mobile — SC 2.5.8).
2. **Input / Select:**
   - Border default `border.input (#64748B)`, focus `#2563EB` + ring `3px rgba(37,99,235,0.2)`, error `#BE123C` + pesan error teks (tidak mengandalkan warna saja).
3. **Status Badge (SC 1.4.1 Use of Color):**
   - Wajib memiliki **teks label eksplisit** + latar/border semantik (bukan titik warna saja).

---

## 4. Sistem Ikonografi (`Iconify / Lucide`)

- **Sumber Tunggal:** Seluruh ikon UI diambil dari koleksi **Lucide** (`lucide:<name>`) via `@iconify/react` / `lucide-react` / `https://api.iconify.design/lucide.json`.
- **Kontrak Stroke:** `strokeWidth: 2px` (`1.8px` pada `14–16px`), `strokeLinecap="round"`, `strokeLinejoin="round"`.
- **Skala Ukuran:** `14px` (inline badge/button), `16px` (sidebar nav/table), `20px` (KPI header), `24px` (empty state/banner).
- **Aturan Aksesibilitas:**
  - Ikon dekoratif di samping teks label **wajib** memakai `aria-hidden="true"`.
  - Tombol ikon-saja (Search, Bell, Close, Logout) **wajib** memiliki `aria-label` deskriptif dan ukuran minimal `38×38px` (`44×44px` di mobile).
