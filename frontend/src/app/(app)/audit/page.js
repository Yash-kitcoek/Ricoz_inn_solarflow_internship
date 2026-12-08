'use client'
import { useState } from 'react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { PageHeader, ErrorText, Loading } from '@/components/ui'
export default function Audit() {
  const [filters,setFilters]=useState(''),[page,setPage]=useState(1)
  const options=useLoad(async()=>{const [p,u]=await Promise.all([api('/projects'),api('/users')]);return {projects:p.projects,users:u.users}})
  const {data,error,loading}=useLoad(()=>api('/audit?page='+page+'&'+filters),[page,filters])
  function apply(e){
    e.preventDefault()
    const q=new URLSearchParams()
    for(const [k,v] of new FormData(e.currentTarget)) if(v) q.set(k,k==='to' ? new Date(Date.parse(v)+86400000).toISOString():v)
    setPage(1);setFilters(q.toString())
  }
  return <div className="space-y-3"><PageHeader title="Audit log"><a className="underline" href={'/api/audit/export.csv?'+filters}>Export filtered CSV</a></PageHeader>
    <form className="card flex flex-wrap gap-2" onSubmit={apply}><label>Project<select className="input" name="project"><option value="">All</option>{options.data?.projects.map(p=><option key={p._id} value={p._id}>{p.code} · {p.name}</option>)}</select></label>
    <label>User<select className="input" name="user"><option value="">All</option>{options.data?.users.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
    <label>Exact action<input className="input" name="action"/></label><label>From (UTC)<input className="input" name="from" type="date"/></label><label>Through (UTC)<input className="input" name="to" type="date"/></label><button className="btn">Apply filters</button></form>
    <ErrorText>{error || options.error}</ErrorText>{loading ? <Loading/> : <div className="card overflow-auto"><table><thead><tr>{['Time','Project','Actor','Action','Detail'].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>{data?.entries.map(e=><tr key={e._id}><td>{new Date(e.at).toLocaleString()}</td><td>{e.project?.code || 'Global'}</td><td>{e.actorName}</td><td>{e.action}</td><td>{e.detail}</td></tr>)}</tbody></table></div>}
    <div className="flex gap-3"><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><span>Page {page} · {data?.total ?? 0} events</span><button disabled={!data || page*data.limit>=data.total} onClick={()=>setPage(page+1)}>Next</button></div></div>
}
