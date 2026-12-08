import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { rights, issueLink, activeLink, review } from '../src/services/designs.js'

test('bearer links use random secrets and stop working exactly at expiry or upon revocation', () => {
  const now = new Date(0), expires = new Date(100)
  const { token, link } = issueLink(2, expires, now)
  assert.match(token, /^[a-f0-9]{64}$/)
  assert.notEqual(issueLink(2, expires, now).token, token)
  assert.notEqual(link.hash, token)
  assert.equal(link.version, 2)
  assert.ok(activeLink(link, now))
  assert.equal(activeLink(link, expires), false)
  assert.equal(activeLink({ ...link, revokedAt: now }, now), false)
  assert.throws(() => issueLink(1, now, now), { status: 400 })
})

test('contractors need a company grant even with project access or a personal grant', () => {
  const user = { _id: 'u', role: 'contractor', contractor: 'c' }
  const f = { project: 'p', sharedWith: [{ user: 'u', canComment: true }] }
  assert.equal(rights(user, f, ['p']).read, false)
  f.sharedWith.push({ contractor: 'c', canComment: false })
  assert.deepEqual(rights(user, f, ['p']), { read: true, edit: false, manage: false, comment: false })
  f.sharedWith[1].canComment = true
  assert.ok(rights(user, f, []).comment)
  assert.equal(rights({ ...user, contractor: null }, f, []).read, false)
})

test('review requires submission, a manager decision and a rejection comment', () => {
  assert.throws(() => review('Draft', 'Approved', true), { status: 409 })
  assert.throws(() => review('In Review', 'Approved', false), { status: 403 })
  assert.throws(() => review('In Review', 'Rejected', true, '  '), { status: 400 })
  review('Rejected', 'In Review', false)
  review('In Review', 'Rejected', true, 'Update the scale')
  review('In Review', 'Approved', true)
})

test('design uploads require a supported extension and its matching signature', async () => {
  process.env.MONGODB_URI = 'mongodb://127.0.0.1/test'
  process.env.JWT_SECRET = randomUUID()
  const { designMime } = await import('../src/middleware/designUpload.js')
  for (const [name, bytes, mime] of [
    ['drawing.DWG', Buffer.from('AC1032'), 'image/vnd.dwg'],
    ['drawing.dxf', Buffer.from('  0\r\nSECTION\r\n  2\r\nHEADER\r\n'), 'image/vnd.dxf'],
    ['drawing.dxf', Buffer.from('AutoCAD Binary DXF\r\n\x1a\0'), 'image/vnd.dxf'],
    ['drawing.pdf', Buffer.from('%PDF-1.7'), 'application/pdf'],
    ['drawing.png', Buffer.from([137,80,78,71,13,10,26,10]), 'image/png'],
    ['drawing.jpeg', Buffer.from([255,216,255]), 'image/jpeg'],
    ['drawing.jpg', Buffer.from([255,216,255]), 'image/jpeg']
  ]) assert.equal(designMime(name, bytes), mime)
  for (const [name, data] of [['file.exe','%PDF-1.7'], ['file.pdf','AC1032'], ['file.dxf','SECTION'], ['file.dwg','AC9999']])
    assert.throws(() => designMime(name, Buffer.from(data)), { status: 400 })
})
