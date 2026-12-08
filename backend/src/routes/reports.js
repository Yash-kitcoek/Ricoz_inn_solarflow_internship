import { Router } from 'express'
import { z } from 'zod'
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
export default r

