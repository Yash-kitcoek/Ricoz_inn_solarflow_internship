'use client'
import { useState } from 'react'
import { api } from '@/lib/api'
import { ErrorText } from './ui'

export default function ContractorPayoutDetails({ contractor, reload }) {
  const [error, setError] = useState('')
  async function save(e) {
    e.preventDefault()
    const form = e.currentTarget
    const body = Object.fromEntries([...new FormData(form)].filter(([, v]) => v.trim()))
    if (!Object.keys(body).length) return
    try {
      setError('')
      await api('/contractors/' + contractor._id + '/payout-details', { method: 'PATCH', body })
      form.reset()
      await reload()
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <details className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs">
      <summary className="cursor-pointer font-semibold text-solar">Payout details</summary>
      <form className="mt-3 space-y-2.5" onSubmit={save}>
        {Object.entries({ pan: 'PAN', gstin: 'GSTIN', bankAccount: 'Bank account', upi: 'UPI ID' }).map(([key, label]) => (
          <label className="block font-medium text-slate-600" key={key}>
            {label}
            {contractor.payoutLast4?.[key] && (
              <span className="ml-1 text-slate-400">ending {contractor.payoutLast4[key]}</span>
            )}
            <input autoComplete="off" type="password" name={key} className="input mt-1" />
          </label>
        ))}
        <button className="btn">Save changed fields</button>
        <ErrorText>{error}</ErrorText>
      </form>
    </details>
  )
}
