'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bell } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { api } from '@/lib/api'
import { useLoad } from '@/lib/hooks'
import { ErrorText } from './ui'

export default function NotificationBell() {
  const { data, error, loading, reload } = useLoad(() => api('/notifications'))
  const [open, setOpen] = useState(false), [failure, setFailure] = useState('')
  const {user} = useAuth()
  const [email,setEmail]=useState(user.emailNotifications !== false), [saving,setSaving]=useState(false)
  async function changeEmail(enabled) {
    setEmail(enabled); setSaving(true); setFailure('')
    try { await api('/auth/preferences',{method:'PATCH',body:{emailNotifications:enabled}}) }
    catch (err) { setEmail(!enabled); setFailure(err.message) }
    finally { setSaving(false) }
  }
  const router = useRouter()
  useEffect(() => {
    const timer = setInterval(reload, 60000)
    return () => clearInterval(timer)
  }, [reload])
  const rows = data?.notifications || [], unread = rows.filter(n => !n.readAt).length
  async function visit(n) {
    try {
      if (!n.readAt) await api('/notifications/' + n._id + '/read', { method: 'PATCH' })
      await reload(); setOpen(false); setFailure(''); router.push(n.link)
    } catch (err) { setFailure(err.message) }
  }
  return <div className="relative"><button aria-label={`Notifications, ${unread} unread`} aria-expanded={open}
    className="btn-ghost flex items-center gap-1" onClick={() => { if (!open) reload(); setOpen(!open) }}><Bell size={17} />{unread > 0 && unread}</button>
    {open && <section className="card absolute right-0 z-40 mt-2 max-h-80 w-64 overflow-y-auto"><h2>Notifications</h2><label className="block py-2 text-sm"><input type="checkbox" checked={email} disabled={saving} onChange={e=>changeEmail(e.target.checked)}/> Email reminders</label>
      <ErrorText>{failure || error}</ErrorText>{loading ? 'Loading…' : !rows.length && !error && 'No reminders yet.'}
      {rows.map(n => <button key={n._id} onClick={() => visit(n)} className={`block w-full border-t py-2 text-left text-sm ${n.readAt ? '' : 'font-semibold'}`}>{n.message}</button>)}</section>}</div>
}
