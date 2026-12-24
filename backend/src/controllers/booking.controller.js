import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import AuditLog from '../models/AuditLog.js';
import Booking from '../models/Booking.js';
import Cab from '../models/Cab.js';
import Coupon from '../models/Coupon.js';
import Driver from '../models/Driver.js';
import Feedback from '../models/Feedback.js';
import Payment from '../models/Payment.js';
import Setting from '../models/Setting.js';
import User from '../models/User.js';
import { ADDONS } from '../config/pricing.js';
import { env } from '../config/env.js';
import {
  BOOKING_STATUS,
  BUSINESS_UTC_OFFSET,
  CUSTOMER_CANCELLABLE,
  DASHBOARD_GROUPS,
  PAYMENT_STATUS,
  PAY_PERCENT_OPTIONS,
  ROLES,
  SERVICE_TYPES,
  TRIP_TYPES,
} from '../constants.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, isPlainObject, parsePage } from '../utils/pick.js';
import { isString, normalizeEmail, normalizePhone, validateName } from '../utils/validators.js';
import {
  applyStatus,
  creditBooking,
  customerView,
  findDriverConflict,
  idFilter,
} from '../services/booking.service.js';
import { notifyAdmin, notifyCustomer } from '../services/notify.service.js';
import { rulesFromSettings, tripDays } from '../services/fare.service.js';
import { parseDateOnly, priceForCab, resolveTrip } from '../services/quote.service.js';

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const money = (n) => `Rs ${Math.round(n).toLocaleString('en-IN')}`;

function placeAddress(place, label) {
  const address = isString(place?.address) ? place.address.trim() : '';
  if (!address || address.length > 300) throw new ApiError(400, `Please enter the ${label} address.`);
  return address;
}

/* =========================== CUSTOMER =========================== */

export const createBooking = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!isPlainObject(b)) throw new ApiError(400, 'Invalid request body.');

  // 1. cab
  if (!isString(b.cabKey)) throw new ApiError(400, 'Please choose a cab.');
  const cab = await Cab.findOne({ key: b.cabKey.toLowerCase(), active: true }).lean();
  if (!cab) throw new ApiError(404, 'This cab is not available right now.');

  // 2. customer details
  const cd = b.customerDetails;
  const phone = normalizePhone(cd?.phone);
  const email = normalizeEmail(cd?.email);
  if (!validateName(cd?.name)) throw new ApiError(400, 'Please enter your name.');
  if (!phone) throw new ApiError(400, 'Please enter a valid 10-digit mobile number.');
  if (!email) throw new ApiError(400, 'Please enter a valid email address.');

  // 3. date and time (Indian Standard Time)
  parseDateOnly(b.journeyDate, 'journeyDate');
  if (!isString(b.journeyTime) || !TIME_RE.test(b.journeyTime)) throw new ApiError(400, 'journeyTime must be HH:mm.');
  const startAt = new Date(`${b.journeyDate}T${b.journeyTime}:00${BUSINESS_UTC_OFFSET}`);
  const settings = await Setting.getMain();
  if (startAt.getTime() < Date.now() + settings.minAdvanceHours * 3600 * 1000) {
    throw new ApiError(400, `Pickup time must be at least ${settings.minAdvanceHours} hour(s) from now.`);
  }

  // 4. trip + fare. Distance, service type and fare are ALL calculated here on the server.
  const trip = await resolveTrip({
    pickup: b.pickup,
    drop: b.drop,
    tripType: b.tripType,
    journeyDate: b.journeyDate,
    returnDate: b.returnDate,
  });
  let endAt;
  let returnDate;
  let returnTime;
  if (trip.tripType === 'round_trip') {
    if (!b.returnDate || !isString(b.returnTime) || !TIME_RE.test(b.returnTime)) {
      throw new ApiError(400, 'Round trips need returnDate (YYYY-MM-DD) and returnTime (HH:mm).');
    }
    endAt = new Date(`${b.returnDate}T${b.returnTime}:00${BUSINESS_UTC_OFFSET}`);
    if (endAt <= startAt) throw new ApiError(400, 'Return must be after the pickup time.');
    returnDate = parseDateOnly(b.returnDate, 'returnDate');
    returnTime = b.returnTime;
  } else {
    // travel time + 2 hours buffer
    endAt = new Date(startAt.getTime() + trip.durationMin * 60000 + 2 * 3600 * 1000);
  }
  const breakdown = priceForCab(cab, trip, rulesFromSettings(settings));

  // 5. add-ons & promo coupon (prices come from the server, not the browser)
  const addonsMap = Setting.getAddonsMap(settings);
  const addons = Array.isArray(b.addons) ? [...new Set(b.addons)] : [];
  if (!addons.every((k) => isString(k) && Object.hasOwn(addonsMap, k))) throw new ApiError(400, 'Unknown add-on.');
  const addonAmount = addons.reduce((sum, k) => sum + addonsMap[k].price, 0);

  const grossFinal = breakdown.finalAmount + addonAmount;
  let couponDoc = null;
  let couponDiscount = 0;
  let couponCode = '';
  if (isString(b.couponCode) && b.couponCode.trim()) {
    const rawCode = b.couponCode.trim().toUpperCase();
    couponDoc = await Coupon.findOne({ code: rawCode });
    if (!couponDoc) throw new ApiError(400, 'Invalid promo code.');
    const check = couponDoc.computeDiscount(grossFinal);
    if (!check.ok) throw new ApiError(400, check.reason);
    couponDiscount = check.discount;
    couponCode = couponDoc.code;
  }

  // 6. spam guard
  const openRequests = await Booking.countDocuments({ customerId: req.user._id, bookingStatus: BOOKING_STATUS.PENDING });
  if (openRequests >= 10) {
    throw new ApiError(429, 'You already have 10 booking requests waiting for approval. Please wait for them to be reviewed.');
  }

  const booking = await Booking.create({
    customerId: req.user._id,
    serviceType: trip.serviceType,
    tripType: trip.tripType,
    pickup: { address: placeAddress(b.pickup, 'pickup'), latitude: trip.from.latitude, longitude: trip.from.longitude },
    drop: { address: placeAddress(b.drop, 'drop'), latitude: trip.to.latitude, longitude: trip.to.longitude },
    journeyDate: parseDateOnly(b.journeyDate, 'journeyDate'),
    journeyTime: b.journeyTime,
    returnDate,
    returnTime,
    startAt,
    endAt,
    cabId: cab._id,
    fare: {
      distanceKm: Math.round(trip.distanceKm * 10) / 10,
      billableKm: breakdown.billableKm,
      days: trip.days,
      baseFare: breakdown.fare,
      driverAllowance: breakdown.driverAllowance,
      addonAmount,
      gst: breakdown.gst,
      originalAmount: breakdown.originalAmount + addonAmount,
      discountAmount: breakdown.discountAmount,
      couponCode,
      couponDiscount,
      finalAmount: Math.max(1, grossFinal - couponDiscount),
    },
    addons,
    customerDetails: {
      name: cd.name.trim(),
      phone,
      email,
      gender: isString(cd.gender) ? cd.gender.slice(0, 20) : '',
    },
    payPercent: [settings.advancePercent ?? 25, 100].includes(b.payPercent) ? b.payPercent : settings.advancePercent ?? 25,
    customerNote: isString(b.customerNote) ? b.customerNote.trim().slice(0, 500) : '',
    statusHistory: [{ status: BOOKING_STATUS.PENDING, by: req.user._id, note: 'Booking requested' }],
  });

  if (couponDoc) {
    await Coupon.updateOne({ _id: couponDoc._id }, { $inc: { usedCount: 1 } });
  }

  await Promise.all([
    notifyCustomer({
      user: req.user,
      type: 'BOOKING_REQUEST_RECEIVED',
      title: 'Booking request received',
      message: `We received your request ${booking.bookingId} (${booking.pickup.address} to ${booking.drop.address}). We will confirm it shortly.`,
      booking,
    }),
    notifyAdmin({
      type: 'BOOKING_REQUEST_RECEIVED',
      title: `New booking request ${booking.bookingId}`,
      message: `${booking.customerDetails.name} (${booking.customerDetails.phone}) requested ${cab.name}: ${booking.pickup.address} to ${booking.drop.address} on ${b.journeyDate} ${b.journeyTime}. Fare ${money(booking.fare.finalAmount)}.`,
      booking,
    }),
  ]);

  res.status(201).json({ success: true, booking: customerView(booking) });
});

export const myBookings = asyncHandler(async (req, res) => {
  const list = await Booking.find({ customerId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(200)
    .populate('cabId', 'key name category image seats')
    .lean();
  const groups = {};
  for (const [name, statuses] of Object.entries(DASHBOARD_GROUPS)) {
    groups[name] = list.filter((x) => statuses.includes(x.bookingStatus)).map(customerView);
  }
  // Ratings the customer already gave, keyed by booking _id (so the dashboard shows stars, not the form).
  const feedback = await Feedback.find({ customerId: req.user._id }).select('bookingId rating comment').lean();
  const ratings = Object.fromEntries(feedback.map((f) => [String(f.bookingId), { rating: f.rating, comment: f.comment }]));
  res.json({ success: true, groups, ratings });
});

async function findOwn(req) {
  const booking = await Booking.findOne({ ...idFilter(req.params.id), customerId: req.user._id });
  if (!booking) throw new ApiError(404, 'Booking not found.');
  return booking;
}

export const getMyBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ ...idFilter(req.params.id), customerId: req.user._id })
    .populate('cabId', 'key name category image seats')
    .lean();
  if (!booking) throw new ApiError(404, 'Booking not found.');
  const feedback = await Feedback.findOne({ bookingId: booking._id }).select('rating comment').lean();
  res.json({ success: true, booking: customerView(booking), feedback });
});

export const cancelMyBooking = asyncHandler(async (req, res) => {
  const booking = await findOwn(req);
  if (!CUSTOMER_CANCELLABLE.includes(booking.bookingStatus)) {
    throw new ApiError(409, 'This booking can no longer be cancelled online. Please contact D2Cabs support.');
  }
  const reason = isString(req.body?.reason) ? req.body.reason.trim().slice(0, 300) : '';
  applyStatus(booking, BOOKING_STATUS.CANCELLED, { by: req.user._id, note: reason || 'Cancelled by customer' });
  booking.cancelledBy = 'customer';
  await booking.save();

  await notifyAdmin({
    type: 'BOOKING_CANCELLED',
    title: `Booking ${booking.bookingId} cancelled by customer`,
    message: `${booking.customerDetails.name} cancelled ${booking.bookingId}.${
      booking.paidAmount > 0 ? ` REFUND DUE: ${money(booking.paidAmount)} was already paid.` : ''
    }`,
    booking,
  });
  res.json({ success: true, booking: customerView(booking) });
});

export const submitFeedback = asyncHandler(async (req, res) => {
  const booking = await findOwn(req);
  if (booking.bookingStatus !== BOOKING_STATUS.COMPLETED) {
    throw new ApiError(409, 'You can rate a trip after it is completed.');
  }
  const rating = req.body?.rating;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError(400, 'Rating must be 1 to 5.');
  const comment = isString(req.body?.comment) ? req.body.comment.trim().slice(0, 1000) : '';
  if (await Feedback.exists({ bookingId: booking._id })) throw new ApiError(409, 'You have already rated this trip.');
  const feedback = await Feedback.create({ bookingId: booking._id, customerId: req.user._id, rating, comment });
  res.status(201).json({ success: true, feedback });
});

/* ============================= ADMIN ============================= */

const ADMIN_LIST_FIELDS =
  'bookingId customerId serviceType tripType pickup.address drop.address journeyDate journeyTime cabId ' +
  'fare.finalAmount paidAmount paymentStatus bookingStatus customerDetails.name customerDetails.phone driverSnapshot.name createdAt';

export const adminListBookings = asyncHandler(async (req, res) => {
  const { status, paymentStatus, serviceType, q, from, to } = req.query;
  const filter = {};
  // status can be one value or several separated by commas (e.g. "DRIVER_ON_THE_WAY,TRIP_STARTED").
  if (isString(status)) {
    const wanted = status.split(',').filter((x) => Object.values(BOOKING_STATUS).includes(x));
    if (wanted.length) filter.bookingStatus = { $in: wanted };
  }
  if (Object.values(PAYMENT_STATUS).includes(paymentStatus)) filter.paymentStatus = paymentStatus;
  if (SERVICE_TYPES.includes(serviceType)) filter.serviceType = serviceType;
  if (isString(q) && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim().slice(0, 50)), 'i');
    filter.$or = [{ bookingId: rx }, { 'customerDetails.name': rx }, { 'customerDetails.phone': rx }];
  }
  if (isString(from) || isString(to)) {
    filter.journeyDate = {};
    if (isString(from)) filter.journeyDate.$gte = parseDateOnly(from, 'from');
    if (isString(to)) filter.journeyDate.$lte = parseDateOnly(to, 'to');
  }

  const { page, limit, skip } = parsePage(req.query);
  const [bookings, total, countRows] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).select(ADMIN_LIST_FIELDS).populate('cabId', 'key name').lean(),
    Booking.countDocuments(filter),
    Booking.aggregate([{ $group: { _id: '$bookingStatus', n: { $sum: 1 } } }]),
  ]);
  const counts = Object.fromEntries(countRows.map((r) => [r._id, r.n]));
  res.json({ success: true, bookings, total, page, pages: Math.ceil(total / limit) || 1, counts });
});

export const adminGetBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne(idFilter(req.params.id))
    .populate('customerId', 'name email phone isActive')
    .populate('cabId', 'key name category')
    .populate('driverId', 'name phone vehicleName vehicleNumber')
    .lean();
  if (!booking) throw new ApiError(404, 'Booking not found.');
  const [payments, feedback] = await Promise.all([
    Payment.find({ bookingId: booking._id }).sort({ createdAt: -1 }).lean(),
    Feedback.findOne({ bookingId: booking._id }).lean(),
  ]);
  res.json({ success: true, booking, payments, feedback });
});

/* ----------------------- Admin: manual / phone booking ----------------------- */
export const adminCreateBooking = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!isPlainObject(b)) throw new ApiError(400, 'Invalid request body.');

  // 1. Cab
  let cab = null;
  if (isString(b.cabId) && b.cabId) cab = await Cab.findById(b.cabId).lean();
  else if (isString(b.cabKey) && b.cabKey) cab = await Cab.findOne({ key: b.cabKey.toLowerCase() }).lean();
  if (!cab) throw new ApiError(400, 'Please choose a cab.');

  // 2. Customer lookup or walk-in customer creation
  const cd = b.customerDetails;
  const phone = normalizePhone(cd?.phone);
  const rawEmail = isString(cd?.email) ? cd.email.trim() : '';
  const email = rawEmail ? normalizeEmail(rawEmail) : '';
  if (!validateName(cd?.name)) throw new ApiError(400, 'Please enter customer name (2-80 characters).');
  if (!phone) throw new ApiError(400, 'Please enter a valid 10-digit mobile number.');
  if (rawEmail && !email) throw new ApiError(400, 'Please enter a valid email address.');

  let customer = await User.findOne({ phone });
  if (!customer && email) {
    const emailOwner = await User.findOne({ email });
    if (emailOwner) {
      throw new ApiError(409, 'A customer with this email already exists with a different mobile number.');
    }
  }
  if (!customer) {
    const passwordHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
    customer = await User.create({
      name: cd.name.trim(),
      phone,
      email: email || `walkin.${phone}@d2cabs.local`,
      passwordHash,
      role: ROLES.CUSTOMER,
    });
  }

  // 3. Date & time (IST)
  const jDate = parseDateOnly(b.journeyDate, 'journeyDate');
  if (!isString(b.journeyTime) || !TIME_RE.test(b.journeyTime)) {
    throw new ApiError(400, 'journeyTime must be HH:mm.');
  }
  const startAt = new Date(`${b.journeyDate}T${b.journeyTime}:00${BUSINESS_UTC_OFFSET}`);

  // 4. Route & fare (auto from coordinates, OR explicit serviceType + distanceKm)
  const pickupAddress = placeAddress(b.pickup, 'pickup');
  const dropAddress = placeAddress(b.drop, 'drop');
  const hasCoords =
    Number.isFinite(Number(b.pickup?.latitude)) &&
    Number.isFinite(Number(b.pickup?.longitude)) &&
    Number.isFinite(Number(b.drop?.latitude)) &&
    Number.isFinite(Number(b.drop?.longitude));

  const manualDistance = b.distanceKm !== undefined && b.distanceKm !== '' && b.distanceKm !== null ? Number(b.distanceKm) : null;
  let trip;
  if (hasCoords && (!Number.isFinite(manualDistance) || manualDistance <= 0)) {
    trip = await resolveTrip({
      pickup: { latitude: Number(b.pickup.latitude), longitude: Number(b.pickup.longitude) },
      drop: { latitude: Number(b.drop.latitude), longitude: Number(b.drop.longitude) },
      tripType: b.tripType || 'one_way',
      journeyDate: b.journeyDate,
      returnDate: b.returnDate,
    });
  } else {
    const serviceType = SERVICE_TYPES.includes(b.serviceType) ? b.serviceType : 'outstation';
    const rawTripType = TRIP_TYPES.includes(b.tripType) ? b.tripType : 'one_way';
    const tripType = serviceType === 'outstation' ? rawTripType : 'one_way';
    if (!Number.isFinite(manualDistance) || manualDistance <= 0 || manualDistance > 5000) {
      throw new ApiError(400, 'Select pickup & drop suggestions or enter a distance (1 to 5000 km).');
    }
    let days = 1;
    if (tripType === 'round_trip' && b.returnDate) {
      const rDate = parseDateOnly(b.returnDate, 'returnDate');
      if (rDate < jDate) throw new ApiError(400, 'returnDate cannot be before journeyDate.');
      days = tripDays(jDate, rDate);
      if (days > 60) throw new ApiError(400, 'Round trips longer than 60 days are not supported.');
    }
    trip = {
      serviceType,
      tripType,
      distanceKm: manualDistance,
      durationMin: Math.max(30, Math.round((manualDistance / 45) * 60)),
      days,
      from: hasCoords
        ? { latitude: Number(b.pickup.latitude), longitude: Number(b.pickup.longitude) }
        : { latitude: undefined, longitude: undefined },
      to: hasCoords
        ? { latitude: Number(b.drop.latitude), longitude: Number(b.drop.longitude) }
        : { latitude: undefined, longitude: undefined },
    };
  }

  let endAt;
  let returnDate;
  let returnTime;
  if (trip.tripType === 'round_trip') {
    if (!b.returnDate || !isString(b.returnTime) || !TIME_RE.test(b.returnTime)) {
      throw new ApiError(400, 'Round trips need returnDate (YYYY-MM-DD) and returnTime (HH:mm).');
    }
    endAt = new Date(`${b.returnDate}T${b.returnTime}:00${BUSINESS_UTC_OFFSET}`);
    if (endAt <= startAt) throw new ApiError(400, 'Return must be after the pickup time.');
    returnDate = parseDateOnly(b.returnDate, 'returnDate');
    returnTime = b.returnTime;
  } else {
    endAt = new Date(startAt.getTime() + trip.durationMin * 60000 + 2 * 3600 * 1000);
  }

  const settings = await Setting.getMain();
  const breakdown = priceForCab(cab, trip, rulesFromSettings(settings));

  const addons = Array.isArray(b.addons) ? [...new Set(b.addons)] : [];
  if (!addons.every((k) => isString(k) && Object.hasOwn(ADDONS, k))) throw new ApiError(400, 'Unknown add-on.');
  const addonAmount = addons.reduce((sum, k) => sum + ADDONS[k].price, 0);

  let finalAmount = breakdown.finalAmount + addonAmount;
  let originalAmount = breakdown.originalAmount + addonAmount;
  let discountAmount = breakdown.discountAmount;
  if (b.customFare !== undefined && b.customFare !== '' && b.customFare !== null) {
    const custom = Number(b.customFare);
    if (!Number.isFinite(custom) || custom < 1 || custom > 500000) {
      throw new ApiError(400, 'Custom fare must be between Rs 1 and Rs 5,00,000.');
    }
    finalAmount = Math.round(custom);
    originalAmount = Math.max(originalAmount, finalAmount);
    discountAmount = Math.max(0, originalAmount - finalAmount);
  }

  const paidNowRaw = b.paidNow !== undefined && b.paidNow !== '' && b.paidNow !== null ? Number(b.paidNow) : 0;
  if (!Number.isFinite(paidNowRaw) || paidNowRaw < 0 || paidNowRaw > finalAmount) {
    throw new ApiError(400, `Advance paid must be between 0 and ${finalAmount}.`);
  }
  const paidAmount = Math.round(paidNowRaw);

  let initialStatus = b.initialStatus === BOOKING_STATUS.PENDING ? BOOKING_STATUS.PENDING : BOOKING_STATUS.CONFIRMED;
  if (paidAmount > 0 && initialStatus === BOOKING_STATUS.PENDING) {
    initialStatus = BOOKING_STATUS.CONFIRMED;
  }

  let paymentStatus = PAYMENT_STATUS.NOT_REQUESTED;
  if (paidAmount >= finalAmount && finalAmount > 0) paymentStatus = PAYMENT_STATUS.PAID;
  else if (paidAmount > 0) paymentStatus = PAYMENT_STATUS.PARTIALLY_PAID;
  else if (initialStatus === BOOKING_STATUS.CONFIRMED) paymentStatus = PAYMENT_STATUS.PENDING;

  const payPercent = [settings.advancePercent ?? 25, 100].includes(Number(b.payPercent))
    ? Number(b.payPercent)
    : settings.advancePercent ?? 25;

  const statusHistory = [{ status: BOOKING_STATUS.PENDING, by: req.user._id, note: 'Manual booking created by admin' }];
  if (initialStatus === BOOKING_STATUS.CONFIRMED) {
    statusHistory.push({ status: BOOKING_STATUS.CONFIRMED, by: req.user._id, note: 'Confirmed on creation by admin' });
  }

  const booking = await Booking.create({
    customerId: customer._id,
    serviceType: trip.serviceType,
    tripType: trip.tripType,
    pickup: { address: pickupAddress, latitude: trip.from.latitude, longitude: trip.from.longitude },
    drop: { address: dropAddress, latitude: trip.to.latitude, longitude: trip.to.longitude },
    journeyDate: jDate,
    journeyTime: b.journeyTime,
    returnDate,
    returnTime,
    startAt,
    endAt,
    cabId: cab._id,
    fare: {
      distanceKm: Math.round(trip.distanceKm * 10) / 10,
      billableKm: breakdown.billableKm,
      days: trip.days,
      baseFare: breakdown.fare,
      driverAllowance: breakdown.driverAllowance,
      addonAmount,
      gst: breakdown.gst,
      originalAmount,
      discountAmount,
      finalAmount,
    },
    addons,
    customerDetails: {
      name: cd.name.trim(),
      phone,
      email: email || customer.email,
      gender: isString(cd.gender) ? cd.gender.slice(0, 20) : '',
    },
    payPercent,
    paidAmount,
    paymentStatus,
    bookingStatus: initialStatus,
    adminNote: isString(b.adminNote) ? b.adminNote.trim().slice(0, 1000) : '',
    customerNote: isString(b.customerNote) ? b.customerNote.trim().slice(0, 500) : '',
    statusHistory,
  });

  if (paidAmount > 0) {
    await Payment.create({
      bookingId: booking._id,
      customerId: customer._id,
      amount: paidAmount,
      status: PAYMENT_STATUS.PAID,
      method: 'cash',
      note: 'Upfront cash/UPI collected on manual booking',
      paidAt: new Date(),
      recordedBy: req.user._id,
    });
  }

  await notifyCustomer({
    user: customer,
    type: initialStatus === BOOKING_STATUS.CONFIRMED ? 'BOOKING_CONFIRMED' : 'BOOKING_REQUEST_RECEIVED',
    title: initialStatus === BOOKING_STATUS.CONFIRMED ? 'Booking confirmed' : 'Booking request received',
    message: `Your D2Cabs booking ${booking.bookingId} (${booking.pickup.address} to ${booking.drop.address}) on ${b.journeyDate} ${b.journeyTime} has been created. Fare ${money(finalAmount)}.`,
    booking,
  });

  res.status(201).json({ success: true, booking });
});

async function loadBooking(req) {
  const booking = await Booking.findOne(idFilter(req.params.id));
  if (!booking) throw new ApiError(404, 'Booking not found.');
  return booking;
}
const customerOf = (booking) => User.findById(booking.customerId);

export const adminApprove = asyncHandler(async (req, res) => {
  const booking = await loadBooking(req);
  applyStatus(booking, BOOKING_STATUS.CONFIRMED, { by: req.user._id, note: 'Approved by admin' });
  booking.paymentStatus = PAYMENT_STATUS.PENDING; // customer can pay now
  if (isString(req.body?.adminNote)) booking.adminNote = req.body.adminNote.trim().slice(0, 1000);
  await booking.save();

  const user = await customerOf(booking);
  if (user) {
    await notifyCustomer({
      user,
      type: 'BOOKING_CONFIRMED',
      title: 'Booking confirmed - please pay',
      message: `Your booking ${booking.bookingId} is confirmed. Please pay ${money((booking.fare.finalAmount * booking.payPercent) / 100)} (${booking.payPercent}%) from My Bookings to secure your cab.`,
      booking,
    });
  }
  await AuditLog.record({
    user: req.user,
    action: 'BOOKING_APPROVED',
    targetType: 'Booking',
    targetId: booking.bookingId,
    summary: `Approved booking ${booking.bookingId} (${booking.customerDetails.name})`,
  });
  res.json({ success: true, booking });
});

export const adminReject = asyncHandler(async (req, res) => {
  const reason = isString(req.body?.reason) ? req.body.reason.trim().slice(0, 300) : '';
  if (!reason) throw new ApiError(400, 'Please give a reason for rejecting.');
  const booking = await loadBooking(req);
  applyStatus(booking, BOOKING_STATUS.REJECTED, { by: req.user._id, note: reason });
  booking.adminNote = reason;
  await booking.save();

  const user = await customerOf(booking);
  if (user) {
    await notifyCustomer({
      user,
      type: 'BOOKING_REJECTED',
      title: 'Booking could not be confirmed',
      message: `Sorry, we could not confirm booking ${booking.bookingId}. Reason: ${reason}. No payment was taken.`,
      booking,
    });
  }
  await AuditLog.record({
    user: req.user,
    action: 'BOOKING_REJECTED',
    targetType: 'Booking',
    targetId: booking.bookingId,
    summary: `Rejected ${booking.bookingId}: ${reason}`,
  });
  res.json({ success: true, booking });
});

export const adminAssignDriver = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!isPlainObject(b)) throw new ApiError(400, 'Invalid request body.');
  const booking = await loadBooking(req);

  if (![BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.DRIVER_ASSIGNED].includes(booking.bookingStatus)) {
    throw new ApiError(409, 'A driver can be assigned only to a confirmed booking.');
  }
  if (
    env.requirePaymentBeforeDriver &&
    ![PAYMENT_STATUS.PAID, PAYMENT_STATUS.PARTIALLY_PAID].includes(booking.paymentStatus)
  ) {
    throw new ApiError(409, 'The customer has not paid the advance yet.');
  }

  const text = (v, max) => (isString(v) ? v.trim().slice(0, max) : '');
  let driver = null;
  let snapshot;
  if (b.driverId) {
    driver = await Driver.findById(b.driverId);
    if (!driver || !driver.active) throw new ApiError(400, 'Driver not found or disabled.');
    snapshot = {
      name: driver.name,
      phone: driver.phone,
      vehicleName: text(b.vehicleName, 60) || driver.vehicleName,
      vehicleNumber: (text(b.vehicleNumber, 20) || driver.vehicleNumber).toUpperCase(),
    };
  } else {
    const phone = normalizePhone(b.driverPhone);
    const vehicleNumber = text(b.vehicleNumber, 20).toUpperCase();
    if (!validateName(b.driverName) || !phone || !vehicleNumber) {
      throw new ApiError(400, 'Choose a saved driver, or enter driver name, mobile number and vehicle number.');
    }
    snapshot = { name: b.driverName.trim(), phone, vehicleName: text(b.vehicleName, 60), vehicleNumber };
  }
  snapshot.vehicleType = text(b.vehicleType, 30);
  snapshot.specialInstructions = text(b.specialInstructions, 500);

  if (driver && b.force !== true) {
    const clash = await findDriverConflict(driver._id, booking);
    if (clash) {
      throw new ApiError(
        409,
        `${driver.name} is already assigned to ${clash.bookingId} at a time that overlaps this trip. Choose another driver.`
      );
    }
  }

  const wasAssigned = booking.bookingStatus === BOOKING_STATUS.DRIVER_ASSIGNED;
  booking.driverId = driver ? driver._id : undefined;
  booking.driverSnapshot = snapshot;
  if (wasAssigned) {
    booking.statusHistory.push({ status: BOOKING_STATUS.DRIVER_ASSIGNED, by: req.user._id, note: `Driver changed to ${snapshot.name}` });
  } else {
    applyStatus(booking, BOOKING_STATUS.DRIVER_ASSIGNED, { by: req.user._id, note: `Driver ${snapshot.name} assigned` });
  }
  await booking.save();

  const user = await customerOf(booking);
  if (user) {
    await notifyCustomer({
      user,
      type: 'DRIVER_ASSIGNED',
      title: 'Your driver is assigned',
      message: `Booking ${booking.bookingId}: Driver ${snapshot.name}, phone ${snapshot.phone}, car ${snapshot.vehicleName || ''} ${snapshot.vehicleNumber}. Pickup ${booking.pickup.address} on ${booking.journeyTime}.`,
      booking,
    });
  }
  res.json({ success: true, booking });
});

const ADMIN_SETTABLE = [
  BOOKING_STATUS.DRIVER_ON_THE_WAY,
  BOOKING_STATUS.TRIP_STARTED,
  BOOKING_STATUS.COMPLETED,
  BOOKING_STATUS.CANCELLED,
];
const STATUS_TEXT = {
  DRIVER_ON_THE_WAY: ['DRIVER_ON_THE_WAY', 'Driver is on the way', 'Your driver is on the way to the pickup point.'],
  TRIP_STARTED: ['TRIP_STARTED', 'Trip started', 'Your trip has started. Have a safe journey!'],
  COMPLETED: ['TRIP_COMPLETED', 'Trip completed', 'Your trip is completed. Thank you for riding with D2Cabs! Please rate your trip.'],
  CANCELLED: ['BOOKING_CANCELLED', 'Booking cancelled', 'Your booking was cancelled by D2Cabs.'],
};

export const adminSetStatus = asyncHandler(async (req, res) => {
  const status = req.body?.status;
  if (!ADMIN_SETTABLE.includes(status)) throw new ApiError(400, `status must be one of ${ADMIN_SETTABLE.join(', ')}.`);
  const note = isString(req.body?.note) ? req.body.note.trim().slice(0, 300) : '';
  const booking = await loadBooking(req);

  applyStatus(booking, status, { by: req.user._id, note });
  if (status === BOOKING_STATUS.CANCELLED) booking.cancelledBy = 'admin';
  await booking.save();

  if (booking.driverId) {
    if (status === BOOKING_STATUS.TRIP_STARTED) await Driver.updateOne({ _id: booking.driverId }, { status: 'ON_TRIP' });
    if ([BOOKING_STATUS.COMPLETED, BOOKING_STATUS.CANCELLED].includes(status)) {
      await Driver.updateOne({ _id: booking.driverId }, { status: 'AVAILABLE' });
    }
  }

  const user = await customerOf(booking);
  const [type, title, message] = STATUS_TEXT[status];
  if (user) await notifyCustomer({ user, type, title, message: `${message} (${booking.bookingId})`, booking });
  res.json({ success: true, booking });
});

export const adminSetNote = asyncHandler(async (req, res) => {
  if (!isString(req.body?.adminNote)) throw new ApiError(400, 'adminNote must be text.');
  const booking = await Booking.findOneAndUpdate(
    idFilter(req.params.id),
    { $set: { adminNote: req.body.adminNote.trim().slice(0, 1000) } },
    { new: true }
  );
  if (!booking) throw new ApiError(404, 'Booking not found.');
  res.json({ success: true, booking });
});

// Balance collected in cash (or bank transfer) - admin records it.
export const adminRecordCash = asyncHandler(async (req, res) => {
  const booking = await loadBooking(req);
  if ([BOOKING_STATUS.PENDING, BOOKING_STATUS.REJECTED, BOOKING_STATUS.CANCELLED].includes(booking.bookingStatus)) {
    throw new ApiError(409, 'Payment can be recorded only for a confirmed booking.');
  }
  const remaining = booking.fare.finalAmount - booking.paidAmount;
  const amount = req.body?.amount;
  if (!Number.isInteger(amount) || amount < 1 || amount > remaining) {
    throw new ApiError(400, `Amount must be a whole number between 1 and ${remaining}.`);
  }
  const payment = await Payment.create({
    bookingId: booking._id,
    customerId: booking.customerId,
    amount,
    status: PAYMENT_STATUS.PAID,
    method: 'cash',
    note: isString(req.body?.note) ? req.body.note.trim().slice(0, 200) : '',
    paidAt: new Date(),
    recordedBy: req.user._id,
  });
  const updated = await creditBooking(booking._id, amount);

  const user = await customerOf(booking);
  if (user) {
    await notifyCustomer({
      user,
      type: 'PAYMENT_SUCCESSFUL',
      title: 'Payment received',
      message: `We received ${money(amount)} for booking ${booking.bookingId}.`,
      booking,
    });
  }
  await AuditLog.record({
    user: req.user,
    action: 'CASH_PAYMENT_RECORDED',
    targetType: 'Booking',
    targetId: booking.bookingId,
    summary: `Recorded ${money(amount)} cash/UPI for ${booking.bookingId}`,
  });
  res.status(201).json({ success: true, payment, booking: updated });
});

export const adminUpdateBooking = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!isPlainObject(b)) throw new ApiError(400, 'Invalid request body.');
  const booking = await loadBooking(req);

  if ([BOOKING_STATUS.COMPLETED, BOOKING_STATUS.CANCELLED, BOOKING_STATUS.REJECTED].includes(booking.bookingStatus)) {
    throw new ApiError(409, 'Completed, cancelled, or rejected bookings cannot be rescheduled or edited.');
  }

  const changes = [];
  let scheduleChanged = false;

  if (b.pickupAddress !== undefined) {
    if (!isString(b.pickupAddress) || !b.pickupAddress.trim() || b.pickupAddress.trim().length > 300) {
      throw new ApiError(400, 'pickupAddress must be 1-300 characters.');
    }
    if (b.pickupAddress.trim() !== booking.pickup.address) {
      booking.pickup.address = b.pickupAddress.trim();
      changes.push('pickup address');
      scheduleChanged = true;
    }
  }
  if (b.dropAddress !== undefined) {
    if (!isString(b.dropAddress) || !b.dropAddress.trim() || b.dropAddress.trim().length > 300) {
      throw new ApiError(400, 'dropAddress must be 1-300 characters.');
    }
    if (b.dropAddress.trim() !== booking.drop.address) {
      booking.drop.address = b.dropAddress.trim();
      changes.push('drop address');
      scheduleChanged = true;
    }
  }

  const nextDateStr = b.journeyDate !== undefined ? b.journeyDate : booking.journeyDate.toISOString().slice(0, 10);
  const nextTimeStr = b.journeyTime !== undefined ? b.journeyTime : booking.journeyTime;
  if (b.journeyDate !== undefined || b.journeyTime !== undefined) {
    parseDateOnly(nextDateStr, 'journeyDate');
    if (!isString(nextTimeStr) || !TIME_RE.test(nextTimeStr)) throw new ApiError(400, 'journeyTime must be HH:mm.');
    const durationMs = Math.max(3600000, booking.endAt.getTime() - booking.startAt.getTime());
    const nextStart = new Date(`${nextDateStr}T${nextTimeStr}:00${BUSINESS_UTC_OFFSET}`);
    booking.journeyDate = parseDateOnly(nextDateStr, 'journeyDate');
    booking.journeyTime = nextTimeStr;
    booking.startAt = nextStart;
    if (booking.tripType !== 'round_trip') {
      booking.endAt = new Date(nextStart.getTime() + durationMs);
    }
    changes.push(`schedule (${nextDateStr} ${nextTimeStr})`);
    scheduleChanged = true;
  }

  if (booking.tripType === 'round_trip' && (b.returnDate !== undefined || b.returnTime !== undefined)) {
    const rDate = b.returnDate || booking.returnDate?.toISOString().slice(0, 10);
    const rTime = b.returnTime || booking.returnTime;
    if (rDate && rTime) {
      parseDateOnly(rDate, 'returnDate');
      if (!isString(rTime) || !TIME_RE.test(rTime)) throw new ApiError(400, 'returnTime must be HH:mm.');
      const nextEnd = new Date(`${rDate}T${rTime}:00${BUSINESS_UTC_OFFSET}`);
      if (nextEnd <= booking.startAt) throw new ApiError(400, 'Return time must be after pickup time.');
      booking.returnDate = parseDateOnly(rDate, 'returnDate');
      booking.returnTime = rTime;
      booking.endAt = nextEnd;
      changes.push(`return (${rDate} ${rTime})`);
      scheduleChanged = true;
    }
  }

  if (b.cabId !== undefined && String(b.cabId) !== String(booking.cabId)) {
    const cab = await Cab.findById(b.cabId).lean();
    if (!cab) throw new ApiError(404, 'Selected cab category not found.');
    booking.cabId = cab._id;
    changes.push(`cab (${cab.name})`);
  }

  if (b.manualAdjustment !== undefined) {
    const adj = Number(b.manualAdjustment);
    if (!Number.isInteger(adj) || adj < -50000 || adj > 50000) {
      throw new ApiError(400, 'manualAdjustment must be a whole number between -50000 and 50000.');
    }
    const prevAdj = booking.fare.manualAdjustment || 0;
    const baseWithoutAdj = booking.fare.finalAmount - prevAdj;
    const nextFinal = Math.max(booking.paidAmount || 1, baseWithoutAdj + adj);
    booking.fare.manualAdjustment = adj;
    booking.fare.finalAmount = nextFinal;
    if (booking.paidAmount >= nextFinal) booking.paymentStatus = PAYMENT_STATUS.PAID;
    else if (booking.paidAmount > 0) booking.paymentStatus = PAYMENT_STATUS.PARTIALLY_PAID;
    else if (booking.bookingStatus !== BOOKING_STATUS.PENDING) booking.paymentStatus = PAYMENT_STATUS.PENDING;
    changes.push(`fare adjustment (${adj >= 0 ? `+${adj}` : adj})`);
  }

  if (b.adjustmentNote !== undefined) {
    booking.fare.adjustmentNote = isString(b.adjustmentNote) ? b.adjustmentNote.trim().slice(0, 200) : '';
  }
  if (b.adminNote !== undefined && isString(b.adminNote)) {
    booking.adminNote = b.adminNote.trim().slice(0, 1000);
  }

  if (!changes.length && b.adminNote === undefined && b.adjustmentNote === undefined) {
    throw new ApiError(400, 'No changes provided.');
  }

  const summaryNote = changes.length
    ? `Admin edited: ${changes.join(', ')}${booking.fare.adjustmentNote ? ` (${booking.fare.adjustmentNote})` : ''}`
    : 'Admin updated booking notes';
  booking.statusHistory.push({ status: booking.bookingStatus, by: req.user._id, note: summaryNote });
  await booking.save();

  if (scheduleChanged) {
    const user = await customerOf(booking);
    if (user) {
      await notifyCustomer({
        user,
        type: 'BOOKING_UPDATED',
        title: `Booking ${booking.bookingId} updated`,
        message: `Your trip ${booking.bookingId} has been updated: ${booking.pickup.address} to ${booking.drop.address} on ${booking.journeyDate.toISOString().slice(0, 10)} at ${booking.journeyTime}. Total fare: ${money(booking.fare.finalAmount)}.`,
        booking,
      });
    }
  }

  await AuditLog.record({
    user: req.user,
    action: 'BOOKING_EDITED',
    targetType: 'Booking',
    targetId: booking.bookingId,
    summary: `${booking.bookingId}: ${summaryNote}`,
  });

  const populated = await Booking.findById(booking._id).populate('cabId', 'key name category').populate('driverId', 'name phone vehicleNumber').lean();
  res.json({ success: true, booking: populated });
});

export const adminRemindPayment = asyncHandler(async (req, res) => {
  const booking = await loadBooking(req);
  const due = Math.max(0, (booking.fare?.finalAmount || 0) - (booking.paidAmount || 0));
  if (due <= 0) throw new ApiError(409, 'This booking has no remaining balance.');
  if ([BOOKING_STATUS.PENDING, BOOKING_STATUS.CANCELLED, BOOKING_STATUS.REJECTED].includes(booking.bookingStatus)) {
    throw new ApiError(409, 'Payment reminder can only be sent for confirmed/active/completed bookings.');
  }
  const user = await customerOf(booking);
  if (!user) throw new ApiError(404, 'Customer account not found.');

  await notifyCustomer({
    user,
    type: 'PAYMENT_REMINDER',
    title: `Payment reminder for ${booking.bookingId}`,
    message: `Friendly reminder: Balance of ${money(due)} is pending for your D2Cabs ride ${booking.bookingId} (${booking.pickup.address} to ${booking.drop.address}). Please pay via your Dashboard.`,
    booking,
  });

  await AuditLog.record({
    user: req.user,
    action: 'PAYMENT_REMINDER_SENT',
    targetType: 'Booking',
    targetId: booking.bookingId,
    summary: `Sent payment reminder of ${money(due)} for ${booking.bookingId}`,
  });

  res.json({ success: true, message: `Payment reminder sent to ${user.name}.` });
});
