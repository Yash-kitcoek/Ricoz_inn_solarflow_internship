'use client'
import { useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { useLoad } from '@/lib/hooks'
import { isStaff } from '@/lib/nav'
import { Empty, ErrorText, Loading, PageHeader } from './ui'
import DesignReview from './DesignReview'

import { acceptedDesigns, uploadDesign } from '@/lib/designUpload'
export default function Designs({ project }) {
  const { user } = useAuth()
  const { data, loading, error, reload } = useLoad(async () => {
    const [designs, projects] = await Promise.all([
      api('/designs' + (project ? '?project=' + project : '')),
      isStaff(user.role) ? api('/projects') : { projects: [] }
    ])
    return { files: designs.files, projects: projects.projects.filter(p => !project || p._id === project) }
  }, [project, user.id])
  const [selected, select] = useState(''), [failure, setFailure] = useState(''), [busy, setBusy] = useState(false)
  const current = data?.files.find(f => f._id === selected) || data?.files[0]
  async function create(event) {
    event.preventDefault()
    const form = event.currentTarget
    setBusy(true); setFailure('')
    try { const result = await uploadDesign('/designs', new FormData(form)); form.reset(); await reload(); select(result.id) }
    catch (err) { setFailure(err.message) } finally { setBusy(false) }
  }
  if (loading) return <Loading />
  return <div className="space-y-4"><PageHeader title="Designs" />
    {project && <nav className="flex gap-4"><Link className="underline" href={'/projects/' + project}>Overview</Link><b>Designs</b></nav>}
    <ErrorText>{failure || error}</ErrorText>
    {!!data?.projects.length && <form className="card grid gap-3 sm:grid-cols-2" onSubmit={create}>
      <label>Project<select className="input" name="project">{data.projects.map(p => <option key={p._id} value={p._id}>{p.code} · {p.name}</option>)}</select></label>
      <label>Design title<input className="input" name="title" required maxLength={150} /></label>
      <label>Category<select className="input" name="category">{['Layout','SLD','Structural','Other'].map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Design file (up to 50 MiB)<input className="block" name="file" type="file" accept={acceptedDesigns} required /></label>
      <button disabled={busy} className="btn">Upload design</button></form>}
    {data?.files.length ? <><label className="block">Design<select className="input" value={current._id} onChange={e => select(e.target.value)}>
      {data.files.map(f => <option key={f._id} value={f._id}>{f.project?.code} · {f.title}</option>)}</select></label>
      <DesignReview key={current._id} id={current._id} refreshFiles={reload} /></> : !error && <Empty>No designs available.</Empty>}
  </div>
}
