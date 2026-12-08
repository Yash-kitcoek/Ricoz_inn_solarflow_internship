'use client'
import { useState } from 'react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { ErrorText } from './ui'

const path = '/settings/net-metering-limits'
export default function NetMeteringLimits() {
  const { data, error, reload } = useLoad(() => api(path))
  const [failure, setFailure] = useState(''), [saved, setSaved] = useState(false)
  async function save(event) {
    event.preventDefault()
    const limits = Object.fromEntries(Array.from(new FormData(event.currentTarget), ([key, val]) => [key, Number(val)]))
    setFailure(''); setSaved(false)
    try { await api(path, { method: 'PUT', body: { limits } }); await reload(); setSaved(true) }
    catch (err) { setFailure(err.message) }
  }
  return <section className="card"><h2>Net-metering limits</h2><p className="mb-2 text-sm">An application becomes late after it exceeds the number of days set for its status.</p>
    <ErrorText>{failure || error}</ErrorText>
    {data && <form className="grid gap-2 sm:grid-cols-3" onSubmit={save} onChange={() => setSaved(false)}>
      {Object.entries(data.limits).filter(([, days]) => days !== null).map(([status, days]) =>
        <label key={status}>{status} (days)<input className="input" name={status} type="number" min="0" step="1" required defaultValue={days} /></label>)}
      <button className="btn">Save limits</button></form>}
    {saved && <p role="status">Limits saved.</p>}</section>
}
