import { useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  CloudUpload,
  Trash2,
  CheckCircle2,
  Download,
  RotateCw,
  Database,
} from "@/components/ui/iconify-icons"
import { useFetch } from "@/hooks/useFetch"
import { ingestDapodik, riwayatIngest, type IngestJob } from "@/lib/api/dashboard"
import { BentoCard, StatusPill } from "@/components/dinas/BentoPrimitives"

interface BarisCsv {
  npsn: string
  nama: string
  jenjang: string
  kondisiRuasKelas: string
  kondisiToilet: string
  kondisiLab: string
  kondisiPerpus: string
  catatan: string
  isError: boolean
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

export default function IngestDataCsv() {
  const [skipErrors, setSkipErrors] = useState(true)
  const [isCommitted, setIsCommitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorPesan, setErrorPesan] = useState<string | null>(null)
  const [jobId, setJobId] = useState<string | null>(null)
  const [berkas, setBerkas] = useState<File | null>(null)
  const [semuaBaris, setSemuaBaris] = useState<BarisCsv[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  const { state: riwayatState, refetch: refetchRiwayat } = useFetch(
    () => riwayatIngest({ page_size: 20 }),
    []
  )
  const jobs: IngestJob[] = riwayatState.status === "success" ? riwayatState.data : []

  /** Baca CSV sederhana (delim koma) */
  const bacaCsv = async (file: File): Promise<BarisCsv[]> => {
    const teks = await file.text()
    const baris = teks.split(/\r?\n/).filter((b) => b.trim() !== "")
    if (baris.length === 0) return []
    const ambil = (s: string): string[] => s.split(",").map((v) => v.trim())
    const header = ambil(baris[0]).map((h) => h.toLowerCase())
    const idx = (nama: string): number => header.findIndex((h) => h.includes(nama))
    const iNpsn = idx("npsn")
    const iNama = idx("nama")
    const iJenjang = idx("jenjang")
    const iKelas = idx("ruang_kelas") >= 0 ? idx("ruang_kelas") : idx("kelas")
    const iToilet = idx("toilet")
    const iLab = idx("lab")
    const iPerpus = idx("perpus")
    const iCatatan = idx("catatan")

    return baris.slice(1).map((line) => {
      const sel = ambil(line)
      const npsn = iNpsn >= 0 ? (sel[iNpsn] ?? "") : ""
      const nama = iNama >= 0 ? (sel[iNama] ?? "") : ""
      return {
        npsn,
        nama,
        jenjang: iJenjang >= 0 ? (sel[iJenjang] ?? "") : "",
        kondisiRuasKelas: iKelas >= 0 ? (sel[iKelas] ?? "") : "",
        kondisiToilet: iToilet >= 0 ? (sel[iToilet] ?? "") : "",
        kondisiLab: iLab >= 0 ? (sel[iLab] ?? "") : "",
        kondisiPerpus: iPerpus >= 0 ? (sel[iPerpus] ?? "") : "",
        catatan: iCatatan >= 0 ? (sel[iCatatan] ?? "") : "",
        isError: npsn === "" || nama === "",
      }
    })
  }

  const handlePilihBerkas = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setErrorPesan(null)
    setIsCommitted(false)
    setBerkas(file)
    try {
      setSemuaBaris(await bacaCsv(file))
    } catch {
      setSemuaBaris([])
      setErrorPesan("Gagal membaca berkas. Pastikan format CSV dengan kolom NPSN dan nama sekolah.")
    }
  }

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (!file) return
    setErrorPesan(null)
    setIsCommitted(false)
    setBerkas(file)
    try {
      setSemuaBaris(await bacaCsv(file))
    } catch {
      setSemuaBaris([])
      setErrorPesan("Gagal membaca berkas CSV.")
    }
  }

  const handleCommit = async () => {
    if (!berkas) return
    setLoading(true)
    setErrorPesan(null)
    try {
      const res = await ingestDapodik(berkas)
      setJobId(res.ingest_job_id)
      setIsCommitted(true)
      await refetchRiwayat()
    } catch (err) {
      setErrorPesan(err instanceof Error ? err.message : "Gagal menjalankan ingestion.")
    } finally {
      setLoading(false)
    }
  }

  const barisValid = useMemo(() => semuaBaris.filter((b) => !b.isError).length, [semuaBaris])
  const barisBermasalah = useMemo(() => semuaBaris.length - barisValid, [semuaBaris])
  const pratinjau = semuaBaris.slice(0, 10)

  const handleReset = () => {
    setBerkas(null)
    setSemuaBaris([])
    setJobId(null)
    setIsCommitted(false)
    setErrorPesan(null)
    if (inputRef.current) inputRef.current.value = ""
  }

  const getStatusJob = (raw: string) => {
    const s = raw.toLowerCase()
    if (s === "selesai" || s === "completed" || s === "success") {
      return { label: "Selesai", tone: "success" as const }
    }
    if (s === "gagal" || s === "failed" || s === "error") {
      return { label: "Gagal", tone: "danger" as const }
    }
    if (s === "processing" || s === "diproses" || s === "running") {
      return { label: "Diproses", tone: "info" as const }
    }
    return { label: raw || "Menunggu", tone: "neutral" as const }
  }

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto pb-12">
      {/* ── Page Header ── */}
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-[#F3F4F6]">
          Ingest Data CSV Dapodik
        </h1>
        <p className="text-xs text-slate-500 dark:text-[#8A909B] mt-0.5">
          Pembaruan berkala baseline kondisi infrastruktur sekolah Kab. Lamongan
        </p>
      </div>

      {errorPesan && (
        <div
          role="alert"
          className="rounded-[16px] border border-rose-200 dark:border-[#4B2229] bg-rose-50/70 dark:bg-[#2B1519] px-4 py-3 text-xs text-rose-800 dark:text-[#EE8E9D]"
        >
          {errorPesan}
        </div>
      )}

      {/* ── Card 1: Unggah Dataset CSV Dapodik (Infrastruktur-Only) ── */}
      <BentoCard
        title="Unggah Dataset CSV Dapodik (Infrastruktur-Only)"
        subtitle="Kolom PD, PTK, Guru, Tendik, dan Rombel otomatis diabaikan sesuai ruang lingkup v1"
        right={<StatusPill tone="neutral">Format .CSV Maks 20MB</StatusPill>}
        bodyClassName="p-6 pt-3 space-y-4"
      >
        {/* Drag & Drop Area */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className="border-2 border-dashed border-[#64748B]/60 dark:border-[#606775] hover:border-[#0B3052] dark:hover:border-[#2264E6] rounded-[18px] px-6 py-11 text-center bg-slate-50/50 dark:bg-[#1D2024]/60 hover:bg-blue-50/30 dark:hover:bg-[#152238]/40 transition-all cursor-pointer flex flex-col items-center justify-center space-y-3"
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handlePilihBerkas}
            className="hidden"
            aria-label="Pilih berkas CSV Dapodik"
          />
          <div className="h-11 w-11 rounded-2xl bg-slate-100 dark:bg-[#141619] border border-slate-200/80 dark:border-[#272B31] flex items-center justify-center text-[#0B3052] dark:text-[#8AB4F8]">
            <CloudUpload className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-slate-900 dark:text-[#F3F4F6] text-sm sm:text-base">
              Seret berkas CSV Dapodik ke sini, atau klik untuk memilih berkas
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#8A909B] max-w-2xl mx-auto">
              Kolom wajib: npsn, nama_sekolah, kondisi_baik, kondisi_rusak_ringan,
              kondisi_rusak_sedang, kondisi_rusak_berat
            </p>
          </div>
          <Button
            type="button"
            className="mt-1 h-10 px-5 rounded-xl bg-[#0B3052] hover:bg-[#07213A] dark:bg-[#2264E6] dark:hover:bg-[#1D56C9] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-2"
          >
            <CloudUpload className="h-4 w-4" />
            <span>Pilih Berkas CSV &amp; Validasi</span>
          </Button>
        </div>

        {/* Footer helper: Template CSV */}
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#8A909B] pt-1">
          <span>
            {berkas
              ? `Berkas terpilih: ${berkas.name} (${semuaBaris.length} baris)`
              : "Siap menerima dump Dapodikdasmen semester berjalan"}
          </span>
          <a
            href="#download-template"
            onClick={(e) => {
              e.preventDefault()
              const blob = new Blob(
                [
                  "npsn,nama_sekolah,kondisi_baik,kondisi_rusak_ringan,kondisi_rusak_sedang,kondisi_rusak_berat\n",
                ],
                { type: "text/csv" }
              )
              const url = URL.createObjectURL(blob)
              const a = document.createElement("a")
              a.href = url
              a.download = "template_dapodik_simakis.csv"
              a.click()
            }}
            className="font-bold text-[#0B3052] dark:text-[#8AB4F8] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Unduh Template CSV</span>
          </a>
        </div>
      </BentoCard>

      {/* ── Pratinjau & Commit CSV ketika berkas dipilih ── */}
      {berkas && (
        <BentoCard
          title={`Pratinjau Data (${semuaBaris.length} baris)`}
          subtitle={`${barisValid} baris valid · ${barisBermasalah} baris bermasalah`}
          right={
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="text-xs font-semibold text-rose-600 dark:text-[#EE8E9D] hover:bg-rose-50 dark:hover:bg-[#2B1519] border-rose-200 dark:border-[#4B2229] dark:bg-[#1D2024] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" /> Buang Berkas
            </Button>
          }
          bodyClassName="p-6 pt-3 space-y-4"
        >
          <div className="overflow-x-auto border border-slate-100 dark:border-[#272B31] rounded-[14px]">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#1D2024] border-b border-slate-200/80 dark:border-[#272B31] text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8A909B]">
                <tr>
                  <th className="py-2.5 px-3">NPSN</th>
                  <th className="py-2.5 px-3">NAMA SEKOLAH</th>
                  <th className="py-2.5 px-3">JENJANG</th>
                  <th className="py-2.5 px-3">RUANG KELAS</th>
                  <th className="py-2.5 px-3">TOILET</th>
                  <th className="py-2.5 px-3">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#272B31]">
                {pratinjau.map((b, i) => (
                  <tr key={i} className="hover:bg-slate-50/70 dark:hover:bg-[#1D2024]/60">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-800 dark:text-[#F3F4F6]">
                      {b.npsn || "—"}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-[#F3F4F6]">
                      {b.nama || "—"}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-[#B4B9C2]">
                      {b.jenjang || "—"}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-[#B4B9C2]">
                      {b.kondisiRuasKelas || "—"}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-[#B4B9C2]">
                      {b.kondisiToilet || "—"}
                    </td>
                    <td className="py-2.5 px-3">
                      {b.isError ? (
                        <StatusPill tone="danger">Perlu Perbaikan</StatusPill>
                      ) : (
                        <StatusPill tone="success">Siap Diproses</StatusPill>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {isCommitted ? (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-[#12261E] border border-emerald-200 dark:border-[#1F4233] text-emerald-800 dark:text-[#7AD3A8] text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-[#7AD3A8]" />
                <span>Ingestion berhasil diproses! Job ID: {jobId}</span>
              </div>
              <Button size="sm" onClick={() => setIsCommitted(false)} className="text-xs">
                Selesai
              </Button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="skip-errors"
                  checked={skipErrors}
                  onCheckedChange={(c) => setSkipErrors(!!c)}
                />
                <label
                  htmlFor="skip-errors"
                  className="text-xs font-semibold text-slate-700 dark:text-[#B4B9C2] cursor-pointer"
                >
                  Lewati {barisBermasalah} baris bermasalah &amp; simpan data valid
                </label>
              </div>
              <Button
                onClick={handleCommit}
                disabled={loading}
                className="bg-[#0B3052] hover:bg-[#07213A] dark:bg-[#2264E6] dark:hover:bg-[#1D56C9] text-white font-bold text-xs h-10 px-6 rounded-xl cursor-pointer"
              >
                {loading ? "Menyimpan ke Basis Data..." : "Proses & Simpan ke Basis Data"}
              </Button>
            </div>
          )}
        </BentoCard>
      )}

      {/* ── Card 2: Riwayat Ingest Data Dapodik ── */}
      <BentoCard
        title="Riwayat Ingest Data Dapodik"
        subtitle="Log sinkronisasi berkas CSV ke tabel master sekolah MySQL"
        right={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetchRiwayat()}
            className="h-8 rounded-full text-xs font-semibold dark:bg-[#1D2024] dark:border-[#272B31] dark:text-[#F3F4F6] cursor-pointer"
          >
            <RotateCw className="h-3.5 w-3.5 mr-1.5" /> Muat ulang
          </Button>
        }
        bodyClassName="p-6 pt-3"
      >
        {riwayatState.status === "loading" ? (
          <div className="py-10 text-center text-xs font-semibold text-slate-500 dark:text-[#8A909B]">
            Memuat riwayat ingest…
          </div>
        ) : jobs.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Database className="h-6 w-6 text-slate-300 dark:text-[#8A909B] mx-auto" />
            <p className="text-xs font-semibold text-slate-600 dark:text-[#B4B9C2]">
              Belum ada riwayat ingest CSV Dapodik
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 overflow-x-auto">
            {/* Header Pill */}
            <div className="min-w-[700px] grid grid-cols-12 items-center px-4 py-2.5 rounded-xl bg-slate-100/80 dark:bg-[#1D2024] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#8A909B]">
              <div className="col-span-4">NAMA BERKAS</div>
              <div className="col-span-2">STATUS</div>
              <div className="col-span-2">DIPROSES</div>
              <div className="col-span-1">GAGAL</div>
              <div className="col-span-3 text-right pr-2">WAKTU SELESAI</div>
            </div>

            {/* Bento Rows */}
            {jobs.map((j) => {
              const st = getStatusJob(j.status)
              return (
                <div
                  key={j.id}
                  className="min-w-[700px] grid grid-cols-12 items-center gap-3 px-4 py-3.5 rounded-[14px] border border-slate-200/80 dark:border-[#272B31] bg-white dark:bg-[#141619] hover:border-slate-300 dark:hover:border-[#373D47] transition-colors"
                >
                  <div className="col-span-4 text-xs font-bold text-slate-900 dark:text-[#F3F4F6] font-mono truncate">
                    {j.file_name}
                  </div>
                  <div className="col-span-2">
                    <StatusPill tone={st.tone}>{st.label}</StatusPill>
                  </div>
                  <div className="col-span-2 text-xs text-slate-700 dark:text-[#B4B9C2] tabular-nums">
                    {j.baris_diproses != null ? `${j.baris_diproses} baris` : "—"}
                  </div>
                  <div className="col-span-1 text-xs tabular-nums">
                    <span
                      className={
                        j.baris_gagal
                          ? "text-rose-600 dark:text-[#EE8E9D] font-bold"
                          : "text-slate-600 dark:text-[#B4B9C2]"
                      }
                    >
                      {j.baris_gagal ?? 0}
                    </span>
                  </div>
                  <div className="col-span-3 text-right text-xs text-slate-500 dark:text-[#8A909B]">
                    {fmtWaktu(j.completed_at ?? j.created_at)}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </BentoCard>
    </div>
  )
}
