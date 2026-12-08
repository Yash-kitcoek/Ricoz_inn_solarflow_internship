import mongoose from 'mongoose'
export const ROLES = ['admin', 'project_manager', 'engineer', 'contractor', 'finance', 'customer']
const schema = new mongoose.Schema({ name: { type: String, required: true, trim: true, maxlength: 100 }, email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false }, role: { type: String, enum: ROLES, default: 'contractor' }, approved: { type: Boolean, default: false },
  active: { type: Boolean, default: true }, sessionVersion: { type: Number, default: 0 }, emailNotifications: { type: Boolean, default: true },
  resetHash: { type: String, select: false }, resetExpires: Date, adminLease: String, adminLeaseUntil: Date,
  contractor: { type: mongoose.Schema.Types.ObjectId, ref: 'Contractor', default: null } }, { timestamps: true })
schema.methods.toSafe = function () { return { id: this._id, name: this.name, email: this.email, role: this.role, approved: this.approved, active: this.active, emailNotifications: this.emailNotifications, contractor: this.contractor } }
export default mongoose.models.User || mongoose.model('User', schema)
