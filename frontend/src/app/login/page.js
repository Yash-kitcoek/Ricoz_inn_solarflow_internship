'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth'
import { SunLogo, ErrorText, Spinner } from '@/components/ui'

export default function Login() {
  const { user, login, loading } = useAuth()
  const router = useRouter()
  useEffect(() => {
    if (!loading && user) router.replace('/dashboard')
  }, [loading, user, router])
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  
  // Demo credentials for quick access (admin login)
  // Real backend: set NEXT_PUBLIC_DEMO_* to the seeded demo account. Frontend-only deploys fall back to the in-memory demo API, which accepts these.
  const DEMO_EMAIL = process.env.NEXT_PUBLIC_DEMO_EMAIL || 'admin@example.com'
  const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD || 'ChangeMe-123'
  const showDemo = Boolean(process.env.NEXT_PUBLIC_DEMO_EMAIL) || process.env.NEXT_PUBLIC_DEMO_FALLBACK === 'true'

  const set = key => event => setForm({ ...form, [key]: event.target.value })
  async function signIn(email, password) {
    setError(null)
    setBusy(true)
    try {
      await login(email, password)
      router.replace('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  async function submit(event) {
    event.preventDefault()
    await signIn(form.email, form.password)
  }
  async function demoLogin() {
    await signIn(DEMO_EMAIL, DEMO_PASSWORD)
  }

  return <div className="grid min-h-screen md:grid-cols-2">
    <div className="relative hidden flex-col justify-end overflow-hidden bg-gradient-to-br from-[#0B2A55] to-[#1D5FB0] p-10 text-white md:flex"><div className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-amber/90" /><div className="absolute right-8 top-8 h-40 w-40 rounded-full bg-amber" />
      <h2 className="text-3xl font-bold leading-tight text-white">From permit to grid connection,<br />every project in one place.</h2><p className="mt-2 text-blue-100">Permits, net-metering applications and contractor milestones.</p></div>
    <div className="flex items-center justify-center p-6"><form onSubmit={submit} className="w-full max-w-sm space-y-3"><div className="flex items-center gap-2"><SunLogo size={34} /><span className="text-2xl font-bold">SolarFlow <span className="text-amber">OS</span></span></div>
      <p className="text-sm text-slate-500">Sign in to continue</p>
      
      {/* Quick demo login: only when demo credentials or the in-memory demo API are configured */}
      {showDemo && <>
      <div className="rounded-lg border-2 border-amber bg-gradient-to-r from-amber/10 to-amber-600/10 p-4">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-2xl">⚡</span>
          <span className="font-bold text-amber-900">Quick Demo Access</span>
        </div>
        <p className="text-sm text-slate-700 mb-3">Instant admin login for demonstration</p>
        <button type="button" className="btn w-full bg-gradient-to-r from-amber to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold shadow-lg" onClick={demoLogin} disabled={busy || loading}>
          {busy ? <><Spinner /> Signing in…</> : '🔑 Demo Login as Admin'}
        </button>
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-300"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-white text-slate-500">Or sign in manually</span>
        </div>
      </div>
      </>}

      <label className="block text-sm">Email<input className="input mt-1" type="email" autoComplete="email" value={form.email} onChange={set('email')} required /></label>
      <label className="block text-sm">Password<input className="input mt-1" type="password" autoComplete="current-password" value={form.password} onChange={set('password')} required /></label>
      <ErrorText>{error}</ErrorText>
      <button className="btn w-full" disabled={busy || loading}>{busy ? <><Spinner /> Signing in…</> : 'Sign in'}</button>
    </form></div></div>
}

