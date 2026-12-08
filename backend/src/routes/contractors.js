import { Router } from 'express'
import { z } from 'zod'
import Contractor from '../models/Contractor.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { idParams } from '../utils/schemas.js'
import { record } from '../models/ActivityLog.js'
import { encryptDetail } from '../services/payouts.js'
const r = Router(); r.use(authenticate)
r.get('/', authorize('admin', 'project_manager', 'engineer', 'finance'), asyncHandler(async (req, res) => {
  const query = Contractor.find().sort({ companyName: 1 })
  if (['admin', 'finance'].includes(req.user.role)) query.select('+payoutLast4')
  res.json({ contractors: await query })
}))
const details = z.object({
  pan: z.string().trim().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/).nullable().optional(),
  gstin: z.string().trim().toUpperCase().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/).nullable().optional(),
  bankAccount: z.string().trim().regex(/^[0-9]{6,34}$/).nullable().optional(),
  upi: z.string().trim().min(5).max(100).regex(/^[\w.-]+@[\w.-]+$/).nullable().optional()
}).strict().refine(v => Object.keys(v).length && !(v.bankAccount && v.upi), 'Choose a bank account or UPI ID')
r.patch('/:id/payout-details', authorize('admin', 'finance'), validate(idParams, 'params'), validate(details), asyncHandler(async (req, res) => {
  const updates = { ...req.body }
  if (updates.bankAccount) updates.upi = null
  if (updates.upi) updates.bankAccount = null
  const set = {}, unset = {}
  for (const [field, value] of Object.entries(updates)) {
    if (value === null) {
      unset['payoutSecrets.' + field] = 1
      unset['payoutLast4.' + field] = 1
    } else {
      set['payoutSecrets.' + field] = encryptDetail(value)
      set['payoutLast4.' + field] = value.slice(-4)
    }
  }
  const c = await Contractor.findByIdAndUpdate(req.params.id, { $set: set, $unset: unset }, { new: true }).select('+payoutLast4')
  if (!c) throw new AppError(404, 'Contractor not found')
  await record(req.user, null, 'updated contractor payout details', c.companyName + ' · ' + Object.keys(req.body).join(', '))
  res.json({ payoutLast4: c.payoutLast4 || {} })
}))
const fields = z.object({ companyName: z.string().trim().min(2).max(150), contactPerson: z.string().trim().max(100).optional(), phone: z.string().trim().max(30).optional(), specialization: z.string().trim().max(100).optional() })
r.post('/', authorize('admin', 'project_manager'), validate(fields), asyncHandler(async (req, res) => {
  const contractor = await Contractor.create(req.body)
  await record(req.user, null, 'created contractor', contractor.companyName)
  res.status(201).json({ contractor })
}))
r.patch('/:id', authorize('admin', 'project_manager'), validate(idParams,'params'), validate(fields.extend({ active: z.boolean() }).partial().strict()), asyncHandler(async (req,res) => {
  const contractor = await Contractor.findByIdAndUpdate(req.params.id, req.body, { new: true })
  if (!contractor) throw new AppError(404, 'Contractor not found')
  await record(req.user, null, 'updated contractor', contractor.id + ' ' + JSON.stringify(req.body))
  res.json({ contractor })
}))
export default r
