'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, Mail } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { ErrorText, Spinner } from './ui'

export default function NotificationBell() {
  const { data, error, loading, reload } = useLoad(() => api('/notifications'))
  const [open, setOpen] = useState(false)
  const [failure, setFailure] = useState('')
  const { user } = useAuth()
  const [email, setEmail] = useState(user.emailNotifications !== false)
  const [saving, setSaving] = useState(false)

  async function changeEmail(enabled) {
    setEmail(enabled)
    setSaving(true)
    setFailure('')
    try {
      await api('/auth/preferences', { method: 'PATCH', body: { emailNotifications: enabled } })
    } catch (err) {
      setEmail(!enabled)
      setFailure(err.message)
    } finally {
      setSaving(false)
    }
  }

  const router = useRouter()
  useEffect(() => {
    const timer = setInterval(reload, 60000)
    return () => clearInterval(timer)
  }, [reload])

  const rows = data?.notifications || []
  const unread = data?.unreadCount ?? rows.filter(n => !n.readAt).length

  async function visit(n) {
    try {
      if (!n.readAt) await api('/notifications/' + n._id + '/read', { method: 'PATCH' })
      await reload()
      setOpen(false)
      setFailure('')
      // Task and customer notifications carry no link; send them to the page that owns the record.
      const to = n.link || (n.task ? '/tasks' : user.role === 'customer' ? '/customer' : n.project?._id ? '/projects/' + n.project._id : null)
      if (to) router.push(to)
    } catch (err) {
      setFailure(err.message)
    }
  }

  return (
    <div className="relative">
      <button
        aria-label={`Notifications, ${unread} unread`}
        aria-expanded={open}
        className="btn-ghost relative !rounded-xl !px-2.5 !py-2"
        onClick={() => {
          if (!open) reload()
          setOpen(!open)
        }}
      >
        <Bell size={18} className="text-slate-600" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-sm">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <section className="card absolute right-0 z-40 mt-2 w-[min(90vw,22rem)] !p-4 shadow-xl">
            <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h2 className="text-sm font-semibold text-navy">Notifications</h2>
              {unread > 0 && <span className="badge bg-rose-50 text-rose-700">{unread} unread</span>}
            </div>
            <label className="mb-2 flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={email}
                disabled={saving}
                onChange={e => changeEmail(e.target.checked)}
                className="rounded border-slate-300 text-solar focus:ring-solar"
              />
              <Mail size={13} className="text-slate-400" />
              <span>Email reminders</span>
            </label>
            <ErrorText>{failure || error}</ErrorText>
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {loading && !rows.length ? (
                <p role="status" className="flex items-center justify-center gap-2 py-4 text-xs text-slate-500"><Spinner size={14} className="text-solar" /> Loading…</p>
              ) : !rows.length && !error ? (
                <p className="py-4 text-center text-xs text-slate-500">No reminders yet.</p>
              ) : (
                rows.map(n => (
                  <button
                    key={n._id}
                    onClick={() => visit(n)}
                    className={`block w-full rounded-xl border p-2.5 text-left text-xs transition hover:border-solar/40 ${
                      n.readAt ? 'border-slate-100 bg-slate-50/60 text-slate-600' : 'border-sky-200 bg-sky-50/70 font-medium text-navy'
                    }`}
                  >
                    {n.title && <span className="block font-semibold">{n.title}</span>}
                    {n.message}
                  </button>
                ))
              )}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
