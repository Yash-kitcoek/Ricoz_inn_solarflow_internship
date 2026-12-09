'use client'
import { useState } from 'react'
import { api } from '@/lib/api'
import { ErrorText } from './ui'

export default function AccountActions({ user: u, save }) {
  const [path, setPath] = useState('')
  const [error, setError] = useState('')

  return (
    <details className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-xs">
      <summary className="cursor-pointer font-semibold text-solar">Manage account</summary>
      <div className="mt-2.5 space-y-2.5">
        <form
          className="space-y-2"
          onSubmit={e => {
            e.preventDefault()
            save(u, Object.fromEntries(new FormData(e.currentTarget)))
          }}
        >
          <label className="block font-medium text-slate-600">
            Name
            <input className="input mt-1" name="name" required minLength={2} defaultValue={u.name} />
          </label>
          <label className="block font-medium text-slate-600">
            Email
            <input className="input mt-1" name="email" type="email" required defaultValue={u.email} />
          </label>
          <button className="btn">Save identity</button>
        </form>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost !py-1.5 text-xs" onClick={() => save(u, { active: !u.active })}>
            {u.active ? 'Deactivate' : 'Reactivate'}
          </button>
          {u.active && (
            <button
              className="btn-ghost !py-1.5 text-xs"
              onClick={async () => {
                try {
                  setError('')
                  setPath(location.origin + (await api('/users/' + u.id + '/reset-password', { method: 'POST' })).path)
                } catch (e) {
                  setError(e.message)
                }
              }}
            >
              Issue reset link
            </button>
          )}
        </div>
        {path && (
          <label className="block font-medium text-slate-600">
            Share privately · expires in 30 minutes
            <input className="input mt-1" readOnly value={path} onFocus={e => e.target.select()} />
          </label>
        )}
        <ErrorText>{error}</ErrorText>
      </div>
    </details>
  )
}
