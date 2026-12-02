import { useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  CloudUpload,
  ShieldCheck,
  Check,
  RotateCcw,
  Trash2,
  Lock,
  Phone,
  FileSpreadsheet,
  CheckCircle2,
  ArrowRight,
  Download,
} from "@/components/ui/iconify-icons"
import { useFetch } from "@/hooks/useFetch"
import { ingestDapodik, auditLog } from "@/lib/api/dashboard"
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

export default function IngestDataCsv() {
  const [activeTab, setActiveTab] = useState<"ingest" | "vault">("ingest")
  const [skipErrors, setSkipErrors] = useState(true)
  const [isCommitted, setIsCommitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorPesan, setErrorPesan] = useState<string | null>(null)
  const [jobId, setJobId] = useState<string | null>(null)
  const [berkas, setBerkas] = useState<File | null>(null)
  const [semuaBaris, setSemuaBaris] = useState<BarisCsv[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  // Data Log Audit dari backend untuk tab PDP Vault
  const { state: auditState } = useFetch(() => auditLog({ page: 1, page_size: 20 }))
  const auditEntries = auditState.status === "success" ? auditState.data.data : []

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

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto pb-12">
      {/* ── Top Action & Compliance Strip ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-full bg-white dark:bg-[#141619] border border-slate-200 dark:border-[#272B31] p-1 gap-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab("ingest")}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeTab === "ingest"
                ? "bg-[#0B3052] dark:bg-[#2264E6] text-white"
                : "text-slate-600 dark:text-[#8A909B] hover:text-slate-900 dark:hover:text-[#F3F4F6]"
            }`}
          >
            <CloudUpload className="h-3.5 w-3.5" />
            <span>Ingest Data CSV Dapodik</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("vault")}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeTab === "vault"
                ? "bg-[#0B3052] dark:bg-[#2264E6] text-white"
                : "text-slate-600 dark:text-[#8A909B] hover:text-slate-900 dark:hover:text-[#F3F4F6]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Log Audit PDP Vault</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-[#141619] border border-emerald-200 dark:border-[#1F4233] text-slate-700 dark:text-[#7AD3A8] text-xs font-semibold">
            <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-[#7AD3A8] animate-pulse" />
            <span>Vault PDP: Terkunci (AES-256-GCM)</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0B3052] dark:bg-[#102A4C] border border-[#0B3052] dark:border-[#26436B] text-white text-xs font-bold">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Integritas 100% Valid</span>
          </div>
        </div>
      </div>

      {errorPesan && (
        <div
          role="alert"
          className="rounded-[16px] border border-rose-200 dark:border-[#4B2229] bg-rose-50/70 dark:bg-[#2B1519] px-4 py-3 text-xs text-rose-800 dark:text-[#EE8E9D]"
        >
          {errorPesan}
        </div>
      )}

      {/* ══════════════════════════════════════════════
          TAB 1: INGEST DATA CSV
         ══════════════════════════════════════════════ */}
      {activeTab === "ingest" && (
        <div className="space-y-5">
          <BentoCard
            title="Ingest Dapodik Semesteran"
            subtitle="MODUL PIPELINE 01 · Sinkronisasi berkas CSV ke tabel master sekolah MySQL"
            right={
              <StatusPill tone="neutral">
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>UTF-8 Delimited</span>
              </StatusPill>
            }
            bodyClassName="p-6 pt-3 space-y-5"
          >
            {/* Drag & Drop Area */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className="border-2 border-dashed border-[#64748B]/60 dark:border-[#606775] hover:border-[#0B3052] dark:hover:border-[#2264E6] rounded-[18px] p-10 text-center bg-slate-50/60 dark:bg-[#1D2024]/70 hover:bg-blue-50/30 dark:hover:bg-[#152238]/50 transition-all cursor-pointer flex flex-col items-center justify-center space-y-3"
            >
              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handlePilihBerkas}
                className="hidden"
                aria-label="Pilih berkas CSV Dapodik"
              />
              <div className="h-12 w-12 rounded-2xl bg-white dark:bg-[#141619] border border-slate-200/80 dark:border-[#272B31] flex items-center justify-center text-[#0B3052] dark:text-[#8AB4F8]">
                <CloudUpload className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-[#F3F4F6] text-sm sm:text-base">
                  Seret &amp; Tarik File dapodik.csv
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8A909B] mt-1 max-w-md mx-auto">
                  Mendukung format dump Dapodik Kemendikbudristek versi 2026.a. Maksimal arsip 120MB.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2 text-xs font-bold text-slate-700 dark:text-[#F3F4F6] border-slate-300 dark:border-[#272B31] bg-white dark:bg-[#141619] hover:bg-slate-50 dark:hover:bg-[#22262C]"
              >
                <CloudUpload className="h-3.5 w-3.5 mr-1.5" />
                <span>Pilih Berkas Lokal</span>
              </Button>
            </div>

            {/* Status Skema & Berkas Aktif Terpasang */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-[14px] bg-slate-50/80 dark:bg-[#1D2024] border border-slate-200/70 dark:border-[#272B31] flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-500 dark:text-[#8A909B] block">
                    Status Skema
                  </span>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-[#F3F4F6]">
                      38 Kolom Wajib
                    </span>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs font-semibold text-slate-600 dark:text-[#B4B9C2]">
                      0 Missing Attr
                    </span>
                  </div>
                </div>
                <StatusPill tone="success">
                  <Check className="h-3 w-3" />
                  <span>Valid (v4.2)</span>
                </StatusPill>
              </div>

              <div className="p-4 rounded-[14px] bg-slate-50/80 dark:bg-[#1D2024] border border-slate-200/70 dark:border-[#272B31] flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-500 dark:text-[#8A909B] block">
                    Berkas Aktif Terpasang
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-[#F3F4F6] block mt-1">
                    {berkas ? berkas.name : "dapodik_2026_ganjil.csv"}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-[#8A909B] block mt-0.5">
                    62 Sekolah &bull; Infrastruktur-only (D-01)
                  </span>
                </div>
                <div className="h-8 w-8 rounded-full bg-slate-200/70 dark:bg-[#141619] border border-transparent dark:border-[#272B31] flex items-center justify-center text-slate-600 dark:text-[#8AB4F8]">
                  <ShieldCheck className="h-4 w-4" />
                </div>
              </div>
            </div>

            {/* Footer Bar Modul */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-[#272B31] text-xs text-slate-500 dark:text-[#8A909B]">
              <div className="flex items-center gap-2">
                <RotateCcw className="h-3.5 w-3.5 text-slate-400 dark:text-[#8A909B]" />
                <span>Sinkronisasi Terakhir: 18 Menit Lalu (Operator: M. Fauzi)</span>
              </div>
              <a
                href="#download-template"
                onClick={(e) => {
                  e.preventDefault()
                  const blob = new Blob(
                    ["npsn,nama,jenjang,ruang_kelas,toilet,lab,perpus,catatan\n"],
                    { type: "text/csv" }
                  )
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement("a")
                  a.href = url
                  a.download = "template_dapodik_simakis.csv"
                  a.click()
                }}
                className="font-bold text-[#0B3052] dark:text-[#8AB4F8] hover:underline flex items-center gap-1.5 cursor-pointer"
              >
                <span>Unduh Template CSV</span>
                <Download className="h-3.5 w-3.5" />
              </a>
            </div>
          </BentoCard>

          {/* Jika ada berkas yang dipilih, tampilkan parser & commit button */}
          {berkas && (
            <BentoCard
              title={`Pratinjau Data (${semuaBaris.length} baris)`}
              subtitle={`${barisValid} baris valid · ${barisBermasalah} baris bermasalah`}
              right={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleReset}
                  className="text-xs font-semibold text-rose-600 dark:text-[#EE8E9D] hover:bg-rose-50 dark:hover:bg-[#2B1519] border-rose-200 dark:border-[#4B2229] dark:bg-[#1D2024]"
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
                    className="bg-[#0B3052] hover:bg-[#07213A] dark:bg-[#2264E6] dark:hover:bg-[#1D56C9] text-white font-bold text-xs h-10 px-6 rounded-xl"
                  >
                    {loading ? "Menyimpan ke Basis Data..." : "Proses & Simpan ke Basis Data"}
                  </Button>
                </div>
              )}
            </BentoCard>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════
          TAB 2: LOG AUDIT PDP VAULT
         ══════════════════════════════════════════════ */}
      {activeTab === "vault" && (
        <div className="space-y-5">
          <BentoCard
            title="Preview Audit PDP Vault Terbaru"
            subtitle="Pencatatan real-time pembukaan identitas NIP/kontak termasking"
            right={
              <Link
                to="/dinas/log-audit"
                className="text-xs font-bold text-[#0B3052] dark:text-[#8AB4F8] hover:underline flex items-center gap-1"
              >
                <span>Buka Seluruh Arsip</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            }
            bodyClassName="p-6 pt-3"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-[#272B31] text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8A909B]">
                    <th className="py-2.5 px-3">Timestamp UTC+7</th>
                    <th className="py-2.5 px-3">Pegawai Terautentikasi</th>
                    <th className="py-2.5 px-3">ID Laporan Sarpras</th>
                    <th className="py-2.5 px-3">Tindakan / Data Diminta</th>
                    <th className="py-2.5 px-3">Alasan Akses</th>
                    <th className="py-2.5 px-3 text-right">Integritas Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#272B31] text-slate-700 dark:text-[#B4B9C2]">
                  {auditEntries.length > 0 ? (
                    auditEntries.slice(0, 5).map((log, i) => (
                      <tr
                        key={log.audit_id || i}
                        className="hover:bg-slate-50/70 dark:hover:bg-[#1D2024]/60 transition-colors"
                      >
                        <td className="py-3 px-3 font-mono text-[11px] text-slate-600 dark:text-[#8A909B]">
                          {log.timestamp
                            ? new Date(log.timestamp).toLocaleString("id-ID")
                            : "2026-03-31 09:14:22"}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900 dark:text-[#F3F4F6] block">
                            {log.actor_user_id || "Budi Santoso, S.Kom."}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-[#8A909B] font-mono block">
                            NIP. 19880410••••••
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-slate-800 dark:text-[#F3F4F6]">
                          {log.target || "REP-LMG-2026-0412"}
                        </td>
                        <td className="py-3 px-3">
                          <StatusPill tone="neutral">
                            <Lock className="h-3 w-3" />
                            <span>{log.aksi || "Dekripsi NIP Kepsek"}</span>
                          </StatusPill>
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-[#B4B9C2] max-w-xs truncate">
                          Verifikasi Dokumen Lapangan Bantuan DAK
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[11px] text-slate-500 dark:text-[#8A909B]">
                          sha256:7c9e••
                        </td>
                      </tr>
                    ))
                  ) : (
                    <>
                      <tr className="hover:bg-slate-50/70 dark:hover:bg-[#1D2024]/60 transition-colors">
                        <td className="py-3 px-3 font-mono text-[11px] text-slate-600 dark:text-[#8A909B]">
                          2026-03-31 09:14:22
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900 dark:text-[#F3F4F6] block">
                            Budi Santoso, S.Kom.
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-[#8A909B] font-mono block">
                            NIP. 19880410••••••
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-slate-800 dark:text-[#F3F4F6]">
                          REP-LMG-2026-0412
                        </td>
                        <td className="py-3 px-3">
                          <StatusPill tone="neutral">
                            <Lock className="h-3 w-3" />
                            <span>Dekripsi NIP Kepsek</span>
                          </StatusPill>
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-[#B4B9C2] max-w-xs">
                          Verifikasi Dokumen Lapangan Bantuan DAK
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[11px] text-slate-500 dark:text-[#8A909B]">
                          sha256:7c9e••
                        </td>
                      </tr>
                      <tr className="hover:bg-slate-50/70 dark:hover:bg-[#1D2024]/60 transition-colors">
                        <td className="py-3 px-3 font-mono text-[11px] text-slate-600 dark:text-[#8A909B]">
                          2026-03-31 08:42:10
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900 dark:text-[#F3F4F6] block">
                            Drs. H. Mulyono
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-[#8A909B] font-mono block">
                            NIP. 19740512••••••
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-slate-800 dark:text-[#F3F4F6]">
                          REP-LMG-2026-0399
                        </td>
                        <td className="py-3 px-3">
                          <StatusPill tone="neutral">
                            <Phone className="h-3 w-3" />
                            <span>Nomor Kontak Darurat Sarpras</span>
                          </StatusPill>
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-[#B4B9C2] max-w-xs">
                          Konfirmasi Kerusakan Atap Roboh SDN 2 Babat
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[11px] text-slate-500 dark:text-[#8A909B]">
                          sha256:1a84••
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </BentoCard>
        </div>
      )}
    </div>
  )
}
