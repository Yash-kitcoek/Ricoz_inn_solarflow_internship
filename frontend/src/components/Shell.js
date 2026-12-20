'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Menu, LogOut, Calendar, X } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { NAV, canSee } from '@/lib/nav'
import { SunLogo, Loading } from './ui'
import NotificationBell from './NotificationBell'

function initials(name) {
  return (name || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() || '')
    .join('')
}

export default function Shell({ children }) {
  const { user, loading, logout } = useAuth()
  const path = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [logoutError, setLogoutError] = useState(null)

  useEffect(() => {
    if (!loading && !user) router.replace('/login')
  }, [loading, user, router])

  useEffect(() => setOpen(false), [path])

  // Customers only have the portal; staff never land on it.
  useEffect(() => {
    if (loading || !user) return
    if (user.role === 'customer' && path !== '/customer') router.replace('/customer')
    else if (user.role !== 'customer' && path === '/customer') router.replace('/dashboard')
  }, [loading, user, path, router])

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F7FC]">
        <Loading label="Loading SolarFlow OS…" className="animate-rise rounded-2xl border border-slate-200 bg-white px-10 py-8 shadow-card" />
      </div>
    )
  }

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="fixed inset-0 flex overflow-hidden bg-[#F3F7FC]">
      {open && (
        <div
          className="fixed inset-0 z-30 bg-navy/55 backdrop-blur-[1px] md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-full w-64 shrink-0 flex-col bg-gradient-to-b from-[#092B50] via-[#082444] to-[#05182F] text-slate-300 shadow-xl transition-transform duration-200 md:static md:w-64 md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between px-5 py-4">
          <Link href="/dashboard" className="flex items-center gap-2.5 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
              <SunLogo size={24} />
            </span>
            <span className="text-lg font-bold tracking-tight">
              SolarFlow <span className="text-amber">OS</span>
            </span>
          </Link>
          <button
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white md:hidden"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-1">
          {NAV.filter(n => n.roles.includes(user.role)).map(n => {
            const on = path.startsWith(n.href)
            const Icon = n.icon
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm transition-all ${
                  on
                    ? 'bg-gradient-to-r from-[#235B9B] to-[#1A477C] font-semibold text-white shadow-sm ring-1 ring-white/15'
                    : 'text-slate-300/90 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon size={17} className={on ? 'text-amber' : 'text-slate-400'} />
                <span>{n.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="relative m-3 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] p-3 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-solar text-xs font-bold text-white ring-2 ring-white/20">
              {initials(user.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-slate-400">Signed in as</p>
              <p className="truncate text-sm font-semibold text-white">{user.name}</p>
              <p className="truncate text-[11px] capitalize text-slate-300">
                {user.role.replace('_', ' ')}
              </p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur md:px-6">
          <div className="flex items-center gap-3">
            <button
              className="btn-ghost !rounded-xl !px-2.5 !py-2 md:hidden"
              aria-label="Open menu"
              onClick={() => setOpen(true)}
            >
              <Menu size={18} />
            </button>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600 sm:text-sm">
              <Calendar size={15} className="text-solar" />
              <span>{today}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <NotificationBell key={user.id} />
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-2.5 py-1.5 sm:flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy text-[10px] font-bold text-white">
                {initials(user.name)}
              </span>
              <span className="text-xs font-semibold text-navy">{user.name}</span>
            </div>
            {logoutError && (
              <span role="alert" className="text-xs text-rose-600">
                {logoutError}
              </span>
            )}
            <button
              className="btn-ghost !rounded-xl !px-3 !py-2 text-xs sm:text-sm"
              aria-label="Sign out"
              onClick={async () => {
                try {
                  await logout()
                  router.replace('/login')
                } catch (error) {
                  setLogoutError(error.message)
                }
              }}
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-5 md:px-6 md:py-6">
          <div className="mx-auto flex min-h-full max-w-7xl flex-col">
            <div className="flex-1">
              {/* key restarts the entrance animation on every route change */}
              <div key={path} className="animate-rise">
              {canSee(user.role, path) ? (
                children
              ) : (
                <div className="card mx-auto max-w-md py-10 text-center">
                  <h1>No access</h1>
                  <p className="mt-2 text-sm text-slate-500">
                    Your role ({user.role.replace('_', ' ')}) cannot open this page.
                  </p>
                </div>
              )}
              </div>
            </div>
            <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-4 text-xs text-slate-400">
              <span>SolarFlow OS · Powering a Sustainable Tomorrow</span>
              <span>Ricoz Inn © {new Date().getFullYear()}</span>
            </footer>
          </div>
        </main>
      </div>
    </div>
  )
}
