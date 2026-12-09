'use client'
import { useState } from 'react'
import { Paperclip, CheckCircle2, Clock } from 'lucide-react'
import { api } from '@/lib/api'
import { ErrorText, Badge } from './ui'

export default function NetMeteringDetails({ app, reload }) {
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const base = '/net-metering/' + app._id

  async function save(event) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    body.submittedOn ||= null
    body.expectedBy ||= null
    setError('')
    setMessage('')
    try {
      await api(base, { method: 'PATCH', body })
      await reload()
      setMessage('Application details saved.')
    } catch (err) {
      setError(err.message)
    }
  }

  async function upload(kind, input) {
    if (!input.files[0]) return
    const form = new FormData()
    form.append('document', input.files[0])
    setError('')
    setMessage('')
    try {
      await api(base + '/documents/' + encodeURIComponent(kind), { method: 'POST', form })
      await reload()
      setMessage(kind + ' received.')
    } catch (err) {
      setError(err.message)
    } finally {
      input.value = ''
    }
  }

  return (
    <section id={'application-' + app._id} className="card space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2>
            {app.project?.code} · {app.utility}
          </h2>
          {app.applicationNumber && <p className="text-xs text-slate-500">Ref #{app.applicationNumber}</p>}
        </div>
        <Badge text={app.status} />
      </div>

      <form
        onSubmit={save}
        className="grid gap-3 sm:grid-cols-3"
        key={[app.applicationNumber, app.submittedOn, app.expectedBy, app.notes].join('|')}
      >
        <label className="text-xs font-semibold text-slate-600">
          Application number
          <input className="input mt-1" name="applicationNumber" maxLength={150} defaultValue={app.applicationNumber} />
        </label>
        <label className="text-xs font-semibold text-slate-600">
          Submitted on
          <input className="input mt-1" type="date" name="submittedOn" defaultValue={app.submittedOn?.slice(0, 10)} />
        </label>
        <label className="text-xs font-semibold text-slate-600">
          Expected by
          <input className="input mt-1" type="date" name="expectedBy" defaultValue={app.expectedBy?.slice(0, 10)} />
        </label>
        <label className="text-xs font-semibold text-slate-600 sm:col-span-3">
          Notes
          <textarea className="input mt-1" name="notes" maxLength={4000} rows={2} defaultValue={app.notes} />
        </label>
        {app.status === 'Rejected' && (
          <label className="text-xs font-semibold text-rose-700 sm:col-span-3">
            Rejection reason
            <input className="input mt-1" name="rejectionReason" required maxLength={1000} defaultValue={app.rejectionReason} />
          </label>
        )}
        <div className="sm:col-span-3">
          <button className="btn">Save details</button>
        </div>
      </form>

      <ErrorText>{error}</ErrorText>
      {message && (
        <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          {message}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Required documents</h3>
          <ul className="space-y-2">
            {app.checklist.map(({ kind, received }) => (
              <li key={kind} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-sm">
                <label className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-navy">
                    <CheckCircle2 size={14} className={received ? 'text-ok' : 'text-slate-300'} />
                    {kind} · <span className={received ? 'text-ok' : 'text-amber-600'}>{received ? 'Received' : 'Missing'}</span>
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png"
                    className="text-xs text-slate-500 file:mr-2 file:rounded-lg file:border-0 file:bg-white file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-navy"
                    onChange={e => upload(kind, e.target)}
                  />
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {app.documents
                    .filter(doc => doc.kind === kind)
                    .map(doc => (
                      <a
                        className="inline-flex items-center gap-1 text-xs font-medium text-solar underline"
                        key={doc._id}
                        href={'/api' + base + '/documents/' + doc._id}
                      >
                        <Paperclip size={12} /> {doc.name}
                      </a>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Status history</h3>
          <ol className="space-y-2.5 border-l-2 border-slate-200 pl-4">
            {app.history.map((entry, index) => (
              <li key={index} className="relative text-sm">
                <span className="inline-flex items-center gap-1.5 font-semibold text-navy">
                  <Clock size={13} className="text-solar" />
                  {entry.status}
                </span>
                <div className="text-xs text-slate-500">
                  <time dateTime={entry.at}>{new Date(entry.at).toLocaleString()}</time>
                  {entry.by?.name && ' · ' + entry.by.name}
                </div>
                {entry.rejectionReason && <p className="mt-1 text-xs text-rose-600">{entry.rejectionReason}</p>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
