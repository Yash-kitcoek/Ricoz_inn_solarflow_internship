'use client'
import { useState } from 'react'
import { api } from '@/lib/api'

export default function DesignSharing({ base, data, version, change, busy }) {
  const [issued, setIssued] = useState(null)
  const options = [
    ...data.users.map(u => ({ key: 'user', id: u._id, label: u.name + ' (' + u.role + ')' })),
    ...data.contractors.map(c => ({ key: 'contractor', id: c._id, label: c.companyName }))
  ]
  const save = sharedWith => api(base + '/sharing', { method: 'PUT', body: { revision: data.sharingRevision, sharedWith } })
  return <section className="card space-y-3"><h2>Share design</h2>
    {data.sharedWith.map((g, i) => <div className="flex flex-wrap items-center gap-3" key={g.user || g.contractor}>
      <span>{options.find(o => o.id === (g.user || g.contractor))?.label || 'Unavailable recipient'}</span>
      <label><input type="checkbox" disabled={busy} checked={g.canComment} onChange={e => {
        const updated = data.sharedWith.map((grant, index) => index === i ? { ...grant, canComment: e.target.checked } : grant)
        change(() => save(updated))
      }} /> Can comment</label><button className="underline" disabled={busy} onClick={() => change(() => save(data.sharedWith.filter((_, n) => n !== i)))}>Remove</button></div>)}
    <form className="flex flex-wrap items-end gap-2" onSubmit={e => {
      e.preventDefault(); const fields = new FormData(e.currentTarget), [key, id] = fields.get('recipient').split(':')
      change(() => save([...data.sharedWith, { [key]: id, canComment: fields.has('comment') }]))
    }}><label>Share with<select className="input" aria-label="Share with" name="recipient" required defaultValue=""><option value="">Choose recipient</option>
      {options.filter(o => !data.sharedWith.some(g => g[o.key] === o.id)).map(o => <option key={o.id} value={o.key + ':' + o.id}>{o.label}</option>)}</select></label>
      <label><input type="checkbox" name="comment" /> Can comment</label><button className="btn" disabled={busy}>Grant access</button></form>
    <h3>External download links</h3><form className="flex flex-wrap items-end gap-2" onSubmit={e => {
      e.preventDefault()
      const expiresAt = new Date(new FormData(e.currentTarget).get('expiry')).toISOString()
      change(async () => { const result = await api(base + '/links', { method: 'POST', body: { version, expiresAt } }); setIssued({ url: location.origin + result.path, version }) })
    }}><label>Link expiry<input className="input" name="expiry" type="datetime-local" required /></label>
      <button className="btn" disabled={busy}>Create link for v{version}</button></form>
    {issued && <label>Copy read-only link for v{issued.version}<input className="input" readOnly value={issued.url} onFocus={e => e.target.select()} /></label>}
    {data.links.map(l => <div key={l._id} className="flex gap-3 text-sm">v{l.version} · expires {new Date(l.expiresAt).toLocaleString()}
      {l.revokedAt ? 'Revoked' : new Date(l.expiresAt) <= new Date() ? 'Expired' : <button disabled={busy} className="underline" onClick={() => change(async () => {
        await api(base + '/links/' + l._id, { method: 'DELETE' }); setIssued(null)
      })}>Revoke</button>}</div>)}</section>
}
