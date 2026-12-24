import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actorName: { type: String, default: 'Admin', trim: true },
    action: { type: String, required: true, trim: true },
    targetType: { type: String, default: '', trim: true },
    targetId: { type: String, default: '', trim: true },
    summary: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

auditLogSchema.statics.record = async function ({ user, action, targetType = '', targetId = '', summary }) {
  try {
    await this.create({
      actorId: user?._id,
      actorName: user?.name || user?.email || 'Admin',
      action,
      targetType,
      targetId: String(targetId || ''),
      summary: String(summary || '').slice(0, 500),
    });
  } catch (err) {
    console.error('AuditLog write failed:', err.message);
  }
};

export default mongoose.model('AuditLog', auditLogSchema);
