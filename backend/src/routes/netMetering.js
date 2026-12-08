import { Router } from 'express'
import path from 'node:path'
import { sendStored } from '../services/storage.js'
import { documentUpload } from '../middleware/upload.js'
import { attachDocument, documentDir } from '../services/permitDocuments.js'
import { checklist, requiredDocs, transition } from '../services/netMeteringRules.js'
import { z } from 'zod'
import NetMeteringApp from '../models/NetMeteringApp.js'
import { record } from '../models/ActivityLog.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { idParams, oid } from '../utils/schemas.js'
import { accessibleProjectIds, assertProject, scopeFilter } from '../services/access.js'
import { NM_STATUSES, diagnose, readLimits, scorecard } from '../services/stuck.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { notifyProjectCustomer } from '../services/customerNotifications.js'
const r = Router(); r.use(authenticate, authorize('admin', 'project_manager', 'engineer'))
const view = (a, limits) => ({ ...a.toObject(), checklist: checklist(a), diagnosis: diagnose(a.status, a.statusChangedAt, Date.now(), limits) })
const optionalDate = z.string().min(1).pipe(z.coerce.date()).nullable().optional()
const details = z.object({
  applicationNumber: z.string().trim().max(150).optional(), notes: z.string().trim().max(4000).optional(),
  submittedOn: optionalDate, expectedBy: optionalDate
}).strict()
async function scopedApplication(req) {
  const app = await NetMeteringApp.findById(req.params.id)
  if (!app) throw new AppError(404, 'Application not found')
  await assertProject(req.user, app.project)
  return app
}
r.get('/', asyncHandler(async (req, res) => {
  const apps = await NetMeteringApp.find(scopeFilter(await accessibleProjectIds(req.user))).populate('project', 'code name').populate('history.by', 'name')
  const limits = await readLimits()
  res.json({ applications: apps.map(a => view(a, limits)).sort((a, b) => Number(b.diagnosis.late) - Number(a.diagnosis.late) || b.diagnosis.days - a.diagnosis.days), scorecard: scorecard(apps) })
}))
r.post('/', validate(details.extend({ project: oid, utility: z.string().trim().min(2).max(150) })), asyncHandler(async (req, res) => {
  await assertProject(req.user, req.body.project)
  const a = await NetMeteringApp.create({ ...req.body, history: [{ status: 'Not Started', by: req.user._id }] }); await record(req.user, a.project, 'opened net-metering application', a.utility); res.status(201).json({ application: view(a, await readLimits()) })
}))
<<<<<<< HEAD
r.patch('/:id/status', validate(idParams, 'params'), validate(z.object({ status: z.enum(NM_STATUSES) })), asyncHandler(async (req, res) => {
  const a = await NetMeteringApp.findById(req.params.id); if (!a) throw new AppError(404, 'Application not found'); await assertProject(req.user, a.project)
  if (a.status !== req.body.status) {
    a.status = req.body.status; a.statusChangedAt = new Date(); a.history.push({ status: a.status, at: a.statusChangedAt, by: req.user._id })
    await a.save(); await record(req.user, a.project, `net-metering ${a.status}`, a.utility)
    await notifyProjectCustomer(a.project, { title: 'Net-metering update', message: `Net-metering status changed to ${a.status}.`, dedupeKey: `net-metering:${a._id}:${a.updatedAt.getTime()}` })
  }
  res.json({ application: view(a) })
=======
r.patch('/:id', validate(idParams, 'params'), validate(details.extend({ rejectionReason: z.string().trim().min(1).max(1000).optional() })), asyncHandler(async (req, res) => {
  const a = await scopedApplication(req)
  if (req.body.rejectionReason && a.status !== 'Rejected') throw new AppError(400, 'Only rejected applications have a rejection reason')
  a.set(req.body)
  const last = a.history.at(-1)
  if (req.body.rejectionReason && last?.status === 'Rejected' && !last.rejectionReason) last.rejectionReason = req.body.rejectionReason
  await saveApplication(a)
  await record(req.user, a.project, 'updated net-metering details', a.utility)
  res.json({ application: view(a, await readLimits()) })
}))
async function saveApplication(app) {
  try { await app.save() } catch (err) {
    if (err.name === 'VersionError') throw new AppError(409, 'Application changed. Reload and try again.')
    throw err
  }
}
r.patch('/:id/status', validate(idParams, 'params'), validate(z.object({ status: z.enum(NM_STATUSES), rejectionReason: z.string().trim().max(1000).optional() })), asyncHandler(async (req, res) => {
  const a = await scopedApplication(req)
  if (transition(a, req.body.status, req.body.rejectionReason, req.user)) {
    await saveApplication(a)
    await record(req.user, a.project, `net-metering ${a.status}`, a.rejectionReason || a.utility)
  }
  res.json({ application: view(a, await readLimits()) })
}))
r.post('/:id/documents/:kind', validate(z.object({ id: oid, kind: z.enum(requiredDocs) }), 'params'), asyncHandler(async (req, res, next) => {
  req.application = await scopedApplication(req)
  next()
}), documentUpload, asyncHandler(async (req, res) => {
  const name = await attachDocument(req.application, req.user, req.file, { folder: 'net-metering', kind: req.params.kind })
  await record(req.user, req.application.project, 'uploaded net-metering document', req.params.kind + ' — ' + name)
  res.status(201).json({ name })
}))
r.get('/:id/documents/:documentId', validate(z.object({ id: oid, documentId: oid }), 'params'), asyncHandler(async (req, res, next) => {
  const app = await scopedApplication(req)
  const doc = app.documents.id(req.params.documentId)
  if (!doc) throw new AppError(404, 'Document not found')
  res.attachment(doc.name).type(doc.mime)
  await sendStored(res, path.join(documentDir(app._id, 'net-metering'), doc.file), next)
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
}))
export default r
