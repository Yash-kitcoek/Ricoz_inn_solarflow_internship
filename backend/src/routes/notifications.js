import { Router } from 'express'
import Notification from '../models/Notification.js'
import { record } from '../models/ActivityLog.js'
import { runReminders } from '../services/netMeteringReminders.js'
import { accessibleProjectIds, scopeFilter } from '../services/access.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { idParams } from '../utils/schemas.js'
import { AppError, asyncHandler } from '../utils/AppError.js'

const r = Router()
r.use(authenticate)
r.post('/run-reminders', authorize('admin'), asyncHandler(async (req, res) => {
  res.json({ created: await runReminders(new Date(), req.user) })
}))
r.use(authorize('admin', 'project_manager', 'engineer', 'finance', 'contractor'))
async function inbox(user) {
  if (!['admin', 'project_manager', 'engineer'].includes(user.role)) return { user: user._id, project: { $in: [] } }
  return { user: user._id, ...scopeFilter(await accessibleProjectIds(user)) }
}
r.get('/', asyncHandler(async (req, res) => {
  res.json({ notifications: await Notification.find(await inbox(req.user)).sort({ createdAt: -1 }) })
}))
r.patch('/:id/read', validate(idParams, 'params'), asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id, ...await inbox(req.user) }
  let notification = await Notification.findOneAndUpdate({ ...filter, readAt: null }, { readAt: new Date() }, { new: true })
  if (notification) await record(req.user, notification.project, 'read notification', notification.message)
  else notification = await Notification.findOne(filter)
  if (!notification) throw new AppError(404, 'Notification not found')
  res.json({ notification })
}))
export default r

