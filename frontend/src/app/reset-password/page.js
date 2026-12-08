'use client'
import { useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { ErrorText } from '@/components/ui'
export default function ResetPassword() {
  const [error,setError]=useState(''), [done,setDone]=useState(false)
  async function submit(e) {
    e.preventDefault()
    try {
      await api('/auth/reset-password',{method:'POST',body:{token:location.hash.slice(1),password:new FormData(e.currentTarget).get('password')}})
      history.replaceState(null,'',location.pathname); setDone(true)
    } catch(x){setError(x.message)}
  }
  return <main className="card mx-auto mt-12 max-w-sm"><h1>Reset password</h1>{done ? <Link className="underline" href="/login">Password updated. Sign in</Link> :
    <form className="space-y-3" onSubmit={submit}><label>New password<input autoComplete="new-password" className="input" type="password" name="password" required minLength={8} maxLength={72}/></label>
    <ErrorText>{error}</ErrorText><button className="btn">Save password</button></form>}</main>
}
