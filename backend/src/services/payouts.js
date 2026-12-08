import { createCipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import Setting from '../models/Setting.js'
import Milestone from '../models/Milestone.js'
import { record } from '../models/ActivityLog.js'
import { AppError } from '../utils/AppError.js'

const percent = z.number().min(0).max(100).multipleOf(0.01)
const base = z.enum(['before_gst', 'including_gst'])
export const sectionName = z.string().trim().min(1).max(60)
export const policySchema = z.object({
  section: sectionName, retentionPercent: percent, retentionBase: base, tdsPercent: percent, tdsBase: base,
  gstMode: z.enum(['inclusive', 'exclusive', 'none']), gstPercent: percent
}).strict().refine(p => p.gstMode !== 'none' || p.gstPercent === 0, 'GST must be zero when GST handling is none')

export function calculatePayout(amount, policy) {
  if (!policy) throw new AppError(409, 'Configure and select confirmed payout rules before approval')
  const p = policySchema.parse(policy)
  const minor = Math.round(amount * 100)
  if (!Number.isSafeInteger(minor) || minor < 0 || minor / 100 !== amount) throw new AppError(400, 'Amount must be a valid INR amount in rupees and paise')
  const stated = BigInt(minor), scale = 10000n
  const rate = percent => BigInt(Math.round(percent * 100))
  const rounded = (n, d) => (n + d / 2n) / d
  const before = p.gstMode === 'inclusive' ? rounded(stated * scale, scale + rate(p.gstPercent)) : stated
  const gross = p.gstMode === 'exclusive' ? stated + rounded(before * rate(p.gstPercent), scale) : stated
  const deduct = (basis, percent) => rounded((basis === 'before_gst' ? before : gross) * rate(percent), scale)
  const retention = deduct(p.retentionBase, p.retentionPercent), tds = deduct(p.tdsBase, p.tdsPercent)
  const net = gross - retention - tds
  if (net < 0n || gross > BigInt(Number.MAX_SAFE_INTEGER)) throw new AppError(400, 'Payout is outside the supported range')
  return { currency: 'INR', policy: p, taxablePaise: Number(before), grossPaise: Number(gross), gstPaise: Number(gross - before),
    retentionPaise: Number(retention), tdsPaise: Number(tds), netPaise: Number(net) }
}
export async function breakdownFor(amount, section) {
  const setting = section && await Setting.findOne({ key: 'payout:' + section }).lean()
  return calculatePayout(amount, setting?.value)
}

export function encryptDetail(value) {
  const raw = process.env.CONTRACTOR_ENCRYPTION_KEY
  if (!raw || !/^[0-9a-f]{64}$/i.test(raw)) throw new AppError(503, 'Contractor encryption key is not configured')
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', Buffer.from(raw, 'hex'), iv)
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
  return [iv, cipher.getAuthTag(), encrypted].map(b => b.toString('base64')).join('.')
}

// Manual recording has no transfer API. A processing attempt awaits reconciliation.
export const manualProvider = {
  createPayout(key) { return { key, provider: 'manual', status: 'processing' } },
  getStatus(m, key) { return m.attempts.find(a => a.key === key)?.status },
  webhook(raw, timestamp, signature, now = Date.now()) {
    const secret = process.env.PAYOUT_WEBHOOK_SECRET
    if (!secret || secret.length < 32) throw new AppError(503, 'Payout callbacks are disabled')
    if (!Buffer.isBuffer(raw) || !/^\d{10}$/.test(timestamp || '') || Math.abs(now / 1000 - Number(timestamp)) > 300 ||
        !/^[a-f0-9]{64}$/.test(signature || '')) throw new AppError(401, 'Invalid payout callback signature')
    const expected = createHmac('sha256', secret).update(timestamp + '.').update(raw).digest()
    if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) throw new AppError(401, 'Invalid payout callback signature')
  }
}
export function audit(user, status, detail) {
  return { actor: user._id, actorName: user.name, status, detail, at: new Date() }
}
export async function release(m, user, key, retryOf) {
  const existing = m.attempts.find(a => a.key === key)
  if (existing) {
    if ((existing.retryOf || undefined) !== retryOf) throw new AppError(409, 'Key already used for another attempt')
    return m
  }
  if (!m.breakdown || !['approved_for_payment','failed'].includes(m.status)) throw new AppError(409, 'A frozen, approved payout is required')
  if (m.status === 'failed' ? !retryOf || retryOf !== m.attempts.at(-1)?.key : !!retryOf) throw new AppError(409, 'Retry must identify the failed attempt')
  const attempt = { ...manualProvider.createPayout(key), retryOf }
  const changed = await Milestone.findOneAndUpdate({ _id: m._id, status: m.status, __v: m.__v, 'attempts.key': { $ne: key } },
    { $set: { status: 'processing' }, $inc: { __v: 1 }, $push: { attempts: attempt, payoutHistory: audit(user, 'processing', key) } }, { new: true })
  if (!changed) {
    const latest = await Milestone.findById(m._id)
    if (latest?.attempts.some(a => a.key === key && (a.retryOf || undefined) === retryOf)) return latest
    throw new AppError(409, 'Payout changed. Refresh the queue.')
  }
  await record(user, m.project, 'payout processing', m.description + ' · ' + key)
  return changed
}
export async function reconcile(m, user, { key, status, reference, reason, paidOn }) {
  const attempt = m.attempts.find(a => a.key === key)
  const detail = status === 'paid' ? reference : reason
  if (manualProvider.getStatus(m, key) === status && attempt.detail === detail) return m
  if (!attempt || attempt.status !== 'processing' || m.status !== 'processing') throw new AppError(409, 'Attempt is no longer processing')
  const set = { status, 'attempts.$.status': status, 'attempts.$.detail': detail }
  if (status === 'paid') set.payment = { reference, paidOn: paidOn || new Date(), recordedBy: user._id }
  const changed = await Milestone.findOneAndUpdate({ _id: m._id, status: 'processing', attempts: { $elemMatch: { key, status: 'processing' } } },
    { $set: set, $inc: { __v: 1 }, $push: { payoutHistory: audit(user, status, key + ' · ' + detail) } }, { new: true })
  if (!changed) {
    const latest = await Milestone.findById(m._id)
    if (latest?.attempts.some(a => a.key === key && a.status === status && a.detail === detail)) return latest
    throw new AppError(409, 'Conflicting payout result')
  }
  await record(user, m.project, 'payout ' + status, m.description + ' · ' + detail)
  return changed
}
