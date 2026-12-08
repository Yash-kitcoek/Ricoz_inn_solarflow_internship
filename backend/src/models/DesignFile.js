import mongoose from 'mongoose'
const id = mongoose.Schema.Types.ObjectId
export const categories = ['Layout', 'SLD', 'Structural', 'Other']
export const statuses = ['Draft', 'In Review', 'Approved', 'Rejected']
const schema = new mongoose.Schema({
  project: { type: id, ref: 'Project', required: true, index: true },
  title: { type: String, required: true }, category: { type: String, enum: categories, required: true },
  currentVersion: { type: Number, default: 0 }, status: { type: String, enum: statuses, default: 'Draft' },
  createdBy: { type: id, ref: 'User', required: true },
  sharedWith: [{ _id: false, user: { type: id, ref: 'User' }, contractor: { type: id, ref: 'Contractor' }, canComment: Boolean }],
  links: [{ hash: String, version: Number, expiresAt: Date, revokedAt: Date }],
  comments: [{ author: { type: id, ref: 'User' }, text: String, version: Number, createdAt: { type: Date, default: Date.now } }]
}, { timestamps: true })
schema.index({ 'links.hash': 1 }, { sparse: true })
export default mongoose.model('DesignFile', schema)
