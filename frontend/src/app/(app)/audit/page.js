'use client'
import { useState } from 'react'
import { FileSpreadsheet, Filter, ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { PageHeader, ErrorText, Loading, DataTable, Empty } from '@/components/ui'

export default function Audit() {
  const [filters, setFilters] = useState('')
  const [page, setPage] = useState(1)
  const options = useLoad(async () => {
    const [p, u] = await Promise.all([api('/projects'), api('/users')])
    return { projects: p.projects, users: u.users }
  })
  const { data, error, loading } = useLoad(() => api('/audit?page=' + page + '&' + filters), [page, filters])

  function apply(e) {
    e.preventDefault()
    const q = new URLSearchParams()
    for (const [k, v] of new FormData(e.currentTarget)) {
      if (v) q.set(k, k === 'to' ? new Date(Date.parse(v) + 86400000).toISOString() : v)
    }
    setPage(1)
    setFilters(q.toString())
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Audit log" subtitle="Immutable chronological trail of system actions across all projects and users.">
        <a className="btn-ghost text-xs" href={'/api/audit/export.csv?' + filters}>
          <FileSpreadsheet size={15} className="text-solar" /> Export filtered CSV
        </a>
      </PageHeader>

      <form className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-6" onSubmit={apply}>
        <label className="text-xs font-semibold text-slate-600">
          Project
          <select className="input mt-1" name="project">
            <option value="">All</option>
            {options.data?.projects.map(p => (
              <option key={p._id} value={p._id}>
                {p.code} · {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">
          User
          <select className="input mt-1" name="user">
            <option value="">All</option>
            {options.data?.users.map(u => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">
          Exact action
          <input className="input mt-1" name="action" placeholder="e.g. updated project" />
        </label>
        <label className="text-xs font-semibold text-slate-600">
          From (UTC)
          <input className="input mt-1" name="from" type="date" />
        </label>
        <label className="text-xs font-semibold text-slate-600">
          Through (UTC)
          <input className="input mt-1" name="to" type="date" />
        </label>
        <div className="flex items-end">
          <button className="btn w-full">
            <Filter size={15} /> Apply filters
          </button>
        </div>
      </form>

      <ErrorText>{error || options.error}</ErrorText>

      <DataTable>
        {loading ? (
          <Loading />
        ) : (
          <table>
            <thead>
              <tr>
                {['Time', 'Project', 'Actor', 'Action', 'Detail'].map(s => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data?.entries.map(e => (
                <tr key={e._id}>
                  <td className="whitespace-nowrap text-xs text-slate-500">{new Date(e.at).toLocaleString()}</td>
                  <td>
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-navy">
                      {e.project?.code || 'Global'}
                    </span>
                  </td>
                  <td className="font-medium text-navy">{e.actorName}</td>
                  <td>
                    <span className="badge bg-sky-50 text-solar ring-1 ring-sky-200">{e.action}</span>
                  </td>
                  <td className="text-sm text-slate-600">{e.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!loading && data?.entries.length === 0 && <Empty>No audit records match these filters.</Empty>}
      </DataTable>

      <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-sm shadow-card">
        <button className="btn-ghost !py-1.5 text-xs" disabled={page === 1} onClick={() => setPage(page - 1)}>
          <ChevronLeft size={14} /> Previous
        </button>
        <span className="text-xs font-medium text-slate-500">
          Page <b className="text-navy">{page}</b> · {data?.total ?? 0} events
        </span>
        <button
          className="btn-ghost !py-1.5 text-xs"
          disabled={!data || page * data.limit >= data.total}
          onClick={() => setPage(page + 1)}
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  )
}
