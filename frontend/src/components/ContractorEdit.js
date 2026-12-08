'use client'
import { useState } from 'react'
import { api } from '@/lib/api'
import { ErrorText } from './ui'
export default function ContractorEdit({company:c,reload}){
  const [error,setError]=useState('')
  return <details><summary>Edit contractor</summary><form onSubmit={async e=>{e.preventDefault();const fields=new FormData(e.currentTarget)
    try{setError('');await api('/contractors/'+c._id,{method:'PATCH',body:{...Object.fromEntries(fields),active:fields.has('active')}});await reload()}catch(x){setError(x.message)}}}>
    {Object.entries({companyName:'Company',contactPerson:'Contact',phone:'Phone',specialization:'Specialization'}).map(([key,label])=><label className="block" key={key}>{label}<input className="input" name={key} required={key==='companyName'} defaultValue={c[key]}/></label>)}
    <label><input type="checkbox" name="active" defaultChecked={c.active!==false}/> Active</label><button className="btn">Save contractor</button><ErrorText>{error}</ErrorText></form></details>
}
