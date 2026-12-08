import mongoose from 'mongoose'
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

