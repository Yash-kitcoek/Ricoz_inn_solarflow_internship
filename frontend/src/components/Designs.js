'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Layers, UploadCloud } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { useLoad } from '@/lib/hooks'
import { isStaff } from '@/lib/nav'
import { Empty, ErrorText, Loading, PageHeader, SectionCard } from './ui'
import DesignReview from './DesignReview'
import { acceptedDesigns, uploadDesign } from '@/lib/designUpload'

export default function Designs({ project }) {
  const { user } = useAuth()
  const { data, loading, error, reload } = useLoad(async () => {
    const [designs, projects] = await Promise.all([
      api('/designs' + (project ? '?project=' + project : '')),
      isStaff(user.role) ? api('/projects') : { projects: [] },
    ])
    return { files: designs.files, projects: projects.projects.filter(p => !project || p._id === project) }
  }, [project, user.id])

  const [selected, select] = useState('')
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const current = data?.files.find(f => f._id === selected) || data?.files[0]

  async function create(event) {
    event.preventDefault()
    const form = event.currentTarget
    setBusy(true)
    setFailure('')
    try {
      const result = await uploadDesign('/designs', new FormData(form))
      form.reset()
      await reload()
      select(result.id)
    } catch (err) {
      setFailure(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Loading />

  return (
    <div className="space-y-5">
      <PageHeader
        title="Designs"
        subtitle="Upload CAD drawings, single-line diagrams, and structural layouts with versioned reviews."
      >
        {project && (
          <nav className="flex rounded-xl border border-slate-200 bg-white p-1 text-sm shadow-sm">
            <Link className="rounded-lg px-3.5 py-1.5 font-medium text-slate-600 hover:text-navy" href={'/projects/' + project}>
              Overview
            </Link>
            <span className="rounded-lg bg-navy px-3.5 py-1.5 font-semibold text-white">Designs</span>
          </nav>
        )}
      </PageHeader>

      <ErrorText>{failure || error}</ErrorText>

      {!!data?.projects.length && (
        <SectionCard title="Upload New Design" icon={UploadCloud}>
          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={create}>
            <label className="text-xs font-semibold text-slate-600">
              Project
              <select className="input mt-1" name="project">
                {data.projects.map(p => (
                  <option key={p._id} value={p._id}>
                    {p.code} · {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Design title
              <input className="input mt-1" name="title" required maxLength={150} placeholder="e.g. Rooftop SLD v1" />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Category
              <select className="input mt-1" name="category">
                {['Layout', 'SLD', 'Structural', 'Other'].map(c => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Design file (up to 50 MiB)
              <input
                className="mt-1 block w-full text-xs text-slate-500 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-navy hover:file:bg-slate-200"
                name="file"
                type="file"
                accept={acceptedDesigns}
                required
              />
            </label>
            <div className="sm:col-span-2 lg:col-span-4">
              <button disabled={busy} className="btn">
                <UploadCloud size={16} /> Upload design
              </button>
            </div>
          </form>
        </SectionCard>
      )}

      {data?.files.length ? (
        <div className="space-y-4">
          <div className="card flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers size={18} className="text-solar" />
              <span className="text-sm font-semibold text-navy">Selected Design</span>
            </div>
            <select
              className="input max-w-md"
              aria-label="Design"
              value={current._id}
              onChange={e => select(e.target.value)}
            >
              {data.files.map(f => (
                <option key={f._id} value={f._id}>
                  {f.project?.code} · {f.title}
                </option>
              ))}
            </select>
          </div>
          <DesignReview key={current._id} id={current._id} refreshFiles={reload} />
        </div>
      ) : (
        !error && (
          <div className="card">
            <Empty>No designs available.</Empty>
          </div>
        )
      )}
    </div>
  )
}
