import { randomBytes, createHash, randomUUID } from 'node:crypto'
import User from '../models/User.js'
import { AppError } from '../utils/AppError.js'

export const digest = token => createHash('sha256').update(token).digest('hex')
export async function resetLink(id) {
  const token = randomBytes(32).toString('hex')
  const user = await User.findOneAndUpdate({ _id: id, active: { $ne: false } }, {
    resetHash: digest(token), resetExpires: new Date(Date.now() + 30 * 60000)
  })
  if (!user) throw new AppError(404, 'Active user not found')
  return '/reset-password#' + token
}
export async function editUser(id, patch) {
  const u = await User.findById(id)
  if (!u) throw new AppError(404, 'User not found')
  const demotes = u.role === 'admin' && u.approved && u.active !== false &&
    (patch.active === false || patch.approved === false || (patch.role && patch.role !== 'admin'))
  const match = { _id: id, __v: u.__v ?? { $exists:false } }
  const update = { $set: patch, $inc: { __v: 1 } }
  if (patch.active === false || patch.approved === false || patch.email && patch.email !== u.email) {
    update.$inc.sessionVersion = 1
    update.$unset = { resetHash: 1, resetExpires: 1 }
  }
  const conflict = () => new AppError(409, 'User changed. Refresh and try again.')
  // Reserve the target before counting other available admins. A concurrent
  // removal cannot use this target as its witness. The lease is fenced by ID.
  const available = { $or: [{ adminLease: null }, { adminLeaseUntil: { $lt: new Date() } }] }
  if (!demotes) {
    update.$unset = { ...update.$unset, adminLease:1, adminLeaseUntil:1 }
    const saved = await User.findOneAndUpdate({ ...match, ...available }, update, { new: true })
    if (!saved) throw conflict()
    return saved
  }
  const lease = randomUUID()
  if (!(await User.updateOne({ ...match, ...available }, { adminLease: lease, adminLeaseUntil: new Date(Date.now()+60000) })).matchedCount) throw conflict()
  try {
    if (!await User.exists({ _id: { $ne: id }, role: 'admin', approved: true, active: { $ne: false }, adminLease: null }))
      throw new AppError(409, 'Cannot remove the last active approved admin')
    update.$unset = { ...update.$unset, adminLease: 1, adminLeaseUntil: 1 }
    const saved = await User.findOneAndUpdate({ ...match, adminLease: lease }, update, { new: true })
    if (!saved) throw conflict()
    return saved
  } finally { await User.updateOne({ _id: id, adminLease: lease }, { $unset: { adminLease: 1, adminLeaseUntil: 1 } }) }
}
