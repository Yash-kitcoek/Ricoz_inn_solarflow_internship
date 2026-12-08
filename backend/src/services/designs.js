import { createHash, randomBytes } from 'node:crypto'
import { persistStaged, removeStored } from './storage.js'
import DesignFile from '../models/DesignFile.js'
import DesignVersion from '../models/DesignVersion.js'
import { accessibleProjectIds, scopeFilter } from './access.js'
import { AppError } from '../utils/AppError.js'

export const staff = ['admin', 'project_manager', 'engineer']
export const managers = ['admin', 'project_manager']
const same = (a, b) => a != null && String(a) === String(b)
export function rights(user, file, ids) {
  const member = staff.includes(user.role) && (ids === null || ids.some(id => same(id, file.project._id ?? file.project)))
  const grant = file.sharedWith.find(s => user.role === 'contractor' ? same(s.contractor, user.contractor) : same(s.user, user._id))
  return { read: member || !!grant, edit: member, manage: member && managers.includes(user.role), comment: member || !!grant?.canComment }
}
export async function visibility(user) {
  const ids = staff.includes(user.role) ? await accessibleProjectIds(user) : []
  const shared = user.role === 'contractor'
    ? (user.contractor ? { 'sharedWith.contractor': user.contractor } : { _id: { $in: [] } })
    : { 'sharedWith.user': user._id }
  return { ids, filter: { $or: [scopeFilter(ids), shared], currentVersion: { $gt: 0 } } }
}
export function review(status, target, manage, comment) {
  if (target === 'In Review' && ['Draft', 'Rejected'].includes(status)) return
  if (['Approved', 'Rejected'].includes(target) && !manage) throw new AppError(403, 'Only a project manager or admin can review')
  if (status !== 'In Review' || !['Approved', 'Rejected'].includes(target)) throw new AppError(409, 'Invalid review transition')
  if (target === 'Rejected' && !comment?.trim()) throw new AppError(400, 'A rejection comment is required')
}
export const tokenHash = token => createHash('sha256').update(token).digest('hex')
export function issueLink(version, expiresAt, now = new Date()) {
  if (expiresAt <= now) throw new AppError(400, 'Expiry must be in the future')
  const token = randomBytes(32).toString('hex')
  return { token, link: { hash: tokenHash(token), version, expiresAt } }
}
export function activeLink(link, now = new Date()) {
  return !!link && !link.revokedAt && link.expiresAt > now
}

// Publish only after the immutable bytes and metadata exist. The unique index
// serializes writers choosing the same next version on standalone MongoDB.
export async function addVersion(file, upload, user, note) {
  let version
  try {
    await persistStaged(upload.path, upload.mime)
    await DesignVersion.init()
    for (let attempt = 0; attempt < 12; attempt++) {
      const last = await DesignVersion.findOne({ file: file._id }).sort({ version: -1 }).select('version')
      try {
        version = await DesignVersion.create({ file: file._id, version: (last?.version || 0) + 1,
          originalName: upload.originalname, storageKey: upload.filename, mime: upload.mime,
          size: upload.size, note, uploadedBy: user._id })
        break
      } catch (err) { if (err.code !== 11000) throw err }
    }
    if (!version) throw new AppError(409, 'Concurrent uploads. Please retry.')
    const result = await DesignFile.updateOne({ _id: file._id, currentVersion: { $lt: version.version } },
      { $set: { currentVersion: version.version, status: 'Draft' } })
    if (!result.matchedCount && !await DesignFile.exists({ _id: file._id })) throw new AppError(404, 'Design not found')
    return version
  } catch (err) {
    if (version) await DesignVersion.deleteOne({ _id: version._id })
    await removeStored(upload.path)
    throw err
  }
}
