import bcrypt from 'bcryptjs'
import { Router } from 'express'
import Project from '../models/Project.js'
import { z } from 'zod'
import User, { ROLES } from '../models/User.js'
import { record } from '../models/ActivityLog.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { idParams, oid } from '../utils/schemas.js'
import { editUser, resetLink } from '../services/accounts.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
const r = Router(); r.use(authenticate, authorize('admin'))
r.get('/', asyncHandler(async (req, res) => res.json({ users: (await User.find().sort({ createdAt: -1 })).map(u => u.toSafe()) })))
r.get('/customers', asyncHandler(async (req, res) => {
  const customers = await User.find({ role: 'customer' }).sort({ createdAt: -1 })
  const projects = await Project.find({ customerAccount: { $in: customers.map(u => u._id) }, archived: false }).select('customerAccount code name status progress endDate')
  const byCustomer = Map.groupBy(projects, p => String(p.customerAccount))
  res.json({ customers: customers.map(u => ({ ...u.toSafe(), projects: (byCustomer.get(String(u._id)) ?? []).map(p => ({ id: p._id, code: p.code, name: p.name, status: p.status, progress: p.progress, endDate: p.endDate })) })) })
}))
r.post('/customers', validate(z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(8, 'Use at least 8 characters').max(72) }).strict()), asyncHandler(async (req, res) => {
  if (await User.exists({ email: req.body.email })) throw new AppError(409, 'That email is already registered')
  const u = await User.create({ name: req.body.name, email: req.body.email, passwordHash: await bcrypt.hash(req.body.password, 12), role: 'customer', approved: true })
  await record(req.user, null, 'created customer account', u.id)
  res.status(201).json({ customer: u.toSafe() })
}))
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

