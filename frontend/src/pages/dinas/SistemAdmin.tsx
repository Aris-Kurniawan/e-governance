import { useState } from "react"
import {
  Users,
  Cpu,
  Search,
  RotateCw,
  Play,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Lock,
} from "@/components/ui/iconify-icons"
import { Button } from "@/components/ui/button"
import { useFetch, useStatusPolling } from "@/hooks/useFetch"
import { ROLES, type Role } from "@/lib/api/types"
import { listAkun, statistikAkun, type AkunRow, type StatusVerifikasi } from "@/lib/api/users"
import { auditLog } from "@/lib/api/dashboard"
import { statusPipeline, triggerClustering } from "@/lib/api/klaster"
import { BentoCard, BentoKpiCard, StatusPill } from "@/components/dinas/BentoPrimitives"

/**
 * 05 — Halaman Sistem, AI & Log Audit PDP (/dinas/sistem)
 *   - 4 Bento KPI Cards (Total Akun, Menunggu Verifikasi, Petugas Dinas, Pipeline AI)
 *   - Kontrol Pipeline AI & Klasterisasi (always visible, polling 15s)
 *   - Manajemen Akun & Log Audit PDP (UU No. 27/2022) dengan pill toggle
 *
 * NIK tidak pernah ditampilkan: backend hanya mengirim status verifikasi (D-29).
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

const STATUS_LABEL: Record<StatusVerifikasi, string> = {
  menunggu: "Menunggu",
  terverifikasi: "Terverifikasi",
  ditolak: "Ditolak",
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
    <div className="bg-white dark:bg-[#141619] rounded-[16px] border border-rose-200 dark:border-[#4B2229] py-10 px-6 text-center space-y-3">
      <AlertTriangle className="h-6 w-6 text-rose-500 dark:text-[#EE8E9D] mx-auto" />
      <p className="text-sm font-semibold text-slate-700 dark:text-[#F3F4F6]">{message}</p>
      <Button
        variant="outline"
        size="sm"
        onClick={onRetry}
        className="dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6] cursor-pointer"
      >
        <RotateCw className="h-3.5 w-3.5 mr-1.5" /> Coba lagi
      </Button>
    </div>
  )
}

export default function SistemAdmin() {
  // Sub-tab inside "Manajemen Akun & Log Audit PDP"
  const [activeTab, setActiveTab] = useState<"akun" | "audit">("akun")

  // Akun filters & pagination
  const [q, setQ] = useState("")
  const [role, setRole] = useState<Role | "">("")
  const [status, setStatus] = useState<StatusVerifikasi | "">("")
  const [page, setPage] = useState(1)

  // Audit pagination
  const [auditPage, setAuditPage] = useState(1)

  // Pipeline state
  const [busy, setBusy] = useState(false)
  const [pesan, setPesan] = useState<string | null>(null)

  // Backend queries
  const stat = useFetch(() => statistikAkun(), [])
  const list = useFetch(
    () => listAkun({ q, role, status_verifikasi: status, page }),
    [q, role, status, page]
  )
  const pipeline = useStatusPolling(() => statusPipeline(), 15_000, [])
  const audit = useFetch(() => auditLog({ page: auditPage, page_size: 15 }), [auditPage])

  const s = stat.state.status === "success" ? stat.state.data : null
  const rows: AkunRow[] = list.state.status === "success" ? list.state.data.data : []
  const meta = list.state.status === "success" ? list.state.data.meta : null
  const st = pipeline.state.status === "success" ? pipeline.state.data : null
  const auditEntries = audit.state.status === "success" ? audit.state.data.data : []
  const auditMeta = audit.state.status === "success" ? audit.state.data.meta : null

  const jumlahPetugasDinas = s ? s.per_role.verifikator_dinas + s.per_role.kepala_dinas : "—"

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
      pipeline.refetch()
    } catch (err) {
      const detail = err instanceof Error && err.message ? err.message : "Cek log backend."
      setPesan(`Gagal menjalankan pipeline: ${detail}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto pb-12">
      {/* ── Page Header ── */}
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#F3F4F6]">
          Sistem, AI &amp; Log Audit PDP
        </h1>
        <p className="text-xs text-slate-500 dark:text-[#8A909B] mt-0.5">
          Monitoring akun pengguna, kontrol eksekusi pipeline AI, dan jejak audit PDP
        </p>
      </div>

      {/* ── 4 Bento KPI Cards ── */}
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
          sub1="NIK menunggu tinjauan admin"
          badge="Antrean"
          badgeTone="warning"
          icon={<Clock className="h-4 w-4" />}
        />
        <BentoKpiCard
          title="Petugas Dinas"
          value={jumlahPetugasDinas}
          sub1="Verifikator & Kepala Dinas"
          badge="Aktif"
          badgeTone="info"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <BentoKpiCard
          title="Pipeline AI"
          value={st ? st.total_klaster : "—"}
          sub1={`Klaster aktif · ${st?.last_run ? fmtWaktu(st.last_run) : "Cron 02:00"}`}
          badge={st?.last_run_status === "completed" ? "T=0.88" : st?.last_run_status ?? "Siap"}
          badgeTone="success"
          icon={<Cpu className="h-4 w-4" />}
        />
      </div>

      {/* ── Kontrol Pipeline AI & Klasterisasi ── */}
      <BentoCard bodyClassName="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F3F4F6]">
            Kontrol Pipeline AI &amp; Klasterisasi
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#8A909B]">
            TF-IDF 300 fitur → UMAP 10 → HDBSCAN (min_cluster_size=3, min_samples=2) · Cron 02:00 WIB
            {st ? ` · ${st.unclustered_laporan} laporan belum terklaster` : ""}
          </p>
          {st?.message && (
            <p className="text-[11px] text-slate-400 dark:text-[#8A909B]">{st.message}</p>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            onClick={() => void jalankan(true)}
            disabled={busy}
            className="text-xs font-bold h-9 px-4 rounded-xl dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6] cursor-pointer"
          >
            <RotateCw className="h-3.5 w-3.5 mr-1.5" /> Re-Proses Semua
          </Button>
          <Button
            onClick={() => void jalankan(false)}
            disabled={busy}
            className="bg-[#0B3052] hover:bg-[#07213A] dark:bg-[#2264E6] dark:hover:bg-[#1D56C9] text-white text-xs font-bold h-9 px-4 rounded-xl cursor-pointer"
          >
            {busy ? (
              <>
                <Clock className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Menjalankan…
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 mr-1.5" /> Jalankan Sekarang
              </>
            )}
          </Button>
        </div>
      </BentoCard>

      {pesan && (
        <div className="rounded-[16px] border border-slate-200 dark:border-[#272B31] bg-white dark:bg-[#141619] px-5 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {pesan.startsWith("Gagal") ? (
              <XCircle className="h-4 w-4 text-rose-500 dark:text-[#EE8E9D] shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-[#7AD3A8] shrink-0" />
            )}
            <p className="text-xs font-medium text-slate-700 dark:text-[#F3F4F6]">{pesan}</p>
          </div>
          <button
            type="button"
            onClick={() => setPesan(null)}
            className="text-xs font-bold text-slate-400 hover:text-slate-700 dark:hover:text-[#F3F4F6] cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* ── Manajemen Akun & Log Audit PDP (UU No. 27/2022) ── */}
      <BentoCard
        title="Manajemen Akun & Log Audit PDP"
        subtitle="NIK terenkripsi dan tidak pernah ditampilkan di antarmuka (keputusan arsitektur D-29)"
        right={
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-[#1D2024] border border-slate-200 dark:border-[#272B31] p-1">
            <button
              type="button"
              onClick={() => setActiveTab("akun")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${activeTab === "akun"
                ? "bg-[#0B3052] dark:bg-[#2264E6] text-white"
                : "text-slate-600 dark:text-[#8A909B] hover:text-slate-900 dark:hover:text-[#F3F4F6]"
                }`}
            >
              Manajemen Akun ({s ? s.total : rows.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("audit")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${activeTab === "audit"
                ? "bg-[#0B3052] dark:bg-[#2264E6] text-white"
                : "text-slate-600 dark:text-[#8A909B] hover:text-slate-900 dark:hover:text-[#F3F4F6]"
                }`}
            >
              Log Audit PDP
            </button>
          </div>
        }
        bodyClassName="p-5 pt-3 space-y-4"
      >
        {activeTab === "akun" ? (
          <>
            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 flex-wrap">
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
                  className="w-full h-9 pl-9 pr-4 text-xs bg-slate-50 dark:bg-[#1D2024] border border-slate-200 dark:border-[#272B31] text-slate-900 dark:text-[#F3F4F6] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#0B3052] dark:focus:ring-[#2264E6] transition-all placeholder:text-slate-400 dark:placeholder:text-[#8A909B]"
                />
              </div>
              <select
                value={role}
                onChange={(e) => {
                  setRole(e.target.value as Role | "")
                  setPage(1)
                }}
                aria-label="Filter role"
                className="h-9 px-3 text-xs bg-slate-50 dark:bg-[#1D2024] border border-slate-200 dark:border-[#272B31] text-slate-900 dark:text-[#F3F4F6] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#0B3052] dark:focus:ring-[#2264E6]"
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
                aria-label="Filter status verifikasi"
                className="h-9 px-3 text-xs bg-slate-50 dark:bg-[#1D2024] border border-slate-200 dark:border-[#272B31] text-slate-900 dark:text-[#F3F4F6] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#0B3052] dark:focus:ring-[#2264E6]"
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
                className="h-9 rounded-xl dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6] cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5 mr-1.5" /> Muat ulang
              </Button>
            </div>

            {list.state.status === "loading" && (
              <div className="py-14 text-center">
                <p className="text-sm font-semibold text-slate-500 dark:text-[#8A909B]">
                  Memuat akun…
                </p>
              </div>
            )}

            {list.state.status === "error" && (
              <ErrorBox message={list.state.message} onRetry={list.refetch} />
            )}

            {(list.state.status === "empty" ||
              (list.state.status === "success" && rows.length === 0)) && (
                <div className="py-14 text-center space-y-2">
                  <Users className="h-6 w-6 text-slate-300 dark:text-[#8A909B] mx-auto" />
                  <p className="text-sm font-semibold text-slate-600 dark:text-[#B4B9C2]">
                    Tidak ada akun yang cocok
                  </p>
                  <p className="text-xs text-slate-400 dark:text-[#8A909B]">
                    Ubah kata kunci atau filter role.
                  </p>
                </div>
              )}

            {rows.length > 0 && (
              <div className="space-y-2.5 overflow-x-auto">
                {/* Table Header Pill */}
                <div className="min-w-[680px] grid grid-cols-12 items-center px-4 py-2.5 rounded-xl bg-slate-100/80 dark:bg-[#1D2024] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8A909B]">
                  <div className="col-span-3">NAMA PENGGUNA</div>
                  <div className="col-span-4">EMAIL</div>
                  <div className="col-span-3">PERAN (ROLE)</div>
                  <div className="col-span-2 text-right pr-2">STATUS</div>
                </div>

                {/* Bento Rows */}
                {rows.map((r) => (
                  <div
                    key={r.user_id}
                    className="min-w-[680px] grid grid-cols-12 items-center gap-3 px-4 py-3.5 rounded-[14px] border border-slate-200/80 dark:border-[#272B31] bg-white dark:bg-[#141619] hover:border-slate-300 dark:hover:border-[#373D47] transition-colors"
                  >
                    <div className="col-span-3 min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-[#F3F4F6] truncate">
                        {r.nama}
                      </p>
                      {r.nip && (
                        <p className="text-[10px] font-mono text-slate-400 dark:text-[#8A909B]">
                          NIP {r.nip}
                        </p>
                      )}
                    </div>
                    <div className="col-span-4 text-xs text-slate-600 dark:text-[#B4B9C2] font-mono truncate">
                      {r.email}
                    </div>
                    <div className="col-span-3 text-xs text-slate-700 dark:text-[#B4B9C2]">
                      {ROLE_LABEL[r.role] ?? r.role}
                    </div>
                    <div className="col-span-2 flex justify-end">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${STATUS_BADGE[r.status_verifikasi] ??
                          "bg-slate-50 text-slate-600 border-slate-200 dark:bg-[#1D2024] dark:text-[#B4B9C2] dark:border-[#272B31]"
                          }`}
                      >
                        {STATUS_LABEL[r.status_verifikasi] ?? r.status_verifikasi}
                      </span>
                    </div>
                  </div>
                ))}

                {meta && meta.total_pages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <p className="text-xs text-slate-500 dark:text-[#8A909B]">
                      {meta.total_items} akun · halaman {meta.page} dari {meta.total_pages}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                        className="dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6] cursor-pointer"
                      >
                        Sebelumnya
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={meta.page >= meta.total_pages}
                        onClick={() => setPage((p) => p + 1)}
                        className="dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6] cursor-pointer"
                      >
                        Berikutnya
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          /* ── Tab Log Audit PDP ── */
          <div className="space-y-3 overflow-x-auto">
            {audit.state.status === "loading" && (
              <div className="py-14 text-center">
                <p className="text-sm font-semibold text-slate-500 dark:text-[#8A909B]">
                  Memuat log audit PDP…
                </p>
              </div>
            )}

            {audit.state.status === "error" && (
              <ErrorBox message={audit.state.message} onRetry={audit.refetch} />
            )}

            {audit.state.status !== "loading" &&
              audit.state.status !== "error" &&
              auditEntries.length === 0 && (
                <div className="py-14 text-center space-y-2">
                  <ShieldCheck className="h-6 w-6 text-slate-300 dark:text-[#8A909B] mx-auto" />
                  <p className="text-sm font-semibold text-slate-600 dark:text-[#B4B9C2]">
                    Belum ada catatan audit PDP
                  </p>
                </div>
              )}

            {auditEntries.length > 0 && (
              <>
                <div className="min-w-[720px] grid grid-cols-12 items-center px-4 py-2.5 rounded-xl bg-slate-100/80 dark:bg-[#1D2024] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8A909B]">
                  <div className="col-span-3">WAKTU (WIB)</div>
                  <div className="col-span-3">AKTOR / PEGAWAI</div>
                  <div className="col-span-3">AKSI</div>
                  <div className="col-span-3">TARGET</div>
                </div>

                {auditEntries.map((log, i) => (
                  <div
                    key={log.audit_id || i}
                    className="min-w-[720px] grid grid-cols-12 items-center gap-3 px-4 py-3.5 rounded-[14px] border border-slate-200/80 dark:border-[#272B31] bg-white dark:bg-[#141619] hover:border-slate-300 dark:hover:border-[#373D47] transition-colors"
                  >
                    <div className="col-span-3 font-mono text-[11px] text-slate-600 dark:text-[#8A909B]">
                      {fmtWaktu(log.timestamp)}
                    </div>
                    <div className="col-span-3 text-xs font-bold text-slate-900 dark:text-[#F3F4F6] truncate">
                      {log.actor_user_id || "Sistem"}
                    </div>
                    <div className="col-span-3">
                      <StatusPill tone="neutral">
                        <Lock className="h-3 w-3" />
                        <span>{log.aksi}</span>
                      </StatusPill>
                    </div>
                    <div className="col-span-3 font-mono text-xs text-slate-600 dark:text-[#B4B9C2] truncate">
                      {log.target || "—"}
                    </div>
                  </div>
                ))}

                {auditMeta && auditMeta.total_pages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <p className="text-xs text-slate-500 dark:text-[#8A909B]">
                      {auditMeta.total_items} log · halaman {auditMeta.page} dari{" "}
                      {auditMeta.total_pages}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={auditPage <= 1}
                        onClick={() => setAuditPage((p) => p - 1)}
                        className="dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6] cursor-pointer"
                      >
                        Sebelumnya
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={auditMeta.page >= auditMeta.total_pages}
                        onClick={() => setAuditPage((p) => p + 1)}
                        className="dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6] cursor-pointer"
                      >
                        Berikutnya
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </BentoCard>
    </div>
  )
}
