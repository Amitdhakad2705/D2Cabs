import AuditLog from '../models/AuditLog.js';
import Booking from '../models/Booking.js';
import Feedback from '../models/Feedback.js';
import Payment from '../models/Payment.js';
import Setting from '../models/Setting.js';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ADDONS } from '../config/pricing.js';
import { BOOKING_STATUS, BUSINESS_TIMEZONE, PAYMENT_STATUS, PAY_PERCENT_OPTIONS, ROLES } from '../constants.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, isPlainObject, parsePage } from '../utils/pick.js';
import { isString } from '../utils/validators.js';
import { parseDateOnly } from '../services/quote.service.js';
import { razorpayConfigured } from '../services/razorpay.service.js';

const istToday = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

/* ------------------------------- Dashboard ------------------------------- */

export const dashboard = asyncHandler(async (_req, res) => {
  const today = parseDateOnly(istToday(), 'today');
  const S = BOOKING_STATUS;
  const [byStatusRows, todaysTrips, totalCustomers, revenueRows, pendingPayments, recentPending, upcomingDispatch] =
    await Promise.all([
      Booking.aggregate([{ $group: { _id: '$bookingStatus', n: { $sum: 1 } } }]),
      Booking.countDocuments({
        journeyDate: today,
        bookingStatus: { $in: [S.CONFIRMED, S.DRIVER_ASSIGNED, S.DRIVER_ON_THE_WAY, S.TRIP_STARTED, S.COMPLETED] },
      }),
      User.countDocuments({ role: ROLES.CUSTOMER }),
      Payment.aggregate([
        { $match: { status: { $in: [PAYMENT_STATUS.PAID, PAYMENT_STATUS.REFUNDED] } } },
        { $group: { _id: null, gross: { $sum: '$amount' }, refunded: { $sum: { $ifNull: ['$refund.amount', 0] } } } },
      ]),
      Booking.countDocuments({
        paymentStatus: { $in: [PAYMENT_STATUS.PENDING, PAYMENT_STATUS.PARTIALLY_PAID] },
        bookingStatus: { $nin: [S.CANCELLED, S.REJECTED, S.PENDING] },
      }),
      Booking.find({ bookingStatus: S.PENDING })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('bookingId pickup.address drop.address journeyDate journeyTime customerDetails.name customerDetails.phone fare.finalAmount')
        .lean(),
      Booking.find({
        bookingStatus: { $in: [S.CONFIRMED, S.DRIVER_ASSIGNED, S.DRIVER_ON_THE_WAY, S.TRIP_STARTED] },
        journeyDate: { $gte: today },
      })
        .sort({ startAt: 1 })
        .limit(6)
        .select(
          'bookingId serviceType pickup.address drop.address journeyDate journeyTime bookingStatus paymentStatus customerDetails.name customerDetails.phone fare.finalAmount cabId driverId driverSnapshot.name'
        )
        .populate('cabId', 'name')
        .populate('driverId', 'name phone')
        .lean(),
    ]);
  const by = Object.fromEntries(byStatusRows.map((r) => [r._id, r.n]));
  const total = byStatusRows.reduce((sum, r) => sum + r.n, 0);
  const rev = revenueRows[0] || { gross: 0, refunded: 0 };

  res.json({
    success: true,
    stats: {
      totalBookings: total,
      pendingRequests: by[S.PENDING] || 0,
      confirmedBookings: by[S.CONFIRMED] || 0,
      todaysTrips,
      completedTrips: by[S.COMPLETED] || 0,
      cancelledTrips: (by[S.CANCELLED] || 0) + (by[S.REJECTED] || 0),
      totalCustomers,
      totalRevenue: rev.gross - rev.refunded,
      pendingPayments,
    },
    recentPending,
    upcomingDispatch,
  });
});

/* -------------------------------- Reports -------------------------------- */

const PERIODS = {
  daily: { format: '%Y-%m-%d', days: 30 },
  weekly: { format: '%G-W%V', days: 84 },
  monthly: { format: '%Y-%m', days: 366 },
};

export const reports = asyncHandler(async (req, res) => {
  const cfg = PERIODS[req.query.period] || PERIODS.daily;
  const since = new Date(Date.now() - cfg.days * 86400000);
  const label = (field) => ({ $dateToString: { format: cfg.format, date: field, timezone: BUSINESS_TIMEZONE } });

  const [bookingRows, revenueRows, byCabRows, byServiceRows] = await Promise.all([
    Booking.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: label('$createdAt'),
          bookings: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$bookingStatus', BOOKING_STATUS.COMPLETED] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $in: ['$bookingStatus', [BOOKING_STATUS.CANCELLED, BOOKING_STATUS.REJECTED]] }, 1, 0] } },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { status: { $in: [PAYMENT_STATUS.PAID, PAYMENT_STATUS.REFUNDED] }, paidAt: { $gte: since } } },
      { $group: { _id: label('$paidAt'), revenue: { $sum: { $subtract: ['$amount', { $ifNull: ['$refund.amount', 0] }] } } } },
    ]),
    Booking.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: '$cabId',
          bookings: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$bookingStatus', BOOKING_STATUS.COMPLETED] }, 1, 0] } },
          fareTotal: {
            $sum: {
              $cond: [
                { $in: ['$bookingStatus', [BOOKING_STATUS.CANCELLED, BOOKING_STATUS.REJECTED]] },
                0,
                '$fare.finalAmount',
              ],
            },
          },
          paidTotal: { $sum: '$paidAmount' },
        },
      },
      { $lookup: { from: 'cabs', localField: '_id', foreignField: '_id', as: 'cab' } },
      { $unwind: { path: '$cab', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          cabId: '$_id',
          name: { $ifNull: ['$cab.name', 'Unknown'] },
          category: { $ifNull: ['$cab.category', ''] },
          bookings: 1,
          completed: 1,
          fareTotal: 1,
          paidTotal: 1,
        },
      },
      { $sort: { bookings: -1, paidTotal: -1 } },
    ]),
    Booking.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: '$serviceType',
          bookings: { $sum: 1 },
          paidTotal: { $sum: '$paidAmount' },
        },
      },
      { $project: { _id: 0, serviceType: '$_id', bookings: 1, paidTotal: 1 } },
      { $sort: { bookings: -1 } },
    ]),
  ]);

  const map = new Map();
  for (const r of bookingRows) map.set(r._id, { period: r._id, bookings: r.bookings, completed: r.completed, cancelled: r.cancelled, revenue: 0 });
  for (const r of revenueRows) {
    const row = map.get(r._id) || { period: r._id, bookings: 0, completed: 0, cancelled: 0, revenue: 0 };
    row.revenue = r.revenue;
    map.set(r._id, row);
  }
  const rows = [...map.values()].sort((a, b) => (a.period < b.period ? 1 : -1));
  res.json({
    success: true,
    period: PERIODS[req.query.period] ? req.query.period : 'daily',
    rows,
    byCab: byCabRows,
    byService: byServiceRows,
  });
});

/* ------------------------------- Customers ------------------------------- */

export const listCustomers = asyncHandler(async (req, res) => {
  const filter = { role: ROLES.CUSTOMER };
  if (isString(req.query.q) && req.query.q.trim()) {
    const rx = new RegExp(escapeRegex(req.query.q.trim().slice(0, 50)), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  const { page, limit, skip } = parsePage(req.query);
  const [customers, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).select('name email phone isActive createdAt').lean(),
    User.countDocuments(filter),
  ]);
  const counts = await Booking.aggregate([
    { $match: { customerId: { $in: customers.map((c) => c._id) } } },
    { $group: { _id: '$customerId', n: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.n]));
  for (const c of customers) c.bookingCount = countMap.get(String(c._id)) || 0;
  res.json({ success: true, customers, total, page, pages: Math.ceil(total / limit) || 1 });
});

export const getCustomer = asyncHandler(async (req, res) => {
  const customer = await User.findOne({ _id: req.params.id, role: ROLES.CUSTOMER }).lean();
  if (!customer) throw new ApiError(404, 'Customer not found.');
  delete customer.passwordHash;
  const bookings = await Booking.find({ customerId: customer._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .select('bookingId pickup.address drop.address journeyDate bookingStatus paymentStatus fare.finalAmount')
    .lean();
  res.json({ success: true, customer, bookings });
});

export const setCustomerActive = asyncHandler(async (req, res) => {
  if (typeof req.body?.active !== 'boolean') throw new ApiError(400, 'active must be true or false.');
  const customer = await User.findOneAndUpdate(
    { _id: req.params.id, role: ROLES.CUSTOMER },
    { $set: { isActive: req.body.active } },
    { new: true }
  );
  if (!customer) throw new ApiError(404, 'Customer not found.');
  res.json({ success: true, customer });
});

/* -------------------------------- Feedback -------------------------------- */

export const listFeedback = asyncHandler(async (req, res) => {
  const filter = {};
  const ratingNum = Number(req.query.rating);
  if (Number.isInteger(ratingNum) && ratingNum >= 1 && ratingNum <= 5) {
    filter.rating = ratingNum;
  }
  if (req.query.visible === 'true' || req.query.visible === 'false') {
    filter.isVisible = req.query.visible === 'true';
  }

  const { page, limit, skip } = parsePage(req.query);
  const [feedback, total, agg] = await Promise.all([
    Feedback.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('customerId', 'name')
      .populate('bookingId', 'bookingId')
      .lean(),
    Feedback.countDocuments(filter),
    Feedback.aggregate([
      {
        $group: {
          _id: null,
          totalAll: { $sum: 1 },
          avgRating: { $avg: '$rating' },
          visibleCount: { $sum: { $cond: ['$isVisible', 1, 0] } },
          hiddenCount: { $sum: { $cond: ['$isVisible', 0, 1] } },
        },
      },
    ]),
  ]);
  const s = agg[0] || { totalAll: 0, avgRating: 0, visibleCount: 0, hiddenCount: 0 };
  res.json({
    success: true,
    feedback,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
    summary: {
      total: s.totalAll,
      avgRating: s.totalAll > 0 ? Math.round((s.avgRating || 0) * 10) / 10 : 0,
      visibleCount: s.visibleCount,
      hiddenCount: s.hiddenCount,
    },
  });
});

export const setFeedbackVisible = asyncHandler(async (req, res) => {
  if (typeof req.body?.isVisible !== 'boolean') throw new ApiError(400, 'isVisible must be true or false.');
  const f = await Feedback.findByIdAndUpdate(req.params.id, { $set: { isVisible: req.body.isVisible } }, { new: true });
  if (!f) throw new ApiError(404, 'Feedback not found.');
  res.json({ success: true, feedback: f });
});

/* -------------------------------- Settings -------------------------------- */

export const getSettings = asyncHandler(async (_req, res) => {
  const rpReady = razorpayConfigured();
  const paymentMode = rpReady ? 'razorpay' : env.allowDemoPayment ? 'demo' : 'unconfigured';
  res.json({
    success: true,
    settings: await Setting.getMain(),
    paymentStatus: {
      mode: paymentMode,
      keyMode: rpReady ? (env.razorpay.keyId.startsWith('rzp_live_') ? 'live' : 'test') : null,
      demoAllowed: env.allowDemoPayment,
    },
  });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!isPlainObject(b)) throw new ApiError(400, 'Invalid request body.');
  const settings = await Setting.getMain();
  if (b.companyProfile !== undefined) {
    if (!isPlainObject(b.companyProfile)) throw new ApiError(400, 'companyProfile must be an object.');
    if (!settings.companyProfile) settings.companyProfile = {};
    for (const k of ['name', 'phone', 'email', 'address', 'gstin', 'invoicePrefix', 'invoiceFooter']) {
      const v = b.companyProfile[k];
      if (v === undefined) continue;
      if (!isString(v) || v.length > 200) throw new ApiError(400, `companyProfile.${k} must be text up to 200 characters.`);
      settings.companyProfile[k] = k === 'gstin' ? v.trim().toUpperCase() : v.trim();
    }
    if (b.companyProfile.social !== undefined) {
      if (!isPlainObject(b.companyProfile.social)) throw new ApiError(400, 'companyProfile.social must be an object.');
      if (!settings.companyProfile.social) settings.companyProfile.social = {};
      for (const sk of ['facebook', 'instagram', 'x', 'linkedin']) {
        const sv = b.companyProfile.social[sk];
        if (sv === undefined) continue;
        if (!isString(sv) || sv.length > 200 || (sv.trim() && !/^https?:\/\//i.test(sv.trim()))) {
          throw new ApiError(400, `social.${sk} must be empty or a valid http(s) URL.`);
        }
        settings.companyProfile.social[sk] = sv.trim();
      }
    }
  }
  if (b.addons !== undefined) {
    if (!Array.isArray(b.addons) || b.addons.length === 0 || b.addons.length > 12) {
      throw new ApiError(400, 'addons must be a list of 1 to 12 items.');
    }
    const parsedAddons = [];
    const seenKeys = new Set();
    for (const item of b.addons) {
      if (!isPlainObject(item)) throw new ApiError(400, 'Each add-on must be an object.');
      const key = isString(item.key) ? item.key.trim().toLowerCase() : '';
      const label = isString(item.label) ? item.label.trim() : '';
      const price = Number(item.price);
      if (!/^[a-z0-9_-]{2,24}$/.test(key) || seenKeys.has(key)) {
        throw new ApiError(400, 'Each add-on needs a unique key (2-24 lowercase letters/numbers).');
      }
      if (!label || label.length > 60) throw new ApiError(400, 'Each add-on label must be 1-60 characters.');
      if (!Number.isInteger(price) || price < 0 || price > 100000) {
        throw new ApiError(400, 'Each add-on price must be a whole number (0-100000).');
      }
      seenKeys.add(key);
      parsedAddons.push({ key, label, price, active: item.active !== false });
    }
    settings.addons = parsedAddons;
  }
  if (b.minAdvanceHours !== undefined) {
    if (!Number.isInteger(b.minAdvanceHours) || b.minAdvanceHours < 0 || b.minAdvanceHours > 168) {
      throw new ApiError(400, 'minAdvanceHours must be a whole number from 0 to 168.');
    }
    settings.minAdvanceHours = b.minAdvanceHours;
  }
  if (b.advancePercent !== undefined) {
    if (!Number.isInteger(b.advancePercent) || b.advancePercent < 10 || b.advancePercent > 100) {
      throw new ApiError(400, 'advancePercent must be a whole number from 10 to 100.');
    }
    settings.advancePercent = b.advancePercent;
  }
  if (b.pricingRules !== undefined) {
    if (!isPlainObject(b.pricingRules)) throw new ApiError(400, 'pricingRules must be an object.');
    if (!settings.pricingRules) settings.pricingRules = {};
    const pr = b.pricingRules;
    if (pr.gstPercent !== undefined) {
      if (typeof pr.gstPercent !== 'number' || !Number.isFinite(pr.gstPercent) || pr.gstPercent < 0 || pr.gstPercent > 28) {
        throw new ApiError(400, 'gstPercent must be between 0 and 28.');
      }
      settings.pricingRules.gstPercent = Math.round(pr.gstPercent * 100) / 100;
    }
    if (pr.roundTripMinBillableKm !== undefined) {
      if (!Number.isInteger(pr.roundTripMinBillableKm) || pr.roundTripMinBillableKm < 50 || pr.roundTripMinBillableKm > 1000) {
        throw new ApiError(400, 'roundTripMinBillableKm must be an integer from 50 to 1000.');
      }
      settings.pricingRules.roundTripMinBillableKm = pr.roundTripMinBillableKm;
    }
    if (pr.roundTripDriverAllowancePerDay !== undefined) {
      if (!Number.isInteger(pr.roundTripDriverAllowancePerDay) || pr.roundTripDriverAllowancePerDay < 0 || pr.roundTripDriverAllowancePerDay > 5000) {
        throw new ApiError(400, 'roundTripDriverAllowancePerDay must be an integer from 0 to 5000.');
      }
      settings.pricingRules.roundTripDriverAllowancePerDay = pr.roundTripDriverAllowancePerDay;
    }
    if (pr.originalPriceMarkupPercent !== undefined) {
      if (
        typeof pr.originalPriceMarkupPercent !== 'number' ||
        !Number.isFinite(pr.originalPriceMarkupPercent) ||
        pr.originalPriceMarkupPercent < 0 ||
        pr.originalPriceMarkupPercent > 100
      ) {
        throw new ApiError(400, 'originalPriceMarkupPercent must be between 0 and 100.');
      }
      settings.pricingRules.originalPriceMarkupPercent = Math.round(pr.originalPriceMarkupPercent * 100) / 100;
    }
  }
  await settings.save();
  Setting.clearCache();
  await AuditLog.record({
    user: req.user,
    action: 'SETTINGS_UPDATED',
    targetType: 'Setting',
    targetId: 'main',
    summary: 'Updated company profile, pricing rules, or add-ons',
  });
  res.json({ success: true, settings });
});

export const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 30);
  const [logs, total] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(),
  ]);
  res.json({ success: true, logs, total, page, pages: Math.ceil(total / limit) || 1 });
});

// Public: what the website needs to show (company details, add-ons, pay options).
export const publicConfig = asyncHandler(async (_req, res) => {
  const s = await Setting.getMain();
  const adv = s.advancePercent ?? 25;
  const payOptions = [...new Set([adv, 100])].sort((a, b) => a - b);
  res.json({
    success: true,
    company: s.companyProfile,
    minAdvanceHours: s.minAdvanceHours,
    advancePercent: adv,
    pricingRules: s.pricingRules,
    payOptions,
    demoPayment: env.allowDemoPayment && !razorpayConfigured(),
    paymentMode: razorpayConfigured() ? 'razorpay' : env.allowDemoPayment ? 'demo' : 'unconfigured',
    addons: Setting.getAddonsList(s).filter((a) => a.active),
  });
});
