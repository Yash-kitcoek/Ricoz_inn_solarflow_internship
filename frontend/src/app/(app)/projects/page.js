'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Plus, X, FolderKanban, Zap, TrendingUp } from 'lucide-react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { usePolling } from '@/lib/usePolling'
import { useAuth } from '@/lib/auth'
import { money } from '@/lib/format'
import { Badge, Progress, ErrorText, PageHeader, Empty, Loading, DataTable, SearchBar, StatCard } from '@/components/ui'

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

export default function Projects() {
  const { user } = useAuth()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState(false)
  const [err, setErr] = useState(null)
  const canCreate = ['admin', 'project_manager'].includes(user.role)

  const { data, error, loading, reload } = useLoad(
    () => api('/projects?' + new URLSearchParams({ ...(q && { q }), ...(status && { status }) })),
    [q, status]
  )
  usePolling(reload)
  const { data: assignments } = useLoad(
    () => (canCreate ? api('/projects/assignments') : Promise.resolve({ customers: [], team: [] })),
    [canCreate]
  )

  async function create(e) {
    e.preventDefault()
    const form = Object.fromEntries(new FormData(e.currentTarget))
    setErr(null)
    const payload = {
      ...form,
      requiredDocuments: form.requiredDocuments.split('\n').map(value => value.trim()).filter(Boolean),
      customerActions: form.customerActions.split('\n').map(value => value.trim()).filter(Boolean),
    }
    for (const key of ['customerAccount', 'projectManager', 'engineer']) {
      if (!payload[key]) delete payload[key]
    }
    try {
      await api('/projects', { method: 'POST', body: payload })
      setOpen(false)
      reload()
    } catch (x) {
      setErr(x.message)
    }
  }

  const projects = data?.projects ?? []
  const totalKw = projects.reduce((s, p) => s + Number(p.capacityKw || 0), 0)
  const avgProgress = projects.length ? Math.round(projects.reduce((s, p) => s + (p.progress || 0), 0) / projects.length) : 0

  return (
    <div className="space-y-5">
      <PageHeader title="Projects" subtitle="Track residential and commercial solar installations from planning to commissioning.">
        <SearchBar value={q} onChange={e => setQ(e.target.value)} placeholder="Search projects…" className="w-full sm:w-56" />
        <select className="input !w-full sm:!w-44" value={status} onChange={e => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map(s => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {canCreate && (
          <button className="btn" onClick={() => setOpen(o => !o)}>
            {open ? <X size={16} /> : <Plus size={16} />}
            {open ? 'Cancel' : 'New project'}
          </button>
        )}
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Projects shown" value={projects.length} icon={FolderKanban} tone="blue" />
        <StatCard label="Total capacity" value={`${totalKw.toLocaleString('en-IN')} kW`} icon={Zap} tone="amber" />
        <StatCard label="Average progress" value={`${avgProgress}%`} icon={TrendingUp} tone="green" />
      </div>

      <ErrorText>{err || error}</ErrorText>

      {open && (
        <form onSubmit={create} className="card space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2>Create New Project</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs font-medium text-slate-600">
              Project name
              <input name="name" className="input mt-1" placeholder="e.g. Sharma Residence" required />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Customer display name
              <input name="customerName" className="input mt-1" placeholder="Customer name" required />
            </label>
            {user.role === 'admin' && (
              <label className="text-xs font-medium text-slate-600">
                Customer account
                <select name="customerAccount" className="input mt-1">
                  <option value="">Link customer account (optional)</option>
                  {assignments?.customers.map(customer => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} · {customer.email}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="text-xs font-medium text-slate-600">
              Project manager
              <select name="projectManager" className="input mt-1">
                <option value="">No project manager</option>
                {assignments?.team
                  .filter(member => ['admin', 'project_manager'].includes(member.role))
                  .map(member => (
                    <option key={member.id} value={member.id}>
                      {member.name} · {member.role.replace('_', ' ')}
                    </option>
                  ))}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">
              Engineer
              <select name="engineer" className="input mt-1">
                <option value="">No engineer</option>
                {assignments?.team
                  .filter(member => member.role === 'engineer')
                  .map(member => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">
              Project type
              <select name="type" className="input mt-1">
                <option>Residential</option>
                <option>Commercial</option>
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">
              System capacity (kW)
              <input name="capacityKw" type="number" step="0.1" min="0.1" className="input mt-1" placeholder="kW" required />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Contract value (₹)
              <input name="contractValue" type="number" min="0" className="input mt-1" placeholder="Contract value (Rs)" />
            </label>
            <label className="text-xs font-medium text-slate-600 sm:col-span-2 lg:col-span-3">
              Required customer documents
              <textarea name="requiredDocuments" className="input mt-1" rows={2} placeholder="One per line" />
            </label>
            <label className="text-xs font-medium text-slate-600 sm:col-span-2 lg:col-span-3">
              Pending customer actions
              <textarea name="customerActions" className="input mt-1" rows={2} placeholder="One per line" />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button className="btn">Save project</button>
          </div>
        </form>
      )}

      <DataTable>
        {loading ? (
          <Loading />
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Project</th>
                <th>Customer</th>
                <th>Type</th>
                <th>Capacity</th>
                <th>Status</th>
                <th>Progress</th>
                <th className="text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {projects.map(p => (
                <tr key={p._id}>
                  <td>
                    <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-navy">{p.code}</span>
                  </td>
                  <td>
                    <Link className="font-semibold text-navy hover:text-solar hover:underline" href={`/projects/${p._id}`}>
                      {p.name}
                    </Link>
                  </td>
                  <td>{p.customerName}</td>
                  <td>
                    <span className="text-xs font-medium text-slate-500">{p.type}</span>
                  </td>
                  <td className="font-medium tabular-nums">{p.capacityKw} kW</td>
                  <td>
                    <Badge text={p.status} />
                  </td>
                  <td className="min-w-[140px]">
                    <Progress value={p.progress} />
                  </td>
                  <td className="text-right font-semibold tabular-nums text-navy">{money(p.contractValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!loading && projects.length === 0 && <Empty>No projects match.</Empty>}
      </DataTable>
    </div>
  )
}
