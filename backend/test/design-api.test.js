import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm, readdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'

test('versioned designs, project and file permissions, review and version-pinned external links', { skip: !process.env.TEST_MONGODB_URI }, async t => {
  const uri = new URL(process.env.TEST_MONGODB_URI)
  uri.pathname = '/design_test_' + randomUUID().replaceAll('-', '')
  process.env.MONGODB_URI = uri.href
  process.env.JWT_SECRET = randomUUID()
  process.env.NODE_ENV = 'test'
  process.env.UPLOAD_DIR = await mkdtemp(path.join(os.tmpdir(), 'design-files-'))
  const { default: app } = await import('../src/app.js')
  await mongoose.connect(uri.href)
  const server = app.listen(0, '127.0.0.1')
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
    await rm(process.env.UPLOAD_DIR, { recursive: true, force: true })
  })
  const { Project, User, Contractor, DesignFile } = mongoose.models
  const c = await Contractor.create({ companyName: 'Builder' })
  const [admin, pm, eng, contractor, other, finance] = await Promise.all(['admin','project_manager','engineer','contractor','contractor','finance'].map((role, i) =>
    User.create({ name: role, role, email: i + '@example.test', approved: true, passwordHash: 'unused', contractor: i === 3 ? c._id : null })))
  const p = await Project.create({ code: 'QA', name: 'Roof', customerName: 'Owner', type: 'Residential', capacityKw: 2, projectManager: pm._id, engineer: eng._id })
  async function req(user, method, route, expected, body) {
    const headers = user ? { cookie: 'token=' + jwt.sign({ sub: user.id }, process.env.JWT_SECRET) } : {}
    if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json'
    const res = await fetch('http://127.0.0.1:' + server.address().port + route, { method, headers, body: body instanceof FormData ? body : JSON.stringify(body) })
    const data = res.headers.get('content-type')?.includes('application/json') ? await res.json() : await res.text()
    assert.equal(res.status, expected, method + ' ' + route.split('/design-shares/')[0] + ' ' + JSON.stringify(data).slice(0, 180))
    return { data, headers: res.headers }
  }
  function upload(bytes = '%PDF-1.7 original', name = 'plan.pdf') {
    const form = new FormData()
    form.append('file', new Blob([bytes]), name)
    return form
  }
  const root = '/api/designs', create = root + '?project=' + p.id + '&category=Layout&title=Roof'
  await req(contractor, 'POST', create, 403, upload())
  await req(pm, 'POST', create, 400, upload('bad'))
  await req(pm, 'POST', create, 400, upload('%PDF-1', 'layout.svg'))
  await req(pm, 'POST', create, 400, upload(Buffer.alloc(50 * 1024 * 1024 + 1)))
  const first = (await req(eng, 'POST', create, 201, upload())).data
  const base = root + '/' + first.id, versions = base + '/versions', download = versions + '/1/download'
  assert.equal(first.version, 1)
  assert.equal((await req(pm, 'POST', versions, 201, upload('%PDF-1.7 revised'))).data.version, 2)
  const details = async user => (await req(user, 'GET', versions, 200)).data
  const list = await details(pm)
  assert.deepEqual(list.versions.map(v => v.version), [2,1])
  assert.ok(!JSON.stringify(list).includes('storageKey'))
  assert.equal((await req(pm, 'GET', download, 200)).data, '%PDF-1.7 original')
  assert.match((await req(pm, 'GET', download + '?preview=1', 200)).headers.get('content-disposition'), /^inline;/)
  await req(null, 'GET', download, 401)
  for (const user of [contractor, other, finance]) await req(user, 'GET', versions, 404)
  await req(eng, 'DELETE', base, 403)
  const status = (user, target, code, extra = {}) => req(user, 'PATCH', base + '/status', code, { status: target, version: 2, ...extra })
  await status(pm, 'Approved', 409)
  await status(eng, 'In Review', 200)
  await status(eng, 'Approved', 403)
  await status(pm, 'Rejected', 400)
  await status(pm, 'Rejected', 200, { comment: 'Fix panel spacing' })
  assert.equal((await details(pm)).comments[0].version, 2)
  await status(pm, 'In Review', 200)
  await status(admin, 'Approved', 200)
  const grant = async (user, rows, code) => req(user, 'PUT', base + '/sharing', code, { revision: (await details(pm)).sharingRevision, sharedWith: rows })
  await grant(eng, [], 403)
  await grant(pm, [{ contractor: c.id, canComment: false }, { user: finance.id, canComment: true }], 200)
  await req(pm, 'PUT', base + '/sharing', 409, { revision: 0, sharedWith: [] })
  const shared = (await req(contractor, 'GET', root, 200)).data.files
  assert.deepEqual(shared.map(f => f._id), [first.id])
  assert.equal((await req(other, 'GET', root, 200)).data.files.length, 0)
  await req(other, 'GET', download, 404)
  assert.ok(!(await details(contractor)).links)
  await req(contractor, 'GET', download, 200)
  await req(contractor, 'POST', versions, 403, upload())
  await req(contractor, 'POST', base + '/comments', 403, { version: 1, text: 'Denied' })
  await req(finance, 'POST', base + '/comments', 201, { version: 1, text: 'Question' })
  await grant(pm, [{ contractor: c.id, canComment: true }], 200)
  await req(finance, 'GET', download, 404)
  await req(contractor, 'POST', base + '/comments', 201, { version: 2, text: 'Reviewed' })
  const future = new Date(Date.now() + 86400000)
  await req(contractor, 'POST', base + '/links', 403, { version: 2, expiresAt: future })
  const link = (await req(pm, 'POST', base + '/links', 201, { version: 2, expiresAt: future })).data.path
  const uploads = await Promise.all([3,4].map(n => req(eng, 'POST', versions, 201, upload('%PDF-1.7 update' + n))))
  assert.deepEqual(uploads.map(r => r.data.version).sort(), [3,4])
  const revised = await details(pm)
  assert.equal(revised.file.status, 'Draft')
  assert.equal(revised.file.currentVersion, 4)
  await status(pm, 'In Review', 409)
  assert.equal((await req(null, 'GET', link, 200)).data, '%PDF-1.7 revised')
  await req(pm, 'DELETE', base + '/links/' + revised.links[0]._id, 200)
  await req(null, 'GET', link, 404)
  const expiring = (await req(pm, 'POST', base + '/links', 201, { version: 1, expiresAt: future })).data.path
  await DesignFile.updateOne({ _id: first.id }, { $set: { 'links.1.expiresAt': new Date(0) } })
  await req(null, 'GET', expiring, 404)
  await grant(pm, [], 200)
  await req(contractor, 'GET', download, 404)
  await req(pm, 'DELETE', base, 200)
  await req(pm, 'GET', versions, 404)
  assert.deepEqual(await readdir(path.join(process.env.UPLOAD_DIR, 'designs')), [])
})
