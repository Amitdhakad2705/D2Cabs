import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 24 },
    description: { type: String, trim: true, maxlength: 160, default: '' },
    discountType: { type: String, enum: ['percent', 'flat'], default: 'percent' },
    discountValue: { type: Number, required: true, min: 1 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, default: null },
    usageLimit: { type: Number, default: 0, min: 0 },
    usedCount: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

couponSchema.methods.computeDiscount = function (orderAmount) {
  if (!this.active) return { ok: false, reason: 'This promo code is currently inactive.' };
  if (this.expiresAt && new Date(this.expiresAt).getTime() < Date.now()) {
    return { ok: false, reason: 'This promo code has expired.' };
  }
  if (this.usageLimit > 0 && this.usedCount >= this.usageLimit) {
    return { ok: false, reason: 'This promo code has reached its usage limit.' };
  }
  if (orderAmount < (this.minOrderAmount || 0)) {
    return { ok: false, reason: `Minimum fare of Rs ${this.minOrderAmount} is required for ${this.code}.` };
  }
  let discount =
    this.discountType === 'flat'
      ? Math.round(this.discountValue)
      : Math.round((orderAmount * this.discountValue) / 100);
  if (this.discountType === 'percent' && this.maxDiscount > 0) {
    discount = Math.min(discount, Math.round(this.maxDiscount));
  }
  discount = Math.max(0, Math.min(discount, Math.max(0, orderAmount - 1)));
  return { ok: true, discount };
};

export default mongoose.model('Coupon', couponSchema);
