'use client'
import { useState } from 'react'
import { FileSpreadsheet, Printer, CheckCircle2, Clock, AlertTriangle, Ban } from 'lucide-react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { useAuth } from '@/lib/auth'
import { day } from '@/lib/format'
import { Empty, ErrorText, Loading, PageHeader, StatCard, SectionCard } from '@/components/ui'

const localDate = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}
const canFilterAssignee = role => ['admin', 'project_manager', 'engineer'].includes(role)

export default function DailyReportsPage() {
  const { user } = useAuth()
  const staff = canFilterAssignee(user.role)
  const [date, setDate] = useState(localDate)
  const [assignee, setAssignee] = useState('')
  const [note, setNote] = useState('')
  const [project, setProject] = useState('')
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const params = new URLSearchParams({ date, ...(assignee && staff ? { assignee } : {}) })
  const { data, error: loadError, loading, reload } = useLoad(() => api(`/reports/daily?${params}`), [params.toString()])
  const { data: options } = useLoad(async () => {
    if (!staff) return { users: [], projects: [] }
    const [users, projects] = await Promise.all([api('/tasks/assignees'), api('/projects')])
    return { users: users.users, projects: projects.projects }
  }, [staff])

  async function saveNote(event) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    try {
      await api('/reports/daily/notes', { method: 'POST', body: { date, note, project: project || null } })
      setNote('')
      setSuccess('Operational note saved.')
      await reload()
    } catch (err) {
      setError(err.message)
    }
  }

  function downloadCsv() {
    const query = new URLSearchParams({ date, ...(assignee && staff ? { assignee } : {}) })
    window.location.assign(`/api/reports/daily.csv?${query}`)
  }

  return (
    <div className="space-y-5 print:space-y-2">
      <PageHeader
        title="Daily Operations Report"
        subtitle="Task status groups use saved status history as of the selected date (UTC calendar days)."
      >
        <button className="btn-ghost print:hidden" onClick={downloadCsv}>
          <FileSpreadsheet size={15} className="text-solar" /> Download CSV
        </button>
        <button className="btn print:hidden" onClick={() => window.print()}>
          <Printer size={15} /> Print report
        </button>
      </PageHeader>

      <div className="card grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold text-slate-600">
          Report date
          <input className="input mt-1 w-full" type="date" value={date} onChange={event => setDate(event.target.value)} />
        </label>
        {staff && (
          <label className="text-xs font-semibold text-slate-600">
            Assigned user
            <select className="input mt-1 w-full" value={assignee} onChange={event => setAssignee(event.target.value)}>
              <option value="">All users in your access scope</option>
              {options?.users.map(person => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <ErrorText>{error || loadError}</ErrorText>
      {success && (
        <p role="status" className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-700 print:hidden">
          {success}
        </p>
      )}

      {loading ? (
        <Loading />
      ) : (
        data && (
          <>
            <div className="card flex flex-wrap items-center justify-between gap-2">
              <h2>
                Report for{' '}
                {new Date(`${date}T00:00:00.000Z`).toLocaleDateString('en-IN', { timeZone: 'UTC', dateStyle: 'long' })}
              </h2>
              <span className="badge bg-slate-100 text-slate-600">{data.taskRecords} task records in your access scope</span>
            </div>

            {!data.dataAvailable && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
                No task data is available in your access scope. Empty metrics below do not imply that tasks were completed.
              </p>
            )}

            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <StatCard label="Completed on date" value={data.metrics.completed} icon={CheckCircle2} tone="green" />
              <StatCard label="Pending at end of date" value={data.metrics.pending} icon={Clock} tone="amber" />
              <StatCard label="Overdue at end of date" value={data.metrics.overdue} icon={AlertTriangle} tone={data.metrics.overdue ? 'red' : 'green'} />
              <StatCard label="Blocked at end of date" value={data.metrics.blocked} icon={Ban} tone="violet" />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {[
                ['Tasks completed on this date', data.completedTasks],
                ['Pending tasks at end of date', data.pendingTasks],
                ['Overdue tasks at end of date', data.overdueTasks],
                ['Blocked tasks at end of date', data.blockedTasks],
              ].map(([title, tasks]) => (
                <SectionCard key={title} title={`${title} (${tasks.length})`}>
                  {tasks.length ? (
                    <ul className="divide-y divide-slate-100">
                      {tasks.map(task => (
                        <li className="py-2.5 text-sm" key={`${title}-${task._id}`}>
                          <b className="text-navy">{task.title}</b>
                          <div className="text-xs text-slate-500">
                            {task.project ? `${task.project.code} · ${task.project.name}` : 'No project'} ·{' '}
                            {task.assignedTo?.name} · {task.status}
                            {task.dueDate ? ` · Due ${day(task.dueDate)}` : ''}
                          </div>
                          {task.description && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">{task.description}</p>}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty>No task records in this category.</Empty>
                  )}
                </SectionCard>
              ))}
            </div>

            <SectionCard title="Operational issues & follow-up notes">
              {data.notes.length ? (
                <ul className="mb-4 divide-y divide-slate-100">
                  {data.notes.map(item => (
                    <li className="py-2.5 text-sm" key={item._id}>
                      <p className="whitespace-pre-wrap text-navy">{item.note}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.createdBy?.name} · {item.project ? `${item.project.code} ${item.project.name} · ` : ''}
                        {day(item.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>No operational notes for this date.</Empty>
              )}
              {staff && (
                <form onSubmit={saveNote} className="grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-[1fr_2fr_auto] print:hidden">
                  <select aria-label="Related project" className="input" value={project} onChange={event => setProject(event.target.value)}>
                    <option value="">No project</option>
                    {options?.projects.map(item => (
                      <option key={item._id} value={item._id}>
                        {item.code} · {item.name}
                      </option>
                    ))}
                  </select>
                  <textarea
                    className="input min-h-12"
                    value={note}
                    onChange={event => setNote(event.target.value)}
                    placeholder="Operational issue or follow-up action"
                    required
                    minLength={2}
                    maxLength={2000}
                  />
                  <button className="btn">Save note</button>
                </form>
              )}
            </SectionCard>
          </>
        )
      )}
    </div>
  )
}
