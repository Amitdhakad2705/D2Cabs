import AuditLog from '../models/AuditLog.js';
import Inquiry from '../models/Inquiry.js';
import Subscriber from '../models/Subscriber.js';
import { notifyAdmin } from '../services/notify.service.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { isPlainObject, parsePage } from '../utils/pick.js';
import { isString, normalizeEmail, normalizePhone, validateName } from '../utils/validators.js';

export const submitContactInquiry = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!isPlainObject(b)) throw new ApiError(400, 'Invalid request body.');
  if (!validateName(b.name)) throw new ApiError(400, 'Please enter your name.');
  const phone = normalizePhone(b.phone);
  if (!phone) throw new ApiError(400, 'Please enter a valid 10-digit mobile number.');

  let email = '';
  if (b.email !== undefined && String(b.email).trim() !== '') {
    email = normalizeEmail(b.email);
    if (!email) throw new ApiError(400, 'Please enter a valid email address.');
  }
  const message = isString(b.message) ? b.message.trim() : '';
  if (message.length < 3 || message.length > 1500) {
    throw new ApiError(400, 'Please write your question (3-1500 characters).');
  }

  const inquiry = await Inquiry.create({
    name: b.name.trim(),
    phone,
    email,
    message,
  });

  await notifyAdmin({
    type: 'SUPPORT_INQUIRY',
    title: `New inquiry from ${inquiry.name}`,
    message: `${inquiry.name} (${inquiry.phone}): ${inquiry.message.slice(0, 140)}`,
  });

  res.status(201).json({
    success: true,
    message: 'Thanks! Our Indore dispatch team received your message and will reach out shortly.',
    inquiry,
  });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const cleanEmail = normalizeEmail(req.body?.email);
  if (!cleanEmail) throw new ApiError(400, 'Please enter a valid email address.');

  const sub = await Subscriber.findOneAndUpdate(
    { email: cleanEmail },
    { $setOnInsert: { email: cleanEmail, source: 'website' } },
    { new: true, upsert: true }
  );

  res.status(201).json({
    success: true,
    message: 'Subscribed! Watch your inbox for D2Cabs deals.',
    subscriber: sub,
  });
});

export const adminListInquiries = asyncHandler(async (req, res) => {
  const filter = {};
  if (['NEW', 'IN_PROGRESS', 'RESOLVED'].includes(req.query.status)) filter.status = req.query.status;
  const { page, limit, skip } = parsePage(req.query);
  const [inquiries, total, newCount] = await Promise.all([
    Inquiry.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Inquiry.countDocuments(filter),
    Inquiry.countDocuments({ status: 'NEW' }),
  ]);
  res.json({
    success: true,
    inquiries,
    total,
    newCount,
    page,
    pages: Math.ceil(total / limit) || 1,
  });
});

export const adminUpdateInquiry = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!isPlainObject(b)) throw new ApiError(400, 'Invalid request body.');
  const set = {};
  if (b.status !== undefined) {
    if (!['NEW', 'IN_PROGRESS', 'RESOLVED'].includes(b.status)) {
      throw new ApiError(400, 'status must be NEW, IN_PROGRESS, or RESOLVED.');
    }
    set.status = b.status;
  }
  if (b.adminNote !== undefined) {
    if (!isString(b.adminNote) || b.adminNote.length > 1000) {
      throw new ApiError(400, 'adminNote must be text up to 1000 characters.');
    }
    set.adminNote = b.adminNote.trim();
  }
  if (!Object.keys(set).length) throw new ApiError(400, 'Nothing to update.');

  const inquiry = await Inquiry.findByIdAndUpdate(req.params.id, { $set: set }, { new: true });
  if (!inquiry) throw new ApiError(404, 'Inquiry not found.');
  await AuditLog.record({
    user: req.user,
    action: 'INQUIRY_UPDATED',
    targetType: 'Inquiry',
    targetId: inquiry._id,
    summary: `Updated inquiry from ${inquiry.name} (${inquiry.phone}) to ${inquiry.status}`,
  });
  res.json({ success: true, inquiry });
});

export const adminListSubscribers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 50);
  const [subscribers, total] = await Promise.all([
    Subscriber.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Subscriber.countDocuments(),
  ]);
  res.json({
    success: true,
    subscribers,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
  });
});
