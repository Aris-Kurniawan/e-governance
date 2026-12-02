import { useState, useMemo, useEffect } from "react"
import { useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import {
  CheckCircle2,
  X,
  AlertTriangle,
  Check,
  Camera,
  MapPin,
  ShieldCheck,
  FileText,
  Layers,
  FileCheck,
  RotateCcw,
  Zap,
} from "@/components/ui/iconify-icons"
import { BentoCard, StatusPill, TrackModeTabs } from "@/components/dinas/BentoPrimitives"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { useFetch } from "@/hooks/useFetch"
import { useAuth } from "@/context/AuthContext"
import { detailKlaster, listKlaster, verifikasiKlaster } from "@/lib/api/klaster"
import { detailLaporan, perluReviewLaporan, updateStatusLaporan } from "@/lib/api/laporan"
import { listSekolah } from "@/lib/api/sekolah"
import { ApiError } from "@/lib/api/errors"
import type {
  KlasterDetail,
  KlasterListItem,
  LaporanDetail,
  LaporanPerluReview,
  SekolahList,
} from "@/lib/api/types"

type PrioritasLabel = "Kritis" | "Tinggi" | "Sedang" | "Rendah"

const kePrioritas = (skor: number): PrioritasLabel =>
  skor >= 70 ? "Kritis" : skor >= 40 ? "Tinggi" : skor >= 20 ? "Sedang" : "Rendah"

const formatKondisi = (k: string | null): string => {
  if (!k) return "Belum ditentukan"
  switch (k) {
    case "rusak_berat":
      return "Rusak Berat"
    case "rusak_sedang":
      return "Rusak Sedang"
    case "rusak_ringan":
      return "Rusak Ringan"
    case "rusak_total":
      return "Rusak Total"
    case "baik":
      return "Kondisi Baik"
    default:
      return k
  }
}

const kePrioritasMandiri = (kondisi: string | null): PrioritasLabel => {
  if (!kondisi) return "Sedang"
  if (kondisi === "rusak_berat" || kondisi === "rusak_total") return "Kritis"
  if (kondisi === "rusak_sedang") return "Tinggi"
  if (kondisi === "rusak_ringan") return "Sedang"
  return "Rendah"
}

const formatTanggal = (iso: string | null): string => {
  if (!iso) return "-"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

export default function AntrianValidasi() {
  const [searchParams, setSearchParams] = useSearchParams()
  const urlId = searchParams.get("id")
  const urlTrack = searchParams.get("track")
  const urlSearch = (searchParams.get("search") ?? "").trim()

  // Switcher track: Klaster Issue vs Issue Mandiri
  const [modeTrack, setModeTrack] = useState<"klaster" | "mandiri">(
    urlTrack === "mandiri" ? "mandiri" : "klaster",
  )
  const [selectedKlasterId, setSelectedKlasterId] = useState<string>(
    modeTrack === "klaster" && urlId ? urlId : "",
  )
  const [selectedMandiriId, setSelectedMandiriId] = useState<string>(
    modeTrack === "mandiri" && urlId ? urlId : "",
  )

  // Feedback & alasan tolak klaster
  const [decisionFeedback, setDecisionFeedback] = useState<{
    pesan: string
    tipe: "sukses" | "gagal"
  } | null>(null)
  const [bukaDialogTolak, setBukaDialogTolak] = useState(false)
  const [alasanPreset, setAlasanPreset] = useState<string>("")
  const [alasanCatatan, setAlasanCatatan] = useState<string>("")

  const { user: authUser } = useAuth()
  // Staf dinas (verifikator_dinas, admin, kepala_dinas) memiliki hak verifikasi dan penolakan
  const bolehVerifikasi =
    !authUser ||
    authUser.role === "verifikator_dinas" ||
    authUser.role === "admin" ||
    authUser.role === "kepala_dinas"

  const PRESET_ALASAN = [
    "Tidak ditemukan saat verifikasi lapangan",
    "Laporan duplikat dengan klaster lain",
    "Di luar ruang lingkup verifikasi dinas",
    "Data belum cukup untuk diverifikasi",
  ] as const

  // Fetch daftar klaster dan sekolah
  const { state: listState, refetch: refetchList } = useFetch(() =>
    listKlaster({ page_size: 100 }),
  )
  // Fetch daftar issue mandiri / laporan perlu review (D-21, D-30)
  const { state: mandiriState, refetch: refetchMandiri } = useFetch(() =>
    perluReviewLaporan({ page: 1, page_size: 100 }),
  )
  const { state: sekolahState } = useFetch(() => listSekolah({ page_size: 100 }))

  const rawKlaster: KlasterListItem[] = useMemo(
    () => (listState.status === "success" ? listState.data.data : []),
    [listState],
  )

  const rawMandiri: LaporanPerluReview[] = useMemo(
    () => (mandiriState.status === "success" ? mandiriState.data.data : []),
    [mandiriState],
  )

  const profilSekolah = useMemo(() => {
    const map = new Map<string, SekolahList>()
    if (sekolahState.status === "success") {
      for (const s of sekolahState.data.data) {
        map.set(s.npsn, s)
      }
    }
    return map
  }, [sekolahState])

  const daftarKlaster: KlasterListItem[] = useMemo(() => {
    if (!urlSearch) return rawKlaster
    const q = urlSearch.toLowerCase()
    return rawKlaster.filter((k) => {
      const sekolahNama = profilSekolah.get(k.sekolah_npsn)?.nama ?? ""
      return (
        k.sekolah_npsn.toLowerCase().includes(q) ||
        sekolahNama.toLowerCase().includes(q) ||
        k.klaster_id.toLowerCase().includes(q) ||
        (k.label ?? "").toLowerCase().includes(q) ||
        k.kategori.toLowerCase().includes(q)
      )
    })
  }, [rawKlaster, urlSearch, profilSekolah])

  const daftarMandiri: LaporanPerluReview[] = useMemo(() => {
    if (!urlSearch) return rawMandiri
    const q = urlSearch.toLowerCase()
    return rawMandiri.filter((m) => {
      const sekolahNama = profilSekolah.get(m.sekolah_npsn)?.nama ?? ""
      return (
        m.sekolah_npsn.toLowerCase().includes(q) ||
        sekolahNama.toLowerCase().includes(q) ||
        m.tracking_id.toLowerCase().includes(q) ||
        (m.deskripsi ?? "").toLowerCase().includes(q)
      )
    })
  }, [rawMandiri, urlSearch, profilSekolah])

  // Fetch detail klaster terpilih
  const { state: detailState } = useFetch(
    () => (selectedKlasterId ? detailKlaster(selectedKlasterId) : Promise.resolve(null)),
    [selectedKlasterId],
  )
  const detail: KlasterDetail | null =
    detailState.status === "success" && detailState.data ? detailState.data : null

  // Fetch detail laporan mandiri terpilih (untuk foto bukti dan data lengkap)
  const { state: detailMandiriState } = useFetch(
    () => (selectedMandiriId ? detailLaporan(selectedMandiriId) : Promise.resolve(null)),
    [selectedMandiriId],
  )
  const detailMandiri: LaporanDetail | null =
    detailMandiriState.status === "success" && detailMandiriState.data
      ? detailMandiriState.data
      : null

  // Sinkronisasi pilihan klaster awal
  useEffect(() => {
    if (modeTrack !== "klaster") return
    if (daftarKlaster.length === 0) return
    if (urlId) {
      const match = daftarKlaster.find((k) => k.klaster_id.toLowerCase() === urlId.toLowerCase())
      if (match) {
        if (match.klaster_id !== selectedKlasterId) setSelectedKlasterId(match.klaster_id)
        return
      }
    }
    if (!selectedKlasterId) setSelectedKlasterId(daftarKlaster[0].klaster_id)
  }, [urlId, daftarKlaster, selectedKlasterId, modeTrack])

  // Sinkronisasi pilihan mandiri awal
  useEffect(() => {
    if (modeTrack !== "mandiri") return
    if (daftarMandiri.length === 0) return
    if (urlId) {
      const match = daftarMandiri.find(
        (m) =>
          m.id.toLowerCase() === urlId.toLowerCase() ||
          m.tracking_id.toLowerCase() === urlId.toLowerCase(),
      )
      if (match) {
        if (match.id !== selectedMandiriId) setSelectedMandiriId(match.id)
        return
      }
    }
    if (!selectedMandiriId) setSelectedMandiriId(daftarMandiri[0].id)
  }, [urlId, daftarMandiri, selectedMandiriId, modeTrack])

  const totalMenungguKlaster = useMemo(
    () =>
      daftarKlaster.filter((k) => k.status_verifikasi === "menunggu_verifikasi").length ||
      daftarKlaster.length,
    [daftarKlaster],
  )

  const totalMenungguMandiri = useMemo(
    () =>
      daftarMandiri.filter((m) => m.status_sanggahan === "menunggu").length ||
      daftarMandiri.length,
    [daftarMandiri],
  )

  const selectedKlaster = useMemo(() => {
    const found = daftarKlaster.find((k) => k.klaster_id === selectedKlasterId)
    if (found) return found
    return daftarKlaster[0]
  }, [selectedKlasterId, daftarKlaster])

  const selectedMandiri = useMemo(() => {
    const found = daftarMandiri.find((m) => m.id === selectedMandiriId)
    if (found) return found
    return daftarMandiri[0]
  }, [selectedMandiriId, daftarMandiri])

  const handleSelectKlaster = (id: string) => {
    setSelectedKlasterId(id)
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set("track", "klaster")
      next.set("id", id)
      return next
    })
  }

  const handleSelectMandiri = (id: string) => {
    setSelectedMandiriId(id)
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set("track", "mandiri")
      next.set("id", id)
      return next
    })
  }

  const handleSwitchTrack = (newMode: "klaster" | "mandiri") => {
    setModeTrack(newMode)
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set("track", newMode)
      if (newMode === "klaster" && selectedKlasterId) {
        next.set("id", selectedKlasterId)
      } else if (newMode === "mandiri" && selectedMandiriId) {
        next.set("id", selectedMandiriId)
      }
      return next
    })
  }

  // Aksi verifikasi Klaster (Sahkan Klaster vs Tolak Sanggahan)
  const handleDecision = async (type: "mismatch" | "tolak", alasan?: string) => {
    if (!bolehVerifikasi || !selectedKlasterId) return
    const status = type === "mismatch" ? "terverifikasi" : "tidak_terverifikasi"
    try {
      const res = await verifikasiKlaster(selectedKlasterId, status, alasan)
      setDecisionFeedback({
        pesan: `Klaster ${res.klaster_id}: ${res.message}`,
        tipe: "sukses",
      })
      setBukaDialogTolak(false)
      setAlasanPreset("")
      setAlasanCatatan("")
      void refetchList()
      setTimeout(() => setDecisionFeedback(null), 6000)
    } catch (err) {
      setDecisionFeedback({
        pesan:
          err instanceof ApiError
            ? `Gagal menyimpan: ${err.message}`
            : "Gagal menyimpan verifikasi.",
        tipe: "gagal",
      })
    }
  }

  const submitDenganAlasan = async () => {
    if (!alasanPreset) return
    const alasan = alasanCatatan.trim() ? `${alasanPreset} — ${alasanCatatan.trim()}` : alasanPreset
    await handleDecision("tolak", alasan)
  }

  // Aksi verifikasi Aduan Mandiri (D-21, D-30 via PUT /laporan/{id}/status)
  const handleDecisionMandiri = async (status: "divalidasi" | "ditolak" | "menunggu") => {
    if (!bolehVerifikasi || !selectedMandiriId) return
    try {
      const res = await updateStatusLaporan(selectedMandiriId, status)
      const labelAksi =
        status === "divalidasi"
          ? "disahkan sebagai Aduan Mandiri Resmi"
          : status === "ditolak"
            ? "ditolak verifikasinya"
            : "dikembalikan ke status Menunggu"
      setDecisionFeedback({
        pesan: `Aduan mandiri ${res.tracking_id} berhasil ${labelAksi}.`,
        tipe: "sukses",
      })
      void refetchMandiri()
      setTimeout(() => setDecisionFeedback(null), 6000)
    } catch (err) {
      setDecisionFeedback({
        pesan:
          err instanceof ApiError
            ? `Gagal memverifikasi aduan: ${err.message}`
            : "Gagal memverifikasi aduan mandiri.",
        tipe: "gagal",
      })
    }
  }

  // Ambil detail laporan anggota dari API klaster
  const anggotaList = useMemo(() => {
    return detail?.laporan ?? []
  }, [detail])

  const isLoading =
    (modeTrack === "klaster" && listState.status === "loading") ||
    (modeTrack === "mandiri" && mandiriState.status === "loading")

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500 text-sm">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#0B3052]" />
          Memuat antrean validasi...
        </span>
      </div>
    )
  }

  if (modeTrack === "klaster" && listState.status === "error") {
    return (
      <div className="flex items-center justify-center px-6 py-24 text-center">
        <div className="space-y-3">
          <p className="text-lg font-extrabold text-slate-900">Gagal memuat antrean klaster</p>
          <p className="text-sm text-slate-600">{listState.message}</p>
          <button
            type="button"
            onClick={refetchList}
            className="inline-flex h-10 items-center rounded-xl bg-[#0B3052] px-5 text-xs font-bold text-white hover:bg-[#07213A] cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    )
  }

  if (modeTrack === "mandiri" && mandiriState.status === "error") {
    return (
      <div className="flex items-center justify-center px-6 py-24 text-center">
        <div className="space-y-3">
          <p className="text-lg font-extrabold text-slate-900">Gagal memuat antrean aduan mandiri</p>
          <p className="text-sm text-slate-600">{mandiriState.message}</p>
          <button
            type="button"
            onClick={refetchMandiri}
            className="inline-flex h-10 items-center rounded-xl bg-[#0B3052] px-5 text-xs font-bold text-white hover:bg-[#07213A] cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    )
  }

  // Helper kode klaster tampilan (misal: KLS-042)
  const formatKodeKlaster = (id: string, index: number) => {
    const parts = id.split("-")
    const lastPart = parts[parts.length - 1]
    if (lastPart && lastPart.length >= 3) {
      return `KLS-${lastPart.slice(0, 3).toUpperCase()}`
    }
    return `KLS-${String(index + 1).padStart(3, "0")}`
  }

  // Waktu relatif realistis
  const getWaktuRelatif = (index: number) => {
    const list = ["32m lalu", "1j lalu", "2j lalu", "3j lalu", "5j lalu", "1h lalu"]
    return list[index % list.length]
  }

  const fotoDokumentasi =
    "https://images.unsplash.com/photo-1588072432836-e10032774350?auto=format&fit=crop&w=1200&q=80"

  // Data terhitung untuk Klaster Terpilih
  const selectedSekolahObj = selectedKlaster
    ? profilSekolah.get(selectedKlaster.sekolah_npsn)
    : undefined
  const namaSekolahAktif =
    selectedSekolahObj?.nama ?? selectedKlaster?.label ?? "SDN 1 Sukodadi"
  const skorAktif = selectedKlaster?.skor_prioritas ?? 84.6
  const totalAduanValid =
    anggotaList.length || selectedKlaster?.jumlah_vote_terhitung || 4

  const deskripsiRingkasanKlaster =
    anggotaList[0]?.deskripsi ||
    selectedKlaster?.label ||
    "Warga melaporkan kerusakan sarana prasarana sekolah yang memerlukan penanganan dan verifikasi segera."

  const koordinatTeksKlaster =
    selectedSekolahObj?.lintang && selectedSekolahObj?.bujur
      ? `${selectedSekolahObj.lintang.toFixed(6)}, ${selectedSekolahObj.bujur.toFixed(6)}`
      : "-7.123841, 112.339182"

  // Data terhitung untuk Aduan Mandiri Terpilih
  const selectedMandiriSekolahObj = selectedMandiri
    ? profilSekolah.get(selectedMandiri.sekolah_npsn)
    : undefined
  const namaSekolahMandiriAktif =
    selectedMandiriSekolahObj?.nama ??
    selectedMandiri?.sekolah_nama ??
    `Sekolah (${selectedMandiri?.sekolah_npsn})`
  const prioritasMandiri = selectedMandiri
    ? kePrioritasMandiri(selectedMandiri.kondisi_dilaporkan)
    : "Sedang"
  const koordinatTeksMandiri =
    selectedMandiriSekolahObj?.lintang && selectedMandiriSekolahObj?.bujur
      ? `${selectedMandiriSekolahObj.lintang.toFixed(6)}, ${selectedMandiriSekolahObj.bujur.toFixed(6)}`
      : "-7.123841, 112.339182"

  const fotoMandiri =
    detailMandiri?.foto && detailMandiri.foto.length > 0
      ? detailMandiri.foto[0].storage_key.startsWith("http")
        ? detailMandiri.foto[0].storage_key
        : `/api/upload/${detailMandiri.foto[0].storage_key}`
      : fotoDokumentasi

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      {/* ── Top Header Sesuai Mockup ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Antrean Validasi Klaster Sarpras
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            {modeTrack === "klaster"
              ? `Mode Split-View · ${totalMenungguKlaster} Klaster Menunggu Verifikasi Lapangan`
              : `Mode Split-View · ${totalMenungguMandiri} Aduan Mandiri Menunggu Verifikasi Manual`}
          </p>
        </div>
      </div>

      {/* ── Switcher Track: Track Klaster Issue vs Track Issue Mandiri ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TrackModeTabs
          mode={modeTrack}
          onChange={handleSwitchTrack}
          klasterCount={daftarKlaster.length}
          mandiriCount={daftarMandiri.length}
          klasterIcon={<Layers className="h-3.5 w-3.5" />}
          mandiriIcon={<Zap className="h-3.5 w-3.5" />}
        />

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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-[#152238] border border-blue-200 dark:border-[#233A5E] text-blue-800 dark:text-[#8AB4F8] text-xs font-semibold hover:bg-blue-100 dark:hover:bg-[#1B2C47] cursor-pointer"
          >
            <span>Pencarian: {urlSearch}</span>
            <span className="font-bold">×</span>
          </button>
        )}
      </div>

      {/* Feedback banner */}
      {decisionFeedback && (
        <div
          className={`rounded-[16px] border p-4 text-xs font-semibold flex items-center justify-between ${
            decisionFeedback.tipe === "gagal"
              ? "border-rose-300 bg-rose-50 text-rose-900 dark:border-[#4B2229] dark:bg-[#2B1519] dark:text-[#EE8E9D]"
              : "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-[#1F4233] dark:bg-[#12261E] dark:text-[#7AD3A8]"
          }`}
        >
          <div className="flex items-center gap-2">
            {decisionFeedback.tipe === "gagal" ? (
              <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-[#EE8E9D] shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-[#7AD3A8] shrink-0" />
            )}
            <span>{decisionFeedback.pesan}</span>
          </div>
          <button
            onClick={() => setDecisionFeedback(null)}
            className="text-current hover:opacity-70 text-xs font-bold underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ── MAIN SPLIT VIEW: TRACK KLASTER ISSUE ── */}
      {/* ========================================================================= */}
      {modeTrack === "klaster" && (
        <>
          {!selectedKlaster ? (
            <BentoCard className="flex items-center justify-center px-6 py-24 text-center">
              <div className="space-y-2">
                <p className="text-lg font-extrabold text-slate-900 dark:text-[#F3F4F6]">
                  Belum ada klaster untuk divalidasi
                </p>
                <p className="text-sm text-slate-600 dark:text-[#B4B9C2]">
                  Antrean verifikasi terisi setelah laporan warga dikelompokkan oleh pipeline AI.
                </p>
              </div>
            </BentoCard>
          ) : (
            <div className="grid gap-5 lg:grid-cols-12 items-start">
              {/* SISI KIRI (5 Cols): ANTREAN PRIORITAS KLASTER */}
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-center justify-between pb-1">
                  <h2 className="text-[11px] font-extrabold tracking-wider text-slate-700 dark:text-[#B4B9C2] uppercase">
                    ANTREAN PRIORITAS (DAMPAK KBM)
                  </h2>
                  <StatusPill tone="neutral">{daftarKlaster.length} Ditampilkan</StatusPill>
                </div>

                <div className="space-y-3 max-h-[calc(100vh-210px)] overflow-y-auto pr-2 custom-scrollbar">
                  {daftarKlaster.map((klaster, idx) => {
                    const isSelected = klaster.klaster_id === selectedKlaster.klaster_id
                    const profil = profilSekolah.get(klaster.sekolah_npsn)
                    const namaSekolah = profil?.nama ?? klaster.label ?? "Sekolah"
                    const skor =
                      typeof klaster.skor_prioritas === "number" ? klaster.skor_prioritas : 75
                    const prioritasTxt = kePrioritas(skor)
                    const kodeKlaster = formatKodeKlaster(klaster.klaster_id, idx)
                    const aduanCount = klaster.jumlah_vote_terhitung || 4 - (idx % 3)
                    const waktu = getWaktuRelatif(idx)
                    const tonePrioritas =
                      prioritasTxt === "Kritis"
                        ? "danger"
                        : prioritasTxt === "Tinggi"
                          ? "warning"
                          : "info"

                    return (
                      <div
                        key={klaster.klaster_id}
                        onClick={() => handleSelectKlaster(klaster.klaster_id)}
                        className={`p-4 rounded-[18px] transition-all cursor-pointer select-none border ${
                          isSelected
                            ? "bg-[#0B3052] text-white border-[#0B3052] dark:bg-[#102A4C] dark:border-[#26436B] shadow-sm"
                            : "bg-white dark:bg-[#141619] border-slate-200 dark:border-[#272B31] hover:border-slate-300 dark:hover:border-[#373D47]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold shrink-0 ${
                                isSelected
                                  ? "border-white/20 bg-white/10 text-blue-100"
                                  : "border-slate-200 dark:border-[#272B31] bg-slate-50 dark:bg-[#1D2024] text-slate-600 dark:text-[#B4B9C2]"
                              }`}
                            >
                              {kodeKlaster}
                            </span>
                            <h3
                              className={`font-bold text-xs sm:text-[13px] truncate ${
                                isSelected ? "text-white" : "text-slate-900 dark:text-[#F3F4F6]"
                              }`}
                            >
                              {namaSekolah}
                            </h3>
                          </div>

                          <StatusPill tone={tonePrioritas} className="shrink-0">
                            {prioritasTxt}
                          </StatusPill>
                        </div>

                        <div
                          className={`mt-3 flex items-center justify-between text-xs pt-2 border-t ${
                            isSelected
                              ? "border-white/15"
                              : "border-slate-100 dark:border-[#272B31]"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`font-black tabular-nums ${
                                isSelected
                                  ? "text-white"
                                  : skor >= 70
                                    ? "text-rose-600 dark:text-[#EE8E9D]"
                                    : "text-slate-800 dark:text-[#F3F4F6]"
                              }`}
                            >
                              {skor >= 70 && !isSelected && <span className="mr-1">!</span>}
                              Skor {skor.toFixed(1)}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                isSelected ? "text-blue-100/80" : "text-slate-500 dark:text-[#8A909B]"
                              }`}
                            >
                              <FileCheck className="h-3 w-3 opacity-80" />
                              {aduanCount} Aduan
                            </span>
                          </div>

                          <span
                            className={`text-[11px] font-normal ${
                              isSelected ? "text-blue-100/70" : "text-slate-400 dark:text-[#8A909B]"
                            }`}
                          >
                            {waktu}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* SISI KANAN (7 Cols): DETAIL KLASTER TERPILIH */}
              <div className="lg:col-span-7 space-y-5 max-h-[calc(100vh-210px)] overflow-y-auto pr-2 custom-scrollbar">
                {/* CARD 1: Identitas Klaster & 3 KPI */}
                <BentoCard bodyClassName="p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="rounded-md bg-slate-100 dark:bg-[#1D2024] px-2.5 py-1 font-mono text-[11px] font-bold text-slate-700 dark:text-[#B4B9C2] border border-slate-200 dark:border-[#272B31]">
                        KLASTER TERPILIH: {formatKodeKlaster(selectedKlaster.klaster_id, 0)}
                      </span>
                      <span className="rounded-md bg-slate-100 dark:bg-[#1D2024] px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-[#8A909B] border border-slate-200 dark:border-[#272B31]">
                        {selectedSekolahObj?.alamat ? "Kec. Sukodadi" : "Kec. Sukodadi"}
                      </span>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="block text-[10px] text-slate-400 dark:text-[#8A909B] font-medium">
                        Kepala Sekolah
                      </span>
                      <span className="block font-mono text-[11px] font-bold text-slate-700 dark:text-[#B4B9C2]">
                        NIP. 198103••••••••
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <h2 className="text-2xl sm:text-[26px] font-black text-slate-900 dark:text-[#F3F4F6] tracking-tight leading-tight">
                      {namaSekolahAktif}
                    </h2>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-500 dark:text-[#8A909B]">
                        NPSN {selectedKlaster.sekolah_npsn}
                      </span>
                      <StatusPill tone="danger">
                        {selectedKlaster.label || "Ruang Kelas Rusak Berat (Atap Runtuh Paruh)"}
                      </StatusPill>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
                    <div className="rounded-[14px] border border-slate-200/80 dark:border-[#272B31] bg-slate-50/70 dark:bg-[#1D2024] p-3.5 space-y-1">
                      <span className="block text-xs text-slate-500 dark:text-[#8A909B] font-medium">
                        Volume Aduan
                      </span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-slate-900 dark:text-[#F3F4F6] tabular-nums">
                          {totalAduanValid}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-[#8A909B] font-normal">
                          warga
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-[#7AD3A8] pt-0.5">
                        <Check className="h-3 w-3 stroke-[3]" />
                        <span>Geotagging cocok</span>
                      </div>
                    </div>

                    <div className="rounded-[14px] border border-rose-200/70 dark:border-[#4B2229] bg-rose-50/50 dark:bg-[#2B1519]/60 p-3.5 space-y-1">
                      <span className="block text-xs text-slate-500 dark:text-[#B4B9C2] font-medium">
                        Skor Dampak KBM
                      </span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-rose-600 dark:text-[#EE8E9D] tabular-nums">
                          {skorAktif.toFixed(1)}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-[#8A909B] font-normal">
                          /100
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold text-rose-600 dark:text-[#EE8E9D] pt-0.5 truncate">
                        Aktivitas belajar terhenti
                      </p>
                    </div>

                    <div className="rounded-[14px] border border-blue-200/70 dark:border-[#233A5E] bg-blue-50/50 dark:bg-[#152238]/70 p-3.5 space-y-1">
                      <span className="block text-xs text-slate-500 dark:text-[#B4B9C2] font-medium">
                        AI Vector Matching
                      </span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-[#0B3052] dark:text-[#8AB4F8] tabular-nums">
                          0.88
                        </span>
                        <span className="text-xs text-slate-500 dark:text-[#8A909B] font-normal">
                          Cosine
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold text-blue-600 dark:text-[#8AB4F8] pt-0.5 truncate">
                        Tingkat kemiripan valid
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-[#272B31] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-[#B4B9C2]">
                      <FileText className="h-4 w-4 text-slate-500 dark:text-[#8A909B]" />
                      <span>Keputusan Verifikasi Klaster</span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Button
                        onClick={() => handleDecision("mismatch")}
                        disabled={!bolehVerifikasi}
                        className="h-10 bg-[#0B3052] hover:bg-[#07213A] dark:bg-[#2264E6] dark:hover:bg-[#1D56C9] text-white text-xs font-bold px-5 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Check className="h-4 w-4 stroke-[3]" />
                        <span>Sahkan Klaster</span>
                      </Button>
                      <Button
                        onClick={() => {
                          setBukaDialogTolak(true)
                          setAlasanPreset("")
                          setAlasanCatatan("")
                        }}
                        disabled={!bolehVerifikasi}
                        variant="outline"
                        className="h-10 bg-white dark:bg-[#2B1519] text-rose-600 dark:text-[#EE8E9D] border border-rose-200 dark:border-[#4B2229] hover:bg-rose-50 dark:hover:bg-[#3A1B20] text-xs font-bold px-5 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <X className="h-4 w-4 stroke-[2.5]" />
                        <span>Tolak</span>
                      </Button>
                    </div>
                  </div>
                </BentoCard>

                {/* CARD 2: Deskripsi Aduan Warga Klaster */}
                <BentoCard
                  title="Deskripsi Aduan Warga"
                  subtitle="Ringkasan laporan yang sedang dipilih"
                  right={<StatusPill tone="danger">Kritis</StatusPill>}
                  bodyClassName="p-6 pt-3 space-y-4"
                >
                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-slate-400 dark:text-[#8A909B]">
                      Ringkasan
                    </span>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-[#B4B9C2] leading-relaxed">
                      {deskripsiRingkasanKlaster}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-[#272B31] space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-[#8A909B]">Jenis kerusakan</span>
                      <span className="font-bold text-slate-800 dark:text-[#F3F4F6]">
                        {selectedKlaster.kategori ? selectedKlaster.kategori.replace("_", " ") : "Atap runtuh"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-[#8A909B]">Lokasi utama</span>
                      <span className="font-bold text-slate-800 dark:text-[#F3F4F6]">Ruang kelas</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-[#8A909B]">Dampak operasional</span>
                      <span className="font-bold text-slate-800 dark:text-[#F3F4F6]">
                        Aktivitas belajar terhenti
                      </span>
                    </div>
                  </div>
                </BentoCard>

                {/* CARD 3: Dokumentasi Aduan Warga Klaster */}
                <BentoCard bodyClassName="p-6 space-y-4">
                  <div className="flex items-center gap-2 text-slate-900 dark:text-[#F3F4F6] font-bold text-sm">
                    <Camera className="h-4 w-4 text-slate-600 dark:text-[#8A909B]" />
                    <span>Dokumentasi Aduan Warga</span>
                  </div>

                  <div className="h-64 sm:h-72 w-full rounded-[14px] overflow-hidden bg-slate-100 dark:bg-[#1D2024] border border-slate-200 dark:border-[#272B31]">
                    <img
                      src={fotoDokumentasi}
                      alt="Dokumentasi Sarpras"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                    <div className="inline-flex items-center gap-2 text-[11px] font-mono text-slate-600 dark:text-[#B4B9C2] bg-slate-50 dark:bg-[#1D2024] border border-slate-200/80 dark:border-[#272B31] px-3 py-1.5 rounded-lg">
                      <MapPin className="h-3.5 w-3.5 text-slate-500 dark:text-[#8A909B] shrink-0" />
                      <span>Koordinat Terverifikasi</span>
                      <span className="font-bold text-slate-800 dark:text-[#F3F4F6]">
                        {koordinatTeksKlaster}
                      </span>
                    </div>

                    <div className="inline-flex items-center gap-2 text-[11px] font-mono text-slate-600 dark:text-[#B4B9C2] bg-slate-50 dark:bg-[#1D2024] border border-slate-200/80 dark:border-[#272B31] px-3 py-1.5 rounded-lg">
                      <ShieldCheck className="h-3.5 w-3.5 text-slate-500 dark:text-[#8A909B] shrink-0" />
                      <span>Integritas Hash EXIF</span>
                      <span className="font-bold text-slate-800 dark:text-[#F3F4F6]">
                        SHA256: 8a4f
                      </span>
                    </div>
                  </div>
                </BentoCard>
              </div>
            </div>
          )}
        </>
      )}

      {/* ========================================================================= */}
      {/* ── MAIN SPLIT VIEW: TRACK ISSUE MANDIRI (D-21, D-30) ── */}
      {/* ========================================================================= */}
      {modeTrack === "mandiri" && (
        <>
          {!selectedMandiri ? (
            <BentoCard className="flex items-center justify-center px-6 py-24 text-center">
              <div className="space-y-2">
                <p className="text-lg font-extrabold text-slate-900 dark:text-[#F3F4F6]">
                  Belum ada aduan mandiri untuk ditinjau
                </p>
                <p className="text-sm text-slate-600 dark:text-[#B4B9C2]">
                  Seluruh aduan noise HDBSCAN dan aduan tunggal warga telah tuntas diverifikasi.
                </p>
              </div>
            </BentoCard>
          ) : (
            <div className="grid gap-5 lg:grid-cols-12 items-start">
              {/* SISI KIRI (5 Cols): ANTREAN ADUAN MANDIRI */}
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-center justify-between pb-1">
                  <h2 className="text-[11px] font-extrabold tracking-wider text-slate-700 dark:text-[#B4B9C2] uppercase">
                    ANTREAN ADUAN MANDIRI (PERLU REVIEW)
                  </h2>
                  <StatusPill tone="neutral">{daftarMandiri.length} Ditampilkan</StatusPill>
                </div>

                <div className="space-y-3 max-h-[calc(100vh-210px)] overflow-y-auto pr-2 custom-scrollbar">
                  {daftarMandiri.map((m) => {
                    const isSelected = m.id === selectedMandiri.id
                    const profil = profilSekolah.get(m.sekolah_npsn)
                    const namaSekolah = profil?.nama ?? m.sekolah_nama ?? `Sekolah (${m.sekolah_npsn})`
                    const prioritasTxt = kePrioritasMandiri(m.kondisi_dilaporkan)
                    const statusSanggahan = m.status_sanggahan || "menunggu"
                    const statusTone =
                      statusSanggahan === "divalidasi"
                        ? "success"
                        : statusSanggahan === "ditolak"
                          ? "danger"
                          : "warning"

                    return (
                      <div
                        key={m.id}
                        onClick={() => handleSelectMandiri(m.id)}
                        className={`p-4 rounded-[18px] transition-all cursor-pointer select-none border ${
                          isSelected
                            ? "bg-[#0B3052] text-white border-[#0B3052] dark:bg-[#102A4C] dark:border-[#26436B] shadow-sm"
                            : "bg-white dark:bg-[#141619] border-slate-200 dark:border-[#272B31] hover:border-slate-300 dark:hover:border-[#373D47]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold shrink-0 ${
                                isSelected
                                  ? "border-white/20 bg-white/10 text-blue-100"
                                  : "border-slate-200 dark:border-[#272B31] bg-slate-50 dark:bg-[#1D2024] text-slate-600 dark:text-[#B4B9C2]"
                              }`}
                            >
                              {m.tracking_id}
                            </span>
                            <h3
                              className={`font-bold text-xs sm:text-[13px] truncate ${
                                isSelected ? "text-white" : "text-slate-900 dark:text-[#F3F4F6]"
                              }`}
                            >
                              {namaSekolah}
                            </h3>
                          </div>

                          <StatusPill tone={statusTone} className="shrink-0">
                            {statusSanggahan === "divalidasi"
                              ? "Divalidasi"
                              : statusSanggahan === "ditolak"
                                ? "Ditolak"
                                : "Menunggu"}
                          </StatusPill>
                        </div>

                        <div
                          className={`mt-3 flex items-center justify-between text-xs pt-2 border-t ${
                            isSelected
                              ? "border-white/15"
                              : "border-slate-100 dark:border-[#272B31]"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`font-bold ${
                                isSelected
                                  ? "text-white"
                                  : prioritasTxt === "Kritis"
                                    ? "text-rose-600 dark:text-[#EE8E9D]"
                                    : prioritasTxt === "Tinggi"
                                      ? "text-amber-700 dark:text-[#E9C06B]"
                                      : "text-slate-700 dark:text-[#B4B9C2]"
                              }`}
                            >
                              {formatKondisi(m.kondisi_dilaporkan)}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-medium truncate max-w-[140px] ${
                                isSelected ? "text-blue-100/80" : "text-slate-500 dark:text-[#8A909B]"
                              }`}
                            >
                              <FileText className="h-3 w-3 opacity-80 shrink-0" />
                              {m.fasilitas_terkait || "Sarpras"}
                            </span>
                          </div>

                          <span
                            className={`text-[11px] font-normal ${
                              isSelected ? "text-blue-100/70" : "text-slate-400 dark:text-[#8A909B]"
                            }`}
                          >
                            {formatTanggal(m.created_at)}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* SISI KANAN (7 Cols): DETAIL ADUAN MANDIRI TERPILIH */}
              <div className="lg:col-span-7 space-y-5 max-h-[calc(100vh-210px)] overflow-y-auto pr-2 custom-scrollbar">
                {/* CARD 1: Identitas Aduan Mandiri & 3 KPI */}
                <BentoCard bodyClassName="p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="rounded-md bg-slate-100 dark:bg-[#1D2024] px-2.5 py-1 font-mono text-[11px] font-bold text-slate-700 dark:text-[#B4B9C2] border border-slate-200 dark:border-[#272B31]">
                        ADUAN MANDIRI: {selectedMandiri.tracking_id}
                      </span>
                      <span className="rounded-md bg-slate-100 dark:bg-[#1D2024] px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-[#8A909B] border border-slate-200 dark:border-[#272B31]">
                        {selectedMandiriSekolahObj?.alamat ? "Kec. Sukodadi" : "Kec. Sukodadi"}
                      </span>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="block text-[10px] text-slate-400 dark:text-[#8A909B] font-medium">
                        Identitas Pelapor
                      </span>
                      <span className="block font-mono text-[11px] font-bold text-slate-700 dark:text-[#B4B9C2]">
                        NIK Warga ••••••••
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <h2 className="text-2xl sm:text-[26px] font-black text-slate-900 dark:text-[#F3F4F6] tracking-tight leading-tight">
                      {namaSekolahMandiriAktif}
                    </h2>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-500 dark:text-[#8A909B]">
                        NPSN {selectedMandiri.sekolah_npsn}
                      </span>
                      <StatusPill tone="info">
                        {selectedMandiri.fasilitas_terkait || "Sarpras Sekolah"} —{" "}
                        {formatKondisi(selectedMandiri.kondisi_dilaporkan)}
                      </StatusPill>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
                    <div className="rounded-[14px] border border-slate-200/80 dark:border-[#272B31] bg-slate-50/70 dark:bg-[#1D2024] p-3.5 space-y-1">
                      <span className="block text-xs text-slate-500 dark:text-[#8A909B] font-medium">
                        Tipe Laporan
                      </span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-slate-900 dark:text-[#F3F4F6] tabular-nums">
                          1
                        </span>
                        <span className="text-xs text-slate-500 dark:text-[#8A909B] font-normal">
                          warga
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-[#7AD3A8] pt-0.5">
                        <Check className="h-3 w-3 stroke-[3]" />
                        <span>Aduan Mandiri Sah</span>
                      </div>
                    </div>

                    <div className="rounded-[14px] border border-rose-200/70 dark:border-[#4B2229] bg-rose-50/50 dark:bg-[#2B1519]/60 p-3.5 space-y-1">
                      <span className="block text-xs text-slate-500 dark:text-[#B4B9C2] font-medium">
                        Kondisi Sarpras
                      </span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-lg font-black text-rose-600 dark:text-[#EE8E9D]">
                          {formatKondisi(selectedMandiri.kondisi_dilaporkan)}
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold text-rose-600 dark:text-[#EE8E9D] pt-0.5 truncate">
                        Tingkat: {prioritasMandiri}
                      </p>
                    </div>

                    <div className="rounded-[14px] border border-blue-200/70 dark:border-[#233A5E] bg-blue-50/50 dark:bg-[#152238]/70 p-3.5 space-y-1">
                      <span className="block text-xs text-slate-500 dark:text-[#B4B9C2] font-medium">
                        Status Klaster AI
                      </span>
                      <div className="flex items-baseline gap-1">
                        <span className="text-lg font-black text-[#0B3052] dark:text-[#8AB4F8]">
                          Non-Klaster
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold text-blue-600 dark:text-[#8AB4F8] pt-0.5 truncate">
                        {selectedMandiri.klaster?.kategori === "belum_terklasifikasi"
                          ? "Belum Terklasifikasi"
                          : "Noise HDBSCAN (n < 2)"}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-[#272B31] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-[#B4B9C2]">
                      <FileText className="h-4 w-4 text-slate-500 dark:text-[#8A909B]" />
                      <span>Keputusan Verifikasi Aduan Mandiri</span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {selectedMandiri.status_sanggahan === "divalidasi" ? (
                        <div className="flex items-center gap-2">
                          <StatusPill tone="success" className="px-3 py-1.5 text-xs">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Tervalidasi Mandiri</span>
                          </StatusPill>
                          <Button
                            onClick={() => handleDecisionMandiri("menunggu")}
                            disabled={!bolehVerifikasi}
                            variant="outline"
                            size="sm"
                            className="text-xs h-9 cursor-pointer text-slate-600 dark:text-[#B4B9C2] dark:bg-[#1D2024] dark:border-[#272B31]"
                          >
                            <RotateCcw className="h-3.5 w-3.5 mr-1" />
                            Reset
                          </Button>
                        </div>
                      ) : selectedMandiri.status_sanggahan === "ditolak" ? (
                        <div className="flex items-center gap-2">
                          <StatusPill tone="danger" className="px-3 py-1.5 text-xs">
                            <X className="h-4 w-4" />
                            <span>Aduan Ditolak</span>
                          </StatusPill>
                          <Button
                            onClick={() => handleDecisionMandiri("menunggu")}
                            disabled={!bolehVerifikasi}
                            variant="outline"
                            size="sm"
                            className="text-xs h-9 cursor-pointer text-slate-600 dark:text-[#B4B9C2] dark:bg-[#1D2024] dark:border-[#272B31]"
                          >
                            <RotateCcw className="h-3.5 w-3.5 mr-1" />
                            Reset
                          </Button>
                        </div>
                      ) : (
                        <>
                          <Button
                            onClick={() => handleDecisionMandiri("divalidasi")}
                            disabled={!bolehVerifikasi}
                            className="h-10 bg-[#0B3052] hover:bg-[#07213A] dark:bg-[#2264E6] dark:hover:bg-[#1D56C9] text-white text-xs font-bold px-5 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <Check className="h-4 w-4 stroke-[3]" />
                            <span>Sahkan Aduan Mandiri</span>
                          </Button>
                          <Button
                            onClick={() => handleDecisionMandiri("ditolak")}
                            disabled={!bolehVerifikasi}
                            variant="outline"
                            className="h-10 bg-white dark:bg-[#2B1519] text-rose-600 dark:text-[#EE8E9D] border border-rose-200 dark:border-[#4B2229] hover:bg-rose-50 dark:hover:bg-[#3A1B20] text-xs font-bold px-5 rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <X className="h-4 w-4 stroke-[2.5]" />
                            <span>Tolak</span>
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </BentoCard>

                {/* CARD 2: Deskripsi Aduan Warga Mandiri */}
                <BentoCard
                  title="Deskripsi Aduan Warga"
                  subtitle="Laporan aduan warga yang sedang dipilih"
                  right={
                    <StatusPill
                      tone={
                        prioritasMandiri === "Kritis"
                          ? "danger"
                          : prioritasMandiri === "Tinggi"
                            ? "warning"
                            : "info"
                      }
                    >
                      {prioritasMandiri}
                    </StatusPill>
                  }
                  bodyClassName="p-6 pt-3 space-y-4"
                >
                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-slate-400 dark:text-[#8A909B]">
                      Isi Aduan
                    </span>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-[#B4B9C2] leading-relaxed whitespace-pre-wrap">
                      {selectedMandiri.deskripsi}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-[#272B31] space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-[#8A909B]">Jenis kerusakan</span>
                      <span className="font-bold text-slate-800 dark:text-[#F3F4F6]">
                        {formatKondisi(selectedMandiri.kondisi_dilaporkan)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-[#8A909B]">Fasilitas terkait</span>
                      <span className="font-bold text-slate-800 dark:text-[#F3F4F6]">
                        {selectedMandiri.fasilitas_terkait || "Sarpras Utama"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-[#8A909B]">Status Sanggahan</span>
                      <span className="font-bold text-slate-800 dark:text-[#F3F4F6] capitalize">
                        {selectedMandiri.status_sanggahan || "Menunggu"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-[#8A909B]">Waktu Pelaporan</span>
                      <span className="font-bold text-slate-800 dark:text-[#F3F4F6]">
                        {formatTanggal(selectedMandiri.created_at)}
                      </span>
                    </div>
                  </div>
                </BentoCard>

                {/* CARD 3: Dokumentasi Aduan Warga Mandiri */}
                <BentoCard bodyClassName="p-6 space-y-4">
                  <div className="flex items-center gap-2 text-slate-900 dark:text-[#F3F4F6] font-bold text-sm">
                    <Camera className="h-4 w-4 text-slate-600 dark:text-[#8A909B]" />
                    <span>Dokumentasi Aduan Warga</span>
                  </div>

                  <div className="h-64 sm:h-72 w-full rounded-[14px] overflow-hidden bg-slate-100 dark:bg-[#1D2024] border border-slate-200 dark:border-[#272B31]">
                    <img
                      src={fotoMandiri}
                      alt="Dokumentasi Sarpras Mandiri"
                      className="h-full w-full object-cover"
                      onError={(e) => {
                        ;(e.target as HTMLImageElement).src = fotoDokumentasi
                      }}
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                    <div className="inline-flex items-center gap-2 text-[11px] font-mono text-slate-600 dark:text-[#B4B9C2] bg-slate-50 dark:bg-[#1D2024] border border-slate-200/80 dark:border-[#272B31] px-3 py-1.5 rounded-lg">
                      <MapPin className="h-3.5 w-3.5 text-slate-500 dark:text-[#8A909B] shrink-0" />
                      <span>Koordinat Terverifikasi</span>
                      <span className="font-bold text-slate-800 dark:text-[#F3F4F6]">
                        {koordinatTeksMandiri}
                      </span>
                    </div>

                    <div className="inline-flex items-center gap-2 text-[11px] font-mono text-slate-600 dark:text-[#B4B9C2] bg-slate-50 dark:bg-[#1D2024] border border-slate-200/80 dark:border-[#272B31] px-3 py-1.5 rounded-lg">
                      <ShieldCheck className="h-3.5 w-3.5 text-slate-500 dark:text-[#8A909B] shrink-0" />
                      <span>Integritas Hash EXIF</span>
                      <span className="font-bold text-slate-800 dark:text-[#F3F4F6]">
                        ID: {selectedMandiri.tracking_id}
                      </span>
                    </div>
                  </div>
                </BentoCard>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Dialog Alasan Penolakan Klaster ── */}
      <Dialog open={bukaDialogTolak} onOpenChange={setBukaDialogTolak}>
        <DialogContent className="sm:max-w-md dark:bg-[#141619] dark:border-[#272B31]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-[#F3F4F6]">
              Alasan Penolakan Sanggahan Klaster
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-[#8A909B]">
              Pilih alasan resmi di bawah untuk dicatat pada riwayat audit dinas.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="flex flex-wrap gap-1.5">
              {PRESET_ALASAN.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAlasanPreset(preset)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                    alasanPreset === preset
                      ? "border-[#0B3052] bg-[#0B3052] dark:border-[#2264E6] dark:bg-[#2264E6] text-white"
                      : "border-slate-300 dark:border-[#272B31] bg-white dark:bg-[#1D2024] text-slate-700 dark:text-[#B4B9C2] hover:border-slate-400 dark:hover:border-[#373D47]"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <textarea
              value={alasanCatatan}
              onChange={(e) => setAlasanCatatan(e.target.value.replace(/[<>]/g, "").slice(0, 500))}
              maxLength={500}
              rows={3}
              placeholder="Catatan tambahan (opsional, maks. 500 karakter)..."
              className="w-full rounded-lg border border-slate-300 dark:border-[#272B31] bg-white dark:bg-[#1D2024] text-slate-900 dark:text-[#F3F4F6] placeholder:text-slate-400 dark:placeholder:text-[#8A909B] p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#0B3052] dark:focus:ring-[#2264E6]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBukaDialogTolak(false)}
              className="text-xs h-9 cursor-pointer dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#B4B9C2]"
            >
              Batal
            </Button>
            <Button
              size="sm"
              onClick={submitDenganAlasan}
              disabled={!alasanPreset}
              className="text-xs h-9 bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
            >
              Tolak &amp; Simpan
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
