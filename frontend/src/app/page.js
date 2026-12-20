'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import {
  ArrowRight, ShieldCheck, Zap, HardHat, Wallet, Layers, ClipboardList, UserRound, ScrollText,
  FolderPlus, FileCheck2, Camera, PlugZap, CheckCircle2, AlertTriangle, Lock, MapPin,
} from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { SunLogo } from '@/components/ui'

const FEATURES = [
  [ShieldCheck, 'Permits & approvals', 'Apply checklist templates per project type, assign owners, attach documents, and get reminders before items go overdue.'],
  [Zap, 'Net-metering tracker', 'See who an application is waiting on, for how many days, and the next action, with a scorecard per utility.'],
  [HardHat, 'Contractor milestones', 'Geo-tagged photo evidence and an invoice are required before a milestone can move to verification.'],
  [Wallet, 'Payouts with TDS & GST', 'Retention, TDS and GST computed in paise, frozen at approval, released manually with a transaction reference.'],
  [Layers, 'Design versions', 'Upload DWG, DXF, PDF or images, review each revision, and share a single file with an expiring link.'],
  [ClipboardList, 'Tasks & daily reports', 'Assign field work, track status history, and export an end-of-day report with operational notes.'],
  [UserRound, 'Customer portal', 'Homeowners see progress, permits, required documents and pending actions, and can raise support requests.'],
  [ScrollText, 'Audit log', 'Every change records who did it and when, filterable by project, user, action and date, with CSV export.'],
]

const STEPS = [
  [FolderPlus, 'Create the project', 'Add capacity, type and customer, then assign a project manager and engineer.'],
  [FileCheck2, 'Clear permits & design', 'Apply the permit template, upload documents and get design revisions approved.'],
  [Camera, 'Install & verify', 'Contractors submit located photos and invoices; a different person verifies and approves.'],
  [PlugZap, 'Connect & pay', 'Track net-metering to grid connection and record each contractor payout.'],
]

const ROLES = [
  ['Admin', 'Full access, user approval, templates, audit log'],
  ['Project manager', 'Their projects, permits, milestones and team'],
  ['Engineer', 'Assigned projects, permits, net metering, designs'],
  ['Contractor', 'Their own company’s milestones and evidence'],
  ['Finance', 'Payout policies, approvals, payments and exports'],
  ['Customer', 'Their own installation, documents and requests'],
]

const PIPELINE = [['Permitting', 2, 'bg-amber'], ['Design', 1, 'bg-solar'], ['Installation', 3, 'bg-ok'], ['Commissioning', 1, 'bg-navy']]

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-xl" aria-hidden="true">
      <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-tr from-amber/30 via-solar/20 to-transparent blur-2xl" />
      <div className="overflow-hidden rounded-2xl border border-white/60 bg-white shadow-2xl ring-1 ring-navy/5">
        <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-300" /><span className="h-2.5 w-2.5 rounded-full bg-amber/70" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
          <span className="ml-3 text-[11px] font-medium text-slate-400">SolarFlow OS · Overview</span>
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 p-3 sm:col-span-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Project pipeline</p>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {PIPELINE.map(([stage, n, tone]) => (
                <div key={stage} className="rounded-lg bg-slate-50 p-2 text-center">
                  <div className={`mx-auto mb-1.5 h-1.5 w-8 rounded-full ${tone}`} />
                  <p className="text-lg font-bold text-navy">{n}</p>
                  <p className="truncate text-[10px] text-slate-500">{stage}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-700"><AlertTriangle size={13} /> Stuck application</p>
            <p className="mt-1.5 text-sm font-semibold text-navy">SF-12 · Under Review</p>
            <p className="text-xs text-slate-600">Waiting on the utility for 26 days. Escalate to the sub-division office.</p>
          </div>
          <div className="rounded-xl border border-slate-100 p-3">
            <p className="text-[11px] font-semibold text-slate-500">Panel installation</p>
            <p className="mt-1 text-sm font-bold text-navy">₹2,12,000</p>
            <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
              <li className="flex items-center gap-1.5"><MapPin size={12} className="text-ok" /> Panels photo · located</li>
              <li className="flex items-center gap-1.5"><MapPin size={12} className="text-ok" /> Inverter photo · located</li>
              <li className="flex items-center gap-1.5"><CheckCircle2 size={12} className="text-ok" /> Invoice attached</li>
            </ul>
          </div>
          <div className="rounded-xl border border-slate-100 p-3 sm:col-span-2">
            <div className="flex items-center justify-between text-xs"><span className="font-semibold text-navy">SF-9 · 5 kW rooftop</span><span className="text-slate-500">68%</span></div>
            <div className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-2 w-[68%] rounded-full bg-gradient-to-r from-solar to-amber" /></div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Fades [data-reveal] elements in once as they scroll into view.
function useScrollEffects(bar) {
  useEffect(() => {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return
      const el = e.target
      io.unobserve(el)
      el.classList.add('is-visible')
      // Once shown, drop the slow reveal transition so hover effects stay snappy.
      el.addEventListener('transitionend', () => { el.removeAttribute('data-reveal'); el.style.transitionDelay = '' }, { once: true })
    }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
    document.querySelectorAll('[data-reveal]').forEach(el => io.observe(el))
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => { io.disconnect(); removeEventListener('scroll', onScroll) }
  }, [bar])
}

export default function Landing() {
  const { user } = useAuth()
  const bar = useRef(null)
  useScrollEffects(bar)
  const primary = user ? { href: '/dashboard', label: 'Open dashboard' } : { href: '/login', label: 'Sign in' }

  return (
    <div className="min-h-screen bg-white text-navy">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div ref={bar} aria-hidden="true" className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-gradient-to-r from-solar to-amber" />
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3" aria-label="Main">
          <Link href="/" className="flex items-center gap-2"><SunLogo size={28} /><span className="text-lg font-bold tracking-tight">SolarFlow <span className="text-amber">OS</span></span></Link>
          <div className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-navy">Features</a>
            <a href="#how" className="hover:text-navy">How it works</a>
            <a href="#roles" className="hover:text-navy">Who it’s for</a>
            <a href="#security" className="hover:text-navy">Security</a>
          </div>
          <Link href={primary.href} className="btn !rounded-xl !px-4 !py-2 text-sm">{primary.label}</Link>
        </nav>
      </header>

      <main>
        <section className="relative overflow-hidden bg-gradient-to-b from-[#F3F7FC] to-white">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber/20 blur-3xl" aria-hidden="true" />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:py-24 lg:grid-cols-2">
            <div className="animate-rise">
              <span className="inline-flex items-center gap-2 rounded-full border border-amber/40 bg-amber/10 px-3 py-1 text-xs font-semibold text-amber-800">
                <SunLogo size={14} /> Operations platform for solar installers
              </span>
              <h1 className="mt-5 !text-4xl font-extrabold leading-tight tracking-tight md:!text-5xl">
                Every solar project, from permit to <span className="bg-gradient-to-r from-solar to-amber bg-clip-text text-transparent">grid connection</span>.
              </h1>
              <p className="mt-5 max-w-lg text-lg text-slate-600">
                SolarFlow OS replaces spreadsheets and WhatsApp threads with one workspace for permits, net-metering, designs, contractor milestones, payouts and customer updates.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={primary.href} className="btn !rounded-xl !px-5 !py-3">{primary.label} <ArrowRight size={16} /></Link>
                <a href="#how" className="btn-ghost !rounded-xl !px-5 !py-3">See how it works</a>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
                {['Role-based access', 'Customer portal included', 'Audit trail on every change'].map(t => (
                  <li key={t} className="flex items-center gap-1.5"><CheckCircle2 size={16} className="text-ok" />{t}</li>
                ))}
              </ul>
            </div>
            <div className="animate-rise [animation-delay:180ms]"><ProductPreview /></div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
          <div data-reveal className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-solar">Features</p>
            <h2 className="mt-2 !text-3xl font-bold tracking-tight">One place for the work that delays installations</h2>
            <p className="mt-3 text-slate-600">Each module follows the real sequence of a rooftop or commercial project, so nothing moves forward without the evidence it needs.</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(([Icon, title, text], i) => (
              <div key={title} data-reveal style={{ transitionDelay: (i % 4) * 70 + 'ms' }} className="card transition hover:-translate-y-0.5 hover:shadow-card-hover">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-solar"><Icon size={20} /></span>
                <h3 className="mt-4 !text-base">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="scroll-mt-20 bg-navy py-20 text-white">
          <div className="mx-auto max-w-6xl px-5">
            <div data-reveal className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-amber">How it works</p>
              <h2 className="mt-2 !text-3xl font-bold tracking-tight !text-white">Four stages, one shared record</h2>
            </div>
            <ol className="mt-12 grid gap-6 md:grid-cols-4">
              {STEPS.map(([Icon, title, text], i) => (
                <li key={title} data-reveal style={{ transitionDelay: i * 90 + 'ms' }} className="relative rounded-2xl border border-white/10 bg-white/5 p-5">
                  <span className="text-xs font-bold text-amber">STEP {i + 1}</span>
                  <Icon size={24} className="mt-3 text-amber" />
                  <h3 className="mt-3 !text-base !text-white">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-blue-100/80">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="roles" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div data-reveal>
              <p className="text-sm font-semibold uppercase tracking-wider text-solar">Who it’s for</p>
              <h2 className="mt-2 !text-3xl font-bold tracking-tight">Everyone sees exactly their part</h2>
              <p className="mt-3 text-slate-600">Six roles share one system. The server checks every request, so a contractor never sees another company’s payments and a customer only sees their own roof.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {ROLES.map(([role, scope], i) => (
                <div key={role} data-reveal style={{ transitionDelay: (i % 2) * 70 + 'ms' }} className="rounded-xl border border-slate-200 p-4 transition-colors hover:border-solar/40">
                  <p className="font-semibold">{role}</p>
                  <p className="mt-1 text-sm text-slate-600">{scope}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="security" className="scroll-mt-20 bg-[#F3F7FC] py-20">
          <div className="mx-auto max-w-6xl px-5">
            <div data-reveal className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-wider text-solar">Security</p>
              <h2 className="mt-2 !text-3xl font-bold tracking-tight">Built for money and documents</h2>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                [Lock, 'Approved accounts only', 'New sign-ups wait for an admin. Sessions use httpOnly cookies and end on deactivation or password reset.'],
                [ShieldCheck, 'Separation of duties', 'The person who verifies a milestone cannot approve it, and payment needs a transaction reference.'],
                [ScrollText, 'Encrypted & audited', 'Contractor bank and UPI details are encrypted at rest, and every action is written to the audit log.'],
              ].map(([Icon, title, text], i) => (
                <div key={title} data-reveal style={{ transitionDelay: i * 80 + 'ms' }} className="card">
                  <Icon size={22} className="text-solar" />
                  <h3 className="mt-3 !text-base">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20">
          <div data-reveal className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B2A55] to-[#1D5FB0] px-8 py-14 text-center text-white">
            <div className="absolute -right-10 -top-10 hidden h-48 w-48 rounded-full bg-amber/90 sm:block" aria-hidden="true" />
            <h2 className="relative !text-3xl font-bold tracking-tight !text-white">Get your next installation moving</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-blue-100">Sign in to your workspace, or ask your administrator for an account.</p>
            <Link href={primary.href} className="relative mt-8 inline-flex items-center gap-2 rounded-xl bg-amber px-6 py-3 font-semibold text-navy shadow-lg transition hover:bg-amber/90">
              {primary.label} <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-slate-500">
          <span className="flex items-center gap-2"><SunLogo size={18} /> SolarFlow OS · Powering a Sustainable Tomorrow</span>
          <span>Ricoz Inn © {new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  )
}
