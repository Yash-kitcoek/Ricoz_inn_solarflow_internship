'use client'
import { useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { ErrorText, SunLogo } from '@/components/ui'

export default function ResetPassword() {
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function submit(e) {
    e.preventDefault()
    try {
      await api('/auth/reset-password', {
        method: 'POST',
        body: { token: location.hash.slice(1), password: new FormData(e.currentTarget).get('password') },
      })
      history.replaceState(null, '', location.pathname)
      setDone(true)
    } catch (x) {
      setError(x.message)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F3F7FC] p-4">
      <div className="card w-full max-w-sm space-y-4">
        <div className="flex items-center gap-2">
          <SunLogo size={26} />
          <span className="text-lg font-bold text-navy">
            SolarFlow <span className="text-amber">OS</span>
          </span>
        </div>
        <h1>Reset password</h1>
        {done ? (
          <Link className="btn w-full" href="/login">
            Password updated. Sign in
          </Link>
        ) : (
          <form className="space-y-3" onSubmit={submit}>
            <label className="block text-xs font-semibold text-slate-600">
              New password
              <input
                autoComplete="new-password"
                className="input mt-1"
                type="password"
                name="password"
                required
                minLength={8}
                maxLength={72}
              />
            </label>
            <ErrorText>{error}</ErrorText>
            <button className="btn w-full">Save password</button>
          </form>
        )}
      </div>
    </main>
  )
}
