'use client'
import { useState } from 'react'
import { RefreshCw, UserPlus, MessageSquare, Users } from 'lucide-react'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { usePolling } from '@/lib/usePolling'
import { useAuth } from '@/lib/auth'
import { Badge, Empty, ErrorText, Loading, PageHeader, DataTable, SearchBar, SectionCard } from '@/components/ui'
import { day } from '@/lib/format'

const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed']

export default function Customers() {
  const { user } = useAuth()
  const { data, error, loading, reload } = useLoad(async () => {
    const requestResult = await api('/support-requests')
    if (user.role !== 'admin') return { customers: [], requests: requestResult.requests }
    const customerResult = await api('/users/customers')
    return { customers: customerResult.customers, requests: requestResult.requests }
  }, [user?.role])
  const [formError, setFormError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [requestQuery, setRequestQuery] = useState('')
  usePolling(reload)

  async function createCustomer(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    setFormError(null)
    setSuccess(null)
    setSaving(true)
    try {
      const form = Object.fromEntries(new FormData(formElement))
      await api('/users/customers', { method: 'POST', body: form })
      formElement.reset()
      setSuccess('Customer account created.')
      await reload()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function updateCustomer(event, customer) {
    event.preventDefault()
    setFormError(null)
    setSuccess(null)
    setSaving(true)
    try {
      const form = Object.fromEntries(new FormData(event.currentTarget))
      if (!form.password) delete form.password
      await api(`/users/${customer.id}`, { method: 'PATCH', body: form })
      setSuccess('Customer account updated.')
      await reload()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function updateRequest(event, request) {
    event.preventDefault()
    setFormError(null)
    setSuccess(null)
    setSaving(true)
    try {
      const form = Object.fromEntries(new FormData(event.currentTarget))
      await api(`/support-requests/${request._id}`, { method: 'PATCH', body: form })
      setSuccess('Support request updated.')
      await reload()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading && !data) return <Loading />
  if (!data)
    return (
      <div className="space-y-3">
        <ErrorText>{error}</ErrorText>
        <button className="btn" onClick={reload}>
          Retry
        </button>
      </div>
    )

  const customers = data.customers.filter(customer => `${customer.name} ${customer.email}`.toLowerCase().includes(query.toLowerCase()))
  const filteredRequests = data.requests.filter(request =>
    `${request.subject} ${request.message} ${request.customer?.name} ${request.customer?.email} ${request.project?.name} ${request.status}`
      .toLowerCase()
      .includes(requestQuery.toLowerCase())
  )

  return (
    <div className="space-y-5">
      <PageHeader title="Customers & Requests" subtitle="Manage customer portal accounts and respond to support requests.">
        <button className="btn-ghost" onClick={reload}>
          <RefreshCw size={15} /> Refresh
        </button>
      </PageHeader>

      <ErrorText>{formError || error}</ErrorText>
      {success && (
        <p role="status" className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-700">
          {success}
        </p>
      )}

      {user.role === 'admin' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_2fr]">
          <SectionCard title="Create customer account" icon={UserPlus}>
            <p className="mb-3 text-xs text-slate-500">The customer can sign in with this email and password.</p>
            <form className="space-y-3" onSubmit={createCustomer}>
              <label className="block text-xs font-semibold text-slate-600">
                Name
                <input className="input mt-1 w-full" name="name" minLength={2} maxLength={100} required />
              </label>
              <label className="block text-xs font-semibold text-slate-600">
                Email
                <input className="input mt-1 w-full" name="email" type="email" maxLength={200} required />
              </label>
              <label className="block text-xs font-semibold text-slate-600">
                Temporary password
                <input className="input mt-1 w-full" name="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" required />
              </label>
              <button className="btn w-full" disabled={saving}>
                {saving ? 'Saving…' : 'Create customer'}
              </button>
            </form>
          </SectionCard>

          <DataTable>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-solar" />
                <h2>Customer accounts</h2>
              </div>
              <SearchBar value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name or email" className="w-56" />
            </div>
            {customers.length ? (
              <table>
                <thead>
                  <tr>
                    <th>Customer account</th>
                    <th>Linked projects</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map(customer => (
                    <tr key={customer.id}>
                      <td>
                        <form className="min-w-56 space-y-2" onSubmit={event => updateCustomer(event, customer)}>
                          <input className="input" name="name" aria-label={`Name for ${customer.email}`} defaultValue={customer.name} minLength={2} maxLength={100} required />
                          <input className="input" name="email" aria-label={`Email for ${customer.name}`} type="email" defaultValue={customer.email} maxLength={200} required />
                          <input className="input" name="password" aria-label={`Reset password for ${customer.name}`} type="password" minLength={8} maxLength={72} placeholder="New password (optional)" autoComplete="new-password" />
                          <button className="btn-ghost !px-3 !py-1.5 text-xs" disabled={saving}>
                            Save customer
                          </button>
                        </form>
                      </td>
                      <td>
                        {customer.projects?.length ? (
                          customer.projects.map(project => (
                            <p className="mb-1 text-sm font-medium text-navy" key={project.id}>
                              {project.code} · {project.name} · <span className="text-solar">{project.progress}%</span>
                            </p>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">Not assigned</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <Empty>No customer accounts match.</Empty>
            )}
          </DataTable>
        </div>
      )}

      <SectionCard
        title="Support requests"
        icon={MessageSquare}
        action={
          <div className="flex items-center gap-2.5">
            <SearchBar value={requestQuery} onChange={event => setRequestQuery(event.target.value)} placeholder="Search requests" className="w-56" />
            <span className="badge bg-slate-100 text-slate-600">{data.requests.length} total</span>
          </div>
        }
      >
        {filteredRequests.length ? (
          <div className="space-y-4">
            {filteredRequests.map(request => (
              <article className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4" key={`${request._id}:${request.updatedAt}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3>{request.subject}</h3>
                    <p className="text-xs font-medium text-slate-600">
                      {request.customer?.name} · {request.customer?.email}
                    </p>
                    <p className="text-xs text-slate-400">
                      {request.project?.code} · {request.project?.name} · {day(request.createdAt)}
                    </p>
                  </div>
                  <Badge text={request.status} />
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{request.message}</p>
                <form className="mt-3 grid gap-2 md:grid-cols-[12rem_1fr_auto]" onSubmit={event => updateRequest(event, request)}>
                  <label className="sr-only" htmlFor={`status-${request._id}`}>
                    Request status
                  </label>
                  <select className="input" id={`status-${request._id}`} name="status" defaultValue={request.status}>
                    {STATUSES.map(status => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                  <textarea className="input" name="response" rows={2} maxLength={2000} defaultValue={request.response} placeholder="Customer-visible response" aria-label="Customer-visible response" />
                  <button className="btn" disabled={saving}>
                    {saving ? 'Saving…' : 'Update request'}
                  </button>
                </form>
              </article>
            ))}
          </div>
        ) : (
          <Empty>No customer support requests.</Empty>
        )}
      </SectionCard>

      {loading && (
        <p role="status" className="text-xs text-slate-400">
          Checking for new requests…
        </p>
      )}
    </div>
  )
}
