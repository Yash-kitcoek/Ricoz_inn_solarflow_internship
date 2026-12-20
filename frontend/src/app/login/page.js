'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ShieldCheck, FolderKanban, Wrench, HardHat, Wallet, ArrowRight } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { SunLogo, ErrorText, Spinner } from '@/components/ui'

const ROLES = [
  ['admin', 'Admin', 'Full access, users, templates and audit log', ShieldCheck],
  ['project_manager', 'Project Manager', 'Projects, permits, milestones and team', FolderKanban],
  ['engineer', 'Engineer', 'Assigned projects, permits, net metering, designs', Wrench],
  ['contractor', 'Contractor', 'Own company milestones, photos and invoices', HardHat],
  ['finance', 'Finance', 'Payout approvals, payments and exports', Wallet],
]

export default function Login() {
  const { user, loginAs, loading } = useAuth()
  const router = useRouter()
  useEffect(() => {
    if (!loading && user) router.replace('/dashboard')
  }, [loading, user, router])
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)

  async function signIn(role) {
    setError(null)
    setBusy(role)
    try {
      await loginAs(role)
      router.replace('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(null)
    }
  }

  return <div className="grid min-h-screen md:grid-cols-2">
    <div className="relative hidden flex-col justify-end overflow-hidden bg-gradient-to-br from-[#0B2A55] to-[#1D5FB0] p-10 text-white md:flex"><div className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-amber/90" /><div className="absolute right-8 top-8 h-40 w-40 rounded-full bg-amber" />
      <h2 className="text-3xl font-bold leading-tight text-white">From permit to grid connection,<br />every project in one place.</h2><p className="mt-2 text-blue-100">Permits, net-metering applications and contractor milestones.</p></div>
    <div className="flex items-center justify-center p-6"><div className="w-full max-w-sm space-y-3">
      <div className="flex items-center gap-2"><SunLogo size={34} /><span className="text-2xl font-bold">SolarFlow <span className="text-amber">OS</span></span></div>
      <p className="text-sm text-slate-500">Choose a role to explore the demo</p>
      <ul className="space-y-2">
        {ROLES.map(([role, title, scope, Icon]) => (
          <li key={role}>
            <button type="button" onClick={() => signIn(role)} disabled={Boolean(busy) || loading}
              className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-solar/50 hover:shadow-card-hover disabled:cursor-not-allowed disabled:opacity-60">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-solar"><Icon size={20} /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-navy">{title}</span><span className="block text-xs text-slate-500">{scope}</span></span>
              {busy === role ? <Spinner className="text-solar" /> : <ArrowRight size={16} className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-solar" />}
            </button>
          </li>
        ))}
      </ul>
      <ErrorText>{error}</ErrorText>
    </div></div></div>
}
