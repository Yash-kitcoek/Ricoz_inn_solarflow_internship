import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'
import User from '../src/models/User.js'

process.env.NODE_ENV = 'production'
process.env.JWT_SECRET = randomUUID()
process.env.MONGODB_URI = 'mongodb://127.0.0.1/test'
const { authenticate } = await import('../src/middleware/auth.js')

test('authentication rejects absent, invalid and expired cookies without admin bootstrap', async () => {
  const expired = jwt.sign({ sub: 'user' }, process.env.JWT_SECRET, { expiresIn: -1 })
  for (const token of [undefined, 'invalid', expired]) {
    const req = { headers: {}, cookies: { token } }
    await authenticate(req, {}, err => assert.equal(err?.status, 401))
    assert.equal(req.user, undefined)
  }
})

test('an authenticated session requires an existing, approved user', async t => {
  const token = jwt.sign({ sub: 'user' }, process.env.JWT_SECRET)
  const find = t.mock.method(User, 'findById')
  for (const user of [null, { approved: false }, { approved: true, role: 'engineer' }]) {
    find.mock.mockImplementation(async id => { assert.equal(id, 'user'); return user })
    const req = { headers: {}, cookies: { token } }
    let error
    await authenticate(req, {}, err => { error = err })
    assert.equal(error?.status, user?.approved ? undefined : 401)
    assert.deepEqual(req.user, user?.approved ? user : undefined)
  }
})

test('seeding requires both administrator credentials before connecting to MongoDB', async () => {
  const { spawnSync } = await import('node:child_process')
  const seed = new URL('../src/seed.js', import.meta.url)
  const { fileURLToPath } = await import('node:url')
  for (const credentials of [{ ADMIN_EMAIL: '' }, { ADMIN_PASSWORD: '' }]) {
    const result = spawnSync(process.execPath, [fileURLToPath(seed)], {
      encoding: 'utf8',
      env: { ...process.env, ADMIN_EMAIL: 'seed@example.test', ADMIN_PASSWORD: randomUUID(), ...credentials },
    })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /Set ADMIN_EMAIL and ADMIN_PASSWORD/)
  }
})

