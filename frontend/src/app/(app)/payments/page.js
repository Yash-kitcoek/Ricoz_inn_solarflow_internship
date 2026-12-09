'use client'
import { useState } from 'react'
import { IndianRupee, Wallet, CheckCircle2, Clock, Plus, MapPin, Paperclip } from 'lucide-react'
import PayoutQueue, { Breakdown } from '@/components/PayoutQueue'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { useAuth } from '@/lib/auth'
import { money, day } from '@/lib/format'
import { Badge, ErrorText, PageHeader, Empty, Loading, StatCard } from '@/components/ui'

const NEXT = {
  not_due: ['Open for evidence', 'awaiting_evidence', ['admin', 'project_manager']],
  pending_verification: ['Verify work', 'pending_approval', ['admin', 'project_manager']],
}
const getPos = () =>
  new Promise(r =>
    navigator.geolocation
      ? navigator.geolocation.getCurrentPosition(p => r({ lat: p.coords.latitude, lng: p.coords.longitude }), () => r(null), { timeout: 8000 })
      : r(null)
  )

export default function Payments() {
  const { user } = useAuth()
  const [err, setErr] = useState(null)
  const [note, setNote] = useState(null)
  const canCreate = ['admin', 'project_manager'].includes(user.role)

  const { data, error, loading, reload } = useLoad(async () => {
    const m = await api('/milestones')
    if (!canCreate) return { ...m, projects: [], contractors: [] }
    const [p, c] = await Promise.all([api('/projects'), api('/contractors')])
    return { ...m, projects: p.projects, contractors: c.contractors.filter(c => c.active !== false) }
  })

  const run = async fn => {
    try {
      setErr(null)
      await fn()
      reload()
    } catch (x) {
      setErr(x.message)
    }
  }
  const act = (m, to, notes) => run(() => api(`/milestones/${m.id}/transition`, { method: 'POST', body: { to, notes } }))

  async function create(e) {
    e.preventDefault()
    const form = e.currentTarget
    const f = Object.fromEntries(new FormData(form))
    if (!f.dueDate) delete f.dueDate
    await run(() => api('/milestones', { method: 'POST', body: f }))
    form.reset()
  }

  async function upload(m, kind, file) {
    if (!file) return
    const pos = await getPos()
    setNote(pos ? null : 'No location was captured, so this photo will not count. Allow location access and upload again.')
    const form = new FormData()
    form.append('kind', kind)
    form.append('photo', file)
    if (pos) {
      form.append('lat', pos.lat)
      form.append('lng', pos.lng)
    }
    await run(() => api(`/milestones/${m.id}/evidence`, { method: 'POST', form }))
  }

  const invoice = m => {
    const number = prompt('Invoice number', m.invoice?.number || '')?.trim()
    if (!number) return
    const date = prompt('Invoice date (YYYY-MM-DD)', (m.invoice?.date || new Date().toISOString()).slice(0, 10))
    if (date) run(() => api(`/milestones/${m.id}/invoice`, { method: 'PUT', body: { number, date } }))
  }

  const finance = ['admin', 'finance'].includes(user.role)
  const dispute = m => {
    const notes = (prompt('Reason for dispute (required):') || '').trim()
    if (notes) act(m, 'disputed', notes)
  }

  if (loading) return <Loading />

  const milestones = data?.milestones ?? []
  const unpaidTotal = milestones.filter(m => m.status !== 'paid').reduce((s, m) => s + Number(m.amount || 0), 0)
  const paidTotal = milestones.filter(m => m.status === 'paid').reduce((s, m) => s + Number(m.amount || 0), 0)
  const awaitingCount = milestones.filter(m => ['pending_verification', 'pending_approval', 'approved_for_payment'].includes(m.status)).length

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments"
        subtitle="Records approvals and payments made elsewhere; no money is moved. Photo locations support, not replace, the verifier's check."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total milestones" value={milestones.length} icon={Wallet} tone="blue" />
        <StatCard label="Awaiting approval / pay" value={awaitingCount} icon={Clock} tone="amber" />
        <StatCard label="Unpaid milestone value" value={money(unpaidTotal)} icon={IndianRupee} tone="violet" />
        <StatCard label="Paid milestone value" value={money(paidTotal)} icon={CheckCircle2} tone="green" />
      </div>

      <ErrorText>{err || error}</ErrorText>
      {note && <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">{note}</p>}

      {canCreate && (
        <form onSubmit={create} className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <select name="project" className="input" required>
            {data?.projects.map(p => (
              <option key={p._id} value={p._id}>
                {p.code} {p.name}
              </option>
            ))}
          </select>
          <select name="contractor" className="input" required>
            {data?.contractors.map(c => (
              <option key={c._id} value={c._id}>
                {c.companyName}
              </option>
            ))}
          </select>
          <input name="description" className="input" placeholder="Milestone" required />
          <input name="amount" type="number" min="1" className="input" placeholder="Amount (Rs)" required />
          <input name="dueDate" type="date" className="input" />
          <button className="btn">
            <Plus size={16} /> Add milestone
          </button>
        </form>
      )}

      {finance && <PayoutQueue milestones={milestones} reload={reload} />}

      <div className="space-y-4">
        {milestones.map(m => {
          const n = NEXT[m.status]
          const mine = user.role === 'contractor' || canCreate
          return (
            <div key={m.id} className="card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="mr-2 rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-navy">
                    {m.project?.code}
                  </span>
                  <b className="text-navy">{m.description}</b>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {m.contractor?.companyName} · due {day(m.dueDate)}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-base font-bold text-navy">{money(m.amount)}</span>
                  <Badge text={m.status} />
                </div>
              </div>

              {m.evidence.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {m.evidence.map(e => (
                    <span
                      key={e.id}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {e.hasLocation && <MapPin size={12} className="text-ok" />}
                      {e.kind}
                      {e.hasLocation ? '' : ' (no location)'}
                    </span>
                  ))}
                </div>
              )}

              {m.status === 'awaiting_evidence' && mine && (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {m.requiredEvidence.map(k => {
                      const ok = !m.missingEvidence.includes(k)
                      return (
                        <label
                          key={k}
                          className={`block rounded-xl border p-3.5 text-xs font-medium transition ${
                            ok ? 'border-emerald-300 bg-emerald-50/40 text-emerald-800' : 'border-slate-200 bg-slate-50/70 text-navy'
                          }`}
                        >
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-sm font-semibold capitalize">{k}</span>
                            <span className={`badge ${ok ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200/70 text-slate-600'}`}>
                              {ok ? 'Done' : 'Needed'}
                            </span>
                          </div>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            capture="environment"
                            className="file-input"
                            onChange={e => upload(m, k, e.target.files?.[0])}
                          />
                        </label>
                      )
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button type="button" className="btn-ghost" onClick={() => invoice(m)}>
                      {m.invoice ? `Invoice ${m.invoice.number}` : 'Add invoice'}
                    </button>
                    <label className="btn-ghost cursor-pointer">
                      <Paperclip size={14} /> Attach invoice
                      <input
                        type="file"
                        accept="application/pdf,image/png,image/jpeg"
                        className="sr-only"
                        onChange={e => {
                          const file = e.target.files[0]
                          if (!file) return
                          const form = new FormData()
                          form.append('document', file)
                          run(() => api('/milestones/' + m.id + '/invoice/files', { method: 'POST', form }))
                        }}
                      />
                    </label>
                    {['contractor', 'admin'].includes(user.role) && (
                      <button
                        type="button"
                        className="btn"
                        disabled={m.missingEvidence.length > 0 || !m.invoice}
                        onClick={() => act(m, 'pending_verification')}
                      >
                        Submit for verification
                      </button>
                    )}
                    {(m.missingEvidence.length > 0 || !m.invoice) && (
                      <span className="text-xs text-slate-500">
                        Blocked: {[...m.missingEvidence.map(k => `${k} photo with location`), ...(m.invoice ? [] : ['invoice'])].join(', ')}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                {n && n[2].includes(user.role) && (
                  <button type="button" className="btn" onClick={() => act(m, n[1])}>
                    {n[0]}
                  </button>
                )}
                {m.documents.map(d => (
                  <a
                    key={d.id}
                    className="inline-flex items-center gap-1 text-xs font-medium text-solar underline"
                    href={'/api/milestones/' + m.id + '/invoice/files/' + d.id}
                  >
                    <Paperclip size={12} /> {d.name}
                  </a>
                ))}
                {['pending_verification', 'pending_approval', 'approved_for_payment'].includes(m.status) &&
                  ['admin', 'project_manager', 'finance'].includes(user.role) && (
                    <button type="button" className="btn-ghost text-rose-600 hover:bg-rose-50" onClick={() => dispute(m)}>
                      Dispute
                    </button>
                  )}
              </div>

              {m.breakdown && (!finance || ['paid', 'disputed'].includes(m.status)) && <Breakdown value={m.breakdown} />}
              {finance && m.status === 'paid' && !!m.payoutHistory.length && (
                <details className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <summary className="cursor-pointer font-semibold text-navy">Payout history</summary>
                  <div className="mt-2 space-y-1">
                    {m.payoutHistory.map((h, i) => (
                      <p key={i}>
                        {new Date(h.at).toLocaleString()} · {h.actorName} · {h.status} · {h.detail}
                      </p>
                    ))}
                  </div>
                </details>
              )}
              {m.payment && (
                <p className="text-xs font-medium text-ok">
                  Paid {day(m.payment.paidOn)} · ref {m.payment.reference}
                </p>
              )}
              {m.approvalNotes && m.status === 'disputed' && (
                <p className="text-xs font-medium text-rose-600">Dispute: {m.approvalNotes}</p>
              )}
            </div>
          )
        })}
      </div>

      {milestones.length === 0 && (
        <div className="card">
          <Empty>No milestones yet.</Empty>
        </div>
      )}
    </div>
  )
}
