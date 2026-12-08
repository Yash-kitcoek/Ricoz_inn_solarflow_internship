import { Router } from 'express'
import { z } from 'zod'
<<<<<<< HEAD
import DailyReportNote from '../models/DailyReportNote.js'
import Task from '../models/Task.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { accessibleProjectIds, assertProject } from '../services/access.js'
import { isStaffTaskViewer, taskId, taskScopeFilter } from '../services/taskRules.js'
import { dailyTaskGroups, dateBounds } from '../services/reports.js'
import { AppError, asyncHandler } from '../utils/AppError.js'

const r = Router()
r.use(authenticate, authorize('project_manager', 'engineer', 'contractor', 'finance'))

const querySchema = z.object({ date: z.string().date(), assignee: taskId.optional() }).strict()
const noteSchema = z.object({
  date: z.string().date(),
  note: z.string().trim().min(2, 'Enter an operational note').max(2000),
  project: taskId.nullable().optional()
}).strict()

async function reportData(user, date, assignee) {
  const scope = await taskScopeFilter(user)
  const filters = [scope]
  if (assignee && isStaffTaskViewer(user)) filters.push({ assignedTo: assignee })
  const tasks = await Task.find({ $and: filters })
    .populate('assignedTo', 'name role')
    .populate('project', 'code name')
    .sort({ dueDate: 1, createdAt: -1 })
  const groups = dailyTaskGroups(tasks, date)
  const { start, end } = dateBounds(date)

  let noteFilter
  if (user.role === 'admin') noteFilter = { date: { $gte: start, $lt: end } }
  else if (isStaffTaskViewer(user)) {
    const projectIds = await accessibleProjectIds(user)
    noteFilter = { date: { $gte: start, $lt: end }, $or: [
      { createdBy: user._id, project: null },
      ...(projectIds?.length ? [{ project: { $in: projectIds } }] : [])
    ] }
  } else noteFilter = { date: { $gte: start, $lt: end }, createdBy: user._id }
  const notes = await DailyReportNote.find(noteFilter)
    .populate('createdBy', 'name')
    .populate('project', 'code name')
    .sort({ createdAt: -1 })
  return { tasks, groups, notes }
}

function csvCell(value) {
  const text = value == null ? '' : String(value)
  return `"${text.replace(/"/g, '""')}"`
}

function reportCsv(date, groups, notes) {
  const header = ['section', 'task', 'description', 'assignee', 'project', 'priority', 'status', 'due date', 'created at']
  const rows = [header]
  for (const [section, tasks] of Object.entries(groups)) {
    for (const task of tasks) rows.push([
      section.replace(/Tasks$/, ''),
      task.title,
      task.description,
      task.assignedTo?.name,
      task.project ? `${task.project.code} ${task.project.name}` : '',
      task.priority,
      task.status,
      task.dueDate?.toISOString?.().slice(0, 10) ?? task.dueDate,
      task.createdAt?.toISOString?.() ?? task.createdAt
    ])
  }
  for (const note of notes) rows.push(['Operational note', note.note, '', note.createdBy?.name, note.project ? `${note.project.code} ${note.project.name}` : '', '', '', '', note.createdAt?.toISOString?.() ?? note.createdAt])
  return `Report date,${csvCell(date)}\r\n${rows.map(row => row.map(csvCell).join(',')).join('\r\n')}\r\n`
}

r.get('/daily.csv', validate(querySchema, 'query'), asyncHandler(async (req, res) => {
  const { date, assignee } = req.query
  const { groups, notes } = await reportData(req.user, date, assignee)
  res.type('text/csv; charset=utf-8')
    .set('Content-Disposition', `attachment; filename="solarflow-daily-report-${date}.csv"`)
    .send(reportCsv(date, groups, notes))
}))

r.get('/daily', validate(querySchema, 'query'), asyncHandler(async (req, res) => {
  const { date, assignee } = req.query
  const { tasks, groups, notes } = await reportData(req.user, date, assignee)
  const metrics = {
    completed: groups.completedTasks.length,
    pending: groups.pendingTasks.length,
    overdue: groups.overdueTasks.length,
    blocked: groups.blockedTasks.length
  }
  res.json({ date, dataAvailable: tasks.length > 0, taskRecords: tasks.length, metrics, ...groups, notes })
}))

r.post('/daily/notes', authorize('admin', 'project_manager', 'engineer'), validate(noteSchema), asyncHandler(async (req, res) => {
  const { start } = dateBounds(req.body.date)
  if (req.body.project) await assertProject(req.user, req.body.project)
  const note = await DailyReportNote.create({
    date: start,
    note: req.body.note,
    project: req.body.project ?? null,
    createdBy: req.user._id
  })
  await note.populate('createdBy', 'name')
  await note.populate('project', 'code name')
  res.status(201).json({ note })
}))

=======
import Project from '../models/Project.js'
import PermitItem from '../models/PermitItem.js'
import Milestone from '../models/Milestone.js'
import ActivityLog from '../models/ActivityLog.js'
import { ROLES } from '../models/User.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { oid } from '../utils/schemas.js'
import { asyncHandler } from '../utils/AppError.js'
import { accessibleProjectIds, scopeFilter } from '../services/access.js'
import { csv, auditFilter } from '../services/reporting.js'

export const audit = Router()
audit.use(authenticate, authorize('admin'))
const filters = z.object({ project: oid.optional(), user: oid.optional(), action: z.string().trim().min(1).max(150).optional(),
  from: z.coerce.date().optional(), to: z.coerce.date().optional(), page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25) }).strict().refine(q => !q.from || !q.to || q.to > q.from, 'Invalid date range')
const events = filter => ActivityLog.find(filter).sort({ at:-1, _id:-1 }).populate('project','name code')
audit.get('/', validate(filters,'query'), asyncHandler(async (req,res) => {
  const filter = auditFilter(req.query), {page,limit} = req.query
  const [total,entries] = await Promise.all([ActivityLog.countDocuments(filter),events(filter).skip((page-1)*limit).limit(limit)])
  res.json({entries,total,page,limit})
}))
audit.get('/export.csv',validate(filters,'query'),asyncHandler(async (req,res) => {
  await csv(res,'audit.csv',['Time UTC','Project','Actor ID','Actor','Action','Detail'],events(auditFilter(req.query)).cursor(),
    e => [e.at.toISOString(),e.project?.code,e.actor,e.actorName,e.action,e.detail])
}))
const r = Router()
r.use(authenticate)
r.get('/projects.csv',authorize(...ROLES),asyncHandler(async (req,res) => {
  const filter = scopeFilter(await accessibleProjectIds(req.user),'_id')
  await csv(res,'projects.csv',['Code','Project','Customer','Status','Capacity kW'],Project.find(filter).cursor(),p => [p.code,p.name,p.customerName,p.status,p.capacityKw])
}))
r.get('/permits.csv',authorize('admin','project_manager','engineer'),asyncHandler(async (req,res) => {
  const filter = scopeFilter(await accessibleProjectIds(req.user))
  await csv(res,'permits.csv',['Project','Item','Status','Due UTC','Assignee'],PermitItem.find(filter).populate('project','code').populate('assignee','name').cursor(),
    p => [p.project?.code,p.title,p.status,p.dueDate?.toISOString(),p.assignee?.name])
}))
r.get('/payments.csv',authorize('admin','finance','project_manager','contractor'),asyncHandler(async (req,res) => {
  const filter = scopeFilter(await accessibleProjectIds(req.user))
  if (req.user.role === 'contractor') filter.contractor = req.user.contractor
  await csv(res,'payments.csv',['Project','Contractor','Milestone','Status','Amount INR','Net INR','Reference'],Milestone.find(filter).populate('project','code').populate('contractor','companyName').cursor(),
    m => [m.project?.code,m.contractor?.companyName,m.description,m.status,m.amount,m.breakdown ? (m.breakdown.netPaise/100).toFixed(2) : '',m.payment?.reference])
}))
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
export default r
