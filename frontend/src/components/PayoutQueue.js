'use client'
import { useState } from 'react'
import { FileSpreadsheet, Settings2 } from 'lucide-react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { Badge, ErrorText } from './ui'

const rupees = n => (n / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })

export function Breakdown({ value: b }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs text-slate-600">
      <p>
        TDS section <b className="text-navy">{b.policy.section}</b> · GST {b.policy.gstMode} ({b.policy.gstPercent}%)
      </p>
      <p className="mt-1">
        Gross {rupees(b.grossPaise)} · GST {rupees(b.gstPaise)} · Retention {rupees(b.retentionPaise)} ({b.policy.retentionPercent}%,{' '}
        {b.policy.retentionBase.replace('_', ' ')}) · TDS {rupees(b.tdsPaise)} ({b.policy.tdsPercent}%,{' '}
        {b.policy.tdsBase.replace('_', ' ')})
      </p>
      <p className="mt-1 text-sm font-bold text-navy">Net payable {rupees(b.netPaise)}</p>
    </div>
  )
}

function PolicyEditor({ reload }) {
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')
  async function submit(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.currentTarget))
    for (const n of ['gstPercent', 'retentionPercent', 'tdsPercent']) body[n] = Number(body[n])
    try {
      setError('')
      await api('/payouts/policies', { method: 'PUT', body })
      await reload()
      setSaved('Saved rules for ' + body.section)
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <details className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
      <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-navy">
        <Settings2 size={15} className="text-solar" /> Configure confirmed payout rules
      </summary>
      <form className="mt-3 grid gap-3 sm:grid-cols-3" onSubmit={submit} onChange={() => setSaved('')}>
        <label className="text-xs font-semibold text-slate-600">
          TDS section
          <input name="section" className="input mt-1" required maxLength={60} />
        </label>
        <label className="text-xs font-semibold text-slate-600">
          GST handling
          <select className="input mt-1" name="gstMode" required defaultValue="">
            <option value="">Choose</option>
            {['none', 'inclusive', 'exclusive'].map(s => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {['gst', 'retention', 'tds'].map(k => (
          <label key={k} className="text-xs font-semibold text-slate-600">
            {k.toUpperCase()} %
            <input className="input mt-1" name={k + 'Percent'} type="number" min="0" max="100" step="0.01" required />
          </label>
        ))}
        {['retention', 'tds'].map(k => (
          <label key={k} className="text-xs font-semibold text-slate-600">
            {k.toUpperCase()} base
            <select name={k + 'Base'} className="input mt-1" required defaultValue="">
              <option value="">Choose</option>
              <option value="before_gst">Before GST</option>
              <option value="including_gst">Including GST</option>
            </select>
          </label>
        ))}
        <div className="sm:col-span-3">
          <button className="btn">Save confirmed rules</button>
        </div>
      </form>
      <div className="mt-2">
        <ErrorText>{error}</ErrorText>
        {saved && <p role="status" className="text-xs font-medium text-emerald-700">{saved}</p>}
      </div>
    </details>
  )
}

function Entry({ m, policies, reload }) {
  const [quote, setQuote] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const base = '/milestones/' + m.id
  const last = m.attempts.at(-1)

  async function run(fn) {
    setBusy(true)
    setError('')
    try {
      await fn()
      await reload()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const post = (path, body) => api(base + path, { method: 'POST', body })

  return (
    <article className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex flex-wrap items-center gap-2">
            <span>
              {m.project?.code} · {m.description}
            </span>
            <Badge text={m.status} />
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {m.contractor?.companyName} · Invoice {m.invoice?.number || '—'}
          </p>
        </div>
      </div>

      <ErrorText>{error}</ErrorText>

      {!m.breakdown && (
        <form
          className="flex flex-wrap items-end gap-2"
          onChange={() => setQuote(null)}
          onSubmit={e => {
            e.preventDefault()
            const section = new FormData(e.currentTarget).get('section')
            run(async () => setQuote((await api(base + '/quote?' + new URLSearchParams({ section }))).breakdown))
          }}
        >
          <label className="text-xs font-semibold text-slate-600">
            Confirmed TDS section
            <select className="input mt-1" name="section" required defaultValue="">
              <option value="">Choose</option>
              {policies.map(p => (
                <option key={p.section}>{p.section}</option>
              ))}
            </select>
          </label>
          <button className="btn-ghost" disabled={busy}>
            Review calculation
          </button>
        </form>
      )}

      {(m.breakdown || quote) && <Breakdown value={m.breakdown || quote} />}

      {!m.breakdown && quote && (
        <button
          className="btn"
          disabled={busy}
          onClick={() =>
            run(() =>
              m.status === 'pending_approval'
                ? post('/transition', { to: 'approved_for_payment', policy: quote.policy })
                : post('/freeze', { policy: quote.policy })
            )
          }
        >
          Confirm breakdown and {m.status === 'pending_approval' ? 'approve' : 'freeze'}
        </button>
      )}

      {m.breakdown && ['approved_for_payment', 'failed'].includes(m.status) && (
        <button
          className="btn"
          disabled={busy}
          onClick={() =>
            run(() => post('/release', { key: crypto.randomUUID(), retryOf: m.status === 'failed' ? last.key : undefined }))
          }
        >
          {m.status === 'failed' ? 'Retry' : 'Release for manual payment'}
        </button>
      )}

      {m.status === 'processing' && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={e => {
            e.preventDefault()
            const status = e.nativeEvent.submitter.value
            const detail = new FormData(e.currentTarget).get('detail')
            run(() => post('/pay', { key: last.key, status, [status === 'paid' ? 'reference' : 'reason']: detail }))
          }}
        >
          <label className="flex-1 text-xs font-semibold text-slate-600">
            External transaction reference or failure reason
            <input className="input mt-1" name="detail" minLength={3} maxLength={100} required />
          </label>
          <button className="btn" disabled={busy} value="paid">
            Record paid
          </button>
          <button className="btn-ghost" disabled={busy} value="failed">
            Record failure
          </button>
        </form>
      )}

      {!!m.payoutHistory.length && (
        <details className="text-xs text-slate-600">
          <summary className="cursor-pointer font-semibold text-navy">Payout history</summary>
          <div className="mt-1.5 space-y-1">
            {m.payoutHistory.map((h, i) => (
              <p key={i}>
                {new Date(h.at).toLocaleString()} · {h.actorName} · {h.status} · {h.detail}
              </p>
            ))}
          </div>
        </details>
      )}
    </article>
  )
}

export default function PayoutQueue({ milestones, reload }) {
  const { data, error, reload: reloadPolicies } = useLoad(() => api('/payouts/policies'))
  const queue = milestones.filter(m => ['pending_approval', 'approved_for_payment', 'processing', 'failed'].includes(m.status))

  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2>Finance payout queue</h2>
          <p className="text-xs text-slate-500">Review TDS/GST breakdowns, approve, and record external payouts.</p>
        </div>
        <a className="btn-ghost text-xs" href="/api/payouts/export.csv">
          <FileSpreadsheet size={14} className="text-solar" /> Export accounting CSV
        </a>
      </div>

      <PolicyEditor reload={reloadPolicies} />
      <ErrorText>{error}</ErrorText>

      {queue.length ? (
        <div className="space-y-3">
          {queue.map(m => (
            <Entry key={m.id} m={m} policies={data?.policies || []} reload={reload} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-500">No payouts awaiting action.</p>
      )}
    </section>
  )
}
