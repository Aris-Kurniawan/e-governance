import { useState } from "react"
import {
  Users,
  Database,
  Cpu,
  Search,
  RotateCw,
  Play,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
} from "@/components/ui/iconify-icons"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { useFetch, useStatusPolling } from "@/hooks/useFetch"
import { ROLES, type Role } from "@/lib/api/types"
import { listAkun, statistikAkun, type AkunRow, type StatusVerifikasi } from "@/lib/api/users"
import { riwayatIngest, type IngestJob } from "@/lib/api/dashboard"
import { statusPipeline, triggerClustering } from "@/lib/api/klaster"
import { BentoCard, BentoKpiCard, StatusPill } from "@/components/dinas/BentoPrimitives"

/**
 * F4.12 — Halaman Sistem (admin). Tiga panel monitoring:
 *   1. Akun     — `GET /users`, `GET /users/statistik` (baru, admin saja)
 *   2. Ingest   — `GET /ingest/riwayat` (upload ada di /dinas/ingest)
 *   3. Pipeline — `GET /ai/status` + `POST /ai/cluster` (polling 15 s)
 *
 * NIK tidak pernah ditampilkan: backend tidak mengirimnya (D-29).
 */

const ROLE_LABEL: Record<Role, string> = {
  warga_umum: "Warga Umum",
  warga_terverifikasi: "Warga Terverifikasi",
  komite_sekolah: "Komite Sekolah",
  verifikator_dinas: "Verifikator Dinas",
  kepala_dinas: "Kepala Dinas",
  admin: "Admin Sistem",
}

const STATUS_BADGE: Record<StatusVerifikasi, string> = {
  menunggu:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-[#292012] dark:text-[#E9C06B] dark:border-[#47361B]",
  terverifikasi:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-[#12261E] dark:text-[#7AD3A8] dark:border-[#1F4233]",
  ditolak:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-[#2B1519] dark:text-[#EE8E9D] dark:border-[#4B2229]",
}

function fmtWaktu(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="bg-white dark:bg-[#141619] rounded-[20px] border border-rose-200 dark:border-[#4B2229] py-12 px-6 text-center space-y-3">
      <AlertTriangle className="h-6 w-6 text-rose-500 dark:text-[#EE8E9D] mx-auto" />
      <p className="text-sm font-semibold text-slate-700 dark:text-[#F3F4F6]">{message}</p>
      <Button
        variant="outline"
        size="sm"
        onClick={onRetry}
        className="dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6]"
      >
        <RotateCw className="h-3.5 w-3.5 mr-1.5" /> Coba lagi
      </Button>
    </div>
  )
}

// ── Panel 1: Akun ────────────────────────────────────────────────────────────

function PanelAkun() {
  const [q, setQ] = useState("")
  const [role, setRole] = useState<Role | "">("")
  const [status, setStatus] = useState<StatusVerifikasi | "">("")
  const [page, setPage] = useState(1)

  const stat = useFetch(() => statistikAkun(), [])
  const list = useFetch(() => listAkun({ q, role, status_verifikasi: status, page }), [q, role, status, page])

  const rows: AkunRow[] = list.state.status === "success" ? list.state.data.data : []
  const meta = list.state.status === "success" ? list.state.data.meta : null
  const s = stat.state.status === "success" ? stat.state.data : null

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <BentoKpiCard
          hero
          title="Total Akun"
          value={s ? s.total : "—"}
          sub1="Seluruh role terdaftar"
          badge="Aktif"
          badgeTone="info"
          icon={<Users className="h-4 w-4" />}
        />
        <BentoKpiCard
          title="Menunggu Verifikasi"
          value={s ? s.menunggu_verifikasi : "—"}
          sub1="NIK menunggu ditinjau"
          badge="Antrean"
          badgeTone="warning"
          icon={<Clock className="h-4 w-4" />}
        />
        <BentoKpiCard
          title="Akun Dinas"
          value={s ? s.per_role.verifikator_dinas + s.per_role.kepala_dinas : "—"}
          sub1="Verifikator + Kepala Dinas"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <BentoKpiCard
          title="Warga & Komite"
          value={s ? s.per_role.warga_umum + s.per_role.warga_terverifikasi + s.per_role.komite_sekolah : "—"}
          sub1="Pelapor & komite sekolah"
          icon={<Users className="h-4 w-4" />}
        />
      </div>

      <BentoCard bodyClassName="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 flex-wrap">
        <div className="relative flex-1 w-full min-w-[200px]">
          <Search className="h-3.5 w-3.5 text-slate-400 dark:text-[#8A909B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setPage(1)
            }}
            placeholder="Cari nama atau email..."
            className="w-full h-9 pl-9 pr-4 text-xs bg-slate-50 dark:bg-[#1D2024] border border-slate-200 dark:border-[#272B31] text-slate-900 dark:text-[#F3F4F6] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0B3052] dark:focus:ring-[#2264E6] transition-all placeholder:text-slate-400 dark:placeholder:text-[#8A909B]"
          />
        </div>
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value as Role | "")
            setPage(1)
          }}
          className="h-9 px-3 text-xs bg-slate-50 dark:bg-[#1D2024] border border-slate-200 dark:border-[#272B31] text-slate-900 dark:text-[#F3F4F6] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0B3052] dark:focus:ring-[#2264E6]"
        >
          <option value="">Semua role</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as StatusVerifikasi | "")
            setPage(1)
          }}
          className="h-9 px-3 text-xs bg-slate-50 dark:bg-[#1D2024] border border-slate-200 dark:border-[#272B31] text-slate-900 dark:text-[#F3F4F6] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0B3052] dark:focus:ring-[#2264E6]"
        >
          <option value="">Semua status</option>
          <option value="menunggu">Menunggu</option>
          <option value="terverifikasi">Terverifikasi</option>
          <option value="ditolak">Ditolak</option>
        </select>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            stat.refetch()
            list.refetch()
          }}
          className="dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6] cursor-pointer"
        >
          <RotateCw className="h-3.5 w-3.5 mr-1.5" /> Muat ulang
        </Button>
      </BentoCard>

      {list.state.status === "loading" && (
        <BentoCard bodyClassName="py-16 text-center">
          <p className="text-sm font-semibold text-slate-500 dark:text-[#8A909B]">Memuat akun…</p>
        </BentoCard>
      )}

      {list.state.status === "error" && <ErrorBox message={list.state.message} onRetry={list.refetch} />}

      {(list.state.status === "empty" || (list.state.status === "success" && rows.length === 0)) && (
        <BentoCard bodyClassName="py-16 text-center space-y-2">
          <Users className="h-6 w-6 text-slate-300 dark:text-[#8A909B] mx-auto" />
          <p className="text-sm font-semibold text-slate-600 dark:text-[#B4B9C2]">
            Tidak ada akun yang cocok
          </p>
          <p className="text-xs text-slate-400 dark:text-[#8A909B]">
            Ubah kata kunci atau filter role.
          </p>
        </BentoCard>
      )}

      {rows.length > 0 && (
        <BentoCard bodyClassName="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#272B31] bg-slate-50/60 dark:bg-[#1D2024]">
                  {["Nama", "Email", "Role", "Status", "NIP", "Terdaftar"].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-[#8A909B]"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#272B31]">
                {rows.map((r) => (
                  <tr
                    key={r.user_id}
                    className="hover:bg-slate-50/60 dark:hover:bg-[#1D2024]/60 transition-colors"
                  >
                    <td className="px-4 py-3 text-xs font-semibold text-slate-800 dark:text-[#F3F4F6]">
                      {r.nama}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-[#B4B9C2] font-mono">
                      {r.email}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 dark:text-[#B4B9C2]">
                      {ROLE_LABEL[r.role] ?? r.role}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                          STATUS_BADGE[r.status_verifikasi] ??
                          "bg-slate-50 text-slate-600 border-slate-200 dark:bg-[#1D2024] dark:text-[#B4B9C2] dark:border-[#272B31]"
                        }`}
                      >
                        {r.status_verifikasi}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-[#8A909B] font-mono">
                      {r.nip ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-[#8A909B]">
                      {fmtWaktu(r.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {meta && meta.total_pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-[#272B31]">
              <p className="text-xs text-slate-500 dark:text-[#8A909B]">
                {meta.total_items} akun · halaman {meta.page} dari {meta.total_pages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6]"
                >
                  Sebelumnya
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={meta.page >= meta.total_pages}
                  onClick={() => setPage((p) => p + 1)}
                  className="dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6]"
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          )}
        </BentoCard>
      )}

      <p className="text-[11px] text-slate-400 dark:text-[#8A909B]">
        NIK tidak ditampilkan di halaman ini — backend hanya mengirim status verifikasi (D-29).
        Ubah role dan verifikasi akun belum tersedia lewat UI.
      </p>
    </div>
  )
}

// ── Panel 2: Ingest ──────────────────────────────────────────────────────────

function PanelIngest() {
  const { state, refetch } = useFetch(() => riwayatIngest({ page_size: 50 }), [])
  const jobs: IngestJob[] = state.status === "success" ? state.data : []

  return (
    <div className="space-y-4">
      <div className="rounded-[20px] border border-blue-200 dark:border-[#233A5E] bg-blue-50/70 dark:bg-[#152238] px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-9 w-9 rounded-xl bg-blue-100 dark:bg-[#102A4C] text-[#0B3052] dark:text-[#8AB4F8] flex items-center justify-center shrink-0">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-blue-950 dark:text-[#F3F4F6]">
              Riwayat Ingest Dapodik
            </p>
            <p className="text-[11px] text-blue-900 dark:text-[#B4B9C2] mt-0.5">
              Upload berkas ada di <code className="font-mono">/dinas/ingest</code>. Panel ini memantau hasil job.
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={refetch}
          className="dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6] cursor-pointer"
        >
          <RotateCw className="h-3.5 w-3.5 mr-1.5" /> Muat ulang
        </Button>
      </div>

      {state.status === "loading" && (
        <BentoCard bodyClassName="py-16 text-center">
          <p className="text-sm font-semibold text-slate-500 dark:text-[#8A909B]">
            Memuat riwayat ingest…
          </p>
        </BentoCard>
      )}

      {state.status === "error" && <ErrorBox message={state.message} onRetry={refetch} />}

      {(state.status === "empty" || (state.status === "success" && jobs.length === 0)) && (
        <BentoCard bodyClassName="py-16 text-center space-y-2">
          <Database className="h-6 w-6 text-slate-300 dark:text-[#8A909B] mx-auto" />
          <p className="text-sm font-semibold text-slate-600 dark:text-[#B4B9C2]">
            Belum ada job ingest
          </p>
          <p className="text-xs text-slate-400 dark:text-[#8A909B]">
            Unggah berkas Dapodik dari halaman Ingest Data CSV.
          </p>
        </BentoCard>
      )}

      {jobs.length > 0 && (
        <BentoCard bodyClassName="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#272B31] bg-slate-50/60 dark:bg-[#1D2024]">
                  {["Berkas", "Status", "Baris diproses", "Baris gagal", "Selesai", "Dibuat"].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-[#8A909B]"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#272B31]">
                {jobs.map((j) => (
                  <tr
                    key={j.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-[#1D2024]/60 transition-colors"
                  >
                    <td className="px-4 py-3 text-xs font-semibold text-slate-800 dark:text-[#F3F4F6] font-mono">
                      {j.file_name}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <StatusPill
                        tone={
                          j.status === "selesai" || j.status === "completed"
                            ? "success"
                            : j.status === "gagal" || j.status === "failed"
                              ? "danger"
                              : "info"
                        }
                      >
                        {j.status}
                      </StatusPill>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-[#B4B9C2] tabular-nums">
                      {j.baris_diproses ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums">
                      <span
                        className={
                          j.baris_gagal
                            ? "text-rose-600 dark:text-[#EE8E9D] font-semibold"
                            : "text-slate-600 dark:text-[#B4B9C2]"
                        }
                      >
                        {j.baris_gagal ?? "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-[#8A909B]">
                      {fmtWaktu(j.completed_at)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-[#8A909B]">
                      {fmtWaktu(j.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </BentoCard>
      )}
    </div>
  )
}

// ── Panel 3: Pipeline AI ─────────────────────────────────────────────────────

function PanelPipeline() {
  const { state, refetch } = useStatusPolling(() => statusPipeline(), 15_000, [])
  const [busy, setBusy] = useState(false)
  const [pesan, setPesan] = useState<string | null>(null)

  const st = state.status === "success" ? state.data : null

  async function jalankan(reprocess = false) {
    const msg = reprocess
      ? "Re-proses semua laporan dan tulis ulang seluruh klaster AI?"
      : "Jalankan pipeline klasterisasi sekarang? Proses ini menulis ulang klaster."
    if (!window.confirm(msg)) return
    setBusy(true)
    setPesan(null)
    try {
      const res = await triggerClustering(reprocess)
      setPesan(res.message || `${res.klaster_created} klaster dibuat.`)
      refetch()
    } catch {
      setPesan("Gagal menjalankan pipeline. Cek log backend.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <BentoKpiCard
          hero
          title="Belum Terklaster"
          value={st ? st.unclustered_laporan : "—"}
          sub1="Masuk noise / menunggu run"
          badge="Queue"
          badgeTone="warning"
          icon={<Clock className="h-4 w-4" />}
        />
        <BentoKpiCard
          title="Total Klaster AI"
          value={st ? st.total_klaster : "—"}
          sub1="Klaster aktif HDBSCAN"
          icon={<Cpu className="h-4 w-4" />}
        />
        <BentoKpiCard
          title="Run Terakhir"
          value={st ? fmtWaktu(st.last_run) : "—"}
          sub1="Jadwal cron 02:00 WIB"
          icon={<RotateCw className="h-4 w-4" />}
        />
        <BentoKpiCard
          title="Status Run"
          value={st?.last_run_status ?? "—"}
          sub1="TF-IDF + UMAP + HDBSCAN"
          badge={st?.last_run_status === "completed" ? "OK" : undefined}
          badgeTone="success"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </div>

      <BentoCard bodyClassName="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-[#1D2024] border border-slate-200/70 dark:border-[#272B31] text-[#0B3052] dark:text-[#8AB4F8] flex items-center justify-center shrink-0">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-[#F3F4F6]">
              Kontrol Pipeline AI &amp; Klasterisasi
            </p>
            <p className="text-xs text-slate-500 dark:text-[#8A909B] mt-0.5 max-w-xl">
              TF-IDF 300 → UMAP 10 → HDBSCAN (
              <code className="font-mono">min_cluster_size=3, min_samples=2</code>). Berjalan otomatis tiap hari 02:00; gunakan tombol ini untuk run manual.
            </p>
            {st?.message && (
              <p className="text-[11px] text-slate-400 dark:text-[#8A909B] mt-1">{st.message}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            onClick={() => void jalankan(true)}
            disabled={busy}
            className="text-xs font-bold h-9 rounded-xl dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6] cursor-pointer"
          >
            <RotateCw className="h-3.5 w-3.5 mr-1.5" /> Re-Proses Semua
          </Button>
          <Button
            onClick={() => void jalankan(false)}
            disabled={busy}
            className="bg-[#0B3052] hover:bg-[#07213A] dark:bg-[#2264E6] dark:hover:bg-[#1D56C9] text-white text-xs font-bold h-9 rounded-xl cursor-pointer"
          >
            {busy ? (
              <>
                <Clock className="h-4 w-4 mr-1.5 animate-spin" /> Menjalankan…
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-1.5" /> Jalankan Sekarang
              </>
            )}
          </Button>
        </div>
      </BentoCard>

      {pesan && (
        <div className="rounded-[16px] border border-slate-200 dark:border-[#272B31] bg-slate-50 dark:bg-[#1D2024] px-5 py-3 flex items-center gap-2">
          {pesan.startsWith("Gagal") ? (
            <XCircle className="h-4 w-4 text-rose-500 dark:text-[#EE8E9D]" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-[#7AD3A8]" />
          )}
          <p className="text-xs text-slate-700 dark:text-[#F3F4F6]">{pesan}</p>
        </div>
      )}

      {state.status === "error" && <ErrorBox message={state.message} onRetry={refetch} />}
    </div>
  )
}

// ── Halaman ──────────────────────────────────────────────────────────────────

export default function SistemAdmin() {
  return (
    <div className="space-y-5 max-w-[1440px] mx-auto pb-12">
      <Tabs defaultValue="akun" className="space-y-4">
        <TabsList className="bg-white dark:bg-[#141619] border border-slate-200 dark:border-[#272B31] rounded-full p-1 h-auto">
          <TabsTrigger
            value="akun"
            className="rounded-full text-xs font-bold px-4 py-1.5 data-[state=active]:bg-[#0B3052] data-[state=active]:text-white dark:data-[state=active]:bg-[#2264E6]"
          >
            Manajemen Akun
          </TabsTrigger>
          <TabsTrigger
            value="ingest"
            className="rounded-full text-xs font-bold px-4 py-1.5 data-[state=active]:bg-[#0B3052] data-[state=active]:text-white dark:data-[state=active]:bg-[#2264E6]"
          >
            Riwayat Ingest Dapodik
          </TabsTrigger>
          <TabsTrigger
            value="pipeline"
            className="rounded-full text-xs font-bold px-4 py-1.5 data-[state=active]:bg-[#0B3052] data-[state=active]:text-white dark:data-[state=active]:bg-[#2264E6]"
          >
            Pipeline AI &amp; Klasterisasi
          </TabsTrigger>
        </TabsList>
        <TabsContent value="akun">
          <PanelAkun />
        </TabsContent>
        <TabsContent value="ingest">
          <PanelIngest />
        </TabsContent>
        <TabsContent value="pipeline">
          <PanelPipeline />
        </TabsContent>
      </Tabs>
    </div>
  )
}
