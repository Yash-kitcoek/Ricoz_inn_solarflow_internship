import { Router, raw } from 'express'
import { z } from 'zod'
import Milestone from '../models/Milestone.js'
import { csv } from '../services/reporting.js'
import Setting from '../models/Setting.js'
import { record } from '../models/ActivityLog.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { oid } from '../utils/schemas.js'
import { accessibleProjectIds, scopeFilter } from '../services/access.js'
import { policySchema, manualProvider, reconcile } from '../services/payouts.js'
import { AppError, asyncHandler } from '../utils/AppError.js'

const reference = z.string().trim().min(3).max(100), key = z.string().uuid()
export const resultSchema = z.discriminatedUnion('status', [
  z.object({ key, status: z.literal('paid'), reference, paidOn: z.coerce.date().optional() }).strict(),
  z.object({ key, status: z.literal('failed'), reason: z.string().trim().min(1).max(500) }).strict()
])
export const callback = Router()
callback.post('/', raw({ type: 'application/json', limit: '8kb' }), (req, res, next) => {
  try {
    manualProvider.webhook(req.body, req.get('x-payout-timestamp'), req.get('x-payout-signature'))
    try { req.body = JSON.parse(req.body.toString('utf8')) } catch { throw new AppError(400, 'Invalid callback JSON') }
    next()
  } catch (err) { next(err) }
}, validate(z.object({ milestone: oid, result: resultSchema }).strict()), asyncHandler(async (req, res) => {
  const m = await Milestone.findById(req.body.milestone)
  if (!m) throw new AppError(404, 'Milestone not found')
  await reconcile(m, { name: 'Signed manual reconciliation' }, req.body.result)
  res.json({ ok: true })
}))
const r = Router()
r.use(authenticate, authorize('finance', 'admin'))
r.get('/policies', asyncHandler(async (req, res) => {
  const settings = await Setting.find({ key: /^payout:/ }).sort({ key: 1 })
  res.json({ policies: settings.map(s => s.value) })
}))
r.put('/policies', validate(policySchema), asyncHandler(async (req, res) => {
  await Setting.updateOne({ key: 'payout:' + req.body.section }, { $set: { value: req.body } }, { upsert: true })
  await record(req.user, null, 'configured payout rules', JSON.stringify(req.body))
  res.json({ policy: req.body })
}))
r.get('/export.csv', asyncHandler(async (req, res) => {
  const filter = scopeFilter(await accessibleProjectIds(req.user))
  const columns = ['Milestone ID','Project','Contractor','Invoice','Status','TDS section','Gross INR','GST INR','Retention INR','TDS INR','Net INR','Reference','Paid on']
  const cursor = Milestone.find({ ...filter, status: { $in: ['approved_for_payment','processing','failed','paid'] } }).populate('project','code').populate('contractor','companyName').cursor()
  await csv(res, 'payouts.csv', columns, cursor, m => {
    const b = m.breakdown
    return [m.id, m.project?.code, m.contractor?.companyName, m.invoice?.number, m.status, b?.policy.section,
      ...['grossPaise','gstPaise','retentionPaise','tdsPaise','netPaise'].map(k => b ? (b[k] / 100).toFixed(2) : ''),
      m.payment?.reference, m.payment?.paidOn?.toISOString()]
  })
}))
export default r
