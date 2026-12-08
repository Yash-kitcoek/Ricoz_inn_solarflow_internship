'use client'
import { useState } from 'react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { Badge, ErrorText } from './ui'

const rupees = n => (n / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })
export function Breakdown({ value: b }) {
  return <div className="text-sm"><p>TDS section {b.policy.section} · GST {b.policy.gstMode} ({b.policy.gstPercent}%)</p>
    <p>Gross {rupees(b.grossPaise)} · GST {rupees(b.gstPaise)} · Retention {rupees(b.retentionPaise)} ({b.policy.retentionPercent}%, {b.policy.retentionBase.replace('_',' ')}) · TDS {rupees(b.tdsPaise)} ({b.policy.tdsPercent}%, {b.policy.tdsBase.replace('_',' ')})</p>
    <b>Net payable {rupees(b.netPaise)}</b></div>
}
function PolicyEditor({ reload }) {
  const [error, setError] = useState(''), [saved, setSaved] = useState('')
  async function submit(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.currentTarget))
    for (const n of ['gstPercent','retentionPercent','tdsPercent']) body[n] = Number(body[n])
    try { setError(''); await api('/payouts/policies', { method:'PUT', body }); await reload(); setSaved('Saved rules for ' + body.section) }
    catch (err) { setError(err.message) }
  }
  return <details className="card"><summary>Configure confirmed payout rules</summary><form className="grid gap-2 sm:grid-cols-3" onSubmit={submit} onChange={() => setSaved('')}>
    <label>TDS section<input name="section" className="input" required maxLength={60} /></label>
    <label>GST handling<select className="input" name="gstMode" required defaultValue=""><option value="">Choose</option>{['none','inclusive','exclusive'].map(s => <option key={s}>{s}</option>)}</select></label>
    {['gst','retention','tds'].map(k => <label key={k}>{k.toUpperCase()} %<input className="input" name={k + 'Percent'} type="number" min="0" max="100" step="0.01" required /></label>)}
    {['retention','tds'].map(k => <label key={k}>{k.toUpperCase()} base<select name={k + 'Base'} className="input" required defaultValue=""><option value="">Choose</option><option value="before_gst">Before GST</option><option value="including_gst">Including GST</option></select></label>)}
    <button className="btn">Save confirmed rules</button></form><ErrorText>{error}</ErrorText><p role="status">{saved}</p></details>
}
function Entry({ m, policies, reload }) {
  const [quote, setQuote] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const base = '/milestones/' + m.id, last = m.attempts.at(-1)
  async function run(fn) { setBusy(true); setError(''); try { await fn(); await reload() } catch (e) { setError(e.message) } finally { setBusy(false) } }
  const post = (path, body) => api(base + path, { method:'POST', body })
  return <article className="card space-y-2"><h3>{m.project?.code} · {m.description} <Badge text={m.status} /></h3>
    <p>{m.contractor?.companyName} · Invoice {m.invoice?.number || '—'}</p><ErrorText>{error}</ErrorText>
    {!m.breakdown && <form className="flex items-end gap-2" onChange={() => setQuote(null)} onSubmit={e => {
      e.preventDefault(); const section = new FormData(e.currentTarget).get('section')
      run(async () => setQuote((await api(base + '/quote?' + new URLSearchParams({ section }))).breakdown))
    }}><label>Confirmed TDS section<select className="input" name="section" required defaultValue=""><option value="">Choose</option>{policies.map(p => <option key={p.section}>{p.section}</option>)}</select></label>
      <button className="btn-ghost" disabled={busy}>Review calculation</button></form>}
    {(m.breakdown || quote) && <Breakdown value={m.breakdown || quote} />}
    {!m.breakdown && quote && <button className="btn" disabled={busy} onClick={() => run(() => m.status === 'pending_approval'
      ? post('/transition', { to:'approved_for_payment', policy:quote.policy }) : post('/freeze', { policy:quote.policy }))}>Confirm breakdown and {m.status === 'pending_approval' ? 'approve' : 'freeze'}</button>}
    {m.breakdown && ['approved_for_payment','failed'].includes(m.status) && <button className="btn" disabled={busy} onClick={() => run(() => post('/release', { key: crypto.randomUUID(), retryOf: m.status === 'failed' ? last.key : undefined }))}>{m.status === 'failed' ? 'Retry' : 'Release for manual payment'}</button>}
    {m.status === 'processing' && <form className="flex flex-wrap gap-2" onSubmit={e => {
      e.preventDefault(); const status = e.nativeEvent.submitter.value, detail = new FormData(e.currentTarget).get('detail')
      run(() => post('/pay', { key:last.key, status, [status === 'paid' ? 'reference' : 'reason']:detail }))
    }}><label>External transaction reference or failure reason<input className="input" name="detail" minLength={3} maxLength={100} required /></label>
      <button className="btn" disabled={busy} value="paid">Record paid</button><button className="btn-ghost" disabled={busy} value="failed">Record failure</button></form>}
    {!!m.payoutHistory.length && <details><summary>Payout history</summary>{m.payoutHistory.map((h,i) => <p key={i}>{new Date(h.at).toLocaleString()} · {h.actorName} · {h.status} · {h.detail}</p>)}</details>}
  </article>
}
export default function PayoutQueue({ milestones, reload }) {
  const { data, error, reload: reloadPolicies } = useLoad(() => api('/payouts/policies'))
  const queue = milestones.filter(m => ['pending_approval','approved_for_payment','processing','failed'].includes(m.status))
  return <section className="space-y-2"><div className="flex justify-between"><h2>Finance payout queue</h2><a className="underline" href="/api/payouts/export.csv">Export accounting CSV</a></div>
    <PolicyEditor reload={reloadPolicies} /><ErrorText>{error}</ErrorText>
    {queue.length ? queue.map(m => <Entry key={m.id} m={m} policies={data?.policies || []} reload={reload} />) : <p>No payouts awaiting action.</p>}</section>
}
