import PermitItem from '../models/PermitItem.js'
import Project from '../models/Project.js'
import User from '../models/User.js'
import { record } from '../models/ActivityLog.js'
import { AppError } from '../utils/AppError.js'

export function eligibleAssignees(project) {
  return { approved: true, $or: [{ role: 'admin' }, {
    role: { $in: ['project_manager', 'engineer'] },
    _id: { $in: [project.projectManager, project.engineer].filter(Boolean) }
  }] }
}
export function assignees(project) {
  return User.find(eligibleAssignees(project)).select('name').sort({ name: 1 })
}

export async function applyTemplate(user, project, template) {
  if (!template?.active || template.projectType !== project.type) throw new AppError(404, 'Applicable template not found')
  if (!project.startDate) throw new AppError(400, 'Set a project start date first')
  await PermitItem.init()
  let created = 0
  for (const row of template.items) {
    const dueDate = new Date(project.startDate)
    dueDate.setUTCDate(dueDate.getUTCDate() + row.defaultDueOffsetDays)
    const key = { project: project._id, title: row.title }
    try {
      const result = await PermitItem.updateOne(key, { $setOnInsert: {
        ...key, fromTemplate: true, dueDate, priority: row.priority, requiredDocs: row.requiredDocs,
        createdAt: new Date(), updatedAt: new Date()
      } }, { upsert: true, timestamps: false })
      created += result.upsertedCount
    } catch (err) {
      if (err.code !== 11000 || !await PermitItem.exists(key)) throw err
    }
  }
  if (created) await record(user, project._id, 'applied permit template', `${template.name} (${created} added)`)
  return { created, skipped: template.items.length - created }
}

export async function progressPermitting(user, project) {
  if (!await PermitItem.exists({ project, status: 'Approved' }) || await PermitItem.exists({ project, status: { $ne: 'Approved' } })) return
  const result = await Project.updateOne({ _id: project, status: 'Permitting' }, { $set: { status: 'Design' } })
  if (result.modifiedCount) await record(user, project, 'advanced project to Design', 'All permit items approved')
}
