'use client'
import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { ErrorText, SectionCard } from './ui'

const path = '/settings/net-metering-limits'

export default function NetMeteringLimits() {
  const { data, error, reload } = useLoad(() => api(path))
  const [failure, setFailure] = useState('')
  const [saved, setSaved] = useState(false)

  async function save(event) {
    event.preventDefault()
    const limits = Object.fromEntries(Array.from(new FormData(event.currentTarget), ([key, val]) => [key, Number(val)]))
    setFailure('')
    setSaved(false)
    try {
      await api(path, { method: 'PUT', body: { limits } })
      await reload()
      setSaved(true)
    } catch (err) {
      setFailure(err.message)
    }
  }

  return (
    <SectionCard title="Net-metering limits" icon={SlidersHorizontal}>
      <p className="mb-4 text-sm text-slate-500">
        An application becomes late after it exceeds the number of days set for its status.
      </p>
      <ErrorText>{failure || error}</ErrorText>
      {data && (
        <form className="grid gap-3 sm:grid-cols-3" onSubmit={save} onChange={() => setSaved(false)}>
          {Object.entries(data.limits)
            .filter(([, days]) => days !== null)
            .map(([status, days]) => (
              <label key={status} className="text-xs font-semibold text-slate-600">
                {status} (days)
                <input className="input mt-1" name={status} type="number" min="0" step="1" required defaultValue={days} />
              </label>
            ))}
          <div className="sm:col-span-3">
            <button className="btn">Save limits</button>
          </div>
        </form>
      )}
      {saved && (
        <p role="status" className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          Limits saved.
        </p>
      )}
    </SectionCard>
  )
}
