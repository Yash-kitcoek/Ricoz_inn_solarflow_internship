import { Router } from 'express'
import { z } from 'zod'
import path from 'node:path'
import { sendStored, removeStored } from '../services/storage.js'
import { unlink } from 'node:fs/promises'
import DesignFile, { categories } from '../models/DesignFile.js'
import DesignVersion from '../models/DesignVersion.js'
import User from '../models/User.js'
import Contractor from '../models/Contractor.js'
import { record } from '../models/ActivityLog.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { designUpload, designsRoot } from '../middleware/designUpload.js'
import { idParams, oid } from '../utils/schemas.js'
import { AppError, asyncHandler } from '../utils/AppError.js'
import { assertProject } from '../services/access.js'
import { staff, managers, rights, visibility, review, addVersion, issueLink, activeLink, tokenHash } from '../services/designs.js'

const all = [...staff, 'contractor', 'finance']
const r = Router()
const version = z.number().int().positive()
const note = z.string().trim().max(1000).optional()
const text = z.string().trim().min(1).max(2000)
const missing = () => new AppError(404, 'Design not found')
const conflict = () => new AppError(409, 'Design changed. Refresh and try again.')
const summary = f => ({ _id: f._id, title: f.title, category: f.category, status: f.status, currentVersion: f.currentVersion, project: f.project })

async function sendVersion(res, next, file, number, inline) {
  const v = await DesignVersion.findOne({ file: file._id, version: number }).select('+storageKey')
  if (!v || number > file.currentVersion) throw missing()
  res.attachment(v.originalName).type(v.mime)
  if (inline && ['application/pdf', 'image/png', 'image/jpeg'].includes(v.mime))
    res.set('Content-Disposition', res.get('Content-Disposition').replace(/^attachment/, 'inline'))
  res.set('Cache-Control', 'private, no-store')
  res.set('Referrer-Policy', 'no-referrer')
  await sendStored(res, path.join(designsRoot,v.storageKey), next)
}

// The random bearer token authorizes this single read-only, version-pinned download.
export const designShares = Router()
designShares.get('/:token', validate(z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) }), 'params'), asyncHandler(async (req, res, next) => {
  const hash = tokenHash(req.params.token)
  const file = await DesignFile.findOne({ 'links.hash': hash })
  const link = file?.links.find(l => l.hash === hash)
  if (!activeLink(link)) throw missing()
  await sendVersion(res, next, file, link.version, false)
}))

r.use(authenticate, authorize(...all))
r.use((req, res, next) => { res.set('Cache-Control', 'private, no-store'); next() })
r.get('/', validate(z.object({ project: oid.optional() }), 'query'), asyncHandler(async (req, res) => {
  const { filter, ids } = await visibility(req.user)
  if (req.query.project) filter.project = req.query.project
  const files = await DesignFile.find(filter).select('title category status currentVersion project sharedWith').populate('project', 'code name').sort({ updatedAt: -1 })
  if (req.query.project && !files.length) await assertProject(req.user, req.query.project)
  res.json({ files: files.map(f => ({ ...summary(f), rights: rights(req.user, f, ids) })) })
}))
r.post('/', authorize(...staff), validate(z.object({ project: oid, title: z.string().trim().min(1).max(150), category: z.enum(categories), note }), 'query'),
  asyncHandler(async (req, res, next) => { await assertProject(req.user, req.query.project); next() }), designUpload, asyncHandler(async (req, res) => {
    let file
    try {
      file = await DesignFile.create({ project: req.query.project, title: req.query.title, category: req.query.category, createdBy: req.user._id })
    } catch (err) { await unlink(req.file.path); throw err }
    try { await addVersion(file, req.file, req.user, req.query.note) }
    catch (err) { await DesignFile.deleteOne({ _id: file._id, currentVersion: 0 }); throw err }
    await record(req.user, file.project, 'created design', file.title + ' v1')
    res.status(201).json({ id: file._id, version: 1 })
  }))

// Check the file grant independently of access to other files in its project.
r.use('/:id', validate(idParams, 'params'), asyncHandler(async (req, res, next) => {
  const { ids, filter } = await visibility(req.user)
  req.design = await DesignFile.findOne({ ...filter, _id: req.params.id })
  if (!req.design) throw missing()
  req.rights = rights(req.user, req.design, ids)
  next()
}))
const requireRight = name => (req, res, next) => req.rights[name] ? next() : next(new AppError(403, 'Design permission required'))
r.get('/:id/versions', asyncHandler(async (req, res) => {
  const f = req.design
  const versions = await DesignVersion.find({ file: f._id, version: { $lte: f.currentVersion } }).sort({ version: -1 }).populate('uploadedBy', 'name')
  await f.populate('comments.author', 'name')
  const data = { file: summary(f), rights: req.rights, versions, comments: f.comments }
  if (req.rights.manage) {
    data.sharingRevision = f.__v
    data.sharedWith = f.sharedWith
    data.links = f.links.map(({ _id, version, expiresAt, revokedAt }) => ({ _id, version, expiresAt, revokedAt }))
    data.users = await User.find({ approved: true, role: { $ne: 'contractor' } }).select('name role').sort({ name: 1 })
    data.contractors = await Contractor.find().select('companyName').sort({ companyName: 1 })
  }
  res.json(data)
}))
r.post('/:id/versions', authorize(...staff), requireRight('edit'), validate(z.object({ note }), 'query'), designUpload, asyncHandler(async (req, res) => {
  const v = await addVersion(req.design, req.file, req.user, req.query.note)
  await record(req.user, req.design.project, 'uploaded design revision', req.design.title + ' v' + v.version)
  res.status(201).json({ version: v.version })
}))
r.get('/:id/versions/:number/download', validate(z.object({ id: oid, number: z.coerce.number().int().positive() }), 'params'),
  validate(z.object({ preview: z.literal('1').optional() }), 'query'), asyncHandler(async (req, res, next) => {
    await sendVersion(res, next, req.design, req.params.number, req.query.preview === '1')
  }))
r.post('/:id/comments', requireRight('comment'), validate(z.object({ text, version })), asyncHandler(async (req, res) => {
  const f = req.design
  if (req.body.version > f.currentVersion || !await DesignVersion.exists({ file: f._id, version: req.body.version })) throw missing()
  const changed = await DesignFile.updateOne({ _id: f._id }, { $push: { comments: { ...req.body, author: req.user._id } } })
  if (!changed.matchedCount) throw missing()
  await record(req.user, f.project, 'commented on design', f.title + ' v' + req.body.version)
  res.status(201).json({ ok: true })
}))
r.patch('/:id/status', authorize(...staff), requireRight('edit'), validate(z.object({
  status: z.enum(['In Review', 'Approved', 'Rejected']), version, comment: text.optional()
})), asyncHandler(async (req, res) => {
  const f = req.design, { status, comment, version } = req.body
  review(f.status, status, req.rights.manage, comment)
  const update = { $set: { status } }
  if (comment) update.$push = { comments: { text: comment, version, author: req.user._id } }
  const changed = await DesignFile.updateOne({ _id: f._id, currentVersion: version, status: f.status }, update)
  if (!changed.modifiedCount) throw conflict()
  await record(req.user, f.project, 'design ' + status, f.title + ' v' + version)
  res.json({ status })
}))
const grant = z.object({ user: oid.optional(), contractor: oid.optional(), canComment: z.boolean() })
  .refine(g => !!g.user !== !!g.contractor, 'Choose a user or contractor')
r.put('/:id/sharing', authorize(...managers), requireRight('manage'), validate(z.object({
  revision: z.number().int().nonnegative(),
  sharedWith: z.array(grant).max(200).refine(rows => new Set(rows.map(g => g.user || g.contractor)).size === rows.length, 'Duplicate recipient')
})), asyncHandler(async (req, res) => {
  const rows = req.body.sharedWith
  const users = rows.filter(g => g.user).map(g => g.user), companies = rows.filter(g => g.contractor).map(g => g.contractor)
  if (await User.countDocuments({ _id: { $in: users }, approved: true, role: { $ne: 'contractor' } }) !== users.length ||
      await Contractor.countDocuments({ _id: { $in: companies } }) !== companies.length) throw new AppError(404, 'Recipient not found')
  const changed = await DesignFile.updateOne({ _id: req.design._id, __v: req.body.revision }, { $set: { sharedWith: rows }, $inc: { __v: 1 } })
  if (!changed.matchedCount) throw conflict()
  await record(req.user, req.design.project, 'updated design sharing', req.design.title)
  res.json({ ok: true })
}))
r.post('/:id/links', authorize(...managers), requireRight('manage'), validate(z.object({ version, expiresAt: z.coerce.date() })), asyncHandler(async (req, res) => {
  const f = req.design
  if (req.body.version > f.currentVersion || !await DesignVersion.exists({ file: f._id, version: req.body.version })) throw missing()
  const { token, link } = issueLink(req.body.version, req.body.expiresAt)
  if (!(await DesignFile.updateOne({ _id: f._id }, { $push: { links: link } })).matchedCount) throw missing()
  await record(req.user, f.project, 'created design share link', f.title + ' v' + link.version)
  res.status(201).json({ path: '/api/design-shares/' + token })
}))
r.delete('/:id/links/:linkId', authorize(...managers), requireRight('manage'), validate(z.object({ id: oid, linkId: oid }), 'params'), asyncHandler(async (req, res) => {
  const changed = await DesignFile.updateOne({ _id: req.design._id, links: { $elemMatch: { _id: req.params.linkId, revokedAt: null } } }, { $set: { 'links.$.revokedAt': new Date() } })
  if (!changed.modifiedCount) throw missing()
  await record(req.user, req.design.project, 'revoked design share link', req.design.title)
  res.json({ ok: true })
}))
r.delete('/:id', authorize(...managers), requireRight('manage'), asyncHandler(async (req, res) => {
  const f = req.design
  if (!(await DesignFile.deleteOne({ _id: f._id })).deletedCount) throw missing()
  for await (const v of DesignVersion.find({ file: f._id }).select('+storageKey').cursor()) {
    await removeStored(path.join(designsRoot, v.storageKey))
    await v.deleteOne()
  }
  await record(req.user, f.project, 'deleted design', f.title)
  res.json({ ok: true })
}))
export default r
