import test from 'node:test'
import assert from 'node:assert/strict'
import { checklist, requiredDocs, transition } from '../src/services/netMeteringRules.js'
import { diagnose } from '../src/services/stuck.js'

test('each required document category must be received before Ready to Submit', () => {
  const app = { status: 'Documents Required', history: [], documents: [] }
  for (const kind of requiredDocs) {
    assert.throws(() => transition(app, 'Ready to Submit', null, {}), { status: 400 })
    assert.equal(app.history.length, 0)
    app.documents.push({ kind }, { kind })
  }
  assert.ok(checklist(app).every(doc => doc.received))
  assert.ok(transition(app, 'Ready to Submit', null, {}))
  assert.equal(transition(app, 'Ready to Submit', null, {}), false)
  assert.equal(app.history.length, 1)
})

test('rejection requires a reason and preserves it in history after resubmission', () => {
  const app = { status: 'Under Review', history: [] }
  const user = { _id: 'engineer' }
  assert.throws(() => transition(app, 'Rejected', '  ', user), { status: 400 })
  transition(app, 'Rejected', '  Unclear plan  ', user)
  const submitted = new Date()
  transition(app, 'Submitted', undefined, user, submitted)
  assert.equal(app.rejectionReason, undefined)
  assert.equal(app.history[0].rejectionReason, 'Unclear plan')
  assert.equal(app.history[0].by, user._id)
  assert.equal(app.submittedOn, submitted)
})

test('diagnosis uses the configured day boundary, including zero, and preserves the terminal status', () => {
  const since = new Date('2026-01-01T00:00:00Z')
  const day = since.getTime() + 86400000
  assert.equal(diagnose('Submitted', since, day, { Submitted: 1 }).late, false)
  assert.equal(diagnose('Submitted', since, day, { Submitted: 0 }).late, true)
  assert.equal(diagnose('Connected to Grid', since, day, { 'Connected to Grid': 0 }).late, false)
})
