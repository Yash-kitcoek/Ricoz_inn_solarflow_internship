import { Router } from 'express'
import User, { ROLES } from '../models/User.js'
import Project from '../models/Project.js'
import PermitItem from '../models/PermitItem.js'
import NetMeteringApp from '../models/NetMeteringApp.js'
import Milestone from '../models/Milestone.js'
<<<<<<< HEAD
import CustomerRequest from '../models/CustomerRequest.js'
=======
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
import { authenticate, authorize } from '../middleware/auth.js'
import { accessibleProjectIds, scopeFilter } from '../services/access.js'
import { diagnose, readLimits } from '../services/stuck.js'
import { asyncHandler } from '../utils/AppError.js'
<<<<<<< HEAD
const r = Router(); r.use(authenticate, authorize('project_manager', 'engineer', 'contractor', 'finance'))
=======
const r = Router(); r.use(authenticate, authorize(...ROLES))
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
r.get('/', asyncHandler(async (req, res) => {
  const ids = await accessibleProjectIds(req.user), staff = ['admin', 'project_manager', 'engineer'].includes(req.user.role), pf = scopeFilter(ids), now = new Date()
  const msFilter = req.user.role === 'contractor' ? { contractor: req.user.contractor ?? null } : pf
  const requestsFilter = staff ? { ...pf, status: { $in: ['Open', 'In Progress'] } } : { _id: null }
  const [total, active, openPermits, overduePermits, apps, owed] = await Promise.all([
    Project.countDocuments({ archived: false, ...scopeFilter(ids, '_id') }), Project.countDocuments({ archived: false, status: 'Installation in Progress', ...scopeFilter(ids, '_id') }),
    staff ? PermitItem.countDocuments({ ...pf, status: { $ne: 'Approved' } }) : 0, staff ? PermitItem.countDocuments({ ...pf, status: { $ne: 'Approved' }, dueDate: { $lt: new Date(now).setUTCHours(0,0,0,0) } }) : 0,
    staff ? NetMeteringApp.find({ ...pf, status: { $nin: ['Connected to Grid'] } }).populate('project', 'code name') : [],
    Milestone.aggregate([{ $match: { ...msFilter, status: { $ne: 'paid' } } }, { $group: { _id: null, sum: { $sum: '$amount' } } }]) ])
<<<<<<< HEAD
  const [openCustomerRequests, recentCustomerRequests] = staff ? await Promise.all([
    CustomerRequest.countDocuments(requestsFilter),
    CustomerRequest.find(requestsFilter).sort({ createdAt: -1 }).limit(5).populate('customer', 'name').populate('project', 'code name')
  ]) : [0, []]
  const diag = apps.map(a => ({ id: a._id, project: a.project, utility: a.utility, status: a.status, ...diagnose(a.status, a.statusChangedAt) }))
  res.json({ totalProjects: total, activeInstallations: active, openPermitItems: openPermits, overduePermitItems: overduePermits, pendingNetMetering: apps.filter(a => a.status !== 'Approved').length,
    stuckApplications: diag.filter(d => d.late).sort((a, b) => b.days - a.days).slice(0, 5), unpaidMilestoneAmount: owed[0]?.sum ?? 0,
    openCustomerRequests, recentCustomerRequests })
=======
  const limits = staff ? await readLimits() : undefined
  const diag = apps.map(a => ({ id: a._id, project: a.project, utility: a.utility, status: a.status, ...diagnose(a.status, a.statusChangedAt, now, limits) }))
  let admin
  if (req.user.role === 'admin') {
    const [pendingUsers, awaitingApproval, payouts] = await Promise.all([
      User.countDocuments({ approved:false, active:{ $ne:false } }), Milestone.countDocuments({status:'pending_approval'}),
      Milestone.aggregate([{ $match:{ status:{ $in:['approved_for_payment','processing','failed','paid'] } } },
        { $group:{ _id:'$status', netPaise:{ $sum:'$breakdown.netPaise' }, withoutBreakdown:{ $sum:{ $cond:[{ $eq:[{ $ifNull:['$breakdown',null] },null] },1,0] } } } }])
    ])
    admin = { pendingUsers,awaitingApproval,lateApplications:diag.filter(d=>d.late).length,payouts }
  }
  res.json({ admin, totalProjects: total, activeInstallations: active, openPermitItems: openPermits, overduePermitItems: overduePermits, pendingNetMetering: apps.filter(a => a.status !== 'Approved').length,
    stuckApplications: diag.filter(d => d.late).sort((a, b) => b.days - a.days).slice(0, 5), unpaidMilestoneAmount: owed[0]?.sum ?? 0 })
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
}))
export default r
