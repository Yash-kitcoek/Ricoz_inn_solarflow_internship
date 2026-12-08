'use client'
import { useState } from 'react'
import { api } from '@/lib/api'
import { ErrorText } from './ui'

export default function NetMeteringDetails({ app, reload }) {
  const [error, setError] = useState(''), [message, setMessage] = useState('')
  const base = '/net-metering/' + app._id
  async function save(event) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    body.submittedOn ||= null
    body.expectedBy ||= null
    setError(''); setMessage('')
    try {
      await api(base, { method: 'PATCH', body })
      await reload(); setMessage('Application details saved.')
    } catch (err) { setError(err.message) }
  }
  async function upload(kind, input) {
    if (!input.files[0]) return
    const form = new FormData()
    form.append('document', input.files[0])
    setError(''); setMessage('')
    try {
      await api(base + '/documents/' + encodeURIComponent(kind), { method: 'POST', form })
      await reload(); setMessage(kind + ' received.')
    } catch (err) { setError(err.message) } finally { input.value = '' }
  }
  return <section id={'application-' + app._id} className="card space-y-4">
    <h2>{app.project?.code} · {app.utility}</h2>
    <form onSubmit={save} className="grid gap-2 sm:grid-cols-3" key={[app.applicationNumber, app.submittedOn, app.expectedBy, app.notes].join('|')}>
      <label>Application number<input className="input" name="applicationNumber" maxLength={150} defaultValue={app.applicationNumber} /></label>
      <label>Submitted on<input className="input" type="date" name="submittedOn" defaultValue={app.submittedOn?.slice(0, 10)} /></label>
      <label>Expected by<input className="input" type="date" name="expectedBy" defaultValue={app.expectedBy?.slice(0, 10)} /></label>
      <label className="sm:col-span-3">Notes<textarea className="input" name="notes" maxLength={4000} defaultValue={app.notes} /></label>
      {app.status === 'Rejected' && <label className="sm:col-span-3">Rejection reason<input className="input" name="rejectionReason" required maxLength={1000} defaultValue={app.rejectionReason} /></label>}
      <button className="btn">Save details</button>
    </form>
    <ErrorText>{error}</ErrorText>{message && <p role="status">{message}</p>}
    <h3>Required documents</h3>
    <ul>{app.checklist.map(({ kind, received }) => <li key={kind} className="border-t py-2 text-sm">
      <label className="flex flex-wrap items-center justify-between gap-2">{kind} · {received ? 'Received' : 'Missing'}
        <input type="file" accept="application/pdf,image/jpeg,image/png" onChange={e => upload(kind, e.target)} />
      </label>{app.documents.filter(doc => doc.kind === kind).map(doc => <a className="mr-3 underline" key={doc._id} href={'/api' + base + '/documents/' + doc._id}>{doc.name}</a>)}
    </li>)}</ul>
    <h3>Status history</h3><ol className="border-l pl-4">{app.history.map((entry, index) =>
      <li key={index} className="py-1 text-sm"><b>{entry.status}</b> · <time dateTime={entry.at}>{new Date(entry.at).toLocaleString()}</time>
        {entry.by?.name && ' · ' + entry.by.name}{entry.rejectionReason && <p>{entry.rejectionReason}</p>}</li>)}</ol>
  </section>
}
