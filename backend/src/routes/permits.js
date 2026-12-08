import { Router } from 'express'
import path from 'node:path'
import { sendStored, removeStored } from '../services/storage.js'
import fs from 'node:fs/promises'
import User from '../models/User.js'
import Notification from '../models/Notification.js'
import { assignees, eligibleAssignees, progressPermitting } from '../services/permitWorkflow.js'
import { attachDocument, documentDir } from '../services/permitDocuments.js'
import { documentUpload } from '../middleware/upload.js'
import { z } from 'zod'
import PermitItem, { PERMIT_STATUSES } from '../models/PermitItem.js'
import { record } from '../models/ActivityLog.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { idParams, oid } from '../utils/schemas.js'
import { accessibleProjectIds, assertProject, scopeFilter } from '../services/access.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { notifyProjectCustomer } from '../services/customerNotifications.js'
const r = Router(); r.use(authenticate, authorize('admin', 'project_manager', 'engineer'))
const view = i => ({ ...i.toObject(), overdue: !!i.dueDate && i.dueDate < new Date().setUTCHours(0, 0, 0, 0) && i.status !== 'Approved' })
r.get('/', validate(z.object({ project: oid.optional() }), 'query'), asyncHandler(async (req, res) => {
  const f = scopeFilter(await accessibleProjectIds(req.user))
  if (req.query.project) {
    await assertProject(req.user, req.query.project)
    f.project = req.query.project
  }
  const items = await PermitItem.find(f).sort({ dueDate: 1 }).populate('project', 'code name projectManager engineer')
  const projects = new Map(items.filter(i => i.project).map(i => [String(i.project._id), i.project]))
  const choices = await Promise.all(Array.from(projects, async ([id, project]) => [id, await assignees(project)]))
  res.json({ items: items.map(view), assignees: Object.fromEntries(choices) })
}))
r.post('/', validate(z.object({ project: oid, title: z.string().trim().min(2).max(200), dueDate: z.coerce.date().optional(), priority: z.enum(['Low', 'Medium', 'High']).optional() })), asyncHandler(async (req, res) => {
  await assertProject(req.user, req.body.project); const i = await PermitItem.create(req.body); await record(req.user, i.project, 'added permit item', i.title)
  await notifyProjectCustomer(i.project, { title: 'Permit update', message: `A permit item was added: ${i.title}.`, dedupeKey: `permit:${i._id}:created` })
  res.status(201).json({ item: view(i) })
}))
r.patch('/:id', validate(idParams, 'params'), validate(z.object({ assignee: oid.nullable().optional(), status: z.enum(PERMIT_STATUSES).optional(), reason: z.string().trim().max(500).optional(), title: z.string().trim().min(2).max(200).optional(), dueDate: z.coerce.date().optional() })), asyncHandler(async (req, res) => {
  const i = await PermitItem.findById(req.params.id)
  if (!i) throw new AppError(404, 'Item not found')
  const project = await assertProject(req.user, i.project)
  if (req.body.assignee && !await User.exists({ ...eligibleAssignees(project), _id: req.body.assignee })) throw new AppError(404, 'Assignee not found')
  const { status, reason } = req.body
  if ((status === 'Rejected' || status === 'Blocked') && !reason) throw new AppError(400, `A reason is required when marking an item ${status}`)
  const previousStatus = i.status, previousDueDate = i.dueDate?.getTime() ?? null
  Object.assign(i, req.body); if (status === 'Approved') i.approvedOn = new Date(); if (status && status !== 'Rejected' && status !== 'Blocked') i.reason = undefined
  await i.save()
<<<<<<< HEAD
  if (status && status !== previousStatus) await record(req.user, i.project, `permit item ${status}`, i.title)
  if (status && status !== previousStatus) await notifyProjectCustomer(i.project, { title: 'Permit update', message: `Permit "${i.title}" is now ${status}.`, dedupeKey: `permit:${i._id}:${i.updatedAt.getTime()}` })
  if (i.dueDate?.getTime() !== previousDueDate) await notifyProjectCustomer(i.project, { title: 'Permit due date updated', message: `The due date for "${i.title}" was updated.`, dedupeKey: `permit:${i._id}:due:${i.updatedAt.getTime()}` })
=======
  await record(req.user, i.project, status ? `permit item ${status}` : 'updated permit item', i.title)
  if (status === 'Approved') await progressPermitting(req.user, i.project)
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
  res.json({ item: view(i) })
}))
r.delete('/:id', authorize('admin', 'project_manager'), validate(idParams, 'params'), asyncHandler(async (req, res) => {
  const i = await scopedItem(req)
  await i.deleteOne()
  await Notification.deleteMany({ item: i._id })
  await Promise.all(i.documents.map(d => removeStored(path.join(documentDir(i._id), d.file))))
  await fs.rm(documentDir(i._id), { recursive: true, force: true })
  await record(req.user, i.project, 'deleted permit item', i.title)
  await progressPermitting(req.user, i.project)
  res.json({ ok: true })
}))
async function scopedItem(req) {
  const item = await PermitItem.findById(req.params.id)
  if (!item) throw new AppError(404, 'Item not found')
  await assertProject(req.user, item.project)
  return item
}
r.post('/:id/documents', validate(idParams, 'params'), asyncHandler(async (req, res, next) => {
  req.permitItem = await scopedItem(req)
  next()
}), documentUpload, asyncHandler(async (req, res) => {
  const item = req.permitItem
  const name = await attachDocument(item, req.user, req.file)
  await record(req.user, item.project, 'uploaded permit document', item.title + ' — ' + name)
  res.status(201).json({ name })
}))
r.get('/:id/documents/:documentId', validate(z.object({ id: oid, documentId: oid }), 'params'), asyncHandler(async (req, res, next) => {
  const item = await scopedItem(req)
  const doc = item.documents.id(req.params.documentId)
  if (!doc) throw new AppError(404, 'Document not found')
  res.attachment(doc.name).type(doc.mime)
  await sendStored(res, path.join(documentDir(item._id), doc.file), next)
}))
export default r
