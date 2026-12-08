import mongoose from 'mongoose'
export const PERMIT_STATUSES = ['Not Started', 'In Progress', 'Submitted', 'Approved', 'Rejected', 'Blocked']
const schema = new mongoose.Schema({ project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true }, title: { type: String, required: true, trim: true, maxlength: 200 },
  dueDate: Date, priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' }, status: { type: String, enum: PERMIT_STATUSES, default: 'Not Started' },
  assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  fromTemplate: Boolean, requiredDocs: [String],
  documents: [{ name: String, file: String, mime: String, uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, uploadedAt: { type: Date, default: Date.now } }],
  reason: { type: String, maxlength: 500 }, approvedOn: Date }, { timestamps: true })
schema.index({ project: 1, title: 1 }, { unique: true, partialFilterExpression: { fromTemplate: true } })
export default mongoose.models.PermitItem || mongoose.model('PermitItem', schema)
