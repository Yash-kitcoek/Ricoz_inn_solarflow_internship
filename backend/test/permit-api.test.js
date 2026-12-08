import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'

// Use a new database and upload directory for each run.
test('permit automation through authenticated Express routes', { skip: !process.env.TEST_MONGODB_URI }, async t => {
  const uri = new URL(process.env.TEST_MONGODB_URI)
  uri.pathname = '/solarflow_test_' + randomUUID().replaceAll('-', '')
  process.env.MONGODB_URI = uri.href
  process.env.JWT_SECRET = randomUUID()
  process.env.NODE_ENV = 'test'
  process.env.UPLOAD_DIR = await mkdtemp(path.join(os.tmpdir(), 'permit-docs-'))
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
  const { User, Project, PermitItem, Notification } = mongoose.models
  const [admin, pm, engineer, outsider, finance] = await Promise.all(['admin', 'project_manager', 'engineer', 'engineer', 'finance'].map((role, i) =>
    User.create({ name: role, email: i + '@example.test', passwordHash: 'unused', role, approved: true })))
  const project = await Project.create({ code: 'QA', name: 'Roof', customerName: 'Owner', type: 'Residential', capacityKw: 4,
    startDate: new Date(), projectManager: pm._id, engineer: engineer._id, status: 'Permitting' })
  async function request(user, method, route, status, body) {
    const headers = user ? { cookie: 'token=' + jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET) } : {}
    if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json'
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api' + route, {
      method, headers, body: body instanceof FormData ? body : JSON.stringify(body)
    })
    const data = res.headers.get('content-type')?.includes('application/json') ? await res.json() : await res.text()
    assert.equal(res.status, status, method + ' ' + route + ' ' + JSON.stringify(data).slice(0, 300))
    return data
  }
  const fields = { name: 'Rooftop', projectType: 'Residential', items: [
    { title: 'Site review', defaultDueOffsetDays: 0, requiredDocs: ['Site plan'] },
    { title: 'Electrical permit', defaultDueOffsetDays: 8, priority: 'High' }
  ] }
  await request(pm, 'POST', '/permit-templates', 403, fields)
  const { template } = await request(admin, 'POST', '/permit-templates', 201, fields)
  const templates = '/permit-templates/' + template._id
  await request(admin, 'GET', templates, 200)
  await request(admin, 'PATCH', templates, 200, { jurisdiction: 'City' })
  await request(engineer, 'GET', '/permit-templates', 403)
  const base = '/projects/' + project.id
  assert.equal((await request(pm, 'GET', base + '/permit-templates', 200)).templates.length, 1)
  const apply = () => request(pm, 'POST', base + '/apply-template', 200, { templateId: template._id })
  const runs = await Promise.all([apply(), apply()])
  assert.equal(runs.reduce((n, r) => n + r.created, 0), 2)
  assert.deepEqual(await apply(), { created: 0, skipped: 2 })
  await request(engineer, 'POST', base + '/apply-template', 403, { templateId: template._id })
  await request(outsider, 'GET', '/permits?project=' + project.id, 404)
  await request(finance, 'GET', '/permits', 403)
  const list = await request(pm, 'GET', '/permits', 200)
  assert.equal(list.items.length, 2)
  const item = list.items.find(row => row.title === 'Site review')
  const itemPath = '/permits/' + item._id
  await request(pm, 'PATCH', itemPath, 404, { assignee: outsider.id })
  await request(pm, 'PATCH', itemPath, 200, { assignee: engineer.id })
  function file(mime, data) {
    const form = new FormData()
    form.append('document', new Blob([data], { type: mime }), 'site-plan')
    return form
  }
  const pdf = '%PDF-1.4\nplan'
  await request(pm, 'POST', itemPath + '/documents', 400, file('image/png', pdf))
  await request(pm, 'POST', itemPath + '/documents', 400, file('text/plain', pdf))
  await request(pm, 'POST', itemPath + '/documents', 400, file('application/pdf', Buffer.alloc(10 * 1024 * 1024 + 1)))
  await request(outsider, 'POST', itemPath + '/documents', 404, file('application/pdf', pdf))
  await request(engineer, 'POST', itemPath + '/documents', 201, file('application/pdf', pdf))
  const png = Buffer.alloc(10 * 1024 * 1024)
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(png)
  await request(engineer, 'POST', itemPath + '/documents', 201, file('image/png', png))
  await request(engineer, 'POST', itemPath + '/documents', 201, file('image/jpeg', Buffer.from([255, 216, 255, 224])))
  const doc = (await PermitItem.findById(item._id)).documents[0]
  const download = itemPath + '/documents/' + doc.id
  await request(null, 'GET', download, 401)
  await request(outsider, 'GET', download, 404)
  assert.equal(await request(engineer, 'GET', download, 200), pdf)
  await request(pm, 'POST', '/notifications/run-reminders', 403)
  const run = () => request(admin, 'POST', '/notifications/run-reminders', 200)
  assert.equal((await run()).created, 1)
  assert.equal((await run()).created, 0)
  const [notice] = (await request(engineer, 'GET', '/notifications', 200)).notifications
  assert.equal(notice.type, 'permit_due')
  assert.equal((await request(admin, 'GET', '/notifications', 200)).notifications.length, 0)
  await request(pm, 'PATCH', '/notifications/' + notice._id + '/read', 404)
  assert.ok((await request(engineer, 'PATCH', '/notifications/' + notice._id + '/read', 200)).notification.readAt)
  await request(pm, 'PATCH', itemPath, 200, { dueDate: '2020-01-01' })
  assert.equal((await run()).created, 1)
  assert.equal(await Notification.countDocuments({ type: 'permit_overdue' }), 1)
  for (const row of list.items) await request(engineer, 'PATCH', '/permits/' + row._id, 200, { status: 'Approved' })
  assert.equal((await Project.findById(project.id)).status, 'Design')
  assert.equal((await run()).created, 0)
  await request(admin, 'DELETE', templates, 200)
  await request(admin, 'GET', templates, 404)
})
