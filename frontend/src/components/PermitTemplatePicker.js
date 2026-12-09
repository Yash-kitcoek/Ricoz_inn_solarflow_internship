'use client'
import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { ErrorText, SectionCard } from './ui'

export default function PermitTemplatePicker({ project, reload }) {
  const base = '/projects/' + project._id
  const { data, error, loading } = useLoad(() => api(base + '/permit-templates'), [base])
  const [message, setMessage] = useState('')
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)

  async function apply(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setMessage('')
    setFailure('')
    try {
      if (!project.startDate) await api(base, { method: 'PATCH', body: { startDate: fields.get('startDate') } })
      const result = await api(base + '/apply-template', { method: 'POST', body: { templateId: fields.get('templateId') } })
      setMessage(`${result.created} items added, ${result.skipped} already on the checklist.`)
      await reload()
    } catch (err) {
      setFailure(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <SectionCard title="Permit checklist" icon={ShieldCheck}>
      <ErrorText>{failure || error}</ErrorText>
      {data?.templates.length > 0 ? (
        <form className="flex flex-wrap items-end gap-3" onSubmit={apply}>
          <label className="text-xs font-semibold text-slate-600">
            Template
            <select name="templateId" className="input mt-1" required>
              {data.templates.map(t => (
                <option key={t._id} value={t._id}>
                  {t.name}
                  {t.jurisdiction && ' · ' + t.jurisdiction}
                </option>
              ))}
            </select>
          </label>
          {!project.startDate && (
            <label className="text-xs font-semibold text-slate-600">
              Project start date
              <input name="startDate" type="date" className="input mt-1" required />
            </label>
          )}
          <button disabled={busy} className="btn">
            Apply template
          </button>
        </form>
      ) : (
        !loading && !error && <p className="text-sm text-slate-500">No active template for this project type.</p>
      )}
      {message && (
        <p role="status" className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          {message}
        </p>
      )}
    </SectionCard>
  )
}
