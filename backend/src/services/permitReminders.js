import { newEmailDelivery } from './email.js'
import PermitItem from '../models/PermitItem.js'
import Notification from '../models/Notification.js'
import { record } from '../models/ActivityLog.js'

export function reminderWindow(now) {
  const today = new Date(now)
  today.setUTCHours(0, 0, 0, 0)
  const end = new Date(today)
  end.setUTCDate(end.getUTCDate() + 4)
  return { today, filter: { status: { $ne: 'Approved' }, assignee: { $ne: null }, dueDate: { $type: 'date', $lt: end } } }
}
export async function runPermitReminders(now = new Date(), actor = { name: 'Permit reminder scheduler' }) {
  const { today, filter } = reminderWindow(now)
  await Notification.init()
  let created = 0
  for await (const item of PermitItem.find(filter).cursor()) {
    const overdue = item.dueDate < today
    const key = { item: item._id, user: item.assignee, type: overdue ? 'permit_overdue' : 'permit_due', dueDate: item.dueDate }
    const message = `${item.title} is ${overdue ? 'overdue' : 'due'} (${item.dueDate.toISOString().slice(0, 10)})`
    try {
      const result = await Notification.updateOne(key, { $setOnInsert: {
        ...key, ...newEmailDelivery(), project: item.project, message, link: '/permits#permit-' + item._id
      } }, { upsert: true })
      if (result.upsertedCount) {
        created++
        await record(actor, item.project, 'sent permit reminder', message)
      }
    } catch (err) {
      if (err.code !== 11000 || !await Notification.exists(key)) throw err
    }
  }
  return created
}
