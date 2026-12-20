import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'

test('demo sign-in is off by default, one reusable account per staff role, no password path', { skip: !process.env.TEST_MONGODB_URI }, async t => {
  const uri = new URL(process.env.TEST_MONGODB_URI)
  uri.pathname = '/demo_test_' + randomUUID().replaceAll('-', '')
  Object.assign(process.env, { MONGODB_URI: uri.href, JWT_SECRET: randomUUID(), NODE_ENV: 'test' })
  const { default: app } = await import('../src/app.js')
  await mongoose.connect(uri.href)
  const server = app.listen(0, '127.0.0.1')
  await new Promise(r => server.once('listening', r))
  t.after(async () => { delete process.env.DEMO_LOGIN; await new Promise(r => server.close(r)); await mongoose.connection.dropDatabase(); await mongoose.disconnect() })
  const { User, Contractor } = mongoose.models
  const post = (path, body) => fetch('http://127.0.0.1:' + server.address().port + '/api' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

  delete process.env.DEMO_LOGIN
  assert.equal((await post('/auth/demo', { role: 'admin' })).status, 404)

  process.env.DEMO_LOGIN = 'true'
  const company = await Contractor.create({ companyName: 'Sample Co' })
  for (const role of ['admin', 'project_manager', 'engineer', 'contractor', 'finance']) {
    const res = await post('/auth/demo', { role })
    assert.equal(res.status, 200, role)
    assert.match(res.headers.get('set-cookie'), /token=/)
    assert.equal((await res.json()).user.role, role)
  }
  assert.equal(await User.countDocuments(), 5)
  assert.equal((await post('/auth/demo', { role: 'admin' })).status, 200)
  assert.equal(await User.countDocuments(), 5, 'second sign-in reuses the account')
  assert.equal(String((await User.findOne({ role: 'contractor' })).contractor), String(company._id))
  assert.equal((await post('/auth/demo', { role: 'customer' })).status, 400)
  assert.equal((await post('/auth/login', { email: 'demo-admin@solarflow.demo', password: 'not-a-real-password' })).status, 401)
  await User.updateOne({ role: 'admin' }, { active: false })
  assert.equal((await post('/auth/demo', { role: 'admin' })).status, 403, 'a deactivated demo account stays locked')
})
