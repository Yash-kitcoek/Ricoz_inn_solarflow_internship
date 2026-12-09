'use client'
import { useState } from 'react'
import { ShieldCheck, CheckCircle2, AlertTriangle, Plus, Paperclip, Info } from 'lucide-react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { day } from '@/lib/format'
import { ErrorText, PageHeader, Empty, Loading, StatCard, DataTable, Badge, Progress } from '@/components/ui'

const STATUSES = ['Not Started', 'In Progress', 'Submitted', 'Approved', 'Rejected', 'Blocked']

export default function Permits() {
  const { data, error, loading, reload } = useLoad(async () => {
    const [a, b] = await Promise.all([api('/permits'), api('/projects')])
    return { ...a, projects: b.projects }
  })
  const [err, setErr] = useState(null)
  const [projectFilter, setProjectFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  async function add(e) {
    e.preventDefault()
    const form = e.currentTarget
    const f = Object.fromEntries(new FormData(form))
    if (!f.dueDate) delete f.dueDate
    setErr(null)
    try {
      await api('/permits', { method: 'POST', body: f })
      form.reset()
      reload()
    } catch (x) {
      setErr(x.message)
    }
  }

  async function change(i, status) {
    let reason
    if (status === 'Rejected' || status === 'Blocked') {
      reason = (prompt('Reason (required):') || '').trim()
      if (!reason) return setErr(`A reason is required for ${status}.`)
    }
    try {
      setErr(null)
      await api(`/permits/${i._id}`, { method: 'PATCH', body: { status, reason } })
      reload()
    } catch (x) {
      setErr(x.message)
    }
  }

  async function assign(id, value) {
    try {
      setErr(null)
      await api('/permits/' + id, { method: 'PATCH', body: { assignee: value || null } })
      await reload()
    } catch (x) {
      setErr(x.message)
    }
  }

  async function upload(id, input) {
    const file = input.files[0]
    if (!file) return
    const form = new FormData()
    form.append('document', file)
    try {
      setErr(null)
      await api('/permits/' + id + '/documents', { method: 'POST', form })
      await reload()
    } catch (x) {
      setErr(x.message)
    } finally {
      input.value = ''
    }
  }

  if (loading) return <Loading />

  const allItems = data?.items ?? []
  const done = allItems.filter(i => i.status === 'Approved').length
  const overdueCount = allItems.filter(i => i.overdue).length
  const pct = allItems.length ? Math.round((done / allItems.length) * 100) : 0

  const items = allItems.filter(
    i => (!projectFilter || i.project?._id === projectFilter) && (!statusFilter || i.status === statusFilter)
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Permits & Approvals"
        subtitle="Manage municipal, CEIG, and safety permit checklist items across projects."
      >
        <select
          className="input !w-48"
          aria-label="Filter by project"
          value={projectFilter}
          onChange={e => setProjectFilter(e.target.value)}
        >
          <option value="">All projects</option>
          {data?.projects.map(p => (
            <option key={p._id} value={p._id}>
              {p.code} · {p.name}
            </option>
          ))}
        </select>
        <select
          className="input !w-40"
          aria-label="Filter by status"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          {STATUSES.map(s => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total checklist items" value={allItems.length} icon={ShieldCheck} tone="blue" />
        <StatCard label="Approved permits" value={`${done} (${pct}%)`} icon={CheckCircle2} tone="green" />
        <StatCard
          label="Overdue items"
          value={overdueCount}
          icon={AlertTriangle}
          tone={overdueCount > 0 ? 'red' : 'green'}
        />
      </div>

      <div className="card space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600">
          <span>
            Completion: <b className="text-navy">{pct}%</b> ({done} of {allItems.length} approved)
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <Info size={14} className="text-solar" />
            This tracks status only; nothing is submitted to any authority.
          </span>
        </div>
        <Progress value={pct} />
      </div>

      <ErrorText>{err || error}</ErrorText>

      <form onSubmit={add} className="card grid gap-3 sm:grid-cols-4">
        <select name="project" className="input" required>
          {data?.projects.map(p => (
            <option key={p._id} value={p._id}>
              {p.code} {p.name}
            </option>
          ))}
        </select>
        <input name="title" className="input" placeholder="Checklist item" required />
        <input name="dueDate" type="date" className="input" />
        <button className="btn">
          <Plus size={16} /> Add item
        </button>
      </form>

      <DataTable>
        <table>
          <thead>
            <tr>
              <th>Project</th>
              <th>Item</th>
              <th>Assignee</th>
              <th>Documents</th>
              <th>Due</th>
              <th>Status</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {items.map(i => (
              <tr
                key={i._id}
                id={'permit-' + i._id}
                className={i.overdue ? 'border-l-4 border-l-rose-500 bg-rose-50/35 hover:bg-rose-50/60' : ''}
              >
                <td>
                  <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-navy">
                    {i.project?.code}
                  </span>
                </td>
                <td>
                  <div className="font-semibold text-navy">{i.title}</div>
                  <div className="mt-1">
                    <Badge text={i.status} />
                  </div>
                </td>
                <td>
                  <select
                    className="input min-w-[140px]"
                    aria-label={'Assignee for ' + i.title}
                    value={i.assignee || ''}
                    onChange={e => assign(i._id, e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {data.assignees[i.project?._id]?.map(u => (
                      <option key={u._id} value={u._id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="space-y-1.5">
                  {i.requiredDocs?.length > 0 && (
                    <p className="text-xs text-slate-500">Required: {i.requiredDocs.join(', ')}</p>
                  )}
                  {i.documents?.map(d => (
                    <a
                      className="inline-flex items-center gap-1 text-xs font-medium text-solar underline"
                      key={d._id}
                      href={`/api/permits/${i._id}/documents/${d._id}`}
                    >
                      <Paperclip size={12} /> {d.name}
                    </a>
                  ))}
                  <input
                    aria-label={'Attach document to ' + i.title}
                    type="file"
                    accept="application/pdf,image/jpeg,image/png"
                    className="block w-full max-w-[200px] text-xs text-slate-500 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-100 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-navy hover:file:bg-slate-200"
                    onChange={e => upload(i._id, e.target)}
                  />
                </td>
                <td className={i.overdue ? 'font-semibold text-rose-600' : 'text-slate-600'}>
                  <div>{day(i.dueDate)}</div>
                  {i.overdue && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                      <AlertTriangle size={11} /> Overdue
                    </span>
                  )}
                </td>
                <td>
                  <select
                    className="input min-w-[140px]"
                    value={i.status}
                    onChange={e => change(i, e.target.value)}
                  >
                    {STATUSES.map(s => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </td>
                <td className="text-xs text-slate-600">{i.reason || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && <Empty>No checklist items yet.</Empty>}
      </DataTable>
    </div>
  )
}
