import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { AuthField } from "@/components/auth/AuthField"
import { useAuth } from "@/context/AuthContext"
import { Mail, Eye, EyeOff } from "@/components/ui/iconify-icons"

/**
 * F4.1 — Login panel dinas dengan layout split-dark yang diselaraskan
 * persis dengan `AuthLayout` & `Login.tsx` Portal Warga.
 */
export default function LoginDinas() {
  const navigate = useNavigate()
  const { login } = useAuth()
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
    <div className="min-h-screen bg-[#0B1726] text-white lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      {/* ── Kiri: Navigasi + Form ── */}
      <div className="relative flex min-h-screen flex-col px-6 py-6 sm:px-10 lg:px-14 xl:px-20">
        {/* Topbar ala AuthLayout */}
        <div className="sticky top-0 z-20 -mx-6 mb-2 bg-[#0B1726]/95 backdrop-blur px-6 py-3 sm:-mx-10 sm:px-10 lg:-mx-14 lg:px-14 xl:-mx-20 xl:px-20 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="h-9 w-9 rounded-full bg-white border border-white/40 p-1 flex items-center justify-center shadow-sm shrink-0 overflow-hidden group-hover:scale-105 transition-transform">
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
              <span className="text-sm font-extrabold tracking-tight text-white block">
                SIMAKIS<span className="text-sky-300">.</span>
              </span>
              <span className="text-[10px] text-white/50 block font-medium">
                Portal Kedinasan
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3 text-xs font-semibold">
            <Link
              to="/"
              className="rounded-full px-3.5 py-1.5 text-white/55 hover:bg-white/5 hover:text-white transition-colors"
            >
              Beranda
            </Link>
            <Link
              to="/login"
              className="rounded-full px-3.5 py-1.5 text-white/55 hover:bg-white/5 hover:text-white transition-colors"
            >
              Portal Warga
            </Link>
            <Link
              to="/login-dinas"
              className="rounded-full px-3.5 py-1.5 bg-[#1D4ED8] text-white transition-colors"
            >
              Portal Dinas
            </Link>
          </nav>
        </div>

        {/* Konten form */}
        <div className="flex flex-1 items-center justify-center lg:justify-start">
          <div className="w-full max-w-[430px] py-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-300">
              Portal Kedinasan
            </p>
            <h1 className="mt-3 text-[32px] sm:text-[38px] font-extrabold leading-[1.12] tracking-tight text-white">
              Masuk ke panel<span className="text-sky-300">.</span>
            </h1>
            <p className="mt-3 text-sm text-white/55">
              Bukan aparatur dinas?{" "}
              <Link
                to="/login"
                className="font-semibold text-sky-300 hover:text-sky-200 transition-colors"
              >
                Masuk sebagai warga
              </Link>
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <AuthField
                label="Email Dinas Resmi"
                type="email"
                placeholder="nama@simakis.id"
                autoComplete="email"
                icon={<Mail className="h-4 w-4" />}
                value={email}
                onChange={(e) => setEmail(e.target.value.slice(0, 100))}
                maxLength={100}
                required
              />

              <AuthField
                label="Kata Sandi"
                type={showPassword ? "text" : "password"}
                placeholder="Masukkan kata sandi"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value.slice(0, 128))}
                maxLength={128}
                required
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    className="h-8 w-8 rounded-lg text-white/40 hover:text-white/80 hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
                    title={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
              />

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-white/45">
                  Akses RBAC · Verifikator, Kadis &amp; Admin
                </span>
                <div className="flex items-center gap-2 cursor-pointer select-none">
                  <Checkbox
                    id="remember-dinas"
                    checked={rememberSession}
                    onCheckedChange={(checked) => setRememberSession(Boolean(checked))}
                    className="border-white/25 data-[state=checked]:bg-[#1D4ED8] data-[state=checked]:border-[#1D4ED8]"
                  />
                  <label htmlFor="remember-dinas" className="text-xs text-white/55 cursor-pointer">
                    Ingat sesi saya (30 hari)
                  </label>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200"
                >
                  {error}
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <Link
                  to="/login"
                  className="h-12 px-6 rounded-full bg-white/10 hover:bg-white/15 text-white text-sm font-bold flex items-center justify-center transition-colors shrink-0"
                >
                  Warga
                </Link>
                <Button
                  type="submit"
                  disabled={loading}
                  className="h-12 flex-1 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-sm transition-colors cursor-pointer"
                >
                  {loading ? "Memvalidasi..." : "Masuk ke Panel Dinas"}
                </Button>
              </div>
            </form>
          </div>
        </div>

        <footer className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/30">
          <span>&copy; 2026 SIMAKIS &middot; Disdik Kab. Lamongan</span>
          <span className="hidden sm:inline">&middot;</span>
          <span>Kepatuhan UU PDP No. 27/2022 &middot; Enkripsi AES-256</span>
        </footer>
      </div>

      {/* ── Kanan: Foto + garis putus-putus (identik dengan AuthLayout) ── */}
      <aside className="relative hidden lg:block overflow-hidden bg-[#0E1F33]">
        <img
          src="https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1400&q=70"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = "none"
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B1726] via-[#0B1726]/35 to-[#0B1726]/55" />
        <div className="absolute inset-0 bg-[#0B1726]/25" />

        <svg
          viewBox="0 0 100 800"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-y-0 left-0 h-full w-24 xl:w-28"
        >
          <path
            d="M72 0 C 18 130, 92 270, 42 410 C 2 520, 84 650, 52 800"
            fill="none"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="1.2"
            strokeDasharray="7 9"
            strokeLinecap="round"
          />
        </svg>
      </aside>
    </div>
  )
}
