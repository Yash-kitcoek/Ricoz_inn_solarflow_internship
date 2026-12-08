'use client'
import { useState } from 'react'
import { api } from '@/lib/api'
import { ErrorText } from './ui'
export default function ContractorPayoutDetails({ contractor, reload }) {
  const [error, setError] = useState('')
  async function save(e) {
    e.preventDefault()
    const form = e.currentTarget, body = Object.fromEntries([...new FormData(form)].filter(([,v]) => v.trim()))
    if (!Object.keys(body).length) return
    try { setError(''); await api('/contractors/' + contractor._id + '/payout-details', { method:'PATCH', body }); form.reset(); await reload() }
    catch (err) { setError(err.message) }
  }
  return <details><summary>Payout details</summary><form className="space-y-2" onSubmit={save}>
    {Object.entries({ pan:'PAN', gstin:'GSTIN', bankAccount:'Bank account', upi:'UPI ID' }).map(([key,label]) => <label className="block" key={key}>{label}
      {contractor.payoutLast4?.[key] && ' ending ' + contractor.payoutLast4[key]}<input autoComplete="off" type="password" name={key} className="input" /></label>)}
    <button className="btn">Save changed fields</button><ErrorText>{error}</ErrorText></form></details>
}
