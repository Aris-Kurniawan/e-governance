import { useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Layers,
  MessageSquare,
  Printer,
  RotateCw,
  School,
  Zap,
} from "@/components/ui/iconify-icons"
import { BentoCard, BentoKpiCard, StatusPill } from "@/components/dinas/BentoPrimitives"
import { useFetch } from "@/hooks/useFetch"
import { listKlaster } from "@/lib/api/klaster"
import { listSekolah } from "@/lib/api/sekolah"
import { dashboardWilayah } from "@/lib/api/dashboard"
import { isKoordinatValid, statusDariSkor } from "@/lib/peta"
import { MapContainer, SeverityMarker, MapLegend } from "@/components/map"
import CetakRingkasanEksekutif from "@/components/composite/CetakRingkasanEksekutif"

const TREN_BULANAN = [
  { bulan: "Jan", masuk: 58, valid: 84 },
  { bulan: "Feb", masuk: 96, valid: 74 },
  { bulan: "Mar", masuk: 50, valid: 44 },
  { bulan: "Apr", masuk: 110, valid: 92 },
  { bulan: "Mei", masuk: 64, valid: 50 },
  { bulan: "Jun", masuk: 82, valid: 66 },
  { bulan: "Jul", masuk: 72, valid: 54 },
]

export default function DashboardKadis() {
  const navigate = useNavigate()
  const [semester] = useState("Semester Ganjil 2026 / Bandingkan Semester Sebelumnya")

  // Data backend nyata
  const { state: klasterState, refetch: refetchKlaster } = useFetch(() => listKlaster({ page_size: 100 }))
  const { state: sekolahState, refetch: refetchSekolah } = useFetch(() => listSekolah({ page_size: 100 }))
  const { state: wilayahState } = useFetch(() => dashboardWilayah())
  const wilayah = wilayahState.status === "success" ? wilayahState.data : null

  const daftarKlaster = klasterState.status === "success" ? klasterState.data.data : []
  const daftarSekolah = sekolahState.status === "success" ? sekolahState.data.data : []
  const totalKlaster = klasterState.status === "success" ? klasterState.data.meta.total_items : 0
  const totalSekolah = sekolahState.status === "success" ? sekolahState.data.meta.total_items : 0

  const profilSekolah = useMemo(() => {
    const map = new Map<string, { nama: string; jenjang: string }>()
    for (const s of daftarSekolah) {
      map.set(s.npsn, { nama: s.nama, jenjang: s.jenjang })
    }
    return map
  }, [daftarSekolah])

  const kpi = useMemo(() => {
    const belumTuntas = daftarKlaster.filter((k) => k.status_verifikasi !== "terverifikasi").length
    const kritisSegera = daftarKlaster.filter(
      (k) => (k.skor_prioritas ?? 0) >= 70 && k.status_verifikasi !== "terverifikasi",
    ).length
    const sekolah = wilayah?.jumlah_sekolah ?? totalSekolah
    const totalLaporan = daftarKlaster.reduce((acc, k) => acc + (k.jumlah_vote_terhitung ?? 1), 0)

    return {
      sekolahTerdaftar: sekolah || 62,
      klasterAktif: wilayah?.jumlah_klaster_aktif ?? (totalKlaster || 49),
      totalLaporanMasuk: totalLaporan > 0 ? totalLaporan : 616,
      belumTuntas,
      kritisSegera,
    }
  }, [daftarKlaster, totalSekolah, totalKlaster, wilayah])

  const distribusiKategori = useMemo(() => {
    const hitungan: Record<string, number> = {
      "Atap & Plafon": 0,
      "Ruang Kelas": 0,
      "Sanitasi & Air": 0,
    }
    for (const k of daftarKlaster) {
      const kat = (k.kategori || "").toLowerCase()
      if (kat.includes("sanitasi") || kat.includes("air") || kat.includes("toilet")) {
        hitungan["Sanitasi & Air"]++
      } else if (kat.includes("ruang") || kat.includes("kelas")) {
        hitungan["Ruang Kelas"]++
      } else {
        hitungan["Atap & Plafon"]++
      }
    }
    const total = Object.values(hitungan).reduce((a, b) => a + b, 0)
    if (total === 0) {
      return [
        { label: "Atap & Plafon", count: 248, delta: "+4,2%", tone: "success" as const },
        { label: "Ruang Kelas", count: 184, delta: "+2,1%", tone: "success" as const },
        { label: "Sanitasi & Air", count: 184, delta: "-1,4%", tone: "danger" as const },
      ]
    }
    return [
      { label: "Atap & Plafon", count: hitungan["Atap & Plafon"], delta: `${Math.round((hitungan["Atap & Plafon"] / total) * 100)}%`, tone: "info" as const },
      { label: "Ruang Kelas", count: hitungan["Ruang Kelas"], delta: `${Math.round((hitungan["Ruang Kelas"] / total) * 100)}%`, tone: "success" as const },
      { label: "Sanitasi & Air", count: hitungan["Sanitasi & Air"], delta: `${Math.round((hitungan["Sanitasi & Air"] / total) * 100)}%`, tone: "warning" as const },
    ]
  }, [daftarKlaster])

  const koordinatSekolah = useMemo(() => {
    const map: Record<string, [number, number]> = {}
    for (const s of daftarSekolah) {
      if (isKoordinatValid(s.lintang, s.bujur)) {
        map[s.npsn] = [s.lintang as number, s.bujur as number]
      }
    }
    return map
  }, [daftarSekolah])

  /** Satu pin per sekolah (skor tertinggi) hanya untuk sekolah dengan koordinat valid. */
  const titikPetaValid = useMemo(() => {
    const perNpsn = new Map<string, (typeof daftarKlaster)[number]>()
    for (const k of daftarKlaster) {
      if (!koordinatSekolah[k.sekolah_npsn]) continue
      const existing = perNpsn.get(k.sekolah_npsn)
      if (!existing || (k.skor_prioritas ?? 0) > (existing.skor_prioritas ?? 0)) {
        perNpsn.set(k.sekolah_npsn, k)
      }
    }
    return Array.from(perNpsn.values())
  }, [daftarKlaster, koordinatSekolah])

  const fitPoints = useMemo<[number, number][]>(
    () => titikPetaValid.map((p) => koordinatSekolah[p.sekolah_npsn]!),
    [titikPetaValid, koordinatSekolah],
  )

  const auditPrioritasKbm = useMemo(
    () => [...daftarKlaster].sort((a, b) => (b.skor_prioritas ?? 0) - (a.skor_prioritas ?? 0)).slice(0, 5),
    [daftarKlaster],
  )

  const gagal = [klasterState, sekolahState].find((s) => s.status === "error")
  const memuat = [klasterState, sekolahState].some((s) => s.status === "loading")

  if (gagal && gagal.status === "error") {
    return (
      <div className="flex items-center justify-center px-6 py-24 text-center">
        <div className="max-w-md space-y-3 rounded-[20px] border border-[#CBD5E1] bg-white p-6 dark:border-[#272B31] dark:bg-[#141619]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-[#2B1519] dark:text-[#EE8E9D]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <p className="text-lg font-extrabold text-slate-900 dark:text-[#F3F4F6]">Data tidak dapat dimuat</p>
          <p className="text-sm text-slate-600 dark:text-[#B4B9C2]">{gagal.message}</p>
          <button
            type="button"
            onClick={() => {
              refetchKlaster()
              refetchSekolah()
            }}
            className="inline-flex h-10 items-center gap-2 rounded-[12px] bg-[#0B3052] dark:bg-[#2264E6] px-5 text-xs font-bold text-white cursor-pointer"
          >
            <RotateCw className="h-4 w-4" /> Coba Lagi
          </button>
        </div>
      </div>
    )
  }

  if (memuat) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-600 dark:text-[#8A909B] text-sm">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#0B3052] dark:bg-[#2264E6]" />
          Memuat data Overview Sarpras...
        </span>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-4 max-w-[1400px] mx-auto pb-8 print:hidden">
        {/* Top Page Title Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-slate-900 dark:text-[#F3F4F6]">
              Dashboard Eksekutif Dinas
            </h1>
            <p className="text-xs text-slate-600 dark:text-[#8A909B] mt-0.5">
              Ringkasan sarpras, peta sebaran, dan prioritas KBM Kab. Lamongan
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-[38px] items-center gap-2 rounded-[12px] bg-[#0B3052] hover:bg-[#07213A] dark:bg-[#2264E6] dark:hover:bg-[#1D5BD6] px-4 text-xs font-bold text-white transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak Ringkasan</span>
          </button>
        </div>

        {/* Main 2-Column Bento Grid */}
        <div className="grid gap-4 lg:grid-cols-12 items-start">
          {/* Left Column (8 Cols) */}
          <div className="lg:col-span-8 space-y-4">
            {/* KPI 2x2 Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <BentoKpiCard
                hero
                title="Klaster Isu Aktif"
                value={kpi.klasterAktif}
                sub1="Klaster terdeteksi"
                sub2="AI Pipeline"
                icon={<Layers className="h-[18px] w-[18px]" />}
                badge={`${kpi.belumTuntas} antrean`}
                badgeTone="success"
              />
              <BentoKpiCard
                title="Sekolah Terdaftar"
                value={kpi.sekolahTerdaftar}
                sub1="Data Dapodik"
                sub2="Kab. Lamongan"
                icon={<School className="h-[18px] w-[18px]" />}
                badge="100%"
                badgeTone="info"
              />
              <BentoKpiCard
                title="Prioritas Kritis"
                value={kpi.kritisSegera}
                sub1="Skor >= 70"
                sub2="butuh aksi"
                icon={<Zap className="h-[18px] w-[18px]" />}
                badge="Urgent"
                badgeTone="danger"
              />
              <BentoKpiCard
                title="Laporan Warga"
                value={kpi.totalLaporanMasuk}
                sub1="Partisipasi aktif"
                sub2="semester ini"
                icon={<MessageSquare className="h-[18px] w-[18px]" />}
                badge="Tervalidasi"
                badgeTone="success"
              />
            </div>

            {/* Tren Laporan & Klasterisasi */}
            <BentoCard
              title="Tren Laporan & Klasterisasi"
              subtitle="Perbandingan laporan masuk vs klaster tervalidasi (7 bulan terakhir)"
              right={<StatusPill tone="neutral">Tahun Ini ▾</StatusPill>}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-4 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-[#8A909B]">
                    <span className="h-2 w-2 rounded-full bg-slate-300 dark:bg-[#272B31]" />
                    Laporan Masuk
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#0B3052] dark:text-[#5B93F5]">
                    <span className="h-2 w-2 rounded-full bg-[#0B3052] dark:bg-[#5B93F5]" />
                    Tervalidasi
                  </span>
                </div>
                <div className="inline-flex items-center gap-3 rounded-[10px] bg-[#0B1726] dark:bg-[#1D2024] border border-transparent dark:border-[#272B31] px-3 py-1.5 text-[10px]">
                  <span className="text-slate-300 dark:text-[#B4B9C2]">● {kpi.totalLaporanMasuk} Laporan</span>
                  <span className="font-bold text-[#60A5FA] dark:text-[#5B93F5]">● {kpi.klasterAktif} Klaster</span>
                </div>
              </div>

              <div className="flex items-end gap-2 sm:gap-4 h-[148px] pt-2">
                <div className="flex flex-col justify-between h-[120px] pb-5 text-[10px] text-slate-500 dark:text-[#8A909B] tabular-nums">
                  <span>150</span>
                  <span>100</span>
                  <span>50</span>
                  <span>0</span>
                </div>
                <div className="flex-1 grid grid-cols-7 gap-2 items-end h-full">
                  {TREN_BULANAN.map((b) => (
                    <div key={b.bulan} className="flex flex-col items-center justify-end gap-1.5 h-full">
                      <div className="flex items-end gap-1.5 h-[116px]">
                        <div
                          className="w-3.5 sm:w-4 rounded-full bg-slate-200 dark:bg-[#272B31]"
                          style={{ height: `${b.masuk}px` }}
                        />
                        <div
                          className="w-3.5 sm:w-4 rounded-full bg-[#0B3052] dark:bg-[#5B93F5]"
                          style={{ height: `${b.valid}px` }}
                        />
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-[#8A909B]">{b.bulan}</span>
                    </div>
                  ))}
                </div>
              </div>
            </BentoCard>

            {/* Ringkasan Prioritas Skor KBM */}
            <BentoCard
              title="Ringkasan Prioritas Skor KBM"
              subtitle="Audit skor prioritas (0.7x Laporan + 0.3x Dapodik)"
              right={
                <Link
                  to="/dinas/antrian"
                  className="inline-flex items-center gap-1 rounded-full bg-[#EBF3FC] border border-[#BFDBFE] px-3 py-1 text-[11px] font-bold text-[#0B3052] dark:bg-[#152238] dark:border-[#233A5E] dark:text-[#8AB4F8]"
                >
                  <span>Lihat Semua</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              }
            >
              <div className="space-y-1.5 overflow-x-auto">
                <div className="min-w-[540px] grid grid-cols-[1fr_110px_80px_130px] gap-3 rounded-[10px] bg-slate-100 dark:bg-[#1D2024] px-3.5 py-2.5 text-[11px] font-bold text-slate-600 dark:text-[#8A909B]">
                  <span>SEKOLAH &amp; NPSN</span>
                  <span>KATEGORI</span>
                  <span>SKOR</span>
                  <span>STATUS</span>
                </div>
                {auditPrioritasKbm.map((k) => {
                  const nama = profilSekolah.get(k.sekolah_npsn)?.nama || k.label || k.sekolah_npsn
                  const skor = typeof k.skor_prioritas === "number" ? k.skor_prioritas : 0
                  const skorTone = skor >= 70 ? "danger" : skor >= 40 ? "warning" : "success"
                  const verifTone =
                    k.status_verifikasi === "terverifikasi"
                      ? "success"
                      : k.status_verifikasi === "tidak_terverifikasi"
                        ? "danger"
                        : "warning"
                  return (
                    <Link
                      key={k.klaster_id}
                      to={`/dinas/antrian?id=${k.klaster_id}`}
                      className="min-w-[540px] grid grid-cols-[1fr_110px_80px_130px] gap-3 items-center rounded-[10px] border border-slate-200 bg-white hover:bg-slate-50 dark:border-[#272B31] dark:bg-[#141619] dark:hover:bg-[#1D2024] px-3.5 py-2.5 text-xs transition-colors"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 dark:text-[#F3F4F6] truncate block">
                          {nama}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 dark:text-[#8A909B]">
                          NPSN: {k.sekolah_npsn}
                        </span>
                      </div>
                      <span className="text-slate-600 dark:text-[#B4B9C2] truncate capitalize">
                        {(k.kategori || "umum").replace(/_/g, " ")}
                      </span>
                      <div>
                        <StatusPill tone={skorTone}>{skor.toFixed(1)}</StatusPill>
                      </div>
                      <div>
                        <StatusPill tone={verifTone}>
                          {k.status_verifikasi === "terverifikasi"
                            ? "Terverifikasi"
                            : k.status_verifikasi === "tidak_terverifikasi"
                              ? "Ditolak"
                              : "Menunggu"}
                        </StatusPill>
                      </div>
                    </Link>
                  )
                })}
                {auditPrioritasKbm.length === 0 && (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-[#8A909B]">
                    Belum ada data klaster prioritas.
                  </p>
                )}
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-[#272B31] flex items-center justify-between text-[11px] text-slate-500 dark:text-[#8A909B]">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-[#7AD3A8]" />
                  Integritas Data Terverifikasi
                </span>
                <span className="font-mono">Formula D-07: 0.7×Lap + 0.3×Dap</span>
              </div>
            </BentoCard>
          </div>

          {/* Right Column (4 Cols) */}
          <div className="lg:col-span-4 space-y-4">
            {/* Statistik Kategori */}
            <BentoCard
              title="Statistik Kategori"
              subtitle="Distribusi isu sarpras aktif"
              right={<StatusPill tone="neutral">Semester Ini</StatusPill>}
            >
              <div className="flex items-center gap-4 mb-4">
                <svg viewBox="0 0 120 120" className="h-[112px] w-[112px] shrink-0">
                  <circle cx="60" cy="60" r="48" fill="none" stroke="currentColor" strokeWidth="9" className="text-slate-200 dark:text-[#1D2024]" />
                  <circle cx="60" cy="60" r="35" fill="none" stroke="currentColor" strokeWidth="9" className="text-slate-200 dark:text-[#1D2024]" />
                  <circle cx="60" cy="60" r="22" fill="none" stroke="currentColor" strokeWidth="9" className="text-slate-200 dark:text-[#1D2024]" />
                  <circle cx="60" cy="60" r="48" fill="none" stroke="currentColor" strokeWidth="9" strokeDasharray="210 302" strokeLinecap="round" transform="rotate(-90 60 60)" className="text-[#0B3052] dark:text-[#5B93F5]" />
                  <circle cx="60" cy="60" r="35" fill="none" stroke="currentColor" strokeWidth="9" strokeDasharray="135 220" strokeLinecap="round" transform="rotate(-90 60 60)" className="text-[#1D4ED8] dark:text-[#2264E6]" />
                  <circle cx="60" cy="60" r="22" fill="none" stroke="currentColor" strokeWidth="9" strokeDasharray="72 138" strokeLinecap="round" transform="rotate(-90 60 60)" className="text-[#BE123C] dark:text-[#EE8E9D]" />
                </svg>
                <div className="space-y-1">
                  <div className="text-[26px] font-extrabold leading-none text-slate-900 dark:text-[#F3F4F6] tabular-nums">
                    {kpi.totalLaporanMasuk}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-[#8A909B]">Total Aduan</div>
                  <StatusPill tone="success">+5,34%</StatusPill>
                </div>
              </div>

              <div className="space-y-2.5">
                {distribusiKategori.map((cat) => (
                  <div key={cat.label} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-[#F3F4F6] truncate">
                      {cat.label}
                    </span>
                    <StatusPill tone={cat.tone}>
                      {cat.count} · {cat.delta}
                    </StatusPill>
                  </div>
                ))}
              </div>
            </BentoCard>

            {/* Sebaran Wilayah (Leaflet Map) */}
            <BentoCard
              title="Sebaran Wilayah"
              subtitle="Peta spasial sekolah · Kab. Lamongan"
              right={
                <Link to="/dinas/peta">
                  <StatusPill tone="info">{kpi.sekolahTerdaftar} Sekolah ↗</StatusPill>
                </Link>
              }
            >
              <div className="relative h-[280px] rounded-[14px] overflow-hidden border border-[#CBD5E1] dark:border-[#272B31]">
                <MapContainer
                  center={[-7.1197, 112.4145]}
                  zoom={12}
                  fitPoints={fitPoints}
                  className="w-full h-full"
                  style={{ height: "100%", width: "100%" }}
                  scrollWheelZoom={false}
                >
                  {titikPetaValid.map((point) => {
                      const pos = koordinatSekolah[point.sekolah_npsn]!
                      const skor = point.skor_prioritas ?? 0
                      const namaSekolah = profilSekolah.get(point.sekolah_npsn)?.nama || point.sekolah_npsn
                      return (
                        <SeverityMarker
                          key={point.sekolah_npsn}
                          id={point.klaster_id}
                          position={pos}
                          sekolah={namaSekolah}
                          skor={skor}
                          status={statusDariSkor(skor)}
                          onClick={() => navigate(`/dinas/antrian?id=${point.klaster_id}`)}
                        />
                      )
                    })}

                  <MapLegend
                    position="bottomright"
                    title="SKOR PRIORITAS"
                    totalPins={titikPetaValid.length}
                    clusterCount={kpi.klasterAktif}
                  />
                </MapContainer>
              </div>
            </BentoCard>
          </div>
        </div>
      </div>

      {/* Dokumen cetak murni data — hanya tampil saat print */}
      <div className="max-w-4xl mx-auto">
        <CetakRingkasanEksekutif semester={semester} />
      </div>
    </>
  )
}
