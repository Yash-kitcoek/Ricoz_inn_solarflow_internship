import test from 'node:test'
import assert from 'node:assert/strict'
import PermitItem from '../src/models/PermitItem.js'
import Project from '../src/models/Project.js'
import ActivityLog from '../src/models/ActivityLog.js'
import { applyTemplate, progressPermitting, eligibleAssignees } from '../src/services/permitWorkflow.js'
import { reminderWindow } from '../src/services/permitReminders.js'

test('applying a template preserves existing titles and computes new deadlines from the project start', async t => {
  const project = { _id: 'project', type: 'Commercial', startDate: new Date('2028-02-28T00:00:00Z') }
  const template = { active: true, name: 'Commercial', projectType: 'Commercial', items: [
    { title: 'Existing' }, { title: 'Electrical', defaultDueOffsetDays: 2, priority: 'High', requiredDocs: ['Drawing'] }
  ] }
  t.mock.method(PermitItem, 'init', async () => {})
  const rows = new Map([['Existing', { status: 'Approved' }]])
  t.mock.method(PermitItem, 'updateOne', async (filter, update, options) => {
    assert.equal(filter.project, project._id)
    assert.equal(options.upsert, true)
    if (rows.has(filter.title)) return { upsertedCount: 0 }
    rows.set(filter.title, update.$setOnInsert)
    return { upsertedCount: 1 }
  })
  const log = t.mock.method(ActivityLog, 'create', async () => ({}))
  assert.deepEqual(await applyTemplate({}, project, template), { created: 1, skipped: 1 })
  assert.deepEqual(await applyTemplate({}, project, template), { created: 0, skipped: 2 })
  assert.deepEqual(rows.get('Existing'), { status: 'Approved' })
  const item = rows.get('Electrical')
  assert.equal(item.dueDate.toISOString(), '2028-03-01T00:00:00.000Z')
  assert.deepEqual(item.requiredDocs, ['Drawing'])
  assert.equal(item.priority, 'High')
  assert.equal(log.mock.callCount(), 1)
  await assert.rejects(applyTemplate({}, project, { ...template, active: false }), { status: 404 })
  await assert.rejects(applyTemplate({}, { ...project, type: 'Residential' }, template), { status: 404 })
  await assert.rejects(applyTemplate({}, { ...project, startDate: null }, template), { status: 400 })
})

test('only a nonempty, fully approved checklist advances a Permitting project once', async t => {
  let statuses = [], stage = 'Permitting'
  t.mock.method(PermitItem, 'exists', async f => statuses.some(s => typeof f.status === 'string' ? s === f.status : s !== f.status.$ne))
  t.mock.method(Project, 'updateOne', async (f, update) => {
    if (f.status !== stage) return { modifiedCount: 0 }
    stage = update.$set.status
    return { modifiedCount: 1 }
  })
  const log = t.mock.method(ActivityLog, 'create', async () => ({}))
  await progressPermitting({}, 'p')
  assert.equal(stage, 'Permitting')
  statuses = ['Approved', 'Submitted']
  await progressPermitting({}, 'p')
  assert.equal(stage, 'Permitting')
  statuses = ['Approved', 'Approved']
  await progressPermitting({}, 'p')
  await progressPermitting({}, 'p')
  assert.equal(stage, 'Design')
  stage = 'Planning'
  await progressPermitting({}, 'p')
  assert.equal(stage, 'Planning')
  assert.equal(log.mock.callCount(), 1)
})

test('reminders include overdue items and the entire third UTC day, excluding approved and unassigned items', () => {
  const { today, filter } = reminderWindow(new Date('2026-12-30T21:00:00Z'))
  assert.equal(today.toISOString(), '2026-12-30T00:00:00.000Z')
  assert.deepEqual(filter, {
    dueDate: { $type: 'date', $lt: new Date('2027-01-03T00:00:00Z') },
    assignee: { $ne: null }, status: { $ne: 'Approved' }
  })
})

test('assignee choices include approved admins and scoped permit staff', () => {
  assert.deepEqual(eligibleAssignees({ projectManager: 'manager', engineer: null }), {
    approved: true, $or: [{ role: 'admin' }, { role: { $in: ['project_manager', 'engineer'] }, _id: { $in: ['manager'] } }]
  })
})
