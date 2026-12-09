'use client'
import { useState } from 'react'
import { Share2, Link2 } from 'lucide-react'
import { api } from '@/lib/api'

export default function DesignSharing({ base, data, version, change, busy }) {
  const [issued, setIssued] = useState(null)
  const options = [
    ...data.users.map(u => ({ key: 'user', id: u._id, label: u.name + ' (' + u.role + ')' })),
    ...data.contractors.map(c => ({ key: 'contractor', id: c._id, label: c.companyName })),
  ]
  const save = sharedWith => api(base + '/sharing', { method: 'PUT', body: { revision: data.sharingRevision, sharedWith } })

  return (
    <section className="card space-y-4">
      <div className="flex items-center gap-2">
        <Share2 size={16} className="text-solar" />
        <h2>Share design</h2>
      </div>

      {data.sharedWith.length > 0 && (
        <div className="space-y-2">
          {data.sharedWith.map((g, i) => (
            <div
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2 text-sm"
              key={g.user || g.contractor}
            >
              <span className="font-medium text-navy">
                {options.find(o => o.id === (g.user || g.contractor))?.label || 'Unavailable recipient'}
              </span>
              <div className="flex items-center gap-4 text-xs">
                <label className="flex items-center gap-1.5 text-slate-600">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={g.canComment}
                    onChange={e => {
                      const updated = data.sharedWith.map((grant, index) =>
                        index === i ? { ...grant, canComment: e.target.checked } : grant
                      )
                      change(() => save(updated))
                    }}
                  />
                  Can comment
                </label>
                <button
                  className="font-semibold text-rose-600 hover:underline"
                  disabled={busy}
                  onClick={() => change(() => save(data.sharedWith.filter((_, n) => n !== i)))}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={e => {
          e.preventDefault()
          const fields = new FormData(e.currentTarget)
          const [key, id] = fields.get('recipient').split(':')
          change(() => save([...data.sharedWith, { [key]: id, canComment: fields.has('comment') }]))
        }}
      >
        <label className="flex-1 text-xs font-semibold text-slate-600">
          Share with
          <select className="input mt-1" aria-label="Share with" name="recipient" required defaultValue="">
            <option value="">Choose recipient</option>
            {options
              .filter(o => !data.sharedWith.some(g => g[o.key] === o.id))
              .map(o => (
                <option key={o.id} value={o.key + ':' + o.id}>
                  {o.label}
                </option>
              ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5 py-2 text-xs font-medium text-slate-600">
          <input type="checkbox" name="comment" /> Can comment
        </label>
        <button className="btn" disabled={busy}>
          Grant access
        </button>
      </form>

      <div className="border-t border-slate-100 pt-4 space-y-3">
        <div className="flex items-center gap-2">
          <Link2 size={15} className="text-solar" />
          <h3>External download links</h3>
        </div>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={e => {
            e.preventDefault()
            const expiresAt = new Date(new FormData(e.currentTarget).get('expiry')).toISOString()
            change(async () => {
              const result = await api(base + '/links', { method: 'POST', body: { version, expiresAt } })
              setIssued({ url: location.origin + result.path, version })
            })
          }}
        >
          <label className="text-xs font-semibold text-slate-600">
            Link expiry
            <input className="input mt-1" name="expiry" type="datetime-local" required />
          </label>
          <button className="btn" disabled={busy}>
            Create link for v{version}
          </button>
        </form>
        {issued && (
          <label className="block text-xs font-semibold text-slate-600">
            Copy read-only link for v{issued.version}
            <input className="input mt-1" readOnly value={issued.url} onFocus={e => e.target.select()} />
          </label>
        )}
        <div className="space-y-1.5">
          {data.links.map(l => (
            <div key={l._id} className="flex items-center gap-3 text-xs text-slate-600">
              <span>
                v{l.version} · expires {new Date(l.expiresAt).toLocaleString()}
              </span>
              {l.revokedAt ? (
                <span className="badge bg-rose-50 text-rose-700">Revoked</span>
              ) : new Date(l.expiresAt) <= new Date() ? (
                <span className="badge bg-slate-100 text-slate-600">Expired</span>
              ) : (
                <button
                  disabled={busy}
                  className="font-semibold text-rose-600 hover:underline"
                  onClick={() =>
                    change(async () => {
                      await api(base + '/links/' + l._id, { method: 'DELETE' })
                      setIssued(null)
                    })
                  }
                >
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
