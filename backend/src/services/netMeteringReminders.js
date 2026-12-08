import { newEmailDelivery } from './email.js'
import NetMeteringApp from '../models/NetMeteringApp.js'
import Notification from '../models/Notification.js'
import { record } from '../models/ActivityLog.js'
import { readLimits, diagnose } from './stuck.js'
import { runPermitReminders } from './permitReminders.js'

export async function runLateApplications(now = new Date(), actor = { name: 'Net-metering scheduler' }) {
  const limits = await readLimits()
  await Notification.init()
  let created = 0
  const apps = NetMeteringApp.find({ status: { $ne: 'Connected to Grid' } }).populate('project', 'projectManager code')
  for await (const app of apps.cursor()) {
    if (!app.project?.projectManager || !diagnose(app.status, app.statusChangedAt, now, limits).late) continue
    const key = { item: app._id, lateStatus: app.status }
    const message = `${app.project.code}: ${app.utility} is over the limit for ${app.status}.`
    try {
      const result = await Notification.updateOne(key, { $setOnInsert: {
        ...key, ...newEmailDelivery(), user: app.project.projectManager, project: app.project._id, type: 'net_metering_late_' + app.status,
        message, link: '/net-metering#application-' + app.id
      } }, { upsert: true })
      if (result.upsertedCount) {
        created++
        await record(actor, app.project._id, 'sent late net-metering notification', message)
      }
    } catch (err) {
      if (err.code !== 11000 || !await Notification.exists(key)) throw err
    }
  }
  return created
}
export async function runReminders(now, actor) {
  const [permits, applications] = await Promise.all([runPermitReminders(now, actor), runLateApplications(now, actor)])
  return permits + applications
}
