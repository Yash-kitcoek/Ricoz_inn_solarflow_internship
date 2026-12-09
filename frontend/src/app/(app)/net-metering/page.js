'use client'
import { useState } from 'react'
import { Zap, AlertTriangle, Building2, Plus } from 'lucide-react'
import NetMeteringDetails from '@/components/NetMeteringDetails'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { usePolling } from '@/lib/usePolling'
import { ErrorText, PageHeader, Empty, Loading, StatCard, DataTable, SectionCard, Badge } from '@/components/ui'

const STATUSES = [
  'Not Started',
  'Documents Required',
  'Ready to Submit',
  'Submitted',
  'Under Review',
  'Inspection Scheduled',
  'Approved',
  'Rejected',
  'Connected to Grid',
]

export default function NetMetering() {
  const { data, error, loading, reload } = useLoad(async () => {
    const [a, b] = await Promise.all([api('/net-metering'), api('/projects')])
    return { ...a, projects: b.projects }
  })
  const [err, setErr] = useState(null)
  usePolling(reload)

  async function add(e) {
    e.preventDefault()
    const form = e.currentTarget
    setErr(null)
    try {
      await api('/net-metering', { method: 'POST', body: Object.fromEntries(new FormData(form)) })
      form.reset()
      reload()
    } catch (x) {
      setErr(x.message)
    }
  }

  async function setStatus(a, status) {
    const rejectionReason = status === 'Rejected' ? prompt('Reason for rejection') : undefined
    if (rejectionReason === null) return
    try {
      setErr(null)
      await api(`/net-metering/${a._id}/status`, { method: 'PATCH', body: { status, rejectionReason } })
      reload()
    } catch (x) {
      setErr(x.message)
    }
  }

  if (loading) return <Loading />

  const apps = data?.applications ?? []
  const lateCount = apps.filter(a => a.diagnosis?.late).length
  const connectedCount = apps.filter(a => ['Approved', 'Connected to Grid'].includes(a.status)).length

  return (
    <div className="space-y-5">
      <PageHeader
        title="Net Metering"
        subtitle="Track DISCOM / utility net-metering applications, stage durations, and required checklists."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total applications" value={apps.length} icon={Zap} tone="blue" />
        <StatCard
          label="Over stage limit"
          value={lateCount}
          icon={AlertTriangle}
          tone={lateCount > 0 ? 'red' : 'green'}
        />
        <StatCard label="Approved / Connected" value={connectedCount} icon={Building2} tone="green" />
      </div>

      <ErrorText>{err || error}</ErrorText>

      <form onSubmit={add} className="card grid gap-3 sm:grid-cols-3">
        <select name="project" className="input" required>
          {data?.projects.map(p => (
            <option key={p._id} value={p._id}>
              {p.code} {p.name}
            </option>
          ))}
        </select>
        <input name="utility" className="input" placeholder="Utility / authority (e.g. MSEDCL)" required />
        <button className="btn">
          <Plus size={16} /> New application
        </button>
      </form>

      <DataTable>
        <div className="border-b border-slate-100 px-5 py-4">
          <h2>Why is it stuck?</h2>
          <p className="mt-0.5 text-xs text-slate-500">Live bottleneck diagnosis based on configured stage day limits.</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>Project</th>
              <th>Utility</th>
              <th>Status</th>
              <th>Waiting on</th>
              <th>Days</th>
              <th>Next action</th>
            </tr>
          </thead>
          <tbody>
            {apps.map(a => (
              <tr key={a._id} className={a.diagnosis.late ? 'border-l-4 border-l-rose-500 bg-rose-50/30' : ''}>
                <td>
                  <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-navy">
                    {a.project?.code}
                  </span>
                </td>
                <td className="font-medium text-navy">{a.utility}</td>
                <td>
                  <div className="space-y-1.5">
                    <select className="input min-w-[165px]" value={a.status} onChange={e => setStatus(a, e.target.value)}>
                      {STATUSES.map(s => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <div>
                      <Badge text={a.status} />
                    </div>
                  </div>
                </td>
                <td className="text-sm text-slate-600">{a.diagnosis.owner}</td>
                <td className={a.diagnosis.late ? 'font-semibold text-rose-600' : 'text-slate-700'}>
                  {a.diagnosis.days}
                  {a.diagnosis.late && ' (over limit)'}
                </td>
                <td className="text-sm text-slate-600">
                  {a.diagnosis.late && <b className="text-rose-600">Escalate: </b>}
                  {a.diagnosis.action}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {apps.length === 0 && <Empty>No applications yet.</Empty>}
      </DataTable>

      <SectionCard title="Authority scorecard (average days in authority-owned stages)" icon={Building2}>
        {data?.scorecard.length ? (
          <div className="space-y-2">
            {data.scorecard.map(s => (
              <div key={s.utility} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-2.5 text-sm">
                <span className="font-medium text-navy">
                  {s.utility} <span className="text-xs text-slate-500">({s.applications} apps)</span>
                </span>
                <span className="badge bg-sky-50 text-solar ring-1 ring-sky-200">{s.avgDays} days</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            Needs applications that have passed through Submitted, Under Review or Inspection Scheduled.
          </p>
        )}
        <p className="mt-3 text-xs text-slate-400">
          Based only on applications visible to you. Use it to set expectations, not as an official rating.
        </p>
      </SectionCard>

      <div className="space-y-4">
        {apps.map(a => (
          <NetMeteringDetails key={a._id} app={a} reload={reload} />
        ))}
      </div>
    </div>
  )
}
