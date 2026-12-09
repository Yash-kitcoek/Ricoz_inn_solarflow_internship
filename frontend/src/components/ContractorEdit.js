'use client'
import { useState } from 'react'
import { api } from '@/lib/api'
import { ErrorText } from './ui'

export default function ContractorEdit({ company: c, reload }) {
  const [error, setError] = useState('')
  return (
    <details className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-xs">
      <summary className="cursor-pointer font-semibold text-solar">Edit contractor</summary>
      <form
        className="mt-2.5 space-y-2"
        onSubmit={async e => {
          e.preventDefault()
          const fields = new FormData(e.currentTarget)
          try {
            setError('')
            await api('/contractors/' + c._id, {
              method: 'PATCH',
              body: { ...Object.fromEntries(fields), active: fields.has('active') },
            })
            await reload()
          } catch (x) {
            setError(x.message)
          }
        }}
      >
        {Object.entries({
          companyName: 'Company',
          contactPerson: 'Contact',
          phone: 'Phone',
          specialization: 'Specialization',
        }).map(([key, label]) => (
          <label className="block font-medium text-slate-600" key={key}>
            {label}
            <input className="input mt-1" name={key} required={key === 'companyName'} defaultValue={c[key]} />
          </label>
        ))}
        <label className="flex items-center gap-2 font-medium text-slate-700">
          <input type="checkbox" name="active" defaultChecked={c.active !== false} /> Active
        </label>
        <button className="btn">Save contractor</button>
        <ErrorText>{error}</ErrorText>
      </form>
    </details>
  )
}
