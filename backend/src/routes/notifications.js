import { Router } from 'express'
import { z } from 'zod'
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
// Project notifications stay visible only while the user can still see the project; task notifications carry no project.
async function inbox(user) {
  const ids = await accessibleProjectIds(user)
  if (user.role === 'customer') return { user: user._id, type: { $in: ['project_update', 'support_request'] }, project: { $in: ids } }
  return { user: user._id, $or: [{ project: null }, scopeFilter(ids)] }
}
r.get('/', validate(z.object({ limit: z.coerce.number().int().min(1).max(100).default(30) }), 'query'), asyncHandler(async (req, res) => {
  const filter = await inbox(req.user)
  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(req.query.limit).populate('task', 'title status dueDate').populate('project', 'code name'),
    Notification.countDocuments({ ...filter, readAt: null })
  ])
  res.json({ notifications, unreadCount })
}))
r.patch('/:id/read', validate(idParams, 'params'), asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id, ...await inbox(req.user) }
  let notification = await Notification.findOneAndUpdate({ ...filter, readAt: null }, { readAt: new Date() }, { new: true })
  if (notification?.project) await record(req.user, notification.project, 'read notification', notification.message)
  else if (!notification) notification = await Notification.findOne(filter)
  if (!notification) throw new AppError(404, 'Notification not found')
  res.json({ notification })
}))
r.post('/read-all', asyncHandler(async (req, res) => {
  const result = await Notification.updateMany({ ...await inbox(req.user), readAt: null }, { readAt: new Date() })
  res.json({ ok: true, markedRead: result.modifiedCount })
}))
export default r
