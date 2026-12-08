'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth'
import { SunLogo, ErrorText } from '@/components/ui'

export default function Login() {
  const { login, loading } = useAuth()
  const router = useRouter()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const demoEmail = process.env.NEXT_PUBLIC_DEMO_EMAIL || ''
  const demoPassword = process.env.NEXT_PUBLIC_DEMO_PASSWORD || ''

  const set = key => event => setForm({ ...form, [key]: event.target.value })
  async function signIn(email, password) {
    setError(null)
    setBusy(true)
    try {
      await login(email, password)
      router.replace('/')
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

  return <div className="grid min-h-screen md:grid-cols-2">
    <div className="relative hidden flex-col justify-end overflow-hidden bg-gradient-to-br from-[#0B2A55] to-[#1D5FB0] p-10 text-white md:flex"><div className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-amber/90" /><div className="right-8 top-8 h-40 w-40 rounded-full bg-amber" />
      <h2 className="text-3xl font-bold leading-tight">From permit to grid connection,<br />every project in one place.</h2><p className="mt-2 text-blue-100">Permits, net-metering applications and contractor milestones.</p></div>
    <div className="flex items-center justify-center p-6"><form onSubmit={submit} className="w-full max-w-sm space-y-3"><div className="flex items-center gap-2"><SunLogo size={34} /><span className="text-2xl font-bold">SolarFlow <span className="text-amber">OS</span></span></div>
      <p className="text-sm text-slate-500">Sign in with an approved account</p>
      {demoEmail && demoPassword && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"><b>Demo account</b><p className="mt-1">{demoEmail}</p><p>{demoPassword}</p><button type="button" className="btn mt-2 w-full" onClick={() => signIn(demoEmail, demoPassword)} disabled={busy || loading}>Use demo account</button></div>}
      <label className="block text-sm">Email<input className="input mt-1" type="email" autoComplete="email" value={form.email} onChange={set('email')} required /></label>
      <label className="block text-sm">Password<input className="input mt-1" type="password" autoComplete="current-password" value={form.password} onChange={set('password')} required /></label>
      <ErrorText>{error}</ErrorText>
      <button className="btn w-full" disabled={busy || loading}>{busy ? 'Please wait...' : 'Sign in'}</button>
    </form></div></div>
}

