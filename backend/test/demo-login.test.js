import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'

test('demo sign-in: off by default, one account per role, each role limited to its own work and workflow order', { skip: !process.env.TEST_MONGODB_URI }, async t => {
  const uri = new URL(process.env.TEST_MONGODB_URI)
  uri.pathname = '/demo_test_' + randomUUID().replaceAll('-', '')
  Object.assign(process.env, { MONGODB_URI: uri.href, JWT_SECRET: randomUUID(), NODE_ENV: 'test' })
  const { default: app } = await import('../src/app.js')
  await mongoose.connect(uri.href)
  const server = app.listen(0, '127.0.0.1')
  await new Promise(r => server.once('listening', r))
  t.after(async () => { delete process.env.DEMO_LOGIN; await new Promise(r => server.close(r)); await mongoose.connection.dropDatabase(); await mongoose.disconnect() })
  const { User, Contractor, Project, Milestone } = mongoose.models
  const call = async (cookie, method, path, body) => {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) }, body: body && JSON.stringify(body) })
    return { status: res.status, cookie: res.headers.get('set-cookie')?.split(';')[0], data: await res.json().catch(() => null) }
  }

  delete process.env.DEMO_LOGIN
  assert.equal((await call(null, 'POST', '/auth/demo', { role: 'admin' })).status, 404)
  process.env.DEMO_LOGIN = 'true'

  // Sample data: an unowned project for the demo staff, and another manager's project they must never see.
  const [sample, other] = await Contractor.create([{ companyName: 'Sample Co' }, { companyName: 'Other Co' }])
  const stranger = await User.create({ name: 'Real PM', email: 'pm@example.test', role: 'project_manager', approved: true, passwordHash: 'x' })
  const open = await Project.create({ code: 'T-1', name: 'Open', customerName: 'A', type: 'Residential', capacityKw: 5 })
  const owned = await Project.create({ code: 'T-2', name: 'Owned', customerName: 'B', type: 'Residential', capacityKw: 5, projectManager: stranger._id, engineer: stranger._id })
  const mine = await Milestone.create({ project: open._id, contractor: sample._id, description: 'Mine', amount: 100 })
  const theirs = await Milestone.create({ project: owned._id, contractor: other._id, description: 'Theirs', amount: 100 })

  const as = {}
  for (const role of ['admin', 'project_manager', 'engineer', 'contractor', 'finance']) {
    const res = await call(null, 'POST', '/auth/demo', { role })
    assert.equal(res.status, 200, role)
    assert.equal(res.data.user.role, role)
    as[role] = res.cookie
  }
  assert.equal((await call(null, 'POST', '/auth/demo', { role: 'admin' })).status, 200)
  assert.equal(await User.countDocuments({ email: /@solarflow\.demo$/ }), 5, 'second sign-in reuses the account')
  assert.equal((await call(null, 'POST', '/auth/demo', { role: 'customer' })).status, 400)
  assert.equal((await call(null, 'POST', '/auth/login', { email: 'demo-admin@solarflow.demo', password: 'not-a-real-password' })).status, 401)

  const projects = async role => (await call(as[role], 'GET', '/projects')).data.projects.map(p => p.name).sort()
  // Admin and finance see all projects; demo manager/engineer only the unowned one they were assigned; contractor only its company's.
  assert.deepEqual(await projects('admin'), ['Open', 'Owned'])
  assert.deepEqual(await projects('finance'), ['Open', 'Owned'])
  assert.deepEqual(await projects('project_manager'), ['Open'])
  assert.deepEqual(await projects('engineer'), ['Open'])
  assert.deepEqual(await projects('contractor'), ['Open'])
  assert.equal(String((await Project.findById(owned._id)).projectManager), String(stranger._id), 'owned project is not taken over')
  assert.equal((await call(as.project_manager, 'GET', '/projects/' + owned._id)).status, 404)

  // Role-gated areas: [path, roles that may open it].
  const gates = [['/users', ['admin']], ['/audit', ['admin']], ['/payouts/policies', ['admin', 'finance']],
    ['/permits', ['admin', 'project_manager', 'engineer']], ['/net-metering', ['admin', 'project_manager', 'engineer']],
    ['/milestones', ['admin', 'project_manager', 'contractor', 'finance']], ['/contractors', ['admin', 'project_manager', 'engineer', 'finance']]]
  for (const [path, allowed] of gates) for (const role of Object.keys(as)) {
    const { status } = await call(as[role], 'GET', path)
    assert.equal(status === 200, allowed.includes(role), `${role} GET ${path} -> ${status}`)
  }
  const ms = (await call(as.contractor, 'GET', '/milestones')).data.milestones.map(m => m.description)
  assert.deepEqual(ms, ['Mine'], 'contractor sees only its own company milestones')
  assert.equal((await call(as.contractor, 'POST', `/milestones/${theirs._id}/transition`, { to: 'awaiting_evidence' })).status, 404)

  // Only admin/manager create projects.
  const draft = { name: 'New roof', customerName: 'Chitra', type: 'Commercial', capacityKw: 10 }
  for (const role of ['engineer', 'contractor', 'finance']) assert.equal((await call(as[role], 'POST', '/projects', draft)).status, 403, role)
  const created = await call(as.project_manager, 'POST', '/projects', draft)
  assert.equal(created.status, 201, JSON.stringify(created.data))

  // Workflow order: no skipping straight to approval or payment, and payment needs an approved milestone.
  assert.equal((await call(as.admin, 'POST', `/milestones/${mine._id}/transition`, { to: 'pending_approval' })).status, 409)
  assert.equal((await call(as.finance, 'POST', `/milestones/${mine._id}/pay`, { key: randomUUID(), status: 'paid', reference: 'UTR123' })).status, 409)
  assert.equal((await Milestone.findById(mine._id)).status, 'not_due')

  await User.updateOne({ email: 'demo-admin@solarflow.demo' }, { active: false })
  assert.equal((await call(null, 'POST', '/auth/demo', { role: 'admin' })).status, 403, 'a deactivated demo account stays locked')
})
