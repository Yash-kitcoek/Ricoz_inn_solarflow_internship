import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'

test('scoped net-metering documents, admin limits and one manager alert per late status', { skip: !process.env.TEST_MONGODB_URI }, async t => {
  const uri = new URL(process.env.TEST_MONGODB_URI)
  uri.pathname = '/solarflow_test_' + randomUUID().replaceAll('-', '')
  process.env.MONGODB_URI = uri.href
  process.env.JWT_SECRET = randomUUID()
  process.env.NODE_ENV = 'test'
  process.env.UPLOAD_DIR = await mkdtemp(path.join(os.tmpdir(), 'nm-docs-'))
  const { default: app } = await import('../src/app.js')
  await mongoose.connect(uri.href)
  const server = app.listen(0, '127.0.0.1')
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
    await rm(process.env.UPLOAD_DIR, { recursive: true, force: true })
  })
  await Promise.all(Object.values(mongoose.models).map(m => m.init()))
  const { Project, User, NetMeteringApp } = mongoose.models
  const [admin, pm, outsider] = await Promise.all(['admin', 'project_manager', 'engineer'].map(role =>
    User.create({ name: role, role, email: role + '@example.test', approved: true, passwordHash: 'unused' })))
  const project = await Project.create({ code: 'TEST', name: 'Roof', customerName: 'Owner', type: 'Residential', capacityKw: 4, projectManager: pm._id })
  async function request(user, method, route, status, body) {
    const headers = { cookie: 'token=' + jwt.sign({ sub: user.id }, process.env.JWT_SECRET) }
    if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json'
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api' + route, {
      method, headers, body: body instanceof FormData ? body : JSON.stringify(body)
    })
    const data = response.headers.get('content-type')?.includes('application/json') ? await response.json() : await response.text()
    assert.equal(response.status, status, method + ' ' + route + ' ' + JSON.stringify(data).slice(0, 250))
    return data
  }
  const settings = '/settings/net-metering-limits'
  await request(pm, 'GET', settings, 403)
  await request(pm, 'PUT', settings, 403, { limits: { Submitted: 0 } })
  assert.equal((await request(admin, 'GET', settings, 200)).limits.Submitted, 18)
  for (const limits of [{ Submitted: -1 }, { Submitted: 0.5 }, { Unknown: 4 }, { 'Connected to Grid': 1 }]) {
    await request(admin, 'PUT', settings, 400, { limits })
  }
  await request(admin, 'PUT', settings, 200, { limits: { Submitted: 0 } })
  const { limits } = await request(admin, 'GET', settings, 200)
  assert.equal(limits.Submitted, 0)
  assert.equal(limits.Approved, 10)
  const { application } = await request(pm, 'POST', '/net-metering', 201, { project: project.id, utility: 'Utility' })
  const base = '/net-metering/' + application._id
  await request(outsider, 'PATCH', base, 404, { notes: 'denied' })
  const updated = await request(pm, 'PATCH', base, 200, { applicationNumber: 'U-1', expectedBy: '2027-01-10', notes: 'Filed online' })
  assert.equal(updated.application.applicationNumber, 'U-1')
  await request(pm, 'PATCH', base, 400, { rejectionReason: 'Unexpected' })
  const status = (value, code = 200, extra = {}) => request(pm, 'PATCH', base + '/status', code, { status: value, ...extra })
  await status('Ready to Submit', 400)
  await status('Rejected', 400)
  const pdf = '%PDF-1.4\nTest'
  function file(bytes) {
    const body = new FormData()
    body.append('document', new Blob([bytes], { type: 'application/pdf' }), 'plan.pdf')
    return body
  }
  for (const { kind } of application.checklist) {
    const route = base + '/documents/' + encodeURIComponent(kind)
    await request(outsider, 'POST', route, 404, file(pdf))
    await request(pm, 'POST', route, 400, file('invalid'))
    await request(pm, 'POST', route, 201, file(pdf))
  }
  const ready = (await status('Ready to Submit')).application
  assert.equal(ready.documents.length, 4)
  const download = base + '/documents/' + ready.documents[0]._id
  await request(outsider, 'GET', download, 404)
  assert.equal(await request(pm, 'GET', download, 200), pdf)
  await status('Submitted')
  const age = () => NetMeteringApp.updateOne({ _id: application._id }, { statusChangedAt: new Date(Date.now() - 2 * 864e5) })
  const run = () => request(admin, 'POST', '/notifications/run-reminders', 200)
  await age()
  assert.equal((await request(pm, 'GET', '/net-metering', 200)).applications[0].diagnosis.late, true)
  assert.equal((await request(pm, 'GET', '/dashboard', 200)).stuckApplications.length, 1)
  assert.equal((await Promise.all([run(), run()])).reduce((n, r) => n + r.created, 0), 1)
  const [notice] = (await request(pm, 'GET', '/notifications', 200)).notifications
  assert.equal(notice.link, '/net-metering#application-' + application._id)
  await request(pm, 'PATCH', '/notifications/' + notice._id + '/read', 200)
  assert.equal((await run()).created, 0)
  assert.equal((await request(admin, 'GET', '/notifications', 200)).notifications.length, 0)
  await status('Rejected', 200, { rejectionReason: 'Unreadable plan' })
  await age()
  assert.equal((await run()).created, 0)
  await request(admin, 'PUT', settings, 200, { limits: { Rejected: 1 } })
  assert.equal((await run()).created, 1)
  await status('Submitted')
  await age()
  assert.equal((await run()).created, 0)
  const history = (await request(pm, 'GET', '/net-metering', 200)).applications[0].history
  assert.equal(history.at(-2).rejectionReason, 'Unreadable plan')
  assert.equal(history.at(-2).by.name, pm.name)
  await NetMeteringApp.collection.updateOne({ _id: new mongoose.Types.ObjectId(application._id) }, {
    $set: { status: 'Rejected', history: [{ status: 'Rejected', at: new Date() }] }, $unset: { rejectionReason: '' }
  })
  const repaired = await request(pm, 'PATCH', base, 200, { rejectionReason: 'Legacy rejection' })
  assert.equal(repaired.application.history.at(-1).rejectionReason, 'Legacy rejection')
})
