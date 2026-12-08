import { useState, useRef, useEffect, useMemo } from "react"
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom"
import { useAuth } from "@/context/AuthContext"
import {
  ClipboardList,
  ShieldCheck,
  LogOut,
  Search,
  Bell,
  User,
  ExternalLink,
  X,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  CheckCheck,
  School,
  Ticket,
  BadgeCheck,
  CloudUpload,
  CheckSquare,
  LayoutGrid,
  Settings,
  Menu
} from "@/components/ui/iconify-icons"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { useFetch } from "@/hooks/useFetch"
import { useDinasTheme } from "@/hooks/useDinasTheme"
import { Moon, Sun } from "lucide-react"
import { listKlaster } from "@/lib/api/klaster"
import { listSekolah } from "@/lib/api/sekolah"
import type { KlasterListItem, SekolahList } from "@/lib/api/types"

/**
 * F4.1 — pencarian global dinas memakai data backend:
 * sekolah dicari lewat `GET /sekolah?search=` (pencarian di sisi server),
 * klaster diambil dari `GET /klaster?page_size=100` lalu dicocokkan di sisi
 * klien karena endpoint klaster tidak punya parameter `search`.
 */
type HasilKlaster = KlasterListItem & { nomorTiket: string }
type HasilSekolah = SekolahList

interface NotificationItem {
  id: string
  title: string
  desc: string
  time: string
  category: string
  unread: boolean
  link: string
  type: "kritis" | "warning" | "info" | "success"
}

export default function DinasLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, roleLabel, logout } = useAuth()
  const { isDark, toggleTheme } = useDinasTheme(true)

  // Data profil dinamis dari user terautentikasi (DBG-013)
  const namaPetugas = user?.nama || "Petugas Dinas"
  const emailPetugas = user?.email || "dinas@lamongankab.go.id"
  const nipPetugas = user?.nip || "—"
  const inisialPetugas = useMemo(() => {
    if (!user?.nama) return "PD"
    const parts = user.nama.trim().split(/\s+/)
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }, [user?.nama])
  const jabatanPetugas = roleLabel || "Verifikator Sarpras"

  // Search state
  const [searchQuery, setSearchQuery] = useState("")
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const searchContainerRef = useRef<HTMLDivElement>(null)

  // Mobile sidebar state
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)

  // Notifications state
  const [isNotifOpen, setIsNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "notif-1",
      title: "Klaster Kritis: KLS-2026-0891",
      desc: "SMAN 1 Sukodadi mencapai kuorum 8 laporan warga dengan anomali atap bocor Lab Kimia.",
      time: "5m lalu",
      category: "Mismatch Kritis",
      unread: true,
      link: "/dinas/antrian?id=kls-001",
      type: "kritis",
    },
    {
      id: "notif-2",
      title: "Dokumen Sanggahan Baru Diunggah",
      desc: "Komite SMKN 1 Lamongan mengunggah bukti sanggahan berita acara ruang bengkel mesin.",
      time: "18m lalu",
      category: "Sanggahan",
      unread: true,
      link: "/dinas/antrian?id=kls-002",
      type: "warning",
    },
    {
      id: "notif-3",
      title: "Klasterisasi Spasial DBSCAN Selesai",
      desc: "Algoritma spasial mengidentifikasi 5 klaster anomali sarpras aktif di Kecamatan Lamongan.",
      time: "1j lalu",
      category: "Spasial",
      unread: true,
      link: "/dinas/peta",
      type: "info",
    },
    {
      id: "notif-4",
      title: "Verifikasi Berita Acara Disahkan",
      desc: "Kadis Pendidikan mengesahkan revisi status ruang kelas 3B SDN 5 Turi ke status Rusak Ringan.",
      time: "2j lalu",
      category: "Verifikasi",
      unread: true,
      link: "/dinas/tabel",
      type: "success",
    },
    {
      id: "notif-5",
      title: "Deteksi Selisih Baseline Dapodik",
      desc: "Tercatat 14 laporan lapangan warga vs kondisi 'Baik' pada server Dapodik Kemendikbud.",
      time: "3j lalu",
      category: "Mismatch",
      unread: true,
      link: "/dinas/skor-kbm",
      type: "kritis",
    },
    {
      id: "notif-6",
      title: "Sinkronisasi Geo-Anchor Berhasil",
      desc: "Sinkronisasi koordinat -7.1197, 112.4145 dengan proyeksi EPSG:4326 (WGS84) telah selesai.",
      time: "5j lalu",
      category: "Sistem",
      unread: true,
      link: "/dinas/peta",
      type: "info",
    },
    {
      id: "notif-7",
      title: "Laporan Skor KBM Mingguan",
      desc: "Rekapitulasi indeks keselamatan belajar periode minggu ke-4 Agustus 2026 siap diunduh.",
      time: "1h lalu",
      category: "Laporan",
      unread: true,
      link: "/dinas/skor-kbm",
      type: "info",
    },
  ])

  const notifContainerRef = useRef<HTMLDivElement>(null)

  // Account menu state
  const [isAccountOpen, setIsAccountOpen] = useState(false)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const accountContainerRef = useRef<HTMLDivElement>(null)

  const unreadCount = notifications.filter((n) => n.unread).length

  // Tutup mobile drawer saat rute berganti
  useEffect(() => {
    setIsMobileSidebarOpen(false)
    setIsSearchOpen(false)
    setIsNotifOpen(false)
    setIsAccountOpen(false)
  }, [location.pathname])

  // Click outside & Escape key listeners
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsSearchOpen(false)
      }
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(event.target as Node)
      ) {
        setIsNotifOpen(false)
      }
      if (
        accountContainerRef.current &&
        !accountContainerRef.current.contains(event.target as Node)
      ) {
        setIsAccountOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSearchOpen(false)
        setIsNotifOpen(false)
        setIsAccountOpen(false)
        setIsMobileSidebarOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [])

  // Search results calculation
  const q = searchQuery.trim()
  const { state: klasterState } = useFetch(
    () => listKlaster({ page_size: 100 }),
    [q],
  )
  const { state: sekolahState } = useFetch(
    () => listSekolah({ search: q || undefined, page_size: 4 }),
    [q],
  )

  const searchResults = useMemo(() => {
    if (!q) return { klaster: [] as HasilKlaster[], sekolah: [] as HasilSekolah[], total: 0 }
    const needle = q.toLowerCase()

    const klasterMatches: HasilKlaster[] = (
      klasterState.status === "success" ? klasterState.data.data : []
    )
      .map((k) => ({ ...k, nomorTiket: k.klaster_id.slice(0, 8).toUpperCase() }))
      .filter(
        (k) =>
          k.nomorTiket.toLowerCase().includes(needle) ||
          k.sekolah_npsn.includes(needle) ||
          (k.label ?? "").toLowerCase().includes(needle) ||
          k.kategori.toLowerCase().includes(needle),
      )
      .slice(0, 4)

    const sekolahMatches: HasilSekolah[] =
      sekolahState.status === "success" ? sekolahState.data.data.slice(0, 4) : []

    return {
      klaster: klasterMatches,
      sekolah: sekolahMatches,
      total: klasterMatches.length + sekolahMatches.length,
    }
  }, [q, klasterState, sekolahState])

  const getSearchTargetPath = () => {
    if (
      location.pathname.startsWith("/dinas/status") ||
      location.pathname.startsWith("/dinas/tindak-lanjut")
    ) {
      return "/dinas/status"
    }
    return "/dinas/antrian"
  }

  const handleSelectKlaster = (id: string) => {
    setIsSearchOpen(false)
    setSearchQuery("")
    navigate(`/dinas/antrian?id=${id}`)
  }

  const handleSelectSekolah = (npsn: string) => {
    setIsSearchOpen(false)
    setSearchQuery("")
    navigate(`${getSearchTargetPath()}?search=${encodeURIComponent(npsn)}`)
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    setIsSearchOpen(false)
    navigate(`${getSearchTargetPath()}?search=${encodeURIComponent(searchQuery.trim())}`)
  }

  const markAllNotifsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
  }

  const handleNotifClick = (notif: NotificationItem) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, unread: false } : n))
    )
    setIsNotifOpen(false)
    navigate(notif.link)
  }

  const mainNavItems = [
    {
      to: "/dinas/dashboard",
      label: "Overview",
      icon: LayoutGrid,
      active: location.pathname === "/dinas" || location.pathname === "/dinas/dashboard",
      roles: ["admin", "verifikator_dinas", "kepala_dinas"],
    },
    {
      to: "/dinas/antrian",
      label: "Validasi Sarpras",
      icon: CheckSquare,
      active: location.pathname.startsWith("/dinas/antrian") || location.pathname.startsWith("/dinas/perlu-review"),
      roles: ["admin", "verifikator_dinas", "kepala_dinas"],
    },
    {
      to: "/dinas/status",
      label: "Status Tindak Lanjut",
      icon: Clock,
      active: location.pathname.startsWith("/dinas/status") || location.pathname.startsWith("/dinas/tindak-lanjut"),
      roles: ["admin", "verifikator_dinas", "kepala_dinas"],
    },
  ].filter((item) => item.roles.includes(user?.role ?? ""))

  const adminNavItems = [
    {
      to: "/dinas/ingest",
      label: "Ingest CSV Dapodik",
      icon: CloudUpload,
      active: location.pathname.startsWith("/dinas/ingest"),
      roles: ["admin", "verifikator_dinas", "kepala_dinas"],
    },
    {
      to: "/dinas/sistem",
      label: "Sistem, AI & Audit",
      icon: Settings,
      active: location.pathname.startsWith("/dinas/sistem") || location.pathname.startsWith("/dinas/log-audit"),
      roles: ["admin", "kepala_dinas", "verifikator_dinas"],
    },
  ].filter((item) => item.roles.includes(user?.role ?? ""))

  const renderNavLink = (item: (typeof mainNavItems)[number]) => {
    const Icon = item.icon
    return (
      <Link
        key={item.to}
        to={item.to}
        className={`group flex items-center gap-2.5 h-[44px] px-3.5 rounded-[12px] text-xs transition-all ${
          item.active
            ? "bg-[#0B3052] text-white font-bold shadow-xs dark:bg-[#2264E6]"
            : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#B4B9C2] dark:hover:bg-[#1D2024] dark:hover:text-[#F3F4F6]"
        }`}
      >
        <Icon
          className={`h-4 w-4 shrink-0 transition-colors ${
            item.active ? "text-white" : "text-slate-500 group-hover:text-slate-900 dark:text-[#8A909B] dark:group-hover:text-[#F3F4F6]"
          }`}
        />
        <span className="truncate">{item.label}</span>
      </Link>
    )
  }

  // Render Sidebar Content (Dipakai baik di desktop aside maupun mobile drawer)
  const renderSidebarContent = () => (
    <div className="flex flex-col justify-between h-full p-4 select-none">
      <div className="overflow-y-auto flex-1 space-y-5">
        {/* Brand Header */}
        <Link to="/dinas/dashboard" className="flex items-center gap-3 px-1 pt-1">
          <div className="h-[38px] w-[38px] rounded-[12px] bg-white border border-slate-200/80 dark:border-[#272B31] flex items-center justify-center p-1 shrink-0 shadow-xs overflow-hidden">
            <img
              src="/logo-simakis-icon.png"
              alt="Logo SIMAKIS"
              className="h-full w-full object-contain rounded-[8px]"
              onError={(e) => {
                e.currentTarget.src = "/logo-simakis.png"
              }}
            />
          </div>
          <div className="leading-tight min-w-0">
            <span className="font-extrabold text-[#0B3052] dark:text-[#F3F4F6] text-base tracking-tight block">
              SIMAKIS
            </span>
            <span className="text-[10px] text-slate-500 dark:text-[#8A909B] block truncate">
              Dinas Dikbud Lamongan
            </span>
          </div>
        </Link>

        {/* Nav Groups */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8A909B]">
              MENU UTAMA
            </p>
            <div className="space-y-1">{mainNavItems.map(renderNavLink)}</div>
          </div>

          {adminNavItems.length > 0 && (
            <div className="space-y-1.5">
              <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8A909B]">
                SISTEM &amp; ADMIN
              </p>
              <div className="space-y-1">{adminNavItems.map(renderNavLink)}</div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Area: User Profile Card */}
      <div className="pt-3 border-t border-slate-200 dark:border-[#272B31] shrink-0">
        <div className="rounded-[14px] bg-slate-50 border border-slate-200 dark:bg-[#1D2024] dark:border-[#272B31] p-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIsProfileModalOpen(true)}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer flex-1"
          >
            <div className="h-9 w-9 rounded-full bg-[#0B3052] dark:bg-[#2264E6] text-white flex items-center justify-center font-bold text-xs shrink-0">
              {inisialPetugas || "AP"}
            </div>
            <div className="leading-tight min-w-0">
              <span className="font-bold text-xs text-slate-900 dark:text-[#F3F4F6] block truncate">
                {namaPetugas}
              </span>
              <span className="text-[11px] font-medium text-slate-600 dark:text-[#B4B9C2] block truncate">
                {jabatanPetugas}
              </span>
              <span className="text-[10px] font-semibold text-[#047857] dark:text-[#7AD3A8] block truncate">
                ● Online · Dikbud
              </span>
            </div>
          </button>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsProfileModalOpen(true)}
              title="Profil & Pengaturan Akun"
              className="h-7 w-7 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-[#8A909B] dark:hover:text-[#F3F4F6] dark:hover:bg-[#262A30] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                logout()
                navigate("/dinas/login")
              }}
              title="Keluar dari Akun"
              className="h-7 w-7 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-[#8A909B] dark:hover:text-[#EE8E9D] dark:hover:bg-[#2B1519] flex items-center justify-center transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#DCE5F0] dark:bg-[#0B0C0E] p-0 md:p-4 md:gap-4 transition-colors">
      {/* ── Desktop Left Bento Sidebar (262px) ── */}
      <aside className="hidden md:flex w-[262px] shrink-0 rounded-[20px] bg-white border border-[#CBD5E1] dark:bg-[#141619] dark:border-[#272B31] flex-col justify-between h-full z-30 transition-colors">
        {renderSidebarContent()}
      </aside>

      {/* ── Mobile Drawer Sidebar ── */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" />
          <div
            className="absolute left-0 top-0 h-full w-[82vw] max-w-xs bg-white dark:bg-[#141619] border-r border-slate-200 dark:border-[#272B31] shadow-2xl flex flex-col z-50 animate-in slide-in-from-left duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* ── Right Content Area ── */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Navbar */}
        <header className="h-14 shrink-0 px-4 md:px-1 flex items-center justify-between gap-3 z-20">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            {/* Hamburger Button (Mobile Only) */}
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="md:hidden h-9 w-9 flex items-center justify-center rounded-full bg-white border border-[#CBD5E1] text-slate-700 dark:bg-[#141619] dark:border-[#272B31] dark:text-[#F3F4F6]"
              aria-label="Buka menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Global Search Input with Functional Flyout */}
            <div className="relative w-full max-w-md" ref={searchContainerRef}>
              <form onSubmit={handleSearchSubmit} className="relative w-full">
                <Search className="h-4 w-4 text-slate-400 dark:text-[#8A909B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setIsSearchOpen(true)
                  }}
                  onFocus={() => {
                    if (searchQuery.trim()) setIsSearchOpen(true)
                  }}
                  placeholder="Cari NPSN, nama sekolah, nomor tiket validasi..."
                  className="w-full h-[38px] pl-10 pr-8 text-xs bg-white border border-[#CBD5E1] rounded-full text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#64748B] dark:bg-[#141619] dark:border-[#272B31] dark:text-[#F3F4F6] dark:placeholder:text-[#8A909B] dark:focus:border-[#606775] transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("")
                      setIsSearchOpen(false)
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </form>

              {/* Search Results Dropdown Flyout */}
              {isSearchOpen && searchQuery.trim() && (
                <div className="absolute left-0 top-full mt-2 w-full min-w-[300px] sm:min-w-[440px] bg-white rounded-2xl shadow-2xl border border-slate-200/90 z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150 max-h-[460px] flex flex-col">
                  {/* Results Header */}
                  <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      Hasil pencarian: <strong className="text-slate-800">&quot;{searchQuery}&quot;</strong>
                    </span>
                    <span className="font-semibold text-slate-600">
                      {searchResults.total} ditemukan
                    </span>
                  </div>

                  <div className="overflow-y-auto flex-1 divide-y divide-slate-100">
                    {/* Klaster / Tiket Matches */}
                    {searchResults.klaster.length > 0 && (
                      <div className="p-2 space-y-1">
                        <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                          <Ticket className="h-3 w-3 text-[#0B3052]" />
                          <span>Klaster &amp; Tiket Validasi</span>
                        </div>
                        {searchResults.klaster.map((item) => (
                          <div
                            key={item.klaster_id}
                            onClick={() => handleSelectKlaster(item.klaster_id)}
                            className="p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors group flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="font-mono font-bold text-[10px] text-[#0B3052] bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                                  {item.nomorTiket}
                                </span>
                                <span className="font-semibold text-xs text-slate-800 truncate group-hover:text-blue-600 transition-colors">
                                  {item.sekolah_npsn}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 truncate">
                                {item.label ?? "Klaster isu"}
                              </p>
                              <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                                NPSN: {item.sekolah_npsn} · {item.kategori}
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <span
                                className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border ${item.skor_prioritas >= 70
                                  ? "bg-rose-50 text-rose-700 border-rose-200"
                                  : item.skor_prioritas >= 40
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  }`}
                              >
                                SKOR {item.skor_prioritas}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Sekolah Matches */}
                    {searchResults.sekolah.length > 0 && (
                      <div className="p-2 space-y-1">
                        <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                          <School className="h-3 w-3 text-emerald-600" />
                          <span>Entitas Sekolah di Lamongan</span>
                        </div>
                        {searchResults.sekolah.map((item) => (
                          <div
                            key={item.npsn}
                            onClick={() => handleSelectSekolah(item.npsn)}
                            className="p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors group flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="rounded bg-slate-100 text-slate-700 text-[10px] font-bold px-1.5 py-0.5">
                                  {item.jenjang}
                                </span>
                                <span className="font-semibold text-xs text-slate-800 truncate group-hover:text-blue-600 transition-colors">
                                  {item.nama}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 truncate">{item.alamat}</p>
                              <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                                NPSN: {item.npsn}
                              </div>
                            </div>
                            <div className="shrink-0">
                              <span
                                className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border ${item.penanda_masalah === "kritis"
                                  ? "bg-rose-50 text-rose-700 border-rose-200"
                                  : item.penanda_masalah === "perlu_perhatian"
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  }`}
                              >
                                {item.penanda_masalah}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Empty State */}
                    {searchResults.total === 0 && (
                      <div className="p-6 text-center space-y-1">
                        <Search className="h-6 w-6 text-slate-300 mx-auto mb-1" />
                        <p className="text-xs font-bold text-slate-700">
                          Tidak ditemukan data yang cocok
                        </p>
                        <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                          Coba kata kunci lain seperti nama sekolah, nomor tiket (contoh: KLS-2026), atau NPSN.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Results Footer */}
                  <div className="p-2 bg-slate-50/80 border-t border-slate-100 text-center">
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="w-full h-7 rounded-lg text-xs font-semibold text-[#0B3052] hover:bg-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>Lihat Semua di Antrian Validasi</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Status Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Dark / Light Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? "Aktifkan Mode Terang" : "Aktifkan Mode Gelap"}
              className="inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-full bg-white border border-[#CBD5E1] text-[11px] font-bold text-slate-800 hover:bg-slate-50 dark:bg-[#141619] dark:border-[#272B31] dark:text-[#F3F4F6] dark:hover:bg-[#1D2024] transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5 text-[#E9C06B]" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#0B3052]" />
              )}
              <span className="hidden sm:inline">{isDark ? "Light Mode" : "Dark Mode"}</span>
            </button>

            {/* Notification Bell with Dropdown */}
            <div className="relative" ref={notifContainerRef}>
              <button
                type="button"
                onClick={() => setIsNotifOpen((prev) => !prev)}
                title="Notifikasi & Pembaruan Sistem"
                className={`relative h-[38px] w-[38px] rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                  isNotifOpen
                    ? "bg-[#EBF3FC] border-[#2563EB] text-[#0B3052] dark:bg-[#1D2024] dark:border-[#3B7AF0] dark:text-[#F3F4F6]"
                    : "bg-white border-[#CBD5E1] text-slate-800 hover:bg-slate-50 dark:bg-[#141619] dark:border-[#272B31] dark:text-[#F3F4F6] dark:hover:bg-[#1D2024]"
                }`}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-rose-600 text-white font-bold text-[9px] flex items-center justify-center shadow-xs">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popup Dropdown */}
              {isNotifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200/90 z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
                  {/* Header */}
                  <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-800">Notifikasi Sistem</span>
                      {unreadCount > 0 && (
                        <span className="rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-extrabold text-[10px] px-2 py-0.2">
                          {unreadCount} Baru
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotifsAsRead}
                        className="text-[11px] font-semibold text-[#0B3052] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck className="h-3 w-3" />
                        <span>Tandai dibaca</span>
                      </button>
                    )}
                  </div>

                  {/* List of Notifications */}
                  <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
                    {notifications.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleNotifClick(item)}
                        className={`p-3.5 hover:bg-slate-50/80 cursor-pointer transition-colors flex items-start gap-3 ${item.unread ? "bg-blue-50/30" : ""
                          }`}
                      >
                        <div className="shrink-0 mt-0.5">
                          {item.type === "kritis" ? (
                            <div className="h-7 w-7 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center">
                              <AlertTriangle className="h-3.5 w-3.5" />
                            </div>
                          ) : item.type === "warning" ? (
                            <div className="h-7 w-7 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center">
                              <Clock className="h-3.5 w-3.5" />
                            </div>
                          ) : item.type === "success" ? (
                            <div className="h-7 w-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </div>
                          ) : (
                            <div className="h-7 w-7 rounded-lg bg-blue-100 text-[#0B3052] flex items-center justify-center">
                              <Sparkles className="h-3.5 w-3.5" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <span className="font-bold text-xs text-slate-900 truncate">
                              {item.title}
                            </span>
                            <span className="text-[10px] text-slate-400 shrink-0 font-medium">
                              {item.time}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
                            {item.desc}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className="rounded bg-slate-100 text-slate-600 text-[9px] font-bold px-1.5 py-0.5 border border-slate-200">
                              {item.category}
                            </span>
                            {item.unread && (
                              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Footer */}
                  <div className="p-2.5 bg-slate-50/90 border-t border-slate-100 text-center">
                    <Link
                      to="/dinas/log-audit"
                      onClick={() => setIsNotifOpen(false)}
                      className="text-xs font-bold text-[#0B3052] hover:underline flex items-center justify-center gap-1.5 py-1"
                    >
                      <span>Lihat Semua Riwayat di Log Audit PDP</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Account Menu with Dropdown */}
            <div className="relative" ref={accountContainerRef}>
              <button
                type="button"
                onClick={() => {
                  setIsAccountOpen((prev) => !prev)
                  setIsNotifOpen(false)
                  setIsSearchOpen(false)
                }}
                title="Menu Akun Verifikator"
                className="hidden lg:inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-full bg-white border border-[#CBD5E1] text-[11px] font-bold text-[#0B3052] hover:bg-slate-50 dark:bg-[#141619] dark:border-[#272B31] dark:text-[#F3F4F6] dark:hover:bg-[#1D2024] transition-colors cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#0B3052] dark:text-[#5B93F5]" />
                <span>Kab. Lamongan · TA 2026</span>
              </button>

              {/* Account Flyout Dropdown */}
              {isAccountOpen && (
                <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-slate-200/90 z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150 divide-y divide-slate-100">
                  {/* Profile Card Header */}
                  <div className="p-4 bg-slate-50/90">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-[#0B3052] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                        {inisialPetugas}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-xs text-slate-900 truncate">{namaPetugas}</h3>
                          <span className="rounded bg-blue-100 text-[#0B3052] text-[9px] font-bold px-1.5 py-0.2 shrink-0">
                            PNS
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">{emailPetugas}</p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">NIP: {nipPetugas}</p>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-200/60 flex items-center justify-between text-[10px]">
                      <span className="text-slate-500 font-medium">Status Hak Akses:</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        {jabatanPetugas}
                      </span>
                    </div>
                  </div>

                  {/* Navigation Actions */}
                  <div className="p-2 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAccountOpen(false)
                        setIsProfileModalOpen(true)
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 flex items-center justify-between transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5">
                        <User className="h-4 w-4 text-slate-400 group-hover:text-[#0B3052]" />
                        <span>Profil &amp; Kredensial Pegawai</span>
                      </div>
                      <ArrowRight className="h-3 w-3 text-slate-300 group-hover:text-slate-600 transition-transform group-hover:translate-x-0.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsAccountOpen(false)
                        navigate("/dinas/antrian")
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 flex items-center justify-between transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5">
                        <ClipboardList className="h-4 w-4 text-slate-400 group-hover:text-[#0B3052]" />
                        <span>Antrian Tugas Validasi</span>
                      </div>
                      <span className="rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold px-2 py-0.5 leading-none">
                        24
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsAccountOpen(false)
                        navigate("/dinas/log-audit")
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 flex items-center justify-between transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck className="h-4 w-4 text-slate-400 group-hover:text-[#0B3052]" />
                        <span>Log Audit PDP &amp; Sesi</span>
                      </div>
                      <ArrowRight className="h-3 w-3 text-slate-300 group-hover:text-slate-600 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </div>

                  {/* Portal Switcher */}
                  <div className="p-2">
                    <Link
                      to="/"
                      target="_blank"
                      onClick={() => setIsAccountOpen(false)}
                      className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#0B3052] flex items-center justify-between transition-colors group"
                    >
                      <div className="flex items-center gap-2.5">
                        <ExternalLink className="h-4 w-4 text-slate-400 group-hover:text-[#0B3052]" />
                        <span>Buka Portal Warga (Publik)</span>
                      </div>
                    </Link>
                  </div>

                  {/* Logout Button */}
                  <div className="p-2 bg-slate-50/60">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAccountOpen(false)
                        logout()
                        navigate("/dinas/login")
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Keluar dari Sesi Dinas</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Sub-view Outlet (Scroll mandiri, menu sidebar dan topbar tetap diam) */}
        <main className="flex-1 min-h-0 px-4 py-4 md:px-2 md:py-4 overflow-y-auto overflow-x-hidden">
          <Outlet />
        </main>
      </div>

      {/* Profil Verifikator Dialog Modal */}
      <Dialog open={isProfileModalOpen} onOpenChange={setIsProfileModalOpen}>
        <DialogContent className="max-w-md p-6 bg-white rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-[#0B3052] text-white flex items-center justify-center font-bold text-base shadow-xs">
                {inisialPetugas}
              </div>
              <div>
                <DialogTitle className="text-base font-extrabold text-slate-900">
                  {namaPetugas}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  {jabatanPetugas} · Dinas Pendidikan Lamongan
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="mt-4 space-y-3 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400">NIP:</span>
                <span className="font-mono font-bold text-slate-800">{nipPetugas}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Peran / Jabatan:</span>
                <span className="font-semibold text-slate-800">{jabatanPetugas}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Instansi:</span>
                <span className="font-semibold text-slate-800">Dinas Pendidikan Kab. Lamongan</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Email Resmi:</span>
                <span className="font-mono text-slate-800">{emailPetugas}</span>
              </div>
            </div>

            <div className="rounded-xl bg-blue-50/70 border border-blue-200/80 p-3 space-y-1">
              <div className="flex items-center gap-2 text-[#0B3052] font-bold text-xs">
                <BadgeCheck className="h-4 w-4 text-blue-600" />
                <span>Sertifikasi Tanda Tangan Elektronik</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Terkoneksi ke Otoritas Sertifikat Digital BSrE (BSSN) untuk pengesahan Berita Acara Rekonsiliasi Sarpras.
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsProfileModalOpen(false)}
              className="h-9 px-4 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold text-xs cursor-pointer transition-colors"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                setIsProfileModalOpen(false)
                logout()
                navigate("/dinas/login")
              }}
              className="h-9 px-4 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 font-bold text-xs cursor-pointer transition-colors"
            >
              Keluar Sesi
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
