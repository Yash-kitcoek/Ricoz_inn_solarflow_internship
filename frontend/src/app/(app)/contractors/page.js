'use client'
import { useState } from 'react'
import { HardHat, CheckCircle2, Plus } from 'lucide-react'
import ContractorEdit from '@/components/ContractorEdit'
import ContractorPayoutDetails from '@/components/ContractorPayoutDetails'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { useAuth } from '@/lib/auth'
import { ErrorText, PageHeader, Empty, Loading, StatCard, DataTable, Badge } from '@/components/ui'

export default function Contractors() {
  const { user } = useAuth()
  const { data, error, loading, reload } = useLoad(() => api('/contractors'))
  const [err, setErr] = useState(null)
  const canAdd = ['admin', 'project_manager'].includes(user.role)

  async function add(e) {
    e.preventDefault()
    const form = e.currentTarget
    setErr(null)
    try {
      await api('/contractors', { method: 'POST', body: Object.fromEntries(new FormData(form)) })
      form.reset()
      reload()
    } catch (x) {
      setErr(x.message)
    }
  }

  if (loading) return <Loading />

  const contractors = data?.contractors ?? []
  const activeCount = contractors.filter(c => c.active !== false).length

  return (
    <div className="space-y-5">
      <PageHeader
        title="Contractors"
        subtitle="Manage installation partners, specializations, and payout credentials."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard label="Total contractors" value={contractors.length} icon={HardHat} tone="blue" />
        <StatCard label="Active partners" value={activeCount} icon={CheckCircle2} tone="green" />
      </div>

      <ErrorText>{err || error}</ErrorText>

      {canAdd && (
        <form onSubmit={add} className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input name="companyName" className="input" placeholder="Company" required />
          <input name="contactPerson" className="input" placeholder="Contact person" />
          <input name="phone" className="input" placeholder="Phone" />
          <input name="specialization" className="input" placeholder="Specialization" />
          <button className="btn">
            <Plus size={16} /> Add
          </button>
        </form>
      )}

      <DataTable>
        <table>
          <thead>
            <tr>
              <th>Company</th>
              <th>Contact</th>
              <th>Phone</th>
              <th>Specialization</th>
              <th>Status & Actions</th>
            </tr>
          </thead>
          <tbody>
            {contractors.map(c => (
              <tr key={c._id}>
                <td className="font-semibold text-navy">{c.companyName}</td>
                <td>{c.contactPerson || '—'}</td>
                <td>{c.phone || '—'}</td>
                <td>{c.specialization || '—'}</td>
                <td className="space-y-2">
                  <Badge text={c.active ? 'Active' : 'Inactive'} tone={c.active ? 'ok' : 'bad'} />
                  {canAdd && <ContractorEdit company={c} reload={reload} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {contractors.length === 0 && <Empty>No contractors yet.</Empty>}
      </DataTable>

      {['admin', 'finance'].includes(user.role) && contractors.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {contractors.map(c => (
            <section key={c._id} className="card space-y-2">
              <h2>{c.companyName}</h2>
              <ContractorPayoutDetails contractor={c} reload={reload} />
            </section>
          ))}
        </div>
      )}

      <p className="text-xs text-slate-500">
        To give a contractor user access, link their account to a company under Users &amp; Roles.
      </p>
    </div>
  )
}
