'use client'
import { useState } from 'react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { Badge, ErrorText, Loading } from './ui'
import { acceptedDesigns, uploadDesign } from '@/lib/designUpload'
import DesignSharing from './DesignSharing'

export default function DesignReview({ id, refreshFiles }) {
  const base = '/designs/' + id
  const { data, error, loading, reload } = useLoad(() => api(base + '/versions'), [id])
  const [selected, select] = useState(0), [failure, fail] = useState(''), [busy, setBusy] = useState(false)
  async function change(action) {
    setBusy(true); fail('')
    try { await action(); await reload(); await refreshFiles() }
    catch (err) { fail(err.message) } finally { setBusy(false) }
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
    await change(async () => { await uploadDesign(base + '/versions', new FormData(form)); form.reset(); select(0) })
  }
  function status(target) {
    const comment = target === 'Rejected' ? prompt('Rejection comment') : undefined
    if (comment === null) return
    change(() => api(base + '/status', { method: 'PATCH', body: { status: target, version: v.version, comment } }))
  }
  return <div className="space-y-4"><ErrorText>{failure || error}</ErrorText>
    <section className="card space-y-3"><h2>{file.title} <Badge text={file.status} /></h2>
      <label>Version history<select className="input" value={v.version} onChange={e => select(Number(e.target.value))}>
        {versions.map(row => <option key={row.version} value={row.version}>v{row.version} · {row.originalName} · {new Date(row.uploadedAt).toLocaleString()}</option>)}</select></label>
      <div className="rounded border p-3"><b>{v.originalName}</b><p>{file.category} · v{v.version} · {v.size.toLocaleString()} bytes · {v.uploadedBy?.name}</p>{v.note && <p>{v.note}</p>}
        <a className="underline" href={url}>Download version {v.version}</a></div>
      {v.mime === 'application/pdf' && <iframe title={'Preview of ' + v.originalName} src={url + '?preview=1'} className="h-96 w-full" />}
      {['image/jpeg','image/png'].includes(v.mime) && <img alt={v.originalName} src={url + '?preview=1'} className="max-h-96 max-w-full object-contain" />}
      {rights.edit && <form className="flex flex-wrap items-end gap-2" onSubmit={revise}>
        <label>New version<input className="block" name="file" type="file" required accept={acceptedDesigns} /></label>
        <label>Revision note<input className="input" name="note" maxLength={1000} /></label><button className="btn" disabled={busy}>Upload revision</button></form>}
      {v.version === file.currentVersion && <div className="flex gap-2">
        {rights.edit && ['Draft','Rejected'].includes(file.status) && <button className="btn" disabled={busy} onClick={() => status('In Review')}>Send for review</button>}
        {rights.manage && file.status === 'In Review' && <><button className="btn" disabled={busy} onClick={() => status('Approved')}>Approve</button>
          <button className="btn-ghost" disabled={busy} onClick={() => status('Rejected')}>Reject</button></>}</div>}</section>
    <section className="card space-y-2"><h2>Comments on v{v.version}</h2>
      {comments.filter(c => c.version === v.version).map(c => <div key={c._id} className="border-t py-2"><b>{c.author?.name}</b> · {new Date(c.createdAt).toLocaleString()}<p>{c.text}</p></div>)}
      {rights.comment && <form className="flex gap-2" onSubmit={e => {
        e.preventDefault(); const form = e.currentTarget
        change(async () => { await api(base + '/comments', { method: 'POST', body: { version: v.version, text: new FormData(form).get('text') } }); form.reset() })
      }}><input className="input" name="text" aria-label="Version comment" required maxLength={2000} /><button className="btn" disabled={busy}>Comment</button></form>}</section>
    {rights.manage && <><DesignSharing base={base} data={data} version={v.version} change={change} busy={busy} />
      <button className="btn-ghost" disabled={busy} onClick={async () => {
        if (confirm('Delete this design, all versions and share links?')) {
          try { await api(base, { method: 'DELETE' }); await refreshFiles() } catch (err) { fail(err.message) }
        }
      }}>Delete design</button></>}
  </div>
}
