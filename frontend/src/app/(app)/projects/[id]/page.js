'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Archive, ShieldCheck, Zap, Wallet, Clock, Users } from 'lucide-react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { usePolling } from '@/lib/usePolling'
import { useAuth } from '@/lib/auth'
import PermitTemplatePicker from '@/components/PermitTemplatePicker'
import { money, day } from '@/lib/format'
import { Badge, Progress, ErrorText, Loading, SectionCard, StatCard } from '@/components/ui'

const STATUSES = [
  'Draft',
  'Planning',
  'Permitting',
  'Design',
  'Ready for Installation',
  'Installation in Progress',
  'Inspection',
  'Commissioning',
  'Completed',
  'On Hold',
]

export default function ProjectDetail() {
  const { id } = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const [err, setErr] = useState(null)
  const canEdit = ['admin', 'project_manager'].includes(user.role)
  const { data, error, loading, reload } = useLoad(() => api(`/projects/${id}`), [id])
  usePolling(reload)
  const { data: assignmentOptions } = useLoad(
    () => (canEdit ? api('/projects/assignments') : Promise.resolve(null)),
    [canEdit]
  )
  const [assignment, setAssignment] = useState(null)

  useEffect(() => {
    const project = data?.project
    if (project) {
      setAssignment({
        customerAccount: project.customerAccount?._id ?? project.customerAccount ?? '',
        projectManager: project.projectManager?._id ?? project.projectManager ?? '',
        engineer: project.engineer?._id ?? project.engineer ?? '',
        requiredDocuments: (project.requiredDocuments ?? []).join('\n'),
        customerActions: (project.customerActions ?? []).join('\n'),
      })
    }
  }, [data])

  const patch = async body => {
    try {
      setErr(null)
      await api(`/projects/${id}`, { method: 'PATCH', body })
      return true
    } catch (x) {
      setErr(x.message)
      return false
    }
  }

  if (loading) return <Loading />
  if (!data) {
    return (
      <div className="space-y-3">
        <ErrorText>{error}</ErrorText>
        <Link className="btn-ghost" href="/projects">
          <ArrowLeft size={15} /> Back to projects
        </Link>
      </div>
    )
  }

  const { project: p, counts, activity } = data
  const ix = STATUSES.indexOf(p.status)

  async function saveCustomerDetails(event) {
    event.preventDefault()
    if (!assignment) return
    const values = new FormData(event.currentTarget)
    const lines = key => String(values.get(key) || '').split('\n').map(value => value.trim()).filter(Boolean)
    const payload = {
      projectManager: values.get('projectManager') || null,
      engineer: values.get('engineer') || null,
      requiredDocuments: lines('requiredDocuments'),
      customerActions: lines('customerActions'),
    }
    if (user.role === 'admin') payload.customerAccount = values.get('customerAccount') || null
    const updated = await patch(payload)
    if (updated) reload()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link className="inline-flex items-center gap-1.5 text-xs font-semibold text-solar hover:underline" href="/projects">
            <ArrowLeft size={13} /> All projects
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <span className="rounded-lg bg-navy px-2.5 py-1 text-xs font-bold text-white">{p.code}</span>
            <h1>{p.name}</h1>
            <Badge text={p.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {p.customerName} · {p.type} · {p.capacityKw} kW · {money(p.contractValue)} · {day(p.startDate)} to {day(p.endDate)}
          </p>
        </div>

        <nav className="flex rounded-xl border border-slate-200 bg-white p-1 text-sm shadow-sm">
          <span className="rounded-lg bg-navy px-3.5 py-1.5 font-semibold text-white">Overview</span>
          <Link className="rounded-lg px-3.5 py-1.5 font-medium text-slate-600 hover:text-navy" href={`/projects/${id}/designs`}>
            Designs
          </Link>
        </nav>
      </div>

      <ErrorText>{err || error}</ErrorText>

      <div className="card space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
          <span>Overall Installation Progress</span>
        </div>
        <Progress value={p.progress} />
      </div>

      <SectionCard title="Workflow Stage">
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.slice(0, 9).map((s, i) => (
            <span
              key={s}
              className={`badge ${
                p.status === 'Completed' || i < ix
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : i === ix
                  ? 'bg-amber text-navy shadow-sm'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {s}
            </span>
          ))}
          {p.status === 'On Hold' && <Badge text="On Hold" />}
        </div>
        {canEdit && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className="text-xs font-semibold text-slate-500">Update stage:</label>
            <select
              className="input max-w-xs"
              value={p.status}
              onChange={async e => {
                if (await patch({ status: e.target.value })) reload()
              }}
            >
              {STATUSES.map(s => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        )}
      </SectionCard>

      {canEdit && <PermitTemplatePicker project={p} reload={reload} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Permit items" value={counts.permits} icon={ShieldCheck} tone="amber" href="/permits" />
        <StatCard label="Net-metering apps" value={counts.netMetering} icon={Zap} tone="blue" href="/net-metering" />
        <StatCard label="Milestones" value={counts.milestones} icon={Wallet} tone="green" href="/payments" />
      </div>

      <SectionCard title="Recent activity" icon={Clock}>
        {activity.length === 0 ? (
          <p className="text-sm text-slate-500">Nothing yet.</p>
        ) : (
          <div className="space-y-2">
            {activity.map(a => (
              <div key={a._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5 text-sm">
                <div>
                  <b className="text-navy">{a.actorName}</b> <span className="text-slate-600">{a.action}</span>{' '}
                  {a.detail && <span className="text-slate-500">· {a.detail}</span>}
                </div>
                <span className="text-xs text-slate-400">{new Date(a.at).toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {canEdit && assignment && (
        <SectionCard title="Customer and team assignments" icon={Users}>
          <p className="mb-4 text-sm text-slate-500">
            Customer-visible documents and actions are refreshed automatically on the customer dashboard.
          </p>
          <form className="grid gap-3 md:grid-cols-2" onSubmit={saveCustomerDetails}>
            {user.role === 'admin' && (
              <label className="block text-xs font-semibold text-slate-600">
                Customer account
                <select className="input mt-1 w-full" name="customerAccount" defaultValue={assignment.customerAccount}>
                  <option value="">No linked customer</option>
                  {assignmentOptions?.customers.map(customer => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} · {customer.email}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block text-xs font-semibold text-slate-600">
              Project manager
              <select className="input mt-1 w-full" name="projectManager" defaultValue={assignment.projectManager}>
                <option value="">Unassigned</option>
                {assignmentOptions?.team
                  .filter(member => ['admin', 'project_manager'].includes(member.role))
                  .map(member => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-slate-600">
              Engineer
              <select className="input mt-1 w-full" name="engineer" defaultValue={assignment.engineer}>
                <option value="">Unassigned</option>
                {assignmentOptions?.team
                  .filter(member => member.role === 'engineer')
                  .map(member => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-slate-600">
              Required customer documents
              <textarea
                className="input mt-1 w-full"
                name="requiredDocuments"
                rows={3}
                defaultValue={assignment.requiredDocuments}
                placeholder="One document per line"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-600">
              Pending customer actions
              <textarea
                className="input mt-1 w-full"
                name="customerActions"
                rows={3}
                defaultValue={assignment.customerActions}
                placeholder="One action per line"
              />
            </label>
            <div className="md:col-span-2">
              <button className="btn">Save assignments and customer information</button>
            </div>
          </form>
        </SectionCard>
      )}

      {canEdit && (
        <div className="flex justify-end">
          <button
            className="btn-ghost text-rose-600 hover:border-rose-200 hover:bg-rose-50"
            onClick={async () => {
              if (confirm('Archive this project? It will be hidden from lists.') && (await patch({ archived: true }))) {
                router.replace('/projects')
              }
            }}
          >
            <Archive size={15} /> Archive project
          </button>
        </div>
      )}
    </div>
  )
}
