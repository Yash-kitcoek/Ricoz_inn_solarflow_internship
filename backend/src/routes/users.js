import { Router } from 'express'
import { z } from 'zod'
import User, { ROLES } from '../models/User.js'
import { record } from '../models/ActivityLog.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { idParams, oid } from '../utils/schemas.js'
import { editUser, resetLink } from '../services/accounts.js'
import { asyncHandler } from '../utils/AppError.js'
const r = Router(); r.use(authenticate, authorize('admin'))
r.get('/', asyncHandler(async (req, res) => res.json({ users: (await User.find().sort({ createdAt: -1 })).map(u => u.toSafe()) })))
r.patch('/:id', validate(idParams, 'params'), validate(z.object({
  role: z.enum(ROLES), approved: z.boolean(), active: z.boolean(), contractor: oid.nullable(),
  name: z.string().trim().min(2).max(100), email: z.string().trim().toLowerCase().email().max(200)
}).partial().strict().refine(p => Object.keys(p).length > 0)), asyncHandler(async (req, res) => {
  const u = await editUser(req.params.id, req.body)
  await record(req.user, null, 'updated user', u.id + ' ' + JSON.stringify(req.body))
  res.json({ user: u.toSafe() })
}))
r.post('/:id/reset-password', validate(idParams, 'params'), asyncHandler(async (req, res) => {
  const path = await resetLink(req.params.id)
  await record(req.user, null, 'issued password reset', req.params.id)
  res.set('Cache-Control','no-store').json({ path })
}))
export default r

