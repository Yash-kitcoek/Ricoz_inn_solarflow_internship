'use client'
import { useState } from 'react'
import { Users, CheckCircle2, Clock } from 'lucide-react'
import AccountActions from '@/components/AccountActions'
import NetMeteringLimits from '@/components/NetMeteringLimits'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { ErrorText, PageHeader, Loading, StatCard, DataTable, Badge } from '@/components/ui'

const ROLES = ['admin', 'project_manager', 'engineer', 'contractor', 'finance']

export default function Settings() {
  const { data, error, loading, reload } = useLoad(async () => {
    const [u, c] = await Promise.all([api('/users'), api('/contractors')])
    return { users: u.users, contractors: c.contractors }
  })
  const [err, setErr] = useState(null)

  const save = async (u, patch) => {
    try {
      setErr(null)
      await api(`/users/${u.id}`, { method: 'PATCH', body: patch })
      reload()
    } catch (x) {
      setErr(x.message)
    }
  }

  if (loading) return <Loading />

  const users = data?.users ?? []
  const approvedCount = users.filter(u => u.approved).length
  const pendingCount = users.length - approvedCount

  return (
    <div className="space-y-5">
      <PageHeader
        title="Users & Roles"
        subtitle="Approve new accounts, assign roles, link contractors, and configure net-metering stage thresholds."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total users" value={users.length} icon={Users} tone="blue" />
        <StatCard label="Approved accounts" value={approvedCount} icon={CheckCircle2} tone="green" />
        <StatCard label="Pending approval" value={pendingCount} icon={Clock} tone={pendingCount > 0 ? 'amber' : 'green'} />
      </div>

      <ErrorText>{err || error}</ErrorText>

      <DataTable>
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Approved</th>
              <th>Role</th>
              <th>Contractor company</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div>
                      <div className="font-semibold text-navy">{u.name}</div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </div>
                    {!u.approved && <Badge text="Pending" tone="warn" />}
                  </div>
                  <AccountActions user={u} save={save} />
                </td>
                <td>
                  <input
                    type="checkbox"
                    aria-label="Approved"
                    className="h-4 w-4 rounded border-slate-300 text-solar focus:ring-solar"
                    checked={u.approved}
                    onChange={e => save(u, { approved: e.target.checked })}
                  />
                </td>
                <td>
                  <select className="input min-w-[150px]" value={u.role} onChange={e => save(u, { role: e.target.value })}>
                    {ROLES.map(r => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <select
                    className="input min-w-[170px]"
                    disabled={u.role !== 'contractor'}
                    value={u.contractor || ''}
                    onChange={e => save(u, { contractor: e.target.value || null })}
                  >
                    <option value="">None</option>
                    {data.contractors.map(c => (
                      <option key={c._id} value={c._id}>
                        {c.companyName}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTable>

      <p className="text-xs text-slate-500">
        New sign-ups see nothing until approved here. The server refuses to remove the last approved admin.
      </p>

      <NetMeteringLimits />
    </div>
  )
}
