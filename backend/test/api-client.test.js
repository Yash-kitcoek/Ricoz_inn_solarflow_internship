import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const source = await readFile(new URL('../../frontend/src/lib/api.js', import.meta.url))
// The demo fallback module is swapped for a stub so the client can load from a data URL.
const stubbed = source.toString().replace("from './demoApi'", `from 'data:text/javascript,export const handleDemoRequest = async path => ({ demo: path })'`)
const { api, isDemoMode } = await import('data:text/javascript;base64,' + Buffer.from(stubbed).toString('base64'))

test('client sends JSON and browser-managed multipart to the same-origin proxy', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: true }))
  assert.deepEqual(await api('/projects', { method: 'POST', body: { name: 'Roof' } }), { ok: true })
  const [path, request] = fetch.mock.calls[0].arguments
  assert.equal(path, '/api/projects')
  assert.equal(request.credentials, 'include')
  assert.equal(request.method, 'POST')
  assert.equal(request.headers['Content-Type'], 'application/json')
  assert.equal(request.body, '{"name":"Roof"}')
  const form = new FormData()
  await api('/upload', { method: 'POST', form })
  const multipart = fetch.mock.calls[1].arguments[1]
  assert.equal(multipart.headers, undefined)
  assert.equal(multipart.body, form)
})

test('client preserves API errors and only falls back to demo data when opted in', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'Pending approval' }, { status: 403 }))
  await assert.rejects(api('/auth/login'), { message: 'Pending approval', status: 403 })
  fetch.mock.mockImplementation(async () => new Response('Bad gateway', { status: 502 }))
  // A real deployment surfaces backend outages instead of swapping to fake data.
  await assert.rejects(api('/projects'), { message: 'Request failed (502)', status: 502 })
  assert.equal(isDemoMode(), false)
  // Frontend-only deployments opt in to the in-memory demo API.
  process.env.NEXT_PUBLIC_DEMO_FALLBACK = 'true'
  try {
    assert.deepEqual(await api('/projects'), { demo: '/projects' })
    assert.equal(isDemoMode(), true)
  } finally { delete process.env.NEXT_PUBLIC_DEMO_FALLBACK }
})

test('proxy forwards every API path to the configured backend or local default', async () => {
  const saved = process.env.BACKEND_URL
  try {
    for (const backend of [undefined, 'https://backend.example.test']) {
      if (backend) process.env.BACKEND_URL = backend
      else delete process.env.BACKEND_URL
      const { default: config } = await import('../../frontend/next.config.mjs?backend=' + backend)
      assert.deepEqual(await config.rewrites(), [{
        source: '/api/:path*',
        destination: (backend || 'http://localhost:4000') + '/api/:path*',
      }])
    }
  } finally {
    if (saved === undefined) delete process.env.BACKEND_URL
    else process.env.BACKEND_URL = saved
  }
})
