import Link from 'next/link'
import { AlertCircle, Search } from 'lucide-react'

const TONE = {
  ok: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80',
  warn: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80',
  bad: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80',
  info: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/80',
  neutral: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200/80',
}

export function statusTone(s) {
  const k = String(s).toLowerCase()
  if (['completed', 'approved', 'connected to grid', 'paid', 'approved_for_payment', 'resolved'].includes(k)) return 'ok'
  if (['on hold', 'blocked', 'rejected', 'disputed', 'failed'].includes(k)) return 'bad'
  if (['draft', 'planning', 'permitting', 'submitted', 'under review', 'not started', 'pending_verification', 'pending_approval', 'awaiting_evidence', 'open', 'documents required', 'ready to submit'].includes(k)) return 'warn'
  return 'info'
}

export const Badge = ({ text, tone }) => (
  <span className={`badge capitalize ${TONE[tone || statusTone(text)]}`}>
    {String(text).replace(/_/g, ' ')}
  </span>
)

export function Progress({ value }) {
  const v = Math.min(100, Math.max(0, value || 0))
  const c = v < 40 ? '#FFB900' : v >= 85 ? '#1E9E5A' : '#2878D0'
  return (
    <div className="flex items-center gap-2.5">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200/60">
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${v}%`, background: c }} />
      </div>
      <span className="w-9 text-right text-xs font-semibold tabular-nums text-slate-600">{v}%</span>
    </div>
  )
}

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-navy">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
    {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
  </div>
)

export const ErrorText = ({ children }) =>
  children ? (
    <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
      <AlertCircle size={17} className="mt-0.5 shrink-0 text-rose-500" />
      <span>{children}</span>
    </div>
  ) : null

export const Empty = ({ children }) => (
  <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
    <p className="text-sm font-medium text-slate-500">{children}</p>
  </div>
)

export const EmptyState = Empty

// Small inline spinner for buttons and compact areas; inherits the text colour.
export const Spinner = ({ size = 16, className = '' }) => (
  <span
    aria-hidden="true"
    style={{ width: size, height: size }}
    className={`inline-block shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:[animation-duration:2.5s] ${className}`}
  />
)

export const Loading = ({ label = 'Loading…', className = 'py-16' }) => (
  <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-3 text-sm font-medium text-slate-500 ${className}`}>
    <span className="relative flex h-12 w-12 items-center justify-center">
      <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-slate-200 border-t-solar motion-reduce:[animation-duration:2.5s]" />
      <SunLogo size={22} />
    </span>
    <span>{label}</span>
  </div>
)

export const LoadingState = Loading

export const SunLogo = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="6" fill="#FFB900" />
    {Array.from({ length: 8 }, (_, i) => (
      <line
        key={i}
        x1="16"
        y1="3"
        x2="16"
        y2="7"
        stroke="#FFB900"
        strokeWidth="2.4"
        strokeLinecap="round"
        transform={`rotate(${i * 45} 16 16)`}
      />
    ))}
  </svg>
)

const STAT_TONES = {
  blue: { icon: 'bg-sky-50 text-solar ring-sky-100', stroke: '#2878D0', fill: '#E0F2FE' },
  green: { icon: 'bg-emerald-50 text-ok ring-emerald-100', stroke: '#1E9E5A', fill: '#D1FAE5' },
  amber: { icon: 'bg-amber-50 text-amber-600 ring-amber-100', stroke: '#F59E0B', fill: '#FEF3C7' },
  red: { icon: 'bg-rose-50 text-bad ring-rose-100', stroke: '#E04F5F', fill: '#FFE4E6' },
  violet: { icon: 'bg-indigo-50 text-indigo-600 ring-indigo-100', stroke: '#6366F1', fill: '#E0E7FF' },
}

export function StatCard({ label, value, icon: Icon, tone = 'blue', hint, href }) {
  const t = STAT_TONES[tone] || STAT_TONES.blue
  const content = (
    <div className="card group relative overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-solar/40 hover:shadow-card-hover">
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5">
          {Icon && (
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${t.icon}`}>
              <Icon size={20} />
            </span>
          )}
          <div>
            <p className="text-2xl font-bold leading-tight tracking-tight text-navy">{value}</p>
            <p className="mt-0.5 text-xs font-medium text-slate-500">{label}</p>
          </div>
        </div>
      </div>
      {hint && <p className="relative z-10 mt-3 text-[11px] font-medium text-slate-500">{hint}</p>}
      <svg
        viewBox="0 0 120 40"
        className="pointer-events-none absolute bottom-0 right-0 h-11 w-28 opacity-45 transition-opacity group-hover:opacity-75"
        aria-hidden="true"
      >
        <path d="M0,34 L22,26 L44,30 L68,16 L92,20 L120,6 L120,40 L0,40 Z" fill={t.fill} />
        <path d="M0,34 L22,26 L44,30 L68,16 L92,20 L120,6" fill="none" stroke={t.stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
  return href ? <Link href={href} className="block">{content}</Link> : content
}

export function SectionCard({ title, icon: Icon, action, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {Icon && (
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-solar">
                <Icon size={15} />
              </span>
            )}
            <h2>{title}</h2>
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function DataTable({ children, className = '' }) {
  return (
    <div className={`card overflow-hidden p-0 ${className}`}>
      <div className="overflow-x-auto">{children}</div>
    </div>
  )
}

export function SearchBar({ value, onChange, placeholder = 'Search…', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        className="input pl-9"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
    </div>
  )
}
