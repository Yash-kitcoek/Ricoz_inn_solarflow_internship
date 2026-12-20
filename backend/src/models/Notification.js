import mongoose from 'mongoose'
const id = ref => ({ type: mongoose.Schema.Types.ObjectId, ref, default: null })
// Two families share this collection: permit/net-metering reminders (keyed by item + dueDate/lateStatus)
// and task/customer notifications (keyed by dedupeKey).
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  project: id('Project'), task: id('Task'),
  item: { type: mongoose.Schema.Types.ObjectId, ref() { return this.lateStatus ? 'NetMeteringApp' : 'PermitItem' } },
  emailState: String, emailNext: Date, emailAttempts: Number,
  dueDate: Date, lateStatus: String,
  type: String, title: String, message: String, link: String, dedupeKey: String,
  readAt: { type: Date, default: null }
}, { timestamps: true })
schema.index({ user: 1, item: 1, dueDate: 1, type: 1 }, { unique: true, partialFilterExpression: { item: { $type: 'objectId' } } })
schema.index({ item: 1, lateStatus: 1 }, { unique: true, partialFilterExpression: { lateStatus: { $type: 'string' } } })
schema.index({ user: 1, dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } })
schema.index({ user: 1, readAt: 1, createdAt: -1 })
schema.index({emailState:1,emailNext:1},{sparse:true})
export default mongoose.model('Notification', schema)
