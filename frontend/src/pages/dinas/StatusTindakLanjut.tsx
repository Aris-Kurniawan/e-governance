import { useState, useMemo } from "react"
import { useSearchParams } from "react-router-dom"
import {
  RotateCw,
  History,
  AlertCircle,
  CheckCircle2,
  Layers,
  Zap,
  ChevronDown,
  Clock,
  Wrench,
  XCircle,
} from "@/components/ui/iconify-icons"
import {
  BentoCard,
  BentoKpiCard,
  TrackModeTabs,
} from "@/components/dinas/BentoPrimitives"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { useFetch } from "@/hooks/useFetch"
import { listKlaster, riwayatStatus, updateStatusKlaster } from "@/lib/api/klaster"
import { listSekolah } from "@/lib/api/sekolah"
import { perluReviewLaporan, updateTindakLanjutLaporan } from "@/lib/api/laporan"
import type {
  KlasterListItem,
  RiwayatStatusEntry,
  StatusPenanganan,
  LaporanPerluReview,
} from "@/lib/api/types"

const PAGE_SIZE = 100

const OPSI_PILIHAN_STATUS: { value: StatusPenanganan; label: string; desc: string }[] = [
  {
    value: "dalam_antrian_prioritas",
    label: "Dalam Antrian Prioritas",
    desc: "Masuk dalam rencana alokasi anggaran & logistik Dinas.",
  },
  {
    value: "dalam_proses",
    label: "Dalam Proses Pengerjaan",
    desc: "Pekerjaan fisik sarpras sedang berlangsung di lapangan.",
  },
  {
    value: "selesai",
    label: "Selesai Ditangani",
    desc: "Renovasi sarpras tuntas dan siap dimutakhirkan ke Dapodik.",
  },
  {
    value: "tidak_dapat_ditindaklanjuti",
    label: "Tidak Dapat Ditindaklanjuti",
    desc: "Dibatalkan atau di luar wewenang Disdik.",
  },
]

export default function StatusTindakLanjut() {
  const [searchParams, setSearchParams] = useSearchParams()
  const urlSearch = (searchParams.get("search") ?? "").trim()
  const [activeMode, setActiveMode] = useState<"klaster" | "mandiri">("klaster")
  const [filterJenjang, setFilterJenjang] = useState<string>("Semua")
  const [filterStatus, setFilterStatus] = useState<string>("semua")
  const [inlineUpdatingId, setInlineUpdatingId] = useState<string | null>(null)
  const [inlineFeedback, setInlineFeedback] = useState<{ tipe: "ok" | "err"; pesan: string } | null>(null)

  // State dialog update status
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false)
  const [selectedKlaster, setSelectedKlaster] = useState<KlasterListItem | null>(null)
  const [selectedMandiri, setSelectedMandiri] = useState<LaporanPerluReview | null>(null)
  const [selectedSekolahNama, setSelectedSekolahNama] = useState("")
  const [statusBaru, setStatusBaru] = useState<StatusPenanganan>("dalam_antrian_prioritas")
  const [alasanStatus, setAlasanStatus] = useState("")
  const [submittingStatus, setSubmittingStatus] = useState(false)
  const [updateError, setUpdateError] = useState<string | null>(null)
  const [updateSuccess, setUpdateSuccess] = useState<string | null>(null)

  // State dialog riwayat status
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false)
  const [historyKlasterLabel, setHistoryKlasterLabel] = useState("")
  const [historyEntries, setHistoryEntries] = useState<RiwayatStatusEntry[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)

  // Backend calls: klaster, sekolah, dan laporan mandiri
  const { state: klasterState, refetch: refetchKlaster } = useFetch(
    () => listKlaster({ page_size: PAGE_SIZE }),
    []
  )
  const { state: mandiriState, refetch: refetchMandiri } = useFetch(
    () => perluReviewLaporan({ page_size: PAGE_SIZE }),
    []
  )
  const { state: sekolahState } = useFetch(
    () => listSekolah({ page_size: PAGE_SIZE }),
    []
  )

  const daftarKlaster = klasterState.status === "success" ? klasterState.data.data : []
  const daftarMandiri = mandiriState.status === "success" ? mandiriState.data.data : []
  const daftarSekolah = sekolahState.status === "success" ? sekolahState.data.data : []

  // Profil sekolah map
  const mapSekolah = useMemo(() => {
    const map = new Map<string, { nama: string; jenjang: string }>()
    for (const s of daftarSekolah) {
      map.set(s.npsn, { nama: s.nama, jenjang: s.jenjang })
    }
    return map
  }, [daftarSekolah])

  // Hitung jumlah per jenjang
  const countJenjang = useMemo(() => {
    let sd = 0
    let smp = 0
    if (activeMode === "klaster") {
      for (const k of daftarKlaster) {
        const j = mapSekolah.get(k.sekolah_npsn)?.jenjang?.toUpperCase() || ""
        if (j.includes("SD")) sd++
        if (j.includes("SMP")) smp++
      }
    } else {
      for (const m of daftarMandiri) {
        const j = mapSekolah.get(m.sekolah_npsn)?.jenjang?.toUpperCase() || ""
        if (j.includes("SD")) sd++
        if (j.includes("SMP")) smp++
      }
    }
    return {
      sd,
      smp,
    }
  }, [activeMode, daftarKlaster, daftarMandiri, mapSekolah])

  // Data terfilter berdasarkan jenjang & pencarian header
  const klasterTerfilter = useMemo(() => {
    const q = urlSearch.toLowerCase()
    return daftarKlaster.filter((k) => {
      if (filterJenjang !== "Semua") {
        const j = mapSekolah.get(k.sekolah_npsn)?.jenjang?.toUpperCase() || ""
        if (!j.includes(filterJenjang)) return false
      }
      if (!q) return true
      const nama = mapSekolah.get(k.sekolah_npsn)?.nama ?? ""
      return (
        k.sekolah_npsn.toLowerCase().includes(q) ||
        nama.toLowerCase().includes(q) ||
        k.klaster_id.toLowerCase().includes(q) ||
        (k.label ?? "").toLowerCase().includes(q)
      )
    })
  }, [daftarKlaster, filterJenjang, mapSekolah, urlSearch])

  const mandiriTerfilter = useMemo(() => {
    const q = urlSearch.toLowerCase()
    return daftarMandiri.filter((m) => {
      if (filterJenjang !== "Semua") {
        const j = mapSekolah.get(m.sekolah_npsn)?.jenjang?.toUpperCase() || ""
        if (!j.includes(filterJenjang)) return false
      }
      if (!q) return true
      const nama = mapSekolah.get(m.sekolah_npsn)?.nama ?? ""
      return (
        m.sekolah_npsn.toLowerCase().includes(q) ||
        nama.toLowerCase().includes(q) ||
        m.tracking_id.toLowerCase().includes(q) ||
        (m.deskripsi ?? "").toLowerCase().includes(q)
      )
    })
  }, [daftarMandiri, filterJenjang, mapSekolah, urlSearch])

  // Kelompokkan klaster ke dalam 4 kolom Kanban
  const kanbanKlasterColumns = useMemo(() => {
    const antrean: KlasterListItem[] = []
    const proses: KlasterListItem[] = []
    const selesai: KlasterListItem[] = []
    const batal: KlasterListItem[] = []

    for (const k of klasterTerfilter) {
      const st = k.status_penanganan
      if (st === "dalam_proses") {
        proses.push(k)
      } else if (st === "selesai") {
        selesai.push(k)
      } else if (st === "tidak_dapat_ditindaklanjuti") {
        batal.push(k)
      } else {
        antrean.push(k)
      }
    }

    return { antrean, proses, selesai, batal }
  }, [klasterTerfilter])

  // Kelompokkan aduan mandiri ke dalam 4 kolom Kanban
  const kanbanMandiriColumns = useMemo(() => {
    const antrean: LaporanPerluReview[] = []
    const proses: LaporanPerluReview[] = []
    const selesai: LaporanPerluReview[] = []
    const batal: LaporanPerluReview[] = []

    for (const m of mandiriTerfilter) {
      const st = m.status_penanganan || (m.status_sanggahan === "ditolak" ? "tidak_dapat_ditindaklanjuti" : "dalam_antrian_prioritas")
      if (st === "dalam_proses") {
        proses.push(m)
      } else if (st === "selesai") {
        selesai.push(m)
      } else if (st === "tidak_dapat_ditindaklanjuti" || m.status_sanggahan === "ditolak") {
        batal.push(m)
      } else {
        antrean.push(m)
      }
    }

    return { antrean, proses, selesai, batal }
  }, [mandiriTerfilter])

  // Buka dialog update untuk klaster
  const handleBukaUpdateKlaster = (klaster: KlasterListItem, namaSekolah: string) => {
    setSelectedKlaster(klaster)
    setSelectedMandiri(null)
    setSelectedSekolahNama(namaSekolah)
    setStatusBaru((klaster.status_penanganan as StatusPenanganan) || "dalam_antrian_prioritas")
    setAlasanStatus("")
    setUpdateError(null)
    setUpdateSuccess(null)
    setUpdateDialogOpen(true)
  }

  // Buka dialog update untuk mandiri
  const handleBukaUpdateMandiri = (mandiri: LaporanPerluReview, namaSekolah: string) => {
    setSelectedMandiri(mandiri)
    setSelectedKlaster(null)
    setSelectedSekolahNama(namaSekolah)
    setStatusBaru((mandiri.status_penanganan as StatusPenanganan) || "dalam_antrian_prioritas")
    setAlasanStatus("")
    setUpdateError(null)
    setUpdateSuccess(null)
    setUpdateDialogOpen(true)
  }

  // Submit update status ke backend
  const handleSubmitUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault()

    if (statusBaru === "tidak_dapat_ditindaklanjuti" && !alasanStatus.trim()) {
      setUpdateError("Alasan wajib diisi untuk status 'Tidak Dapat Ditindaklanjuti'.")
      return
    }

    setSubmittingStatus(true)
    setUpdateError(null)
    try {
      if (activeMode === "klaster" && selectedKlaster) {
        await updateStatusKlaster(
          selectedKlaster.klaster_id,
          statusBaru,
          alasanStatus.trim() || undefined
        )
        setUpdateSuccess(`Status klaster berhasil diperbarui.`)
        await refetchKlaster()
      } else if (activeMode === "mandiri" && selectedMandiri) {
        await updateTindakLanjutLaporan(
          selectedMandiri.id,
          statusBaru,
          alasanStatus.trim() || undefined
        )
        setUpdateSuccess(`Status aduan mandiri berhasil diperbarui.`)
        await refetchMandiri()
      }
      setTimeout(() => {
        setUpdateDialogOpen(false)
      }, 1000)
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : "Gagal memperbarui status tindak lanjut.")
    } finally {
      setSubmittingStatus(false)
    }
  }

  // Buka riwayat timeline klaster
  const handleBukaRiwayat = async (klaster: KlasterListItem) => {
    setHistoryDialogOpen(true)
    setHistoryLoading(true)
    setHistoryKlasterLabel(klaster.label ?? klaster.klaster_id)
    try {
      const logs = await riwayatStatus(klaster.klaster_id)
      setHistoryEntries(logs)
    } catch {
      setHistoryEntries([])
    } finally {
      setHistoryLoading(false)
    }
  }

  // Inline quick status change from table dropdown
  const handleQuickStatusKlaster = async (
    klaster: KlasterListItem,
    namaSekolah: string,
    newStatus: StatusPenanganan
  ) => {
    if (newStatus === "tidak_dapat_ditindaklanjuti") {
      setSelectedKlaster(klaster)
      setSelectedMandiri(null)
      setSelectedSekolahNama(namaSekolah)
      setStatusBaru("tidak_dapat_ditindaklanjuti")
      setAlasanStatus("")
      setUpdateError(null)
      setUpdateSuccess(null)
      setUpdateDialogOpen(true)
      return
    }
    setInlineUpdatingId(klaster.klaster_id)
    setInlineFeedback(null)
    try {
      await updateStatusKlaster(klaster.klaster_id, newStatus)
      setInlineFeedback({
        tipe: "ok",
        pesan: `Status klaster ${namaSekolah} berhasil diperbarui.`,
      })
      await refetchKlaster()
    } catch (err) {
      setInlineFeedback({
        tipe: "err",
        pesan: err instanceof Error ? err.message : "Gagal memperbarui status klaster.",
      })
    } finally {
      setInlineUpdatingId(null)
    }
  }

  const handleQuickStatusMandiri = async (
    mandiri: LaporanPerluReview,
    namaSekolah: string,
    newStatus: StatusPenanganan
  ) => {
    if (newStatus === "tidak_dapat_ditindaklanjuti") {
      setSelectedMandiri(mandiri)
      setSelectedKlaster(null)
      setSelectedSekolahNama(namaSekolah)
      setStatusBaru("tidak_dapat_ditindaklanjuti")
      setAlasanStatus("")
      setUpdateError(null)
      setUpdateSuccess(null)
      setUpdateDialogOpen(true)
      return
    }
    setInlineUpdatingId(mandiri.id)
    setInlineFeedback(null)
    try {
      await updateTindakLanjutLaporan(mandiri.id, newStatus)
      setInlineFeedback({
        tipe: "ok",
        pesan: `Status aduan mandiri ${namaSekolah} berhasil diperbarui.`,
      })
      await refetchMandiri()
    } catch (err) {
      setInlineFeedback({
        tipe: "err",
        pesan: err instanceof Error ? err.message : "Gagal memperbarui status aduan mandiri.",
      })
    } finally {
      setInlineUpdatingId(null)
    }
  }

  // Render Kartu Kanban Klaster
  const renderKlasterCard = (
    klaster: KlasterListItem,
    statusDefault: "antrean" | "proses" | "selesai" | "batal",
    defaultDoc: string,
    defaultPercent: number
  ) => {
    const namaSekolah = mapSekolah.get(klaster.sekolah_npsn)?.nama || "Sekolah"
    const kodeKlaster = `KLS-LMG-${klaster.klaster_id.slice(0, 3).toUpperCase()}`
    const skor = klaster.skor_prioritas ?? 0

    let kondisiLabel = "Rusak Berat"
    let kondisiStyle = "bg-rose-50 text-rose-700 border-rose-200"
    if (statusDefault === "selesai") {
      kondisiLabel = "Kondisi Baik"
      kondisiStyle = "bg-emerald-50 text-emerald-700 border-emerald-200"
    } else if (statusDefault === "batal") {
      kondisiLabel = "Dibatalkan"
      kondisiStyle = "bg-slate-100 text-slate-700 border-slate-200"
    } else if (skor < 70) {
      kondisiLabel = "Rusak Sedang"
      kondisiStyle = "bg-amber-50 text-amber-700 border-amber-200"
    }

    let progress = defaultPercent
    let barColor = "bg-slate-300"
    if (statusDefault === "selesai") {
      progress = 100
      barColor = "bg-emerald-500"
    } else if (statusDefault === "proses") {
      progress = defaultPercent > 0 ? defaultPercent : 68
      barColor = "bg-blue-600"
    } else if (statusDefault === "batal") {
      progress = 0
      barColor = "bg-slate-300"
    }

    return (
      <div
        key={klaster.klaster_id}
        className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-3 hover:shadow-sm transition-all"
      >
        <div className="flex items-center justify-between">
          <span className="font-mono font-bold text-xs text-slate-900">
            {kodeKlaster}
          </span>
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${kondisiStyle}`}>
            {kondisiLabel}
          </span>
        </div>

        <h4 className="font-extrabold text-xs text-slate-900 leading-snug truncate">
          {namaSekolah}
        </h4>

        <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
          {klaster.label ? klaster.label : "Kerusakan fasilitas sarana ruang kelas"}
        </p>

        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Progres Fisik</span>
            <span className="font-extrabold text-slate-900 font-mono">{progress}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full ${barColor} rounded-full transition-all`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <span className="text-[10px] font-mono font-medium text-slate-500 truncate max-w-[130px]">
            {defaultDoc}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleBukaRiwayat(klaster)}
              title="Lihat riwayat"
              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <History className="h-3.5 w-3.5" />
            </button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBukaUpdateKlaster(klaster, namaSekolah)}
              className="h-7 px-2.5 text-[11px] font-bold text-slate-700 border-slate-300 bg-white hover:bg-slate-50 shadow-2xs cursor-pointer"
            >
              Update
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Render Kartu Kanban Aduan Mandiri
  const renderMandiriCard = (
    mandiri: LaporanPerluReview,
    statusDefault: "antrean" | "proses" | "selesai" | "batal",
    defaultDoc: string,
    defaultPercent: number
  ) => {
    const namaSekolah = mandiri.sekolah_nama || mapSekolah.get(mandiri.sekolah_npsn)?.nama || "Sekolah"
    const kodeTiket = mandiri.tracking_id.slice(0, 15)

    let kondisiLabel = mandiri.kondisi_dilaporkan || "Rusak Berat"
    let kondisiStyle = "bg-rose-50 text-rose-700 border-rose-200"
    if (statusDefault === "selesai") {
      kondisiLabel = "Selesai"
      kondisiStyle = "bg-emerald-50 text-emerald-700 border-emerald-200"
    } else if (statusDefault === "batal") {
      kondisiLabel = "Dibatalkan"
      kondisiStyle = "bg-slate-100 text-slate-700 border-slate-200"
    }

    let progress = defaultPercent
    let barColor = "bg-slate-300"
    if (statusDefault === "selesai") {
      progress = 100
      barColor = "bg-emerald-500"
    } else if (statusDefault === "proses") {
      progress = defaultPercent > 0 ? defaultPercent : 50
      barColor = "bg-blue-600"
    } else if (statusDefault === "batal") {
      progress = 0
      barColor = "bg-slate-300"
    }

    return (
      <div
        key={mandiri.id}
        className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-3 hover:shadow-sm transition-all"
      >
        <div className="flex items-center justify-between">
          <span className="font-mono font-bold text-xs text-slate-900">
            {kodeTiket}
          </span>
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${kondisiStyle}`}>
            {kondisiLabel}
          </span>
        </div>

        <h4 className="font-extrabold text-xs text-slate-900 leading-snug truncate">
          {namaSekolah}
        </h4>

        <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
          {mandiri.deskripsi}
        </p>

        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Progres Fisik</span>
            <span className="font-extrabold text-slate-900 font-mono">{progress}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full ${barColor} rounded-full transition-all`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <span className="text-[10px] font-mono font-medium text-slate-500 truncate max-w-[130px]">
            {defaultDoc}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleBukaUpdateMandiri(mandiri, namaSekolah)}
            className="h-7 px-2.5 text-[11px] font-bold text-slate-700 border-slate-300 bg-white hover:bg-slate-50 shadow-2xs cursor-pointer ml-auto"
          >
            Update
          </Button>
        </div>
      </div>
    )
  }

  const columnsData = activeMode === "klaster" ? kanbanKlasterColumns : kanbanMandiriColumns

  const normalizeStatus = (raw?: string | null, sanggahan?: string | null): StatusPenanganan => {
    if (raw === "dalam_proses") return "dalam_proses"
    if (raw === "selesai") return "selesai"
    if (raw === "tidak_dapat_ditindaklanjuti" || sanggahan === "ditolak") {
      return "tidak_dapat_ditindaklanjuti"
    }
    return "dalam_antrian_prioritas"
  }

  const getDropdownToneClasses = (st: StatusPenanganan) => {
    switch (st) {
      case "selesai":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-[#12261E] dark:text-[#7AD3A8] dark:border-[#1F4233]"
      case "dalam_proses":
        return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-[#152238] dark:text-[#8AB4F8] dark:border-[#233A5E]"
      case "tidak_dapat_ditindaklanjuti":
        return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-[#2B1519] dark:text-[#EE8E9D] dark:border-[#4B2229]"
      default:
        return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-[#292012] dark:text-[#E9C06B] dark:border-[#47361B]"
    }
  }

  const getProgressForStatus = (st: StatusPenanganan) => {
    if (st === "selesai") return { pct: 100, color: "bg-emerald-500 dark:bg-[#7AD3A8]" }
    if (st === "dalam_proses") return { pct: 65, color: "bg-[#2264E6]" }
    if (st === "tidak_dapat_ditindaklanjuti") return { pct: 0, color: "bg-slate-400" }
    return { pct: 25, color: "bg-amber-500 dark:bg-[#E9C06B]" }
  }

  const filteredKlasterRows = useMemo(() => {
    if (filterStatus === "semua") return klasterTerfilter
    return klasterTerfilter.filter((k) => normalizeStatus(k.status_penanganan) === filterStatus)
  }, [klasterTerfilter, filterStatus])

  const filteredMandiriRows = useMemo(() => {
    if (filterStatus === "semua") return mandiriTerfilter
    return mandiriTerfilter.filter(
      (m) => normalizeStatus(m.status_penanganan, m.status_sanggahan) === filterStatus
    )
  }, [mandiriTerfilter, filterStatus])

  // Keep unused helper references cleanly voided if needed
  void renderKlasterCard
  void renderMandiriCard

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto pb-12">
      {/* ── Top Action & Filter Strip ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-[#141619] border border-slate-200 dark:border-[#272B31] p-1">
            <button
              type="button"
              onClick={() => setFilterJenjang("Semua")}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                filterJenjang === "Semua"
                  ? "bg-[#0B3052] dark:bg-[#2264E6] text-white"
                  : "text-slate-600 dark:text-[#8A909B] hover:text-slate-900 dark:hover:text-[#F3F4F6]"
              }`}
            >
              Semua Jenjang
            </button>
            <button
              type="button"
              onClick={() => setFilterJenjang("SD")}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                filterJenjang === "SD"
                  ? "bg-[#0B3052] dark:bg-[#2264E6] text-white"
                  : "text-slate-600 dark:text-[#8A909B] hover:text-slate-900 dark:hover:text-[#F3F4F6]"
              }`}
            >
              SD ({countJenjang.sd})
            </button>
            <button
              type="button"
              onClick={() => setFilterJenjang("SMP")}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                filterJenjang === "SMP"
                  ? "bg-[#0B3052] dark:bg-[#2264E6] text-white"
                  : "text-slate-600 dark:text-[#8A909B] hover:text-slate-900 dark:hover:text-[#F3F4F6]"
              }`}
            >
              SMP ({countJenjang.smp})
            </button>
          </div>

          {urlSearch && (
            <button
              type="button"
              onClick={() => {
                setSearchParams((prev) => {
                  const next = new URLSearchParams(prev)
                  next.delete("search")
                  return next
                })
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-[#152238] border border-blue-200 dark:border-[#233A5E] text-blue-800 dark:text-[#8AB4F8] text-xs font-semibold hover:bg-blue-100 cursor-pointer"
            >
              <span>Pencarian: {urlSearch}</span>
              <span className="font-bold">×</span>
            </button>
          )}
        </div>

        <Button
          onClick={() => {
            void refetchKlaster()
            void refetchMandiri()
          }}
          className="bg-[#0B3052] hover:bg-[#07213A] dark:bg-[#2264E6] dark:hover:bg-[#1D56C9] text-white font-bold text-xs h-9 px-4 rounded-xl flex items-center gap-2 cursor-pointer transition-colors"
        >
          <RotateCw className="h-3.5 w-3.5" />
          <span>Rekonsiliasi Manual</span>
        </Button>
      </div>

      {/* ── 4 Bento KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <BentoKpiCard
          hero
          title="Menunggu Anggaran"
          value={columnsData.antrean.length}
          sub1="Siap tender / alokasi DAK"
          badge="Prioritas"
          badgeTone="warning"
          icon={<Clock className="h-4 w-4" />}
        />
        <BentoKpiCard
          title="Dalam Proses"
          value={columnsData.proses.length}
          sub1="Konstruksi fisik berjalan"
          badge="Aktif"
          badgeTone="info"
          icon={<Wrench className="h-4 w-4" />}
        />
        <BentoKpiCard
          title="Selesai Ditangani"
          value={columnsData.selesai.length}
          sub1="BAST & audit fisik tuntas"
          badge="Tuntas"
          badgeTone="success"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <BentoKpiCard
          title="Tidak Dapat Dilanjutkan"
          value={columnsData.batal.length}
          sub1="Kendala lahan / non-wewenang"
          badge="Arsip"
          badgeTone="neutral"
          icon={<XCircle className="h-4 w-4" />}
        />
      </div>

      {inlineFeedback && (
        <div
          className={`rounded-[16px] border px-4 py-3 text-xs font-semibold flex items-center justify-between ${
            inlineFeedback.tipe === "err"
              ? "border-rose-300 bg-rose-50 text-rose-900 dark:border-[#4B2229] dark:bg-[#2B1519] dark:text-[#EE8E9D]"
              : "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-[#1F4233] dark:bg-[#12261E] dark:text-[#7AD3A8]"
          }`}
        >
          <span>{inlineFeedback.pesan}</span>
          <button
            type="button"
            onClick={() => setInlineFeedback(null)}
            className="underline font-bold cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* ── Main Bento Table Card: Pelacakan & Pembaruan Status Tindak Lanjut ── */}
      <BentoCard
        title="Pelacakan & Pembaruan Status Tindak Lanjut"
        subtitle="Ubah status penanganan langsung melalui dropdown per baris atau buka dialog catatan resmi"
        right={
          <div className="flex flex-wrap items-center gap-2.5">
            <TrackModeTabs
              mode={activeMode}
              onChange={setActiveMode}
              klasterCount={daftarKlaster.length}
              mandiriCount={daftarMandiri.length}
              klasterIcon={<Layers className="h-3.5 w-3.5" />}
              mandiriIcon={<Zap className="h-3.5 w-3.5" />}
            />

            <div className="relative">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                aria-label="Filter status penanganan"
                className="appearance-none h-9 pl-3.5 pr-8 rounded-full border border-slate-200 dark:border-[#272B31] bg-white dark:bg-[#1D2024] text-xs font-semibold text-slate-700 dark:text-[#F3F4F6] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2264E6]/30"
              >
                <option value="semua">Semua Status</option>
                <option value="dalam_antrian_prioritas">Menunggu Anggaran</option>
                <option value="dalam_proses">Dalam Proses</option>
                <option value="selesai">Selesai</option>
                <option value="tidak_dapat_ditindaklanjuti">Tidak Dapat Lanjut</option>
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        }
        bodyClassName="p-5 pt-3"
      >
        <div className="space-y-2.5 overflow-x-auto">
          {/* Table Header Pill */}
          <div className="min-w-[780px] grid grid-cols-12 items-center px-4 py-2.5 rounded-xl bg-slate-100/80 dark:bg-[#1D2024] text-[11px] font-bold tracking-wider uppercase text-slate-500 dark:text-[#8A909B]">
            <div className="col-span-2">{activeMode === "klaster" ? "TIKET KLASTER" : "TIKET MANDIRI"}</div>
            <div className="col-span-3">SEKOLAH</div>
            <div className="col-span-3">UNIT PERBAIKAN</div>
            <div className="col-span-1">PROGRES</div>
            <div className="col-span-3 text-right pr-2">PERBARUI STATUS</div>
          </div>

          {/* Table Rows */}
          {activeMode === "klaster" ? (
            filteredKlasterRows.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 dark:text-[#8A909B]">
                Tidak ada klaster yang cocok dengan filter saat ini.
              </div>
            ) : (
              filteredKlasterRows.map((k) => {
                const namaSekolah = mapSekolah.get(k.sekolah_npsn)?.nama || `Sekolah (${k.sekolah_npsn})`
                const kodeKlaster = `KLS-${k.klaster_id.slice(0, 8).toUpperCase()}`
                const st = normalizeStatus(k.status_penanganan)
                const prog = getProgressForStatus(st)
                const isBusy = inlineUpdatingId === k.klaster_id

                return (
                  <div
                    key={k.klaster_id}
                    className="min-w-[780px] grid grid-cols-12 items-center gap-3 px-4 py-3.5 rounded-[14px] border border-slate-200/80 dark:border-[#272B31] bg-white dark:bg-[#141619] hover:border-slate-300 dark:hover:border-[#373D47] transition-colors"
                  >
                    <div className="col-span-2 font-mono text-xs font-bold text-slate-900 dark:text-[#F3F4F6] truncate">
                      {kodeKlaster}
                    </div>
                    <div className="col-span-3 min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-[#F3F4F6] truncate">
                        {namaSekolah}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-[#8A909B] font-mono">
                        NPSN {k.sekolah_npsn}
                      </p>
                    </div>
                    <div className="col-span-3 text-xs text-slate-600 dark:text-[#B4B9C2] truncate">
                      {k.label || "Kerusakan Sarpras Sekolah"}
                    </div>
                    <div className="col-span-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-800 dark:text-[#F3F4F6] tabular-nums">
                          {prog.pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-14 bg-slate-100 dark:bg-[#1D2024] rounded-full overflow-hidden mt-1">
                        <div className={`h-full ${prog.color} rounded-full`} style={{ width: `${prog.pct}%` }} />
                      </div>
                    </div>
                    <div className="col-span-3 flex items-center justify-end gap-2">
                      <div className="relative">
                        <select
                          value={st}
                          disabled={isBusy}
                          onChange={(e) =>
                            void handleQuickStatusKlaster(
                              k,
                              namaSekolah,
                              e.target.value as StatusPenanganan
                            )
                          }
                          aria-label={`Ubah status ${namaSekolah}`}
                          className={`appearance-none h-8 pl-3 pr-7 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors focus:outline-none ${getDropdownToneClasses(st)}`}
                        >
                          <option value="dalam_antrian_prioritas">Menunggu Anggaran</option>
                          <option value="dalam_proses">Dalam Proses</option>
                          <option value="selesai">Selesai</option>
                          <option value="tidak_dapat_ditindaklanjuti">Tidak Dapat Lanjut</option>
                        </select>
                        <ChevronDown className="h-3 w-3 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-70" />
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleBukaRiwayat(k)}
                        title="Riwayat Perubahan Status"
                        className="h-8 w-8 rounded-lg border border-slate-200 dark:border-[#272B31] bg-slate-50 dark:bg-[#1D2024] text-slate-500 dark:text-[#8A909B] hover:text-slate-900 dark:hover:text-[#F3F4F6] flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <History className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })
            )
          ) : filteredMandiriRows.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-[#8A909B]">
              Tidak ada aduan mandiri yang cocok dengan filter saat ini.
            </div>
          ) : (
            filteredMandiriRows.map((m) => {
              const namaSekolah =
                m.sekolah_nama || mapSekolah.get(m.sekolah_npsn)?.nama || `Sekolah (${m.sekolah_npsn})`
              const st = normalizeStatus(m.status_penanganan, m.status_sanggahan)
              const prog = getProgressForStatus(st)
              const isBusy = inlineUpdatingId === m.id

              return (
                <div
                  key={m.id}
                  className="min-w-[780px] grid grid-cols-12 items-center gap-3 px-4 py-3.5 rounded-[14px] border border-slate-200/80 dark:border-[#272B31] bg-white dark:bg-[#141619] hover:border-slate-300 dark:hover:border-[#373D47] transition-colors"
                >
                  <div className="col-span-2 font-mono text-xs font-bold text-slate-900 dark:text-[#F3F4F6] truncate">
                    {m.tracking_id}
                  </div>
                  <div className="col-span-3 min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-[#F3F4F6] truncate">
                      {namaSekolah}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-[#8A909B] font-mono">
                      NPSN {m.sekolah_npsn}
                    </p>
                  </div>
                  <div className="col-span-3 text-xs text-slate-600 dark:text-[#B4B9C2] truncate">
                    {m.fasilitas_terkait || m.deskripsi}
                  </div>
                  <div className="col-span-1">
                    <span className="text-xs font-mono font-bold text-slate-800 dark:text-[#F3F4F6] tabular-nums">
                      {prog.pct}%
                    </span>
                    <div className="h-1.5 w-14 bg-slate-100 dark:bg-[#1D2024] rounded-full overflow-hidden mt-1">
                      <div className={`h-full ${prog.color} rounded-full`} style={{ width: `${prog.pct}%` }} />
                    </div>
                  </div>
                  <div className="col-span-3 flex items-center justify-end gap-2">
                    <div className="relative">
                      <select
                        value={st}
                        disabled={isBusy}
                        onChange={(e) =>
                          void handleQuickStatusMandiri(
                            m,
                            namaSekolah,
                            e.target.value as StatusPenanganan
                          )
                        }
                        aria-label={`Ubah status ${namaSekolah}`}
                        className={`appearance-none h-8 pl-3 pr-7 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors focus:outline-none ${getDropdownToneClasses(st)}`}
                      >
                        <option value="dalam_antrian_prioritas">Menunggu Anggaran</option>
                        <option value="dalam_proses">Dalam Proses</option>
                        <option value="selesai">Selesai</option>
                        <option value="tidak_dapat_ditindaklanjuti">Tidak Dapat Lanjut</option>
                      </select>
                      <ChevronDown className="h-3 w-3 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-70" />
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleBukaUpdateMandiri(m, namaSekolah)}
                      className="h-8 px-2.5 text-[11px] font-bold border-slate-200 dark:border-[#272B31] bg-slate-50 dark:bg-[#1D2024] text-slate-700 dark:text-[#B4B9C2] cursor-pointer"
                    >
                      Catatan
                    </Button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </BentoCard>

      {/* ── Dialog Update Status (Klaster & Mandiri) ── */}
      <Dialog open={updateDialogOpen} onOpenChange={setUpdateDialogOpen}>
        <DialogContent className="sm:max-w-md dark:bg-[#141619] dark:border-[#272B31]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-[#F3F4F6]">
              Update Status {activeMode === "klaster" ? "Klaster" : "Aduan Mandiri"}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-[#8A909B]">
              Perbarui progres penanganan fisik sarpras di {selectedSekolahNama}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitUpdateStatus} className="space-y-4 pt-2">
            {updateError && (
              <div className="rounded-xl border border-rose-300 dark:border-[#4B2229] bg-rose-50 dark:bg-[#2B1519] p-3 text-xs text-rose-800 dark:text-[#EE8E9D] flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-[#EE8E9D]" />
                <span>{updateError}</span>
              </div>
            )}
            {updateSuccess && (
              <div className="rounded-xl border border-emerald-300 dark:border-[#1F4233] bg-emerald-50 dark:bg-[#12261E] p-3 text-xs text-emerald-800 dark:text-[#7AD3A8] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-[#7AD3A8]" />
                <span>{updateSuccess}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-[#B4B9C2]">
                Pilih Status Baru:
              </label>
              <div className="space-y-2">
                {OPSI_PILIHAN_STATUS.map((opsi) => (
                  <label
                    key={opsi.value}
                    className={`flex items-start gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                      statusBaru === opsi.value
                        ? "border-[#0B3052] dark:border-[#2264E6] bg-blue-50/50 dark:bg-[#152238]"
                        : "border-slate-200 dark:border-[#272B31] hover:bg-slate-50 dark:hover:bg-[#1D2024]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="status_pilihan"
                      value={opsi.value}
                      checked={statusBaru === opsi.value}
                      onChange={() => setStatusBaru(opsi.value)}
                      className="mt-0.5 text-[#0B3052] dark:text-[#2264E6]"
                    />
                    <div>
                      <span className="font-bold text-slate-900 dark:text-[#F3F4F6] block">
                        {opsi.label}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-[#8A909B]">
                        {opsi.desc}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-[#B4B9C2]">
                Alasan / Catatan Disdik{" "}
                {statusBaru === "tidak_dapat_ditindaklanjuti" && (
                  <span className="text-rose-600 dark:text-[#EE8E9D]">*</span>
                )}
              </label>
              <textarea
                value={alasanStatus}
                onChange={(e) => setAlasanStatus(e.target.value.replace(/[<>]/g, "").slice(0, 500))}
                maxLength={500}
                placeholder="Catatan penanganan lapangan, nomor SPK/BAST, atau kendala (maks. 500 karakter)..."
                rows={3}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-[#272B31] bg-white dark:bg-[#1D2024] text-slate-900 dark:text-[#F3F4F6] placeholder:text-slate-400 dark:placeholder:text-[#8A909B] focus:outline-none focus:ring-1 focus:ring-[#0B3052] dark:focus:ring-[#2264E6]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setUpdateDialogOpen(false)}
                className="text-xs h-9 cursor-pointer dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#B4B9C2]"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submittingStatus}
                className="text-xs h-9 bg-[#0B3052] hover:bg-[#07213A] dark:bg-[#2264E6] dark:hover:bg-[#1D56C9] text-white font-bold cursor-pointer"
              >
                {submittingStatus ? "Menyimpan..." : "Simpan Status"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Dialog Riwayat Status ── */}
      <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
        <DialogContent className="sm:max-w-lg dark:bg-[#141619] dark:border-[#272B31]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-[#F3F4F6]">
              Riwayat Tindak Lanjut Klaster
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-[#8A909B]">
              Audit jejak status penanganan fisik: {historyKlasterLabel}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 max-h-[350px] overflow-y-auto pr-1">
            {historyLoading ? (
              <p className="text-center py-6 text-xs text-slate-400 dark:text-[#8A909B]">
                Memuat log audit...
              </p>
            ) : historyEntries.length === 0 ? (
              <p className="text-center py-6 text-xs text-slate-400 dark:text-[#8A909B]">
                Belum ada riwayat perubahan status.
              </p>
            ) : (
              historyEntries.map((log, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-slate-100 dark:border-[#272B31] bg-slate-50/80 dark:bg-[#1D2024] text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-[#F3F4F6] capitalize">
                      {log.status.replace(/_/g, " ")}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-[#8A909B] font-mono">
                      {new Date(log.timestamp).toLocaleString("id-ID")}
                    </span>
                  </div>
                  {log.alasan && (
                    <p className="text-[11px] text-slate-600 dark:text-[#B4B9C2] bg-white dark:bg-[#141619] p-2 rounded border border-slate-200/60 dark:border-[#272B31]">
                      {log.alasan}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
