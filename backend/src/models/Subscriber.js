import mongoose from 'mongoose';

const subscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 120 },
    source: { type: String, trim: true, default: 'website' },
  },
  { timestamps: true }
);

export default mongoose.model('Subscriber', subscriberSchema);
