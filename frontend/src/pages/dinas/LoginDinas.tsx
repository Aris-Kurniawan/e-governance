import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { useAuth } from "@/context/AuthContext"
import { useDinasTheme } from "@/hooks/useDinasTheme"
import { Moon, Sun } from "lucide-react"
import {
  Building2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertTriangle,
} from "@/components/ui/iconify-icons"

/**
 * F4.1 — Login panel dinas dengan estetika split-dark yang diselaraskan
 * secara presisi dengan halaman login warga (`AuthLayout` & `Login.tsx`).
 */
export default function LoginDinas() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { isDark, toggleTheme } = useDinasTheme(true)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [rememberSession, setRememberSession] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const identitas = email.trim()
    if (!identitas || !password) return

    if (!identitas.includes("@")) {
      setError("Masukkan email dinas yang terdaftar (format: nama@simakis.id).")
      return
    }

    setLoading(true)
    setError(null)
    try {
      const profile = await login(identitas, password, rememberSession)
      const dinas = ["verifikator_dinas", "kepala_dinas", "admin"]
      navigate(dinas.includes(profile.role) ? "/dinas/dashboard" : "/dashboard")
    } catch (err) {
      const msg = err instanceof Error ? err.message : ""
      if (!msg || /sesi berakhir|unauthorized|invalid|salah|credential/i.test(msg)) {
        setError("Email atau kata sandi salah. Silakan masukkan email/password yang benar.")
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#DCE5F0] dark:bg-[#0B0C0E] text-slate-900 dark:text-[#F3F4F6] flex flex-col justify-between p-4 sm:p-6 lg:p-10 transition-colors">
      {/* Top Bar */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link to="/dinas/dashboard" className="flex items-center gap-3 group">
          <div className="h-9 w-9 rounded-full bg-white dark:bg-[#141619] border border-slate-200 dark:border-[#272B31] p-1 flex items-center justify-center shrink-0 overflow-hidden group-hover:scale-105 transition-transform">
            <img
              src="/logo-simakis-icon.png"
              alt="Logo SIMAKIS"
              className="h-full w-full object-contain rounded-full"
              onError={(e) => {
                e.currentTarget.src = "/logo-simakis.png"
              }}
            />
          </div>
          <div className="leading-tight">
            <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-[#F3F4F6] block">
              SIMAKIS<span className="text-[#2264E6]">.</span>
            </span>
            <span className="text-[10px] text-slate-500 dark:text-[#8A909B] block font-medium">
              Portal Kedinasan
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white dark:bg-[#141619] border border-slate-200 dark:border-[#272B31] text-xs font-semibold text-slate-700 dark:text-[#F3F4F6] hover:bg-slate-50 dark:hover:bg-[#1D2024] transition-colors cursor-pointer"
          >
            {isDark ? (
              <Sun className="h-3.5 w-3.5 text-[#E9C06B]" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-[#0B3052]" />
            )}
            <span className="hidden sm:inline">{isDark ? "Light" : "Dark"}</span>
          </button>

          <Link
            to="/login"
            className="rounded-full bg-white dark:bg-[#141619] border border-slate-200 dark:border-[#272B31] px-3.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-[#B4B9C2] hover:text-slate-900 dark:hover:text-[#F3F4F6] transition-colors"
          >
            Portal Warga
          </Link>
        </div>
      </div>

      {/* Main Bento Split Card */}
      <div className="max-w-5xl w-full mx-auto my-8 rounded-[24px] overflow-hidden border border-slate-200/90 dark:border-[#272B31] bg-white dark:bg-[#141619] shadow-lg grid lg:grid-cols-12">
        {/* Left: Brand Navy Panel */}
        <div className="lg:col-span-5 bg-[#0B3052] dark:bg-[#102A4C] border-b lg:border-b-0 lg:border-r border-[#0B3052] dark:border-[#26436B] text-white p-7 sm:p-9 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-100">
              <Building2 className="h-3.5 w-3.5" />
              <span>Disdik Kab. Lamongan</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-white">
              Portal Verifikasi &amp; Audit Sarpras
            </h1>

            <p className="text-xs sm:text-sm text-blue-100/80 leading-relaxed">
              Akses terpadu untuk validasi klaster aduan warga, pembaruan status tindak lanjut, dan sinkronisasi data Dapodikdasmen.
            </p>
          </div>

          <div className="rounded-[18px] bg-white/10 border border-white/15 p-4 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-white/15 flex items-center justify-center text-blue-100 shrink-0">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Autentikasi Aparatur SPBE</p>
                <p className="text-[11px] text-blue-100/70">RBAC &amp; Audit Trail UU PDP No. 27/2022</p>
              </div>
            </div>
            <p className="text-[11px] text-blue-100/75 leading-relaxed border-t border-white/10 pt-2">
              Seluruh aktivitas pembukaan identitas terenkripsi dicatat otomatis ke Vault Audit Dinas.
            </p>
          </div>
        </div>

        {/* Right: Neutral Form Panel */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-[#F3F4F6] tracking-tight">
              Masuk ke Dashboard Dinas
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#8A909B] mt-1">
              Gunakan kredensial email resmi aparatur Dinas Pendidikan.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="dinas-email"
                  className="block text-xs font-bold text-slate-700 dark:text-[#B4B9C2]"
                >
                  Email Dinas Resmi
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 dark:text-[#8A909B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="dinas-email"
                    type="email"
                    placeholder="nama@simakis.id"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value.slice(0, 100))}
                    maxLength={100}
                    required
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-[#272B31] bg-slate-50/70 dark:bg-[#1D2024] text-sm text-slate-900 dark:text-[#F3F4F6] placeholder:text-slate-400 dark:placeholder:text-[#8A909B] focus:outline-none focus:ring-2 focus:ring-[#0B3052]/20 dark:focus:ring-[#2264E6]/35 focus:border-[#0B3052] dark:focus:border-[#2264E6] transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="dinas-password"
                  className="block text-xs font-bold text-slate-700 dark:text-[#B4B9C2]"
                >
                  Kata Sandi Akun
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 dark:text-[#8A909B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="dinas-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Masukkan kata sandi dinas"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value.slice(0, 128))}
                    maxLength={128}
                    required
                    className="w-full h-11 pl-10 pr-11 rounded-xl border border-slate-200 dark:border-[#272B31] bg-slate-50/70 dark:bg-[#1D2024] text-sm text-slate-900 dark:text-[#F3F4F6] placeholder:text-slate-400 dark:placeholder:text-[#8A909B] focus:outline-none focus:ring-2 focus:ring-[#0B3052]/20 dark:focus:ring-[#2264E6]/35 focus:border-[#0B3052] dark:focus:border-[#2264E6] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="h-8 w-8 rounded-lg text-slate-400 dark:text-[#8A909B] hover:text-slate-700 dark:hover:text-[#F3F4F6] hover:bg-slate-200/60 dark:hover:bg-[#272B31] flex items-center justify-center transition-colors cursor-pointer absolute right-2 top-1/2 -translate-y-1/2"
                    title={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2 cursor-pointer select-none">
                  <Checkbox
                    id="remember-dinas"
                    checked={rememberSession}
                    onCheckedChange={(checked) => setRememberSession(Boolean(checked))}
                  />
                  <label
                    htmlFor="remember-dinas"
                    className="text-xs text-slate-600 dark:text-[#B4B9C2] cursor-pointer"
                  >
                    Ingat sesi kedinasan (30 hari)
                  </label>
                </div>
                <Link
                  to="/login"
                  className="text-xs font-semibold text-slate-500 dark:text-[#8A909B] hover:text-[#0B3052] dark:hover:text-[#8AB4F8] transition-colors"
                >
                  Bukan aparatur?
                </Link>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-300 dark:border-[#4B2229] bg-rose-50 dark:bg-[#2B1519] px-4 py-3 text-xs font-medium text-rose-800 dark:text-[#EE8E9D] flex items-start gap-2.5"
                >
                  <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-[#EE8E9D] shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <Button
                type="submit"
                disabled={loading || !email || !password}
                className="mt-2 w-full h-11 rounded-xl bg-[#0B3052] hover:bg-[#07213A] dark:bg-[#2264E6] dark:hover:bg-[#1D56C9] text-white font-bold text-sm transition-all cursor-pointer disabled:opacity-50"
              >
                {loading ? "Memverifikasi Kredensial…" : "Masuk ke Panel Dinas"}
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-[#8A909B]">
        <span>&copy; 2026 Disdik Kab. Lamongan &middot; SPBE Terpadu</span>
        <span>Kepatuhan UU PDP No. 27/2022 &middot; Enkripsi AES-256</span>
      </footer>
    </div>
  )
}
