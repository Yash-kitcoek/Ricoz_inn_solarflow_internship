import mongoose from 'mongoose'
<<<<<<< HEAD

export const NOTIFICATION_TYPES = ['assigned', 'deadline_approaching', 'overdue', 'status_changed', 'project_update', 'support_request']

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
  type: { type: String, enum: NOTIFICATION_TYPES, required: true },
  title: { type: String, required: true, maxlength: 160 },
  message: { type: String, required: true, maxlength: 500 },
  dedupeKey: { type: String, required: true, maxlength: 200 },
  readAt: { type: Date, default: null }
}, { timestamps: true })

schema.index({ user: 1, dedupeKey: 1 }, { unique: true })
schema.index({ user: 1, readAt: 1, createdAt: -1 })

export default mongoose.models.Notification || mongoose.model('Notification', schema)
=======
const ref = model => ({ type: mongoose.Schema.Types.ObjectId, ref: model, required: true })
const schema = new mongoose.Schema({
  user: ref('User'), project: ref('Project'),
  item: { type: mongoose.Schema.Types.ObjectId, required: true, ref() { return this.lateStatus ? 'NetMeteringApp' : 'PermitItem' } },
  emailState: String, emailNext: Date, emailAttempts: Number,
  dueDate: Date, lateStatus: String,
  type: String, message: String, link: String, readAt: { type: Date, default: null }
}, { timestamps: true })
schema.index({ user: 1, item: 1, dueDate: 1, type: 1 }, { unique: true })
schema.index({ item: 1, lateStatus: 1 }, { unique: true, partialFilterExpression: { lateStatus: { $type: 'string' } } })
schema.index({emailState:1,emailNext:1},{sparse:true})
export default mongoose.model('Notification', schema)
>>>>>>> e9f1572 (feat: structure project into full-stack monorepo with backend API and frontend app)
