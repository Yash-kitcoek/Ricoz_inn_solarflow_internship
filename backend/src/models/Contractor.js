import mongoose from 'mongoose'
const schema = new mongoose.Schema({ companyName: { type: String, required: true, trim: true, maxlength: 150 }, contactPerson: { type: String, trim: true }, phone: { type: String, trim: true },
  specialization: { type: String, trim: true }, active: { type: Boolean, default: true } }, { timestamps: true })
schema.add({
  payoutSecrets: { type: Map, of: String, select: false },
  payoutLast4: { type: Map, of: String, select: false }
})
export default mongoose.models.Contractor || mongoose.model('Contractor', schema)
