'use client'
import { useState } from 'react'
import { Download, MessageSquare, Trash2, CheckCircle2, XCircle, Send } from 'lucide-react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { Badge, ErrorText, Loading } from './ui'
import { acceptedDesigns, uploadDesign } from '@/lib/designUpload'
import DesignSharing from './DesignSharing'

export default function DesignReview({ id, refreshFiles }) {
  const base = '/designs/' + id
  const { data, error, loading, reload } = useLoad(() => api(base + '/versions'), [id])
  const [selected, select] = useState(0)
  const [failure, fail] = useState('')
  const [busy, setBusy] = useState(false)

  async function change(action) {
    setBusy(true)
    fail('')
    try {
      await action()
      await reload()
      await refreshFiles()
    } catch (err) {
      fail(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loading />
  if (!data) return <ErrorText>{error}</ErrorText>

  const { file, rights, versions, comments } = data
  const v = versions.find(v => v.version === selected) || versions[0]
  if (!v) return null
  const url = '/api' + base + '/versions/' + v.version + '/download'

  async function revise(event) {
    event.preventDefault()
    const form = event.currentTarget
    await change(async () => {
      await uploadDesign(base + '/versions', new FormData(form))
      form.reset()
      select(0)
    })
  }

  function status(target) {
    const comment = target === 'Rejected' ? prompt('Rejection comment') : undefined
    if (comment === null) return
    change(() => api(base + '/status', { method: 'PATCH', body: { status: target, version: v.version, comment } }))
  }

  return (
    <div className="space-y-5">
      <ErrorText>{failure || error}</ErrorText>

      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <h2>{file.title}</h2>
            <Badge text={file.status} />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <span>Version history</span>
            <select className="input !w-auto" value={v.version} onChange={e => select(Number(e.target.value))}>
              {versions.map(row => (
                <option key={row.version} value={row.version}>
                  v{row.version} · {row.originalName} · {new Date(row.uploadedAt).toLocaleString()}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4">
          <div>
            <b className="text-navy">{v.originalName}</b>
            <p className="mt-0.5 text-xs text-slate-500">
              {file.category} · v{v.version} · {v.size.toLocaleString()} bytes · {v.uploadedBy?.name}
            </p>
            {v.note && <p className="mt-1 text-xs text-slate-700">{v.note}</p>}
          </div>
          <a className="btn-ghost text-xs" href={url}>
            <Download size={14} /> Download version {v.version}
          </a>
        </div>

        {v.mime === 'application/pdf' && (
          <iframe title={'Preview of ' + v.originalName} src={url + '?preview=1'} className="h-96 w-full rounded-xl border border-slate-200" />
        )}
        {['image/jpeg', 'image/png'].includes(v.mime) && (
          <img alt={v.originalName} src={url + '?preview=1'} className="max-h-96 max-w-full rounded-xl border border-slate-200 object-contain" />
        )}

        {rights.edit && (
          <form className="flex flex-wrap items-end gap-3 border-t border-slate-100 pt-3" onSubmit={revise}>
            <label className="text-xs font-semibold text-slate-600">
              New version
              <input className="mt-1 block text-xs text-slate-500" name="file" type="file" required accept={acceptedDesigns} />
            </label>
            <label className="flex-1 text-xs font-semibold text-slate-600">
              Revision note
              <input className="input mt-1" name="note" maxLength={1000} placeholder="Describe what changed" />
            </label>
            <button className="btn" disabled={busy}>
              Upload revision
            </button>
          </form>
        )}

        {v.version === file.currentVersion && (
          <div className="flex flex-wrap gap-2">
            {rights.edit && ['Draft', 'Rejected'].includes(file.status) && (
              <button className="btn" disabled={busy} onClick={() => status('In Review')}>
                <Send size={14} /> Send for review
              </button>
            )}
            {rights.manage && file.status === 'In Review' && (
              <>
                <button className="btn" disabled={busy} onClick={() => status('Approved')}>
                  <CheckCircle2 size={15} /> Approve
                </button>
                <button className="btn-ghost text-rose-600 hover:bg-rose-50" disabled={busy} onClick={() => status('Rejected')}>
                  <XCircle size={15} /> Reject
                </button>
              </>
            )}
          </div>
        )}
      </section>

      <section className="card space-y-3">
        <div className="flex items-center gap-2">
          <MessageSquare size={16} className="text-solar" />
          <h2>Comments on v{v.version}</h2>
        </div>
        <div className="space-y-2">
          {comments
            .filter(c => c.version === v.version)
            .map(c => (
              <div key={c._id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-sm">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <b className="text-navy">{c.author?.name}</b>
                  <span>{new Date(c.createdAt).toLocaleString()}</span>
                </div>
                <p className="mt-1 text-slate-700">{c.text}</p>
              </div>
            ))}
        </div>
        {rights.comment && (
          <form
            className="flex gap-2"
            onSubmit={e => {
              e.preventDefault()
              const form = e.currentTarget
              change(async () => {
                await api(base + '/comments', { method: 'POST', body: { version: v.version, text: new FormData(form).get('text') } })
                form.reset()
              })
            }}
          >
            <input className="input" name="text" aria-label="Version comment" required maxLength={2000} placeholder="Write a review comment…" />
            <button className="btn" disabled={busy}>
              Comment
            </button>
          </form>
        )}
      </section>

      {rights.manage && (
        <div className="space-y-4">
          <DesignSharing base={base} data={data} version={v.version} change={change} busy={busy} />
          <div className="flex justify-end">
            <button
              className="btn-ghost text-rose-600 hover:border-rose-200 hover:bg-rose-50"
              disabled={busy}
              onClick={async () => {
                if (confirm('Delete this design, all versions and share links?')) {
                  try {
                    await api(base, { method: 'DELETE' })
                    await refreshFiles()
                  } catch (err) {
                    fail(err.message)
                  }
                }
              }}
            >
              <Trash2 size={15} /> Delete design
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
