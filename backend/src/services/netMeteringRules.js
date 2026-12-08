import { AppError } from '../utils/AppError.js'

export const requiredDocs = ['Electricity bill', 'Single-line diagram', 'Site photos', 'ID proof']

export function checklist(app) {
  const received = new Set(app.documents.map(doc => doc.kind))
  return requiredDocs.map(kind => ({ kind, received: received.has(kind) }))
}

export function transition(app, status, reason, user, now = new Date()) {
  if (status === 'Ready to Submit') {
    const missing = checklist(app).filter(doc => !doc.received)
    if (missing.length) throw new AppError(400, 'Missing required documents: ' + missing.map(doc => doc.kind).join(', '))
  }
  if (status === 'Rejected' && !reason?.trim()) throw new AppError(400, 'A rejection reason is required')
  if (status === app.status) return false
  app.status = status
  app.statusChangedAt = now
  app.rejectionReason = status === 'Rejected' ? reason.trim() : undefined
  if (status === 'Submitted' && !app.submittedOn) app.submittedOn = now
  app.history.push({ status, at: now, by: user._id, rejectionReason: app.rejectionReason })
  return true
}
