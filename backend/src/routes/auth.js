import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { randomBytes } from 'node:crypto'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { env } from '../config/env.js'
import User, { ROLES } from '../models/User.js'
import Contractor from '../models/Contractor.js'
import Project from '../models/Project.js'
import { digest } from '../services/accounts.js'
import { record } from '../models/ActivityLog.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
const r = Router(), limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Try again in a few minutes.' } })
const DUMMY = bcrypt.hashSync('not-a-real-password', 12)   // keeps timing similar when the email is unknown
const cookieOpts = { httpOnly: true, sameSite: env.COOKIE_SAMESITE, secure: env.NODE_ENV === 'production' || env.COOKIE_SAMESITE === 'none', maxAge: env.SESSION_HOURS * 3600 * 1000 }
const email = z.string().trim().toLowerCase().email().max(200)
r.post('/register', limiter, validate(z.object({ name: z.string().trim().min(2).max(100), email, password: z.string().min(8, 'Use at least 8 characters').max(72) })), asyncHandler(async (req, res) => {
  const { name, email: e, password } = req.body
  if (await User.exists({ email: e })) throw new AppError(409, 'That email is already registered')
  await User.create({ name, email: e, passwordHash: await bcrypt.hash(password, 12) })        // role contractor, not approved
  res.status(201).json({ message: 'Account created. An admin must approve it before you can sign in.' })
}))
r.post('/login', limiter, validate(z.object({ email, password: z.string().min(1).max(72) })), asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+passwordHash')
  const ok = await bcrypt.compare(req.body.password, user?.passwordHash ?? DUMMY)
  if (!user || !ok) throw new AppError(401, 'Wrong email or password')
  if (user.active === false) throw new AppError(403, 'Account is inactive')
  if (!user.approved) throw new AppError(403, 'Your account is waiting for admin approval')
  startSession(res, user)
}))
function startSession(res, user) {
  const token = jwt.sign({ sub: String(user._id), ver: user.sessionVersion ?? 0 }, env.JWT_SECRET, { expiresIn: `${env.SESSION_HOURS}h` })
  res.cookie('token', token, cookieOpts).json({ user: user.toSafe() })
}
// One-click demo accounts per staff role. Off unless DEMO_LOGIN=true: anyone who can reach the site gets that role.
const DEMO_ROLES = ['admin', 'project_manager', 'engineer', 'contractor', 'finance']
r.post('/demo', limiter, validate(z.object({ role: z.enum(DEMO_ROLES) }).strict()), asyncHandler(async (req, res) => {
  if (process.env.DEMO_LOGIN !== 'true') throw new AppError(404, 'Demo sign-in is not enabled')
  const { role } = req.body, email = `demo-${role.replace('_', '-')}@solarflow.demo`
  const user = await User.findOneAndUpdate({ email }, { $setOnInsert: {
    name: 'Demo ' + role.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()), email, role, approved: true,
    passwordHash: await bcrypt.hash(randomBytes(32).toString('hex'), 12),   // unknowable: these accounts only open through this route
    contractor: role === 'contractor' ? (await Contractor.findOne().sort({ createdAt: 1, _id: 1 }))?._id ?? null : null
  } }, { upsert: true, new: true })
  if (user.role !== role || !user.approved || user.active === false) throw new AppError(403, 'This demo account was changed by an admin')
  // Managers and engineers only see assigned projects, so the demo ones take every project nobody owns yet.
  const field = { project_manager: 'projectManager', engineer: 'engineer' }[role]
  if (field) await Project.updateMany({ [field]: null }, { [field]: user._id })
  startSession(res, user)
}))
r.post('/logout', (req, res) => res.clearCookie('token', { ...cookieOpts, maxAge: undefined }).json({ ok: true }))
r.get('/me', authenticate, authorize(...ROLES), (req, res) => res.json({ user: req.user.toSafe() }))
r.post('/reset-password', limiter, validate(z.object({ token: z.string().regex(/^[a-f0-9]{64}$/), password: z.string().min(8).max(72) })), asyncHandler(async (req, res) => {
  const user = await User.findOneAndUpdate({ resetHash: digest(req.body.token), resetExpires: { $gt: new Date() }, active: { $ne: false } }, {
    $set: { passwordHash: await bcrypt.hash(req.body.password, 12) }, $inc: { sessionVersion: 1 }, $unset: { resetHash: 1, resetExpires: 1 }
  })
  if (!user) throw new AppError(400, 'Reset link is invalid or expired')
  await record(user, null, 'reset password', user.id)
  res.json({ ok: true })
}))
r.patch('/preferences', authenticate, authorize(...ROLES), validate(z.object({ emailNotifications: z.boolean() }).strict()), asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { emailNotifications: req.body.emailNotifications })
  await record(req.user, null, 'updated email preference', String(req.body.emailNotifications))
  res.json(req.body)
}))
export default r
