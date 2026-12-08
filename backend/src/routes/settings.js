import { Router } from 'express'
import { z } from 'zod'
import Setting from '../models/Setting.js'
import { record } from '../models/ActivityLog.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { defaultLimits, limitsKey, readLimits } from '../services/stuck.js'
import { asyncHandler } from '../utils/AppError.js'

const r = Router()
r.use(authenticate, authorize('admin'))
const limits = z.object(Object.fromEntries(Object.entries(defaultLimits).map(([status, days]) =>
  [status, days === null ? z.null().optional() : z.number().int().nonnegative().safe().optional()]
))).strict().refine(value => Object.keys(value).length > 0, 'Provide at least one status limit')

r.get('/net-metering-limits', asyncHandler(async (req, res) => res.json({ limits: await readLimits() })))
r.put('/net-metering-limits', validate(z.object({ limits }).strict()), asyncHandler(async (req, res) => {
  const updates = Object.fromEntries(Object.entries(req.body.limits).map(([status, days]) => ['value.' + status, days]))
  await Setting.updateOne({ key: limitsKey }, { $set: updates }, { upsert: true })
  await record(req.user, null, 'updated net-metering limits', JSON.stringify(req.body.limits))
  res.json({ limits: await readLimits() })
}))
export default r
