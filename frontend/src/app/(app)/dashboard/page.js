'use client'
import Link from 'next/link'
import {
  FolderKanban,
  HardHat,
  ShieldCheck,
  Zap,
  AlertTriangle,
  IndianRupee,
  MessageSquare,
  FileSpreadsheet,
  ArrowRight,
  CheckCircle2,
  Clock,
  Users,
  Wallet,
  BarChart3,
  Wrench,
  FileText,
  Flag,
} from 'lucide-react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { usePolling } from '@/lib/usePolling'
import { useAuth } from '@/lib/auth'
import { isStaff } from '@/lib/nav'
import { money } from '@/lib/format'
import { Badge, ErrorText, Loading, SectionCard, StatCard, Empty } from '@/components/ui'

function ProgressRing({ value }) {
  const pct = Math.min(100, Math.max(0, Math.round(value || 0)))
  const r = 42
  const c = 2 * Math.PI * r
  const offset = c - (pct / 100) * c
  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#E2E8F0" strokeWidth="10" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={pct >= 85 ? '#1E9E5A' : pct < 40 ? '#FFB900' : '#2878D0'}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute text-center">
        <span className="text-xl font-bold text-navy">{pct}%</span>
        <span className="block text-[10px] font-medium text-slate-400">Overall</span>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const { data, error, loading, reload } = useLoad(async () => {
    const [d, p] = await Promise.all([
      api('/dashboard'),
      api('/projects').catch(() => ({ projects: [] })),
    ])
    return { ...d, projects: p?.projects || [] }
  })
  usePolling(reload)

  if (loading) return <Loading label="Loading dashboard…" />
  if (!data) return <ErrorText>{error}</ErrorText>

  const d = data
  const staff = isStaff(user.role)
  const projects = d.projects || []

  const pipeline = [
    {
      label: 'Planning & Permitting',
      count: projects.filter(p => ['Draft', 'Planning', 'Permitting', 'Design'].includes(p.status)).length,
      icon: FileText,
      tone: 'bg-sky-50 text-solar ring-sky-200',
      num: 'text-solar',
    },
    {
      label: 'Installation',
      count: projects.filter(p => ['Ready for Installation', 'Installation in Progress'].includes(p.status)).length,
      icon: Wrench,
      tone: 'bg-emerald-50 text-ok ring-emerald-200',
      num: 'text-ok',
    },
    {
      label: 'Inspection & Grid',
      count: projects.filter(p => ['Inspection', 'Commissioning'].includes(p.status)).length,
      icon: ShieldCheck,
      tone: 'bg-amber-50 text-amber-600 ring-amber-200',
      num: 'text-amber-600',
    },
    {
      label: 'Completed',
      count: projects.filter(p => p.status === 'Completed').length,
      icon: Flag,
      tone: 'bg-indigo-50 text-indigo-600 ring-indigo-200',
      num: 'text-indigo-600',
    },
  ]

  const avgProgress = projects.length
    ? Math.round(projects.reduce((sum, p) => sum + (p.progress || 0), 0) / projects.length)
    : 0

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-sky-200/70 bg-gradient-to-r from-white via-[#F7FBFF] to-[#E8F2FD] p-6 shadow-card">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-[26px]">
              Welcome back, {user.name.split(' ')[0]}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Here&apos;s what&apos;s happening with your solar projects today.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/projects" className="btn">
              <FolderKanban size={16} />
              View Projects
            </Link>
            {staff && (
              <Link href="/reports" className="btn-ghost">
                <BarChart3 size={16} />
                Daily Report
              </Link>
            )}
          </div>
        </div>
        <div
          className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-amber/15 blur-2xl"
          aria-hidden="true"
        />
      </section>

      <ErrorText>{error}</ErrorText>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total projects" value={d.totalProjects} icon={FolderKanban} tone="blue" href="/projects" />
        <StatCard label="Active installations" value={d.activeInstallations} icon={HardHat} tone="green" href="/projects" />
        {staff ? (
          <StatCard label="Open permit items" value={d.openPermitItems} icon={ShieldCheck} tone="amber" href="/permits" />
        ) : (
          <StatCard label="Unpaid milestones" value={money(d.unpaidMilestoneAmount)} icon={IndianRupee} tone="violet" href="/payments" />
        )}
        {staff && (
          <StatCard label="Unpaid milestones" value={money(d.unpaidMilestoneAmount)} icon={IndianRupee} tone="violet" href="/payments" />
        )}
      </div>

      {staff && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Overdue permit items"
            value={d.overduePermitItems}
            icon={AlertTriangle}
            tone={d.overduePermitItems > 0 ? 'red' : 'green'}
            href="/permits"
            hint={d.overduePermitItems > 0 ? 'Requires immediate follow-up' : 'All permits on schedule'}
          />
          <StatCard label="Pending net-metering" value={d.pendingNetMetering} icon={Zap} tone="blue" href="/net-metering" />
          <StatCard
            label="Open customer requests"
            value={d.openCustomerRequests ?? 0}
            icon={MessageSquare}
            tone="amber"
            href="/customers"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <SectionCard
          title="Project Pipeline"
          icon={FolderKanban}
          className="lg:col-span-7"
          action={
            <Link href="/projects" className="inline-flex items-center gap-1 text-xs font-semibold text-solar hover:underline">
              View All <ArrowRight size={13} />
            </Link>
          }
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {pipeline.map(stage => {
              const Icon = stage.icon
              return (
                <div
                  key={stage.label}
                  className="flex flex-col items-center rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-center"
                >
                  <span className={`mb-2.5 flex h-11 w-11 items-center justify-center rounded-full ring-1 ${stage.tone}`}>
                    <Icon size={19} />
                  </span>
                  <span className="text-xs font-medium text-slate-600">{stage.label}</span>
                  <span className={`mt-1 text-xl font-bold ${stage.num}`}>{stage.count}</span>
                </div>
              )
            })}
          </div>
        </SectionCard>

        <SectionCard title="Installation Progress" icon={BarChart3} className="lg:col-span-5">
          <div className="flex flex-wrap items-center gap-5 sm:flex-nowrap">
            <ProgressRing value={avgProgress} />
            <div className="flex-1 space-y-2 text-xs">
              {projects.length ? (
                projects.slice(0, 4).map(p => (
                  <Link
                    key={p._id}
                    href={`/projects/${p._id}`}
                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition hover:bg-slate-50"
                  >
                    <span className="truncate font-medium text-navy">
                      {p.code} · {p.name}
                    </span>
                    <span className="shrink-0 font-semibold text-solar">{p.progress}%</span>
                  </Link>
                ))
              ) : (
                <p className="text-slate-500">No active projects yet.</p>
              )}
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {d.admin && (
          <SectionCard
            title="Administration"
            icon={AlertTriangle}
            action={<span className="badge bg-rose-50 text-rose-700 ring-1 ring-rose-200">Overview</span>}
          >
            <div className="space-y-2.5 text-sm">
              <Link
                href="/settings"
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-solar/30"
              >
                <span className="text-slate-600">Pending user approvals</span>
                <span className="font-bold text-navy">{d.admin.pendingUsers}</span>
              </Link>
              <Link
                href="/net-metering"
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-solar/30"
              >
                <span className="text-slate-600">Late net-metering applications</span>
                <span className="font-bold text-bad">{d.admin.lateApplications}</span>
              </Link>
              <Link
                href="/payments"
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-solar/30"
              >
                <span className="text-slate-600">Milestones awaiting approval</span>
                <span className="font-bold text-amber-600">{d.admin.awaitingApproval}</span>
              </Link>
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3">
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Net payout totals</h3>
              {d.admin.payouts.length ? (
                <div className="space-y-1 text-sm">
                  {d.admin.payouts.map(p => (
                    <p key={p._id} className="flex justify-between text-slate-700">
                      <span className="capitalize">{p._id.replaceAll('_', ' ')}</span>
                      <span className="font-semibold text-navy">
                        ₹{(p.netPaise / 100).toFixed(2)}
                        {p.withoutBreakdown > 0 && ` · ${p.withoutBreakdown} without a frozen breakdown`}
                      </span>
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No payouts yet.</p>
              )}
            </div>
          </SectionCard>
        )}

        {staff && (
          <SectionCard
            title="Applications that are stuck"
            icon={Clock}
            action={
              <Link href="/net-metering" className="text-xs font-semibold text-solar hover:underline">
                Net Metering →
              </Link>
            }
          >
            {d.stuckApplications.length === 0 ? (
              <Empty>Nothing is over its time limit.</Empty>
            ) : (
              <div className="space-y-2.5">
                {d.stuckApplications.map(a => (
                  <div key={a.id} className="rounded-xl border border-rose-100 bg-rose-50/40 p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <b className="text-navy">
                        {a.project?.code} {a.project?.name}
                      </b>
                      <Badge text={a.status} />
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-600">{a.utility}</p>
                    <p className="mt-1 text-xs text-slate-600">
                      Waiting on {a.owner} for <b>{a.days} days</b>. {a.action}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        )}

        {staff && (
          <SectionCard
            title="Recent customer requests"
            icon={MessageSquare}
            action={
              <Link href="/customers" className="text-xs font-semibold text-solar hover:underline">
                Manage requests
              </Link>
            }
          >
            {d.recentCustomerRequests?.length ? (
              <div className="space-y-2.5">
                {d.recentCustomerRequests.map(request => (
                  <div key={request._id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <b className="text-navy">{request.customer?.name}</b>
                      <Badge text={request.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {request.project?.code} {request.project?.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-700">{request.subject}</p>
                  </div>
                ))}
              </div>
            ) : (
              <Empty>No customer requests yet.</Empty>
            )}
          </SectionCard>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <SectionCard title="Reports (CSV Exports)" icon={FileSpreadsheet} className="lg:col-span-5">
          <div className="flex flex-wrap gap-2.5">
            <a className="btn-ghost text-xs" href="/api/reports/projects.csv">
              <FileSpreadsheet size={14} className="text-ok" />
              Projects CSV
            </a>
            {staff && (
              <a className="btn-ghost text-xs" href="/api/reports/permits.csv">
                <FileSpreadsheet size={14} className="text-amber-600" />
                Permits CSV
              </a>
            )}
            {user.role !== 'engineer' && (
              <a className="btn-ghost text-xs" href="/api/reports/payments.csv">
                <FileSpreadsheet size={14} className="text-solar" />
                Payments CSV
              </a>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Quick Links" icon={CheckCircle2} className="lg:col-span-7">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6">
            {[
              { href: '/projects', label: 'Projects', icon: FolderKanban },
              ...(staff ? [{ href: '/permits', label: 'Permits', icon: ShieldCheck }] : []),
              ...(staff ? [{ href: '/net-metering', label: 'Net Metering', icon: Zap }] : []),
              ...(user.role !== 'engineer' ? [{ href: '/payments', label: 'Payments', icon: Wallet }] : []),
              ...(staff ? [{ href: '/tasks', label: 'Tasks', icon: CheckCircle2 }] : []),
              ...(user.role === 'admin' ? [{ href: '/settings', label: 'Users', icon: Users }] : []),
            ].map(item => {
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-center text-xs font-semibold text-navy transition hover:-translate-y-0.5 hover:border-solar/40 hover:bg-sky-50/50"
                >
                  <Icon size={17} className="text-solar" />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </div>
        </SectionCard>
      </div>
    </div>
  )
}
