import mongoose from 'mongoose'
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  projectType: { type: String, enum: ['Residential', 'Commercial'], required: true },
  jurisdiction: String,
  items: [{ _id: false, title: String, defaultDueOffsetDays: Number, priority: String, requiredDocs: [String] }],
  active: { type: Boolean, default: true }
}, { timestamps: true })
export default mongoose.model('PermitTemplate', schema)
