import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, createHmac, createDecipheriv } from 'node:crypto'
import { calculatePayout, manualProvider, encryptDetail } from '../src/services/payouts.js'

const policy = { section:'test', retentionPercent:5, retentionBase:'before_gst', tdsPercent:2, tdsBase:'including_gst', gstMode:'exclusive', gstPercent:18 }
test('confirmed rates use integer paise and independent deduction bases', () => {
  const b = calculatePayout(100,policy)
  assert.deepEqual([b.taxablePaise,b.gstPaise,b.grossPaise,b.retentionPaise,b.tdsPaise,b.netPaise],[10000,1800,11800,500,236,11064])
  const inclusive = calculatePayout(118,{ ...policy,gstMode:'inclusive' })
  assert.equal(inclusive.netPaise,b.netPaise)
  assert.equal(calculatePayout(1.01,{ ...policy, retentionPercent:50, gstMode:'none', gstPercent:0, tdsPercent:0 }).retentionPaise,51)
  assert.equal(calculatePayout(10,{ ...policy, retentionPercent:0, tdsPercent:0, gstPercent:0 }).netPaise,1000)
})
test('missing, invalid or over-deducting rules cannot approve a payout', () => {
  assert.throws(() => calculatePayout(100,null),{ status:409 })
  for (const patch of [{ tdsPercent:undefined },{ retentionPercent:-1 },{ gstMode:'none' },{ retentionPercent:100,tdsPercent:100 },{ tdsPercent:0.001 }]) {
    assert.throws(() => calculatePayout(100,{ ...policy,...patch }))
  }
  assert.throws(() => calculatePayout(1.001,policy))
})
test('contractor identifiers use fresh authenticated encryption under the environment key', () => {
  const key = randomBytes(32)
  process.env.CONTRACTOR_ENCRYPTION_KEY = key.toString('hex')
  const value = '1234567890', encrypted = encryptDetail(value)
  assert.notEqual(encrypted, encryptDetail(value))
  const [iv,tag,data] = encrypted.split('.').map(s => Buffer.from(s,'base64'))
  const decipher = createDecipheriv('aes-256-gcm',key,iv)
  decipher.setAuthTag(tag)
  assert.equal(Buffer.concat([decipher.update(data),decipher.final()]).toString(),value)
  delete process.env.CONTRACTOR_ENCRYPTION_KEY
  assert.throws(() => encryptDetail(value),{ status:503 })
})
test('callbacks require the exact signed payload and a recent timestamp', () => {
  const raw = Buffer.from('{"status":"paid"}'), now = Date.now(), timestamp = String(Math.floor(now / 1000))
  process.env.PAYOUT_WEBHOOK_SECRET = randomBytes(32).toString('hex')
  const sig = createHmac('sha256',process.env.PAYOUT_WEBHOOK_SECRET).update(timestamp + '.').update(raw).digest('hex')
  manualProvider.webhook(raw,timestamp,sig,now)
  assert.throws(() => manualProvider.webhook(Buffer.from('{}'),timestamp,sig,now),{ status:401 })
  assert.throws(() => manualProvider.webhook(raw,timestamp,sig,now+301000),{ status:401 })
  delete process.env.PAYOUT_WEBHOOK_SECRET
  assert.throws(() => manualProvider.webhook(raw,timestamp,sig,now),{ status:503 })
})
