import { Router } from 'express'
import { sendStored, persistStaged, removeStored } from '../services/storage.js'
import fs from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import Contractor from '../models/Contractor.js'
import Milestone from '../models/Milestone.js'
import { record } from '../models/ActivityLog.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { documentUpload, evidenceUpload, uploadsRoot } from '../middleware/upload.js'
import { attachDocument, documentDir } from '../services/permitDocuments.js'
import { audit, breakdownFor, policySchema, sectionName, release, reconcile } from '../services/payouts.js'
import { resultSchema } from './payouts.js'
import { idParams, oid } from '../utils/schemas.js'
import { looksLikeImage } from '../utils/image.js'
import { accessibleProjectIds, assertProject, scopeFilter } from '../services/access.js'
import { KINDS, MS_STATUSES, checkTransition, missingEvidence } from '../services/milestoneRules.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
<<<<<<< HEAD
import { notifyProjectCustomer } from '../services/customerNotifications.js'
const r = Router(); r.use(authenticate, authorize('project_manager', 'engineer', 'contractor', 'finance'))
=======
const r = Router(); r.use(authenticate, authorize('admin', 'project_manager', 'finance', 'contractor'))
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
const dto = m => ({ id: m._id, project: m.project, contractor: m.contractor, description: m.description, amount: m.amount, dueDate: m.dueDate, status: m.status, requiredEvidence: m.requiredEvidence,
  evidence: m.evidence.map(e => ({ id: e._id, kind: e.kind, lat: e.lat, lng: e.lng, takenAt: e.takenAt, hasLocation: Number.isFinite(e.lat) && Number.isFinite(e.lng) })), missingEvidence: missingEvidence(m),
  documents: m.documents.map(d => ({ id: d._id, name: d.name })), breakdown: m.breakdown, attempts: m.attempts, payoutHistory: m.payoutHistory,
  invoice: m.invoice?.number ? { number: m.invoice.number, date: m.invoice.date } : null, approvalNotes: m.approvalNotes, payment: m.payment?.reference ? { paidOn: m.payment.paidOn, reference: m.payment.reference } : null })
async function visible(user) {
  if (user.role === 'contractor') return user.contractor ? { contractor: user.contractor } : { _id: null }
  return scopeFilter(await accessibleProjectIds(user))
}
async function load(req) {   // 404 when the milestone does not exist or this user may not see it
  const m = await Milestone.findById(req.params.id), none = new AppError(404, 'Milestone not found'); if (!m) throw none
  if (req.user.role === 'contractor') { if (!req.user.contractor || String(m.contractor) !== String(req.user.contractor)) throw none } else await assertProject(req.user, m.project).catch(() => { throw none })
  return m
}
const populated = q => q.populate('project', 'code name').populate('contractor', 'companyName')
r.get('/', validate(z.object({ project: oid.optional(), status: z.enum(MS_STATUSES).optional() }), 'query'), asyncHandler(async (req, res) => {
  const f = await visible(req.user); if (req.query.project) { await assertProject(req.user, req.query.project); f.project = req.query.project } if (req.query.status) f.status = req.query.status
  res.json({ milestones: (await populated(Milestone.find(f).sort({ createdAt: -1 }))).map(dto) })
}))
<<<<<<< HEAD
r.post('/', authorize('admin', 'project_manager'), validate(z.object({ project: oid, contractor: oid, description: z.string().trim().min(2).max(200), amount: z.coerce.number().min(1), dueDate: z.coerce.date().optional(), requiredEvidence: z.array(z.enum(KINDS)).min(1).optional() })), asyncHandler(async (req, res) => {
  await assertProject(req.user, req.body.project); const m = await Milestone.create(req.body); await record(req.user, m.project, 'created milestone', m.description)
  await notifyProjectCustomer(m.project, { title: 'Milestone update', message: `A project milestone was added: ${m.description}.`, dedupeKey: `milestone:${m._id}:created` })
  res.status(201).json({ milestone: dto(m) })
=======
r.post('/', authorize('admin', 'project_manager'), validate(z.object({ project: oid, contractor: oid, description: z.string().trim().min(2).max(200), amount: z.coerce.number().min(1).multipleOf(0.01).max(Number.MAX_SAFE_INTEGER / 100), dueDate: z.coerce.date().optional(), requiredEvidence: z.array(z.enum(KINDS)).min(1).optional() })), asyncHandler(async (req, res) => {
  await assertProject(req.user, req.body.project)
  if (!await Contractor.exists({ _id: req.body.contractor, active: { $ne: false } })) throw new AppError(404, 'Active contractor not found')
  const m = await Milestone.create(req.body); await record(req.user, m.project, 'created milestone', m.description); res.status(201).json({ milestone: dto(m) })
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
}))
// Authorisation first, then the upload, so rejected users never write a file
const canAddEvidence = asyncHandler(async (req, res, next) => {
  if (!['admin', 'project_manager', 'contractor'].includes(req.user.role)) throw new AppError(403, 'Your role cannot upload evidence')
  req.milestone = await load(req); if (req.milestone.status !== 'awaiting_evidence') throw new AppError(409, 'Evidence can only be added while the milestone is awaiting evidence'); next()
})
r.post('/:id/evidence', validate(idParams, 'params'), canAddEvidence, evidenceUpload, asyncHandler(async (req, res) => {
  const file = req.file, drop = () => file && removeStored(file.path)
  try {
    if (!file) throw new AppError(400, 'Attach a photo in the "photo" field')
    const head = Buffer.alloc(12), fd = await fs.promises.open(file.path, 'r'); await fd.read(head, 0, 12, 0); await fd.close()
    if (!looksLikeImage(head)) throw new AppError(400, 'That file is not a valid image')
    const b = z.object({ kind: z.enum(KINDS), lat: z.coerce.number().min(-90).max(90).optional(), lng: z.coerce.number().min(-180).max(180).optional() }).parse(req.body)
    await persistStaged(file.path, file.mimetype)
    const m = req.milestone; m.evidence.push({ kind: b.kind, file: `${req.params.id}/${file.filename}`, mime: file.mimetype, lat: b.lat, lng: b.lng, uploadedBy: req.user._id }); await m.save()
    await record(req.user, m.project, 'uploaded evidence', `${m.description}: ${b.kind}${Number.isFinite(b.lat) ? '' : ' (no location)'}`); res.status(201).json({ milestone: dto(m) })
  } catch (e) { await drop(); throw e }
}))
r.get('/:id/evidence/:eid/file', validate(z.object({ id: oid, eid: oid }), 'params'), asyncHandler(async (req, res, next) => {
  const m = await load(req), e = m.evidence.id(req.params.eid); if (!e) throw new AppError(404, 'Photo not found')
  const full = path.resolve(uploadsRoot, e.file); if (!full.startsWith(uploadsRoot + path.sep)) throw new AppError(400, 'Bad path')
  res.type(e.mime)
  await sendStored(res, full, next)
}))
r.put('/:id/invoice', validate(idParams, 'params'), validate(z.object({ number: z.string().trim().min(1).max(60), date: z.coerce.date() })), asyncHandler(async (req, res) => {
  if (!['admin', 'project_manager', 'contractor'].includes(req.user.role)) throw new AppError(403, 'Your role cannot add an invoice')
  const m = await load(req); if (m.status !== 'awaiting_evidence') throw new AppError(409, 'The invoice can only be changed while awaiting evidence')
  const saved = await Milestone.findOneAndUpdate({ _id: m._id, status: 'awaiting_evidence' }, { $set: { invoice: req.body } }, { new: true })
  if (!saved) throw new AppError(409, 'Invoice is already under review')
  await record(req.user, m.project, 'added invoice', `${m.description}: ${req.body.number}`); res.json({ milestone: dto(saved) })
}))
r.post('/:id/invoice/files', validate(idParams, 'params'), canAddEvidence, documentUpload, asyncHandler(async (req, res) => {
  const m = req.milestone
  const name = await attachDocument(m, req.user, req.file, { folder: 'invoices', filter: { status: 'awaiting_evidence' } })
  await record(req.user, m.project, 'attached invoice file', name)
  res.status(201).json({ name })
}))
r.get('/:id/invoice/files/:fileId', validate(z.object({ id: oid, fileId: oid }), 'params'), asyncHandler(async (req, res, next) => {
  const m = await load(req), file = m.documents.id(req.params.fileId)
  if (!file) throw new AppError(404, 'Invoice file not found')
  res.attachment(file.name).type(file.mime)
  await sendStored(res, path.join(documentDir(m.id,'invoices'), file.file), next)
}))
const finance = authorize('admin','finance')
r.get('/:id/quote', finance, validate(idParams, 'params'), validate(z.object({ section: sectionName }), 'query'), asyncHandler(async (req, res) => {
  const m = await load(req)
  res.json({ breakdown: m.breakdown || await breakdownFor(m.amount, req.query.section) })
}))
async function confirmedBreakdown(m, policy) {
  const b = await breakdownFor(m.amount, policy?.section)
  if (JSON.stringify(b.policy) !== JSON.stringify(policy)) throw new AppError(409, 'Payout rules changed. Review the quote again.')
  return b
}
r.post('/:id/freeze', finance, validate(idParams, 'params'), validate(z.object({ policy: policySchema })), asyncHandler(async (req, res) => {
  const m = await load(req)
  if (m.status !== 'approved_for_payment' || m.breakdown) throw new AppError(409, 'Only an existing approval without a breakdown needs review')
  if (String(m.verifiedBy) === String(req.user._id)) throw new AppError(409, 'Verifier cannot approve a payout breakdown')
  const breakdown = await confirmedBreakdown(m, req.body.policy)
  const changed = await Milestone.updateOne({ _id: m._id, status: m.status, breakdown: null }, {
    $set: { breakdown }, $push: { payoutHistory: audit(req.user, m.status, 'Reviewed legacy approval') }
  })
  if (!changed.modifiedCount) throw new AppError(409, 'Approval changed. Reload the queue.')
  await record(req.user, m.project, 'froze legacy payout breakdown', m.description)
  res.json({ breakdown })
}))
r.post('/:id/transition', validate(idParams, 'params'), validate(z.object({ to: z.enum(MS_STATUSES), notes: z.string().trim().max(500).optional(), policy: policySchema.optional() })), asyncHandler(async (req, res) => {
  const m = await load(req), { to, notes } = req.body, c = checkTransition({ milestone: m, to, role: req.user.role, userId: req.user._id, notes })
  if (!c.ok) throw new AppError(c.status, c.error)
  const set = { status: to }; if (to === 'pending_approval') set.verifiedBy = req.user._id; if (to === 'approved_for_payment') set.approvedBy = req.user._id; if (to === 'disputed') set.approvalNotes = notes
  if (to === 'approved_for_payment') set.breakdown = await confirmedBreakdown(m, req.body.policy)
  const u = await Milestone.findOneAndUpdate({ _id: m._id, status: m.status }, { $set: set, $push: { payoutHistory: audit(req.user, to, notes || m.description) } }, { new: true })
  if (!u) throw new AppError(409, 'This milestone was just changed by someone else. Reload and try again.')
  await record(req.user, u.project, `milestone ${to.replace(/_/g, ' ')}`, u.description)
  await notifyProjectCustomer(u.project, { title: 'Milestone update', message: `Milestone "${u.description}" is now ${to.replace(/_/g, ' ')}.`, dedupeKey: `milestone:${u._id}:${u.updatedAt.getTime()}` })
  res.json({ milestone: dto(u) })
}))
<<<<<<< HEAD
r.post('/:id/pay', authorize('admin', 'finance'), validate(idParams, 'params'), validate(z.object({ reference: z.string().trim().min(3).max(100), paidOn: z.coerce.date().optional() })), asyncHandler(async (req, res) => {
  const m = await load(req); if (m.status !== 'approved_for_payment') throw new AppError(409, 'Only milestones approved for payment can be recorded as paid')
  const u = await Milestone.findOneAndUpdate({ _id: m._id, status: 'approved_for_payment' }, { status: 'paid', payment: { reference: req.body.reference, paidOn: req.body.paidOn ?? new Date(), recordedBy: req.user._id } }, { new: true })
  if (!u) throw new AppError(409, 'This milestone was just changed by someone else.'); await record(req.user, u.project, 'recorded payment', `${u.description}: ref ${req.body.reference}`)
  await notifyProjectCustomer(u.project, { title: 'Milestone update', message: `Milestone "${u.description}" has been marked paid.`, dedupeKey: `milestone:${u._id}:${u.updatedAt.getTime()}` })
  res.json({ milestone: dto(u) })
=======
r.post('/:id/release', finance, validate(idParams, 'params'), validate(z.object({ key: z.string().uuid(), retryOf: z.string().uuid().optional() }).strict()), asyncHandler(async (req, res) => {
  const m = await load(req)
  res.json({ milestone: dto(await release(m, req.user, req.body.key, req.body.retryOf)) })
}))
r.post('/:id/pay', finance, validate(idParams, 'params'), validate(resultSchema), asyncHandler(async (req, res) => {
  res.json({ milestone: dto(await reconcile(await load(req), req.user, req.body)) })
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
}))
export default r
