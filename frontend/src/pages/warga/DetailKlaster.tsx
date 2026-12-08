import { useState } from "react"
import { Link, useLocation, useParams, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import StatusBadge from "@/components/composite/StatusBadge"
import { useFetch } from "@/hooks/useFetch"
import { useAuth } from "@/context/AuthContext"
import { detailKlaster } from "@/lib/api/klaster"
import { statusVote, voteKlaster } from "@/lib/api/vote"
import { ApiError } from "@/lib/api/errors"
import {
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Inbox,
  ThumbsUp,
  CheckCircle2,
  Clock3,
  LogIn,
  AlertTriangle,
} from "@/components/ui/iconify-icons"

// Label kategori klaster — memakai taksonomi backend v1 (INTERFACES.md §5).
const KATEGORI_LABEL: Record<string, string> = {
  ruang_belajar: "Ruang Belajar",
  sanitasi_air: "Sanitasi & Air Bersih",
  utilitas: "Utilitas",
  akses_lahan: "Akses Lahan",
  penunjang: "Sarana Penunjang",
  belum_terklasifikasi: "Belum Terklasifikasi",
}

function formatTanggal(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })
}

function prioritasLabel(skor: number): string {
  if (skor >= 70) return "Prioritas Kritis"
  if (skor >= 40) return "Prioritas Sedang"
  return "Prioritas Rendah"
}

function prioritasBadgeCls(skor: number): string {
  if (skor >= 70) return "bg-rose-50 text-rose-800 border-rose-200"
  if (skor >= 40) return "bg-amber-50 text-amber-800 border-amber-200"
  return "bg-primary-light text-primary border-primary-border"
}

export default function DetailKlaster() {
  const { klasterId } = useParams<{ klasterId: string }>()
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const { state, refetch } = useFetch(
    () => detailKlaster(klasterId ?? ""),
    [klasterId],
  )

  // ── F3.2 (PAGE_STATES §A3) — status vote akun ini pada klaster ────────────
  const { state: voteState, refetch: refetchVote } = useFetch(
    () => (isAuthenticated && klasterId ? statusVote(klasterId) : Promise.resolve(null)),
    [klasterId, isAuthenticated],
  )

  const [konfirmasiOpen, setKonfirmasiOpen] = useState(false)
  const [submittingVote, setSubmittingVote] = useState(false)
  const [voteFeedback, setVoteFeedback] = useState<
    { pesan: string; tipe: "sukses" | "info" | "gagal" } | null
  >(null)

  const vote = voteState.status === "success" ? voteState.data : null
  const sudahVote = vote?.has_voted ?? false
  const voteLoading = voteState.status === "loading"

  const keLogin = () => {
    const redirect = encodeURIComponent(location.pathname + location.search)
    navigate(`/login?redirect=${redirect}`)
  }

  const kirimVote = async () => {
    if (!klasterId) return
    setSubmittingVote(true)
    setVoteFeedback(null)
    try {
      await voteKlaster(klasterId)
      setVoteFeedback({
        pesan: "Vote tercatat — dukunganmu menaikkan skor prioritas isu ini.",
        tipe: "sukses",
      })
      setKonfirmasiOpen(false)
      refetchVote()
      refetch()
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "ALREADY_VOTED") {
          setKonfirmasiOpen(false)
          setVoteFeedback({ pesan: "Anda sudah memberikan vote sebelumnya.", tipe: "info" })
          refetchVote()
          return
        }
        if (err.code === "UNAUTHORIZED") {
          setKonfirmasiOpen(false)
          keLogin()
          return
        }
        setVoteFeedback({ pesan: err.message, tipe: "gagal" })
        setKonfirmasiOpen(false)
        return
      }
      setVoteFeedback({ pesan: "Gagal mengirim vote. Coba lagi.", tipe: "gagal" })
      setKonfirmasiOpen(false)
    } finally {
      setSubmittingVote(false)
    }
  }

  // ── Memuat / gagal ────────────────────────────────────────────────────────
  if (state.status === "loading") {
    return (
      <div className="min-h-screen bg-[#F8FAFC] pb-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 space-y-5 animate-pulse">
          <div className="h-4 w-64 rounded bg-slate-200" />
          <div className="h-14 w-96 rounded-xl bg-slate-200" />
          <div className="h-36 rounded-2xl bg-white border border-slate-200/80" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 h-72 rounded-2xl bg-white border border-slate-200/80" />
            <div className="lg:col-span-4 h-72 rounded-2xl bg-white border border-slate-200/80" />
          </div>
        </div>
      </div>
    )
  }

  if (state.status === "error") {
    const notFound = state.code === "NOT_FOUND"
    return (
      <div className="bg-[#F8FAFC] min-h-screen flex items-center justify-center px-6">
        <div className="text-center space-y-4">
          <p className="text-2xl font-extrabold text-slate-900">
            {notFound ? "Klaster tidak ditemukan" : "Gagal memuat klaster"}
          </p>
          <p className="text-sm text-slate-500">
            {notFound ? (
              <>
                ID klaster <span className="font-mono font-semibold text-slate-700">{klasterId}</span> tidak terdaftar.
              </>
            ) : (
              state.message
            )}
          </p>
          <div className="flex justify-center gap-3">
            {!notFound && (
              <Button onClick={refetch} className="bg-primary hover:opacity-90 text-white text-sm">
                Coba Lagi
              </Button>
            )}
            <Link to="/sekolah">
              <Button variant="outline" className="text-sm">
                Kembali ke Direktori Sekolah
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (state.status === "empty") return null

  const klaster = state.data
  const laporanAnggota = klaster.laporan ?? []
  const kategoriLabel = KATEGORI_LABEL[klaster.kategori] ?? klaster.kategori
  const judulKlaster = klaster.label?.trim() ? klaster.label : kategoriLabel

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-16">
      {/* ── Breadcrumb bar ── */}
      <div className="border-b border-slate-200/80 bg-white py-3 text-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 flex-wrap gap-2 text-slate-500">
          <div className="flex items-center gap-1.5 font-medium min-w-0 flex-wrap">
            <Link to="/sekolah" className="text-slate-600 hover:text-primary transition-colors">
              Direktori Sekolah
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <Link
              to={`/sekolah/${klaster.sekolah_npsn}`}
              className="text-slate-600 hover:text-primary transition-colors truncate max-w-[240px]"
            >
              {klaster.sekolah_nama ?? klaster.sekolah_npsn}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="font-bold text-slate-900 font-mono text-[11px]">
              {klaster.klaster_id.slice(0, 8).toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 space-y-5 w-full">
        {/* ── Page Header (sesuai prototype W06) ── */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
              DETAIL KLASTER ISU
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Rincian Klaster &amp; Dukungan Warga
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Gabungan aduan lapangan untuk mendorong tindak lanjut Dinas Pendidikan.
            </p>
          </div>

          <Link to="/klaster" className="shrink-0">
            <Button
              variant="outline"
              className="rounded-xl border-slate-200 bg-white px-4 h-9 text-xs font-semibold text-primary hover:bg-slate-50 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Kembali ke Klaster Isu
            </Button>
          </Link>
        </div>

        {/* ── Klaster Header Card ── */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center rounded-full border border-primary-border bg-primary-light px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-primary">
                  {kategoriLabel}
                </span>
                <StatusBadge status={klaster.status_verifikasi} />
                <span className="font-mono text-[11px] text-slate-400">
                  ID: {klaster.klaster_id.slice(0, 8).toUpperCase()}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 capitalize">
                {judulKlaster}
              </h2>

              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <Link
                  to={`/sekolah/${klaster.sekolah_npsn}`}
                  className="font-semibold text-primary hover:underline"
                >
                  {klaster.sekolah_nama ?? klaster.sekolah_npsn} · NPSN {klaster.sekolah_npsn}
                </Link>
                <span className="text-slate-300">·</span>
                <span className="text-slate-500">
                  {laporanAnggota.length} laporan warga tergabung
                </span>
              </div>
            </div>

            {/* SkorBox */}
            <div
              className={`shrink-0 rounded-2xl border px-6 py-3.5 text-center ${prioritasBadgeCls(klaster.skor_prioritas)}`}
            >
              <span className="block text-[10px] font-bold tracking-wider uppercase">
                SKOR PRIORITAS
              </span>
              <span className="block text-3xl font-extrabold leading-tight tabular-nums">
                {klaster.skor_prioritas}
              </span>
              <span className="block text-[11px] font-bold">
                {prioritasLabel(klaster.skor_prioritas)}
              </span>
            </div>
          </div>
        </div>

        {/* ── 2-Column Split Grid (8:4 sesuai prototype W06) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Kolom Kiri (8 cols): Laporan Anggota Klaster */}
          <div className="lg:col-span-8 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Laporan Anggota Klaster
              </h2>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600 shrink-0 tabular-nums">
                {laporanAnggota.length} laporan
              </span>
            </div>

            {laporanAnggota.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] px-4 py-10 text-center space-y-1.5">
                <Inbox className="h-6 w-6 text-slate-400 mx-auto" />
                <p className="text-sm font-bold text-slate-700">Detail laporan belum tersedia</p>
                <p className="text-xs text-slate-500">
                  Rincian laporan anggota untuk klaster ini belum dimuat.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {laporanAnggota.map((lap) => (
                  <li
                    key={lap.laporan_id}
                    className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-4 py-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <span className="text-xs font-bold text-slate-900">
                        <span className="font-mono">{lap.laporan_id.slice(0, 8).toUpperCase()}</span>
                        {lap.fasilitas_terkait ? ` · ${lap.fasilitas_terkait}` : ""}
                      </span>
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {formatTanggal(lap.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{lap.deskripsi}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Kolom Kanan (4 cols): Dukungan Warga + Bobot Penilaian */}
          <div className="lg:col-span-4 space-y-4">
            {/* Card: Dukungan Warga (Vote) */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight">
                  Dukungan Warga (Vote)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {sudahVote
                    ? "Vote Anda sudah tercatat dan terhitung dalam skor prioritas."
                    : "Satu akun warga = satu suara untuk menaikkan prioritas."}
                </p>
              </div>

              {/* Count box */}
              <div className="rounded-xl border border-primary-border bg-primary-light px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">Dukungan terhitung</span>
                <span className="text-base font-extrabold text-primary tabular-nums">
                  {klaster.jumlah_vote_terhitung} Suara
                </span>
              </div>

              {/* Action button */}
              <div>
                {voteLoading ? (
                  <Button
                    disabled
                    className="w-full sm:w-auto bg-primary text-white text-xs h-10 px-5 rounded-xl opacity-60 cursor-wait whitespace-nowrap"
                  >
                    Memuat status vote...
                  </Button>
                ) : !isAuthenticated ? (
                  <Button
                    onClick={keLogin}
                    className="w-full sm:w-auto bg-primary hover:opacity-90 text-white text-xs font-semibold h-10 px-5 rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <LogIn className="h-4 w-4 mr-1.5" /> Vote Sekarang
                  </Button>
                ) : sudahVote ? (
                  <Button
                    disabled
                    className="w-full sm:w-auto bg-primary-light text-primary border border-primary-border text-xs font-semibold h-10 px-5 rounded-xl cursor-not-allowed whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1.5" /> Sudah Vote
                  </Button>
                ) : (
                  <Button
                    onClick={() => setKonfirmasiOpen(true)}
                    className="w-full sm:w-auto bg-primary hover:opacity-90 text-white text-xs font-semibold h-10 px-5 rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <ThumbsUp className="h-4 w-4 mr-1.5" /> Vote Sekarang
                  </Button>
                )}
              </div>

              {/* Feedback vote */}
              {voteFeedback && (
                <div
                  role="alert"
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-start justify-between gap-2 ${
                    voteFeedback.tipe === "gagal"
                      ? "border-rose-300 bg-rose-50 text-rose-900"
                      : voteFeedback.tipe === "info"
                        ? "border-amber-300 bg-amber-50 text-amber-900"
                        : "border-emerald-300 bg-emerald-50 text-emerald-900"
                  }`}
                >
                  <span className="flex items-start gap-2">
                    {voteFeedback.tipe === "gagal" ? (
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    ) : voteFeedback.tipe === "info" ? (
                      <Clock3 className="h-4 w-4 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    )}
                    <span>{voteFeedback.pesan}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setVoteFeedback(null)}
                    className="text-current hover:opacity-70 text-[11px] font-bold underline cursor-pointer shrink-0"
                  >
                    Tutup
                  </button>
                </div>
              )}

              {/* Divider + Link status */}
              <div className="border-t border-slate-200/80 pt-3 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">Riwayat penanganan Dinas</span>
                <Link
                  to={`/klaster/${klasterId}/status`}
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline whitespace-nowrap"
                >
                  Status Tindak Lanjut <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Card: Bobot Penilaian (D-07) */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900">Bobot Penilaian (D-07)</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Prioritas = 0.7 × Keparahan Laporan + 0.3 × Dapodik + Vote.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── F3.2: Dialog konfirmasi vote (sekali klik, 1 akun 1 suara) ── */}
      <Dialog open={konfirmasiOpen} onOpenChange={setKonfirmasiOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <ThumbsUp className="h-4 w-4 text-primary" /> Dukung isu ini?
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600 leading-relaxed">
              Vote Anda akan menaikkan skor prioritas isu ini agar lebih cepat ditangani Dinas.
              Satu akun hanya boleh vote satu kali untuk isu yang sama.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setKonfirmasiOpen(false)}
              disabled={submittingVote}
              className="text-xs"
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={kirimVote}
              disabled={submittingVote}
              className="bg-primary hover:opacity-90 text-white text-xs cursor-pointer"
            >
              {submittingVote ? "Mengirim..." : "Ya, Vote Sekarang"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
