import mongoose from 'mongoose';

const inquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    email: { type: String, trim: true, lowercase: true, maxlength: 120, default: '' },
    message: { type: String, required: true, trim: true, maxlength: 1500 },
    status: { type: String, enum: ['NEW', 'IN_PROGRESS', 'RESOLVED'], default: 'NEW', index: true },
    adminNote: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

inquirySchema.index({ createdAt: -1 });

export default mongoose.model('Inquiry', inquirySchema);
