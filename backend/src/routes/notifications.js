import { Router } from 'express'
<<<<<<< HEAD
import { z } from 'zod'
import Notification from '../models/Notification.js'
import Project from '../models/Project.js'
import { authenticate } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { taskId } from '../services/taskRules.js'
=======
import Notification from '../models/Notification.js'
import { record } from '../models/ActivityLog.js'
import { runReminders } from '../services/netMeteringReminders.js'
import { accessibleProjectIds, scopeFilter } from '../services/access.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { idParams } from '../utils/schemas.js'
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
import { AppError, asyncHandler } from '../utils/AppError.js'

const r = Router()
r.use(authenticate)
<<<<<<< HEAD

async function notificationFilter(user) {
  if (user.role !== 'customer') return { user: user._id }
  const projectIds = await Project.find({ customerAccount: user._id, archived: false }).distinct('_id')
  return { user: user._id, type: { $in: ['project_update', 'support_request'] }, project: { $in: projectIds } }
}

r.get('/', validate(z.object({ limit: z.coerce.number().int().min(1).max(100).default(30) }), 'query'), asyncHandler(async (req, res) => {
  const filter = await notificationFilter(req.user)
  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(req.query.limit)
      .populate('task', 'title status dueDate')
      .populate('project', 'code name'),
    Notification.countDocuments({ ...filter, readAt: null })
  ])
  res.json({ notifications, unreadCount })
}))

r.patch('/:id/read', validate(z.object({ id: taskId }), 'params'), asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id, ...await notificationFilter(req.user) }
  const notification = await Notification.findOneAndUpdate({ ...filter, readAt: null }, { readAt: new Date() }, { new: true })
  if (!notification) {
    if (!(await Notification.exists(filter))) throw new AppError(404, 'Notification not found')
    return res.json({ ok: true, alreadyRead: true })
  }
  res.json({ notification })
}))

r.post('/read-all', asyncHandler(async (req, res) => {
  const filter = { ...await notificationFilter(req.user), readAt: null }
  const result = await Notification.updateMany(filter, { readAt: new Date() })
  res.json({ ok: true, markedRead: result.modifiedCount })
}))

=======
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
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
export default r
