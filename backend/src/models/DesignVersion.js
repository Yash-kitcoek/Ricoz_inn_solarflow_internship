import mongoose from 'mongoose'
const schema = new mongoose.Schema({
  file: { type: mongoose.Schema.Types.ObjectId, ref: 'DesignFile', required: true },
  version: { type: Number, required: true }, originalName: String, mime: String, size: Number, note: String,
  storageKey: { type: String, required: true, select: false },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, uploadedAt: { type: Date, default: Date.now }
})
schema.index({ file: 1, version: 1 }, { unique: true })
export default mongoose.model('DesignVersion', schema)
