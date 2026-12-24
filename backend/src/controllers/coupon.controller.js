import AuditLog from '../models/AuditLog.js';
import Coupon from '../models/Coupon.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { isPlainObject } from '../utils/pick.js';
import { isString } from '../utils/validators.js';

function parseCouponBody(body, { create }) {
  if (!isPlainObject(body)) throw new ApiError(400, 'Invalid request body.');
  const out = {};
  const has = (k) => body[k] !== undefined;

  if (create || has('code')) {
    const code = isString(body.code) ? body.code.trim().toUpperCase() : '';
    if (!/^[A-Z0-9_-]{3,24}$/.test(code)) {
      throw new ApiError(400, 'Promo code must be 3-24 characters (letters, numbers, - or _).');
    }
    out.code = code;
  }
  if (has('description')) {
    out.description = isString(body.description) ? body.description.trim().slice(0, 160) : '';
  }
  if (create || has('discountType')) {
    if (!['percent', 'flat'].includes(body.discountType)) {
      throw new ApiError(400, 'discountType must be percent or flat.');
    }
    out.discountType = body.discountType;
  }
  if (create || has('discountValue')) {
    const v = Number(body.discountValue);
    if (!Number.isFinite(v) || v < 1 || v > 50000) {
      throw new ApiError(400, 'discountValue must be a positive number.');
    }
    if ((out.discountType || body.discountType) === 'percent' && v > 90) {
      throw new ApiError(400, 'Percentage discount cannot exceed 90%.');
    }
    out.discountValue = Math.round(v);
  }
  for (const field of ['minOrderAmount', 'maxDiscount', 'usageLimit']) {
    if (has(field)) {
      const n = Number(body[field]);
      if (!Number.isFinite(n) || n < 0 || n > 1000000) {
        throw new ApiError(400, `${field} must be 0 or greater.`);
      }
      out[field] = Math.round(n);
    }
  }
  if (has('expiresAt')) {
    if (!body.expiresAt) {
      out.expiresAt = null;
    } else {
      const d = new Date(body.expiresAt);
      if (Number.isNaN(d.getTime())) throw new ApiError(400, 'expiresAt must be a valid date.');
      out.expiresAt = d;
    }
  }
  if (has('active')) {
    if (typeof body.active !== 'boolean') throw new ApiError(400, 'active must be true or false.');
    out.active = body.active;
  }
  return out;
}

export const adminListCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  res.json({ success: true, coupons });
});

export const adminCreateCoupon = asyncHandler(async (req, res) => {
  const data = parseCouponBody(req.body, { create: true });
  if (await Coupon.exists({ code: data.code })) {
    throw new ApiError(409, `Promo code ${data.code} already exists.`);
  }
  const coupon = await Coupon.create(data);
  await AuditLog.record({
    user: req.user,
    action: 'COUPON_CREATED',
    targetType: 'Coupon',
    targetId: coupon.code,
    summary: `Created promo code ${coupon.code} (${coupon.discountType === 'flat' ? `Rs ${coupon.discountValue}` : `${coupon.discountValue}%`})`,
  });
  res.status(201).json({ success: true, coupon });
});

export const adminUpdateCoupon = asyncHandler(async (req, res) => {
  const data = parseCouponBody(req.body, { create: false });
  if (!Object.keys(data).length) throw new ApiError(400, 'Nothing to update.');
  if (data.code && (await Coupon.exists({ code: data.code, _id: { $ne: req.params.id } }))) {
    throw new ApiError(409, `Promo code ${data.code} already exists.`);
  }
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true });
  if (!coupon) throw new ApiError(404, 'Promo code not found.');
  await AuditLog.record({
    user: req.user,
    action: 'COUPON_UPDATED',
    targetType: 'Coupon',
    targetId: coupon.code,
    summary: `Updated promo code ${coupon.code} (active: ${coupon.active})`,
  });
  res.json({ success: true, coupon });
});

export const adminDeleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw new ApiError(404, 'Promo code not found.');
  await AuditLog.record({
    user: req.user,
    action: 'COUPON_DELETED',
    targetType: 'Coupon',
    targetId: coupon.code,
    summary: `Deleted promo code ${coupon.code}`,
  });
  res.json({ success: true });
});

export const validateCoupon = asyncHandler(async (req, res) => {
  const rawCode = isString(req.body?.code) ? req.body.code.trim().toUpperCase() : '';
  const amount = Math.round(Number(req.body?.amount) || 0);
  if (!rawCode) throw new ApiError(400, 'Please enter a promo code.');
  if (!(amount > 0)) throw new ApiError(400, 'Valid fare amount is required.');

  const coupon = await Coupon.findOne({ code: rawCode });
  if (!coupon) throw new ApiError(404, 'Invalid promo code.');

  const check = coupon.computeDiscount(amount);
  if (!check.ok) throw new ApiError(400, check.reason);

  res.json({
    success: true,
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount: check.discount,
      finalAmount: amount - check.discount,
    },
  });
});
