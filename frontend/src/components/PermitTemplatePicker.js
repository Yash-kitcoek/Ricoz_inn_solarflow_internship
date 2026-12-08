'use client'
import { useState } from 'react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { ErrorText } from './ui'

export default function PermitTemplatePicker({ project, reload }) {
  const base = '/projects/' + project._id
  const { data, error, loading } = useLoad(() => api(base + '/permit-templates'), [base])
  const [message, setMessage] = useState(''), [failure, setFailure] = useState(''), [busy, setBusy] = useState(false)
  async function apply(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setBusy(true); setMessage(''); setFailure('')
    try {
      if (!project.startDate) await api(base, { method: 'PATCH', body: { startDate: fields.get('startDate') } })
      const result = await api(base + '/apply-template', { method: 'POST', body: { templateId: fields.get('templateId') } })
      setMessage(`${result.created} items added, ${result.skipped} already on the checklist.`)
      await reload()
    } catch (err) { setFailure(err.message) } finally { setBusy(false) }
  }
  return <section className="card space-y-2"><h2>Permit checklist</h2><ErrorText>{failure || error}</ErrorText>
    {data?.templates.length > 0 ? <form className="flex flex-wrap items-end gap-2" onSubmit={apply}>
      <label>Template<select name="templateId" className="input" required>{data.templates.map(t => <option key={t._id} value={t._id}>{t.name}{t.jurisdiction && ' · ' + t.jurisdiction}</option>)}</select></label>
      {!project.startDate && <label>Project start date<input name="startDate" type="date" className="input" required /></label>}
      <button disabled={busy} className="btn">Apply template</button></form> : !loading && !error && <p>No active template for this project type.</p>}
    <p role="status">{message}</p></section>
}
