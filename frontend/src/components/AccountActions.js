'use client'
import { useState } from 'react'
import { api } from '@/lib/api'
import { ErrorText } from './ui'
export default function AccountActions({user:u,save}) {
  const [path,setPath]=useState(''),[error,setError]=useState('')
  return <details><summary>Manage account</summary><form className="space-y-2" onSubmit={e=>{e.preventDefault();save(u,Object.fromEntries(new FormData(e.currentTarget)))}}>
    <label>Name<input className="input" name="name" required minLength={2} defaultValue={u.name}/></label><label>Email<input className="input" name="email" type="email" required defaultValue={u.email}/></label><button>Save identity</button></form>
    <button className="btn-ghost" onClick={()=>save(u,{active:!u.active})}>{u.active?'Deactivate':'Reactivate'}</button>
    {u.active && <button className="btn-ghost" onClick={async()=>{try{setError('');setPath(location.origin+(await api('/users/'+u.id+'/reset-password',{method:'POST'})).path)}catch(e){setError(e.message)}}}>Issue reset link</button>}
    {path && <label>Share privately · expires in 30 minutes<input className="input" readOnly value={path} onFocus={e=>e.target.select()}/></label>}<ErrorText>{error}</ErrorText></details>
}
