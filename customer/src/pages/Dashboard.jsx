import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CAB_CATALOG, matchFallbackLocations, searchLocations } from '../data/cabs';
import Navbar from '../components/Navbar';
import AuthModal from '../components/AuthModal';
import Icon from '../components/Icon';

const BOOKING_TABS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

const TRIP_STEPS = [
  'Pending',
  'Confirmed',
  'Driver Assigned',
  'On the Way',
  'Trip Started',
  'Completed',
];

const STEP_INDEX = {
  PENDING: 0,
  CONFIRMED: 1,
  DRIVER_ASSIGNED: 2,
  DRIVER_ON_THE_WAY: 3,
  TRIP_STARTED: 4,
  COMPLETED: 5,
};

const PAYABLE = ['CONFIRMED', 'DRIVER_ASSIGNED', 'DRIVER_ON_THE_WAY', 'TRIP_STARTED'];
const CANCELLABLE = ['PENDING', 'CONFIRMED', 'DRIVER_ASSIGNED'];

const STATUS_DISPLAY = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  DRIVER_ASSIGNED: 'Driver Assigned',
  DRIVER_ON_THE_WAY: 'On the Way',
  TRIP_STARTED: 'Trip Started',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  REJECTED: 'Rejected',
};

const inr = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const fmtTime = (hhmm) => {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
const tripLabel = (b) =>
  `${String(b.serviceType || 'outstation')[0].toUpperCase()}${String(b.serviceType || 'outstation').slice(1)} · ${
    b.tripType === 'round_trip' ? 'Round Trip' : 'One Way'
  }`;

function badgeToneClasses(status) {
  switch (status) {
    case 'COMPLETED':
    case 'PAID':
      return 'bg-success-soft text-on-success-soft';
    case 'PENDING':
    case 'PARTIALLY_PAID':
    case 'NOT_REQUESTED':
      return 'bg-warning-soft text-on-warning-soft';
    case 'CANCELLED':
    case 'REJECTED':
    case 'FAILED':
      return 'bg-error-soft text-on-error-soft';
    case 'DRIVER_ON_THE_WAY':
    case 'TRIP_STARTED':
      return 'bg-purple-soft text-on-purple-soft';
    default:
      return 'bg-info-soft text-on-info-soft';
  }
}

function findCabImage(cabObj) {
  if (!cabObj) return '';
  if (cabObj.image) return cabObj.image;
  const name = String(cabObj.name || '').toLowerCase();
  const key = String(cabObj.key || '').toLowerCase();
  const match = CAB_CATALOG.find(
    (c) => c.key === key || c.name.toLowerCase() === name || name.includes(c.shortName.toLowerCase())
  );
  return match?.confirmImg || match?.circleImg || match?.homeImg || '';
}

function handoffBookingLocations(fromLoc, toLoc, navigate) {
  localStorage.setItem(
    'd2cabsPendingLocations',
    JSON.stringify({
      fromLabel: fromLoc.address || fromLoc.label || '',
      fromLat: fromLoc.latitude ?? fromLoc.lat ?? null,
      fromLon: fromLoc.longitude ?? fromLoc.lon ?? null,
      toLabel: toLoc.address || toLoc.label || '',
      toLat: toLoc.latitude ?? toLoc.lat ?? null,
      toLon: toLoc.longitude ?? toLoc.lon ?? null,
    })
  );
  navigate('/#homeScreen');
}

function ReceiptModal({ booking: b, onClose }) {
  useEffect(() => {
    if (!b) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [b, onClose]);

  if (!b) return null;
  const drv = b.driverSnapshot && b.driverSnapshot.name ? b.driverSnapshot : null;

  return (
    <div
      aria-modal="true"
      role="dialog"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-navy-brand/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
    >
      <div className="w-full max-w-lg rounded-t-2xl md:rounded-lg max-h-[88dvh] flex flex-col bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-light-border dark:border-dark-border flex items-center justify-between shrink-0">
          <div>
            <strong className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface block">
              D2Cabs Trip Receipt
            </strong>
            <span className="font-mono text-mono-sm text-light-muted dark:text-dark-muted">
              Booking ID: {b.bookingId}
            </span>
          </div>
          <button
            aria-label="Close receipt"
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded flex items-center justify-center hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant no-print"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>

        <div className="p-6 space-y-2.5 overflow-y-auto flex-1 text-body-sm">
          <div className="flex justify-between gap-4">
            <span className="text-light-muted dark:text-dark-muted">Journey</span>
            <b className="text-right">{tripLabel(b)}</b>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-light-muted dark:text-dark-muted">Date &amp; Time</span>
            <b className="tabular-nums text-right">
              {fmtDate(b.journeyDate)}, {fmtTime(b.journeyTime)}
            </b>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-light-muted dark:text-dark-muted shrink-0">Pickup</span>
            <b className="text-right">{b.pickup.address}</b>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-light-muted dark:text-dark-muted shrink-0">Drop</span>
            <b className="text-right">{b.drop.address}</b>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-light-muted dark:text-dark-muted">Cab</span>
            <b className="text-right">{b.cabId ? `${b.cabId.name} (${b.cabId.category})` : '—'}</b>
          </div>
          {drv && (
            <div className="flex justify-between gap-4">
              <span className="text-light-muted dark:text-dark-muted">Driver</span>
              <b className="text-right">
                {drv.name}
                {drv.vehicleNumber ? (
                  <span className="font-mono"> · {drv.vehicleNumber}</span>
                ) : null}
              </b>
            </div>
          )}

          <div className="border-t border-light-border dark:border-dark-border my-2 pt-2 space-y-2">
            <div className="flex justify-between gap-4">
              <span className="text-light-muted dark:text-dark-muted">Trip Fare ({b.fare.distanceKm} km)</span>
              <b className="tabular-nums">{inr(b.fare.baseFare)}</b>
            </div>
            {b.fare.driverAllowance > 0 && (
              <div className="flex justify-between gap-4">
                <span className="text-light-muted dark:text-dark-muted">Driver Allowance</span>
                <b className="tabular-nums">{inr(b.fare.driverAllowance)}</b>
              </div>
            )}
            {b.fare.addonAmount > 0 && (
              <div className="flex justify-between gap-4">
                <span className="text-light-muted dark:text-dark-muted">Add-ons</span>
                <b className="tabular-nums">{inr(b.fare.addonAmount)}</b>
              </div>
            )}
            {b.fare.gst > 0 && (
              <div className="flex justify-between gap-4">
                <span className="text-light-muted dark:text-dark-muted">GST</span>
                <b className="tabular-nums">{inr(b.fare.gst)}</b>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <span className="text-light-muted dark:text-dark-muted">Paid so far</span>
              <b className="tabular-nums text-success">{inr(b.paidAmount)}</b>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-light-muted dark:text-dark-muted">Balance due</span>
              <b className="tabular-nums">{inr(b.balanceDue)}</b>
            </div>
            <div className="pt-2 border-t border-light-border-strong dark:border-dark-border-strong flex justify-between gap-4 text-body-md font-bold">
              <span>Total Fare</span>
              <span className="tabular-nums">{inr(b.fare.finalAmount)}</span>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-light-border dark:border-dark-border flex items-center justify-end gap-3 shrink-0 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-4 min-h-[40px] rounded border border-light-border-strong dark:border-dark-border-strong text-label-md font-semibold"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-5 min-h-[40px] rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-md inline-flex items-center gap-1.5 transition-colors"
          >
            <Icon name="print" className="text-[17px]" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function RatingForm({ bookingId, onDone }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit() {
    if (!rating) {
      setErr('Please choose 1 to 5 stars.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      await api.post(`/bookings/${bookingId}/feedback`, { rating, comment });
      onDone();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-4 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-surface-variant dark:bg-dark-surface-variant space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-label-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
          Rate your trip
        </span>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} star`}
              onClick={() => setRating(n)}
              className={`text-[22px] leading-none transition-colors ${
                n <= rating ? 'text-taxi-amber' : 'text-light-muted/40 dark:text-dark-muted/40'
              }`}
            >
              ★
            </button>
          ))}
        </div>
      </div>
      <textarea
        rows={2}
        placeholder="Share feedback on cab cleanliness, driving, or punctuality…"
        maxLength={1000}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        className="w-full rounded border border-light-border-strong dark:border-dark-border-strong bg-light-surface dark:bg-dark-surface px-3 py-2 text-[16px] sm:text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-taxi-amber"
      />
      {err && <p className="text-body-sm text-error font-medium">{err}</p>}
      <div className="flex justify-end">
        <button
          type="button"
          disabled={busy}
          onClick={submit}
          className="px-4 min-h-[38px] rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-md transition-colors disabled:opacity-60"
        >
          {busy ? 'Sending…' : 'Submit Rating'}
        </button>
      </div>
    </div>
  );
}

function BookingCard({ booking: b, group, rating, onChanged, onViewReceipt, onRebook }) {
  const [showFare, setShowFare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const drv = b.driverSnapshot && b.driverSnapshot.name ? b.driverSnapshot : null;
  const cabImg = findCabImage(b.cabId);
  const step = STEP_INDEX[b.bookingStatus];
  const lastNote = (b.statusHistory || []).slice(-1)[0]?.note;
  const canPay = PAYABLE.includes(b.bookingStatus) && b.balanceDue > 0;
  const showReceipt = b.paidAmount > 0 || b.bookingStatus === 'COMPLETED';
  const payLabel =
    b.paidAmount > 0
      ? `Pay Balance ${inr(b.balanceDue)}`
      : `Pay Now ${inr((b.fare.finalAmount * b.payPercent) / 100)}`;

  async function cancel() {
    if (!window.confirm('Cancel this booking?')) return;
    setBusy(true);
    setErr('');
    try {
      await api.post(`/bookings/${b.bookingId}/cancel`, {});
      onChanged();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  const paymentLabel =
    b.paymentStatus === 'NOT_REQUESTED'
      ? 'Awaiting Approval'
      : b.paymentStatus.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <article className="smooth-card bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-md p-5 flex flex-col gap-4 shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-light-border dark:border-dark-border">
        <div className="flex items-center gap-3.5 min-w-0">
          {cabImg ? (
            <div className="w-24 h-16 rounded bg-light-surface-variant dark:bg-dark-surface-variant ring-1 ring-light-border dark:ring-dark-border-strong shrink-0 flex items-center justify-center overflow-hidden">
              <img alt={b.cabId?.name || 'Cab'} src={cabImg} className="w-full h-full object-cover object-center" />
            </div>
          ) : (
            <div className="w-14 h-14 rounded-full bg-navy-brand text-taxi-amber font-headline font-bold flex items-center justify-center shrink-0">
              {drv ? drv.name.trim().charAt(0).toUpperCase() : '?'}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface truncate">
              {b.cabId ? `${b.cabId.name} · ${b.cabId.category}` : drv ? drv.name : 'Cab Booking'}
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="font-mono text-mono-sm text-light-muted dark:text-dark-muted bg-light-surface-variant dark:bg-dark-surface-variant px-2 py-0.5 rounded">
                {b.bookingId}
              </span>
              <span className="text-body-sm text-light-muted dark:text-dark-muted">{tripLabel(b)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-label-sm ${badgeToneClasses(b.bookingStatus)}`}>
            {STATUS_DISPLAY[b.bookingStatus] || b.bookingStatus}
          </span>
          {!(b.paymentStatus === 'NOT_REQUESTED' && (b.bookingStatus === 'CANCELLED' || b.bookingStatus === 'REJECTED')) && (
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-label-sm ${badgeToneClasses(b.paymentStatus)}`}>
              {paymentLabel}
            </span>
          )}
          {rating && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-taxi-amber-soft text-on-taxi-amber-soft text-label-sm tabular-nums">
              ★ {rating.rating}
            </span>
          )}
        </div>
      </div>

      {/* Route & Schedule */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-7 flex flex-col gap-2">
          <div className="flex items-start gap-2.5">
            <Icon name="trip_origin" className="text-taxi-amber text-[18px] mt-0.5 shrink-0" />
            <p className="text-body-md font-medium text-light-on-surface dark:text-dark-on-surface">
              {b.pickup.address}
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <Icon name="location_on" className="text-success text-[18px] mt-0.5 shrink-0" />
            <p className="text-body-md font-medium text-light-on-surface dark:text-dark-on-surface">
              {b.drop.address}
            </p>
          </div>
        </div>

        <div className="md:col-span-5 flex flex-col gap-1 md:items-end text-left md:text-right">
          <div className="inline-flex items-center gap-1.5 text-body-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
            <Icon name="event" className="text-[16px] text-light-muted dark:text-dark-muted" />
            <span>
              {fmtDate(b.journeyDate)} · {fmtTime(b.journeyTime)}
            </span>
          </div>
          {b.returnDate && (
            <div className="inline-flex items-center gap-1.5 text-body-sm text-light-muted dark:text-dark-muted tabular-nums">
              <Icon name="keyboard_return" className="text-[16px]" />
              <span>
                Return: {fmtDate(b.returnDate)}
                {b.returnTime ? ` · ${fmtTime(b.returnTime)}` : ''}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 6-Step Progress Stepper */}
      {step !== undefined && (
        <div className="bg-light-surface-variant dark:bg-dark-surface-variant rounded p-3">
          <div className="grid grid-cols-3 gap-x-2 gap-y-2.5 sm:flex sm:items-center sm:justify-between sm:gap-2">
            {TRIP_STEPS.map((label, idx) => {
              const isDone = idx <= step;
              const isCurrent = idx === step;
              return (
                <div key={label} className="flex items-center gap-1.5 sm:gap-2 sm:flex-1 sm:last:flex-none min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0 sm:shrink-0">
                    <span
                      className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-label-sm tabular-nums shrink-0 ${
                        isCurrent
                          ? 'bg-taxi-amber text-on-taxi-amber ring-2 ring-taxi-amber-soft font-bold'
                          : isDone
                            ? 'bg-success text-on-success'
                            : 'bg-light-surface dark:bg-dark-surface border border-light-border-strong dark:border-dark-border-strong text-light-muted dark:text-dark-muted'
                      }`}
                    >
                      {isDone && !isCurrent ? <Icon name="check" className="text-[13px]" /> : idx + 1}
                    </span>
                    <span
                      className={`text-[11px] sm:text-label-sm leading-tight sm:whitespace-nowrap ${
                        isCurrent
                          ? 'text-light-on-surface dark:text-dark-on-surface font-bold'
                          : isDone
                            ? 'text-light-on-surface dark:text-dark-on-surface'
                            : 'text-light-muted dark:text-dark-muted'
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                  {idx < TRIP_STEPS.length - 1 && (
                    <div
                      className={`hidden sm:block h-0.5 flex-1 rounded-full ${
                        idx < step ? 'bg-success' : 'bg-light-border-strong dark:bg-dark-border-strong'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {b.bookingStatus === 'REJECTED' && lastNote && (
        <div className="p-3 rounded bg-error-soft text-on-error-soft text-body-sm">
          <strong>Reason:</strong> {lastNote}
        </div>
      )}

      {/* Assigned Driver */}
      {drv && (
        <div className="bg-light-surface-variant dark:bg-dark-surface-variant border border-light-border dark:border-dark-border rounded p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-full bg-navy-brand text-taxi-amber inline-flex items-center justify-center shrink-0">
              <Icon name="person" className="text-[20px]" />
            </span>
            <div className="flex flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-label-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {drv.name}
                </span>
                <span className="text-body-sm text-light-muted dark:text-dark-muted tabular-nums">
                  {drv.phone}
                </span>
              </div>
              <p className="text-body-sm text-light-muted dark:text-dark-muted">
                {drv.vehicleName || 'Assigned Cab'} ·{' '}
                <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">
                  {drv.vehicleNumber || '—'}
                </span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
            {(group === 'active' || group === 'upcoming') && (
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `D2Cabs Trip Details (${b.bookingId})\nRoute: ${b.pickup.address} → ${b.drop.address}\nTime: ${fmtDate(b.journeyDate)}, ${fmtTime(b.journeyTime)}\nDriver: ${drv.name} (${drv.phone || '—'})\nCab: ${drv.vehicleName || b.cabId?.name || 'Cab'} · ${drv.vehicleNumber || '—'}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-surface dark:bg-dark-surface hover:border-taxi-amber text-label-md font-semibold transition-colors"
              >
                <Icon name="share" className="text-[16px] text-taxi-amber" />
                <span>Share Trip</span>
              </a>
            )}
            {group === 'active' && drv.phone && (
              <a
                href={`tel:${drv.phone}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-navy-brand hover:bg-navy-hover text-on-navy-brand text-label-md font-semibold transition-colors"
              >
                <Icon name="call" className="text-[16px]" />
                <span>Call Driver</span>
              </a>
            )}
          </div>
        </div>
      )}

      {/* Fare Strip */}
      <div className="bg-light-surface-variant dark:bg-dark-surface-variant rounded p-3 space-y-2">
        <div className="grid grid-cols-3 gap-3 items-center">
          <div>
            <p className="text-label-sm text-light-muted dark:text-dark-muted">Total Fare</p>
            <p className="text-label-lg font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {inr(b.fare.finalAmount)}
            </p>
          </div>
          <div>
            <p className="text-label-sm text-light-muted dark:text-dark-muted">Paid</p>
            <p className="text-label-lg font-bold text-success tabular-nums">{inr(b.paidAmount)}</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-label-sm text-light-muted dark:text-dark-muted">Balance Due</p>
              <p
                className={`text-label-lg font-bold tabular-nums ${
                  b.balanceDue > 0 ? 'text-warning' : 'text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {inr(b.balanceDue)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFare((v) => !v)}
              aria-label="Toggle fare breakdown"
              className="w-8 h-8 rounded hover:bg-light-surface dark:hover:bg-dark-surface flex items-center justify-center text-light-muted"
            >
              <Icon name={showFare ? 'expand_less' : 'expand_more'} className="text-[19px]" />
            </button>
          </div>
        </div>

        {showFare && (
          <div className="pt-2 border-t border-light-border dark:border-dark-border space-y-1 text-body-sm">
            <div className="flex justify-between">
              <span className="text-light-muted dark:text-dark-muted">Trip Fare ({b.fare.distanceKm} km)</span>
              <span className="tabular-nums font-medium">{inr(b.fare.baseFare)}</span>
            </div>
            {b.fare.driverAllowance > 0 && (
              <div className="flex justify-between">
                <span className="text-light-muted dark:text-dark-muted">Driver Allowance</span>
                <span className="tabular-nums font-medium">{inr(b.fare.driverAllowance)}</span>
              </div>
            )}
            {b.fare.addonAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-light-muted dark:text-dark-muted">Add-ons</span>
                <span className="tabular-nums font-medium">{inr(b.fare.addonAmount)}</span>
              </div>
            )}
            {b.fare.gst > 0 && (
              <div className="flex justify-between">
                <span className="text-light-muted dark:text-dark-muted">GST</span>
                <span className="tabular-nums font-medium">{inr(b.fare.gst)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {err && <p className="text-body-sm text-error font-medium">{err}</p>}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5">
        {canPay && (
          <Link
            to={`/pay/${b.bookingId}`}
            onClick={() => {
              try {
                sessionStorage.removeItem(`d2cabsConfirmedPay:${b.bookingId}`);
              } catch {
                // ignore
              }
            }}
            className="px-4 min-h-[40px] rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-md inline-flex items-center gap-1.5 transition-colors"
          >
            <Icon name="payments" className="text-[17px]" />
            <span>{payLabel}</span>
          </Link>
        )}
        {showReceipt && (
          <button
            type="button"
            onClick={() => onViewReceipt(b)}
            className="px-4 min-h-[40px] rounded border border-light-border-strong dark:border-dark-border-strong hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant font-semibold text-label-md inline-flex items-center gap-1.5 transition-colors"
          >
            <Icon name="receipt_long" className="text-[17px]" />
            <span>View Receipt</span>
          </button>
        )}
        {(group === 'completed' || group === 'cancelled') && (
          <button
            type="button"
            onClick={() => onRebook(b)}
            className="px-4 min-h-[40px] rounded border border-light-border-strong dark:border-dark-border-strong hover:border-taxi-amber font-semibold text-label-md inline-flex items-center gap-1.5 transition-colors"
          >
            <Icon name="replay" className="text-[17px]" />
            <span>Book Again</span>
          </button>
        )}
        {group === 'upcoming' && CANCELLABLE.includes(b.bookingStatus) && (
          <button
            type="button"
            disabled={busy}
            onClick={cancel}
            className="px-4 min-h-[40px] rounded border border-error text-error hover:bg-error-soft font-semibold text-label-md transition-colors disabled:opacity-60"
          >
            {busy ? 'Cancelling…' : 'Cancel Booking'}
          </button>
        )}
      </div>

      {group === 'completed' && !rating && <RatingForm bookingId={b.bookingId} onDone={onChanged} />}
    </article>
  );
}

function LocationField({ kind, place, onChange, placeholder }) {
  const [query, setQuery] = useState(place.label || '');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    setQuery(place.label || '');
  }, [place.label]);

  function handleInput(val) {
    setQuery(val);
    onChange({ label: val, lat: null, lon: null });
    clearTimeout(timerRef.current);
    const trimmed = val.trim();
    if (!trimmed) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    const fallback = matchFallbackLocations(trimmed);
    if (trimmed.length < 3) {
      setSuggestions(fallback);
      setOpen(fallback.length > 0);
      return;
    }
    setSuggestions(fallback);
    setOpen(fallback.length > 0);
    timerRef.current = setTimeout(async () => {
      try {
        const results = await searchLocations(trimmed);
        if (results.length) {
          setSuggestions(results);
          setOpen(true);
        }
      } catch {
        // fallback already shown
      }
    }, 300);
  }

  function pick(r) {
    setQuery(r.label);
    onChange({ label: r.label, lat: r.lat, lon: r.lon });
    setSuggestions([]);
    setOpen(false);
  }

  return (
    <div className="relative">
      <label className="flex flex-col gap-1.5">
        <span className="text-label-md text-light-on-surface dark:text-dark-on-surface">
          {kind === 'pickup' ? 'From (Pickup)' : kind === 'drop' ? 'To (Drop)' : 'Address'}
        </span>
        <div className="relative flex items-center">
          <Icon
            name={kind === 'pickup' ? 'trip_origin' : 'location_on'}
            className={`text-[18px] absolute left-3 pointer-events-none ${
              kind === 'pickup' ? 'text-taxi-amber' : 'text-success'
            }`}
          />
          <input
            type="text"
            value={query}
            placeholder={placeholder || (kind === 'pickup' ? 'Enter Pickup Location…' : 'Enter Drop Location…')}
            onChange={(e) => handleInput(e.target.value)}
            onFocus={() => suggestions.length && setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            className="w-full h-[44px] rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant pl-10 pr-3 py-2 text-[16px] sm:text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-taxi-amber"
          />
        </div>
      </label>
      {open && suggestions.length > 0 && (
        <ul className="absolute z-20 left-0 right-0 mt-1 bg-light-surface dark:bg-dark-surface border border-light-border-strong dark:border-dark-border-strong rounded shadow-lg max-h-48 overflow-y-auto">
          {suggestions.map((r, i) => (
            <li key={`${r.label}-${i}`}>
              <button
                type="button"
                onMouseDown={() => pick(r)}
                className="w-full text-left px-3.5 py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant flex items-center gap-2"
              >
                <Icon name="location_on" className="text-[16px] text-taxi-amber shrink-0" />
                <span className="truncate">{r.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function useMyBookings() {
  const [state, setState] = useState({ loading: true, error: '', groups: null, ratings: {} });
  const load = useCallback(async () => {
    try {
      const r = await api.get('/bookings/my');
      setState({ loading: false, error: '', groups: r.groups, ratings: r.ratings || {} });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e.message }));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

function DashboardStats({ groups, addressCount, activeView, activeTab, onSelectCard }) {
  const stats = useMemo(() => {
    const all = groups ? Object.values(groups).flat() : [];
    const activeLen = groups?.active?.length || 0;
    const upcomingLen = groups?.upcoming?.length || 0;
    const upcomingCount = activeLen + upcomingLen;
    const totalPaid = all.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
    return [
      {
        key: 'total',
        label: 'Total Rides',
        value: String(all.length),
        sub: 'All time bookings',
        cta: 'View all',
        icon: 'local_taxi',
        tone: 'bg-taxi-amber-soft text-on-taxi-amber-soft',
        isActive: activeView === 'bookings' && activeTab === 'all',
      },
      {
        key: 'scheduled',
        label: 'Active & Upcoming',
        mobileLabel: 'Upcoming',
        value: String(upcomingCount),
        sub: 'Scheduled trips',
        cta: 'View trips',
        icon: 'schedule',
        tone: 'bg-info-soft text-on-info-soft',
        isActive:
          activeView === 'bookings' &&
          (activeTab === 'scheduled' || activeTab === 'active' || activeTab === 'upcoming'),
      },
      {
        key: 'payments',
        label: 'Total Paid',
        value: inr(totalPaid),
        sub: 'Verified payments',
        cta: 'Details',
        icon: 'verified',
        tone: 'bg-success-soft text-on-success-soft',
        isActive: activeView === 'payments',
      },
      {
        key: 'addresses',
        label: 'Saved Places',
        value: String(addressCount),
        sub: 'Quick addresses',
        cta: 'Manage',
        icon: 'bookmark',
        tone: 'bg-purple-soft text-on-purple-soft',
        isActive: activeView === 'addresses',
      },
    ];
  }, [groups, addressCount, activeView, activeTab]);

  return (
    <section aria-label="Account summary" className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
      {stats.map((s) => (
        <button
          key={s.key}
          type="button"
          onClick={() => onSelectCard?.(s.key)}
          className={`text-left bg-light-surface dark:bg-dark-surface border rounded-md p-3.5 sm:p-4 flex flex-col justify-between gap-2 shadow-sm transition-all cursor-pointer hover:border-taxi-amber hover:shadow-md active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-taxi-amber ${
            s.isActive
              ? 'border-taxi-amber ring-1 ring-taxi-amber/40'
              : 'border-light-border dark:border-dark-border'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5 w-full">
            <span className="text-[12px] sm:text-label-md font-medium text-light-muted dark:text-dark-muted whitespace-nowrap truncate">
              {s.mobileLabel ? (
                <>
                  <span className="sm:hidden">{s.mobileLabel}</span>
                  <span className="hidden sm:inline">{s.label}</span>
                </>
              ) : (
                s.label
              )}
            </span>
            <span className={`w-7 h-7 sm:w-8 sm:h-8 rounded inline-flex items-center justify-center shrink-0 ${s.tone}`}>
              <Icon name={s.icon} className="text-[16px] sm:text-[18px]" />
            </span>
          </div>
          <p className="font-headline text-headline-md sm:text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {s.value}
          </p>
          <div className="flex items-center justify-between gap-1.5 w-full">
            <span className="hidden sm:inline text-body-sm text-light-muted dark:text-dark-muted truncate">
              {s.sub}
            </span>
            <span className="inline-flex items-center gap-0.5 text-label-sm font-semibold text-taxi-amber shrink-0">
              <span>{s.cta}</span>
              <Icon name="chevron_right" className="text-[15px]" />
            </span>
          </div>
        </button>
      ))}
    </section>
  );
}

function BookingsView({ firstName, addresses, data, onViewReceipt, urlTab, onChangeTab }) {
  const validTab = BOOKING_TABS.some((t) => t.key === urlTab) || urlTab === 'scheduled' ? urlTab : null;
  const [tab, setTab] = useState(validTab || 'active');
  const [search, setSearch] = useState('');
  const pickedDefaultRef = useRef(Boolean(validTab));
  const [pickup, setPickup] = useState({ label: '', lat: null, lon: null });
  const [drop, setDrop] = useState({ label: '', lat: null, lon: null });
  const navigate = useNavigate();

  useEffect(() => {
    if (validTab) {
      pickedDefaultRef.current = true;
      setTab(validTab);
    }
  }, [validTab]);

  useEffect(() => {
    if (pickedDefaultRef.current || !data.groups || validTab) return;
    pickedDefaultRef.current = true;
    if (data.groups.active.length === 0 && data.groups.upcoming.length > 0) {
      setTab('upcoming');
    }
  }, [data.groups, validTab]);

  function selectTab(nextTab) {
    pickedDefaultRef.current = true;
    setTab(nextTab);
    onChangeTab?.(nextTab);
  }

  const allEntries = useMemo(() => {
    if (!data.groups) return [];
    return ['active', 'upcoming', 'completed', 'cancelled']
      .flatMap((groupKey) => (data.groups[groupKey] || []).map((booking) => ({ booking, group: groupKey })))
      .sort(
        (a, b) =>
          new Date(b.booking.createdAt || b.booking.journeyDate || 0) -
          new Date(a.booking.createdAt || a.booking.journeyDate || 0)
      );
  }, [data.groups]);

  const rawList = useMemo(() => {
    if (!data.groups) return [];
    if (tab === 'all') return allEntries;
    if (tab === 'scheduled') return allEntries.filter((e) => e.group === 'active' || e.group === 'upcoming');
    return (data.groups[tab] || []).map((booking) => ({ booking, group: tab }));
  }, [allEntries, data.groups, tab]);

  const q = search.trim().toLowerCase();
  const list = q
    ? rawList.filter(
        ({ booking: b }) =>
          (b.bookingId || '').toLowerCase().includes(q) ||
          (b.pickup?.address || '').toLowerCase().includes(q) ||
          (b.drop?.address || '').toLowerCase().includes(q) ||
          (b.cabId?.name || '').toLowerCase().includes(q)
      )
    : rawList;

  const emptyText = q
    ? `No bookings match "${search.trim()}".`
    : {
        all: 'You have no bookings yet.',
        scheduled: 'No active or upcoming trips right now.',
        active: 'No active booking right now.',
        upcoming: 'No upcoming bookings.',
        completed: "You haven't completed a ride yet.",
        cancelled: 'No cancelled bookings.',
      }[tab];

  function handleBookRide(e) {
    e.preventDefault();
    handoffBookingLocations(pickup, drop, navigate);
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-md p-4 sm:p-5 flex flex-col gap-3 shadow-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
          <h1 className="font-headline text-headline-sm sm:text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Hi, {firstName} — Where are you going today?
          </h1>
          <p className="text-body-sm text-light-muted dark:text-dark-muted">
            Instant city &amp; outstation booking across Indore &amp; MP.
          </p>
        </div>

        <form onSubmit={handleBookRide} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <LocationField kind="pickup" place={pickup} onChange={setPickup} />
          </div>
          <div className="md:col-span-5">
            <LocationField kind="drop" place={drop} onChange={setDrop} />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full h-[44px] inline-flex items-center justify-center gap-1.5 px-4 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg transition-colors whitespace-nowrap"
            >
              <span>Book a Ride</span>
            </button>
          </div>
        </form>

        {addresses.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-label-md text-light-muted dark:text-dark-muted">Quick pickup:</span>
            {addresses.map((a) => (
              <button
                key={a._id}
                type="button"
                onClick={() => setPickup({ label: a.address, lat: a.latitude ?? null, lon: a.longitude ?? null })}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant hover:bg-taxi-amber-soft hover:text-on-taxi-amber-soft border border-light-border dark:border-dark-border text-label-md transition-colors"
              >
                <Icon
                  name={a.label === 'Home' ? 'home' : a.label === 'Office' ? 'work' : 'place'}
                  className="text-[15px] text-taxi-amber"
                />
                <span>
                  {a.label || 'Saved'}: {a.address.split(',')[0]}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {BOOKING_TABS.map((t) => {
            const isSelected = tab === t.key;
            const count =
              t.key === 'all'
                ? allEntries.length
                : data.groups
                  ? data.groups[t.key].length
                  : 0;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => selectTab(t.key)}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 sm:px-3.5 rounded text-label-md whitespace-nowrap shrink-0 border transition-colors ${
                  isSelected
                    ? 'bg-navy-brand dark:bg-taxi-amber border-navy-brand dark:border-taxi-amber text-on-navy-brand dark:text-on-taxi-amber'
                    : 'bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-label-sm tabular-nums ${
                    isSelected
                      ? 'bg-taxi-amber text-on-taxi-amber dark:bg-navy-brand dark:text-on-navy-brand'
                      : 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-muted dark:text-dark-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Icon
            name="search"
            className="text-light-muted dark:text-dark-muted text-[18px] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            aria-label="Search bookings"
            placeholder="Search Booking ID, city or cab…"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded border border-light-border-strong dark:border-dark-border-strong bg-light-surface dark:bg-dark-surface pl-9 pr-3.5 py-2 text-[16px] sm:text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-taxi-amber"
          />
        </div>
      </div>

      {tab === 'scheduled' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-md bg-info-soft/50 dark:bg-dark-surface-variant border border-info/30 text-body-sm">
          <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
            Showing Active &amp; Upcoming scheduled trips ({rawList.length})
          </span>
          <button
            type="button"
            onClick={() => selectTab('all')}
            className="text-label-md font-semibold text-taxi-amber hover:underline"
          >
            Show all rides
          </button>
        </div>
      )}

      {data.loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-md p-5 space-y-4 animate-pulse"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-20 h-14 rounded bg-light-surface-variant dark:bg-dark-surface-variant" />
                  <div className="space-y-2">
                    <div className="h-4 w-40 rounded bg-light-surface-variant dark:bg-dark-surface-variant" />
                    <div className="h-3 w-28 rounded bg-light-surface-variant dark:bg-dark-surface-variant" />
                  </div>
                </div>
                <div className="h-6 w-20 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant" />
              </div>
              <div className="h-3 w-3/4 rounded bg-light-surface-variant dark:bg-dark-surface-variant" />
              <div className="h-10 w-full rounded bg-light-surface-variant dark:bg-dark-surface-variant" />
            </div>
          ))}
        </div>
      ) : data.error ? (
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-md p-10 text-center space-y-3">
          <p className="text-body-md text-error">{data.error}</p>
          <button
            type="button"
            onClick={data.reload}
            className="px-4 py-2 rounded bg-taxi-amber text-on-taxi-amber font-semibold text-label-md"
          >
            Try again
          </button>
        </div>
      ) : list.length === 0 ? (
        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-md p-10 text-center flex flex-col items-center gap-3">
          <span className="w-12 h-12 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-muted dark:text-dark-muted inline-flex items-center justify-center">
            <Icon name={tab === 'cancelled' ? 'block' : 'directions_car'} className="text-[24px]" />
          </span>
          <p className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">{emptyText}</p>
          {!q && (tab === 'active' || tab === 'upcoming' || tab === 'all' || tab === 'scheduled') && (
            <Link
              to="/#homeScreen"
              className="px-4 py-2 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-md transition-colors"
            >
              Book a Ride
            </Link>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {list.map(({ booking: b, group }) => (
            <BookingCard
              key={b._id}
              booking={b}
              group={group}
              rating={data.ratings[b._id]}
              onChanged={data.reload}
              onRebook={(item) => handoffBookingLocations(item.pickup, item.drop, navigate)}
              onViewReceipt={onViewReceipt}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationsView({ onUnreadChange }) {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api
      .get('/notifications')
      .then((r) => {
        setItems(r.notifications);
        if (r.unread > 0) {
          api.post('/notifications/read-all').catch(() => {});
        }
        if (onUnreadChange) onUnreadChange(0);
      })
      .catch((e) => setErr(e.message));
  }, [onUnreadChange]);

  async function markAll() {
    await api.post('/notifications/read-all').catch(() => {});
    setItems((list) => (list || []).map((n) => ({ ...n, isRead: true })));
    if (onUnreadChange) onUnreadChange(0);
  }

  return (
    <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-md p-6 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-headline-md">Notifications</h2>
          <p className="text-body-sm text-light-muted dark:text-dark-muted">
            Updates on your bookings and payments
          </p>
        </div>
        {items && items.length > 0 && (
          <button
            type="button"
            onClick={markAll}
            className="px-4 min-h-[40px] py-2 rounded border border-light-border-strong dark:border-dark-border-strong text-label-md font-semibold hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant"
          >
            Mark all as read
          </button>
        )}
      </div>

      {err && <p className="text-body-sm text-error">{err}</p>}
      {items === null && !err && (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="p-4 rounded-md border border-light-border dark:border-dark-border space-y-2 animate-pulse"
            >
              <div className="h-4 w-48 rounded bg-light-surface-variant dark:bg-dark-surface-variant" />
              <div className="h-3 w-full rounded bg-light-surface-variant dark:bg-dark-surface-variant" />
            </div>
          ))}
        </div>
      )}
      {items && items.length === 0 && (
        <div className="py-10 text-center space-y-2 text-light-muted dark:text-dark-muted">
          <Icon name="notifications_off" className="text-[30px]" />
          <p>No notifications yet.</p>
        </div>
      )}
      {items && items.length > 0 && (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n._id}
              className={`p-4 rounded-md border flex items-start gap-3 ${
                n.isRead
                  ? 'border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background'
                  : 'border-taxi-amber/50 bg-taxi-amber-soft/20 dark:bg-dark-surface-variant'
              }`}
            >
              <span
                className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
                  n.isRead ? 'bg-transparent' : 'bg-taxi-amber'
                }`}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <strong className="block text-body-md font-semibold">{n.title}</strong>
                <p className="text-body-sm text-light-muted dark:text-dark-muted">{n.message}</p>
                <small className="block text-[12px] text-light-muted dark:text-dark-muted tabular-nums">
                  {new Date(n.createdAt).toLocaleString('en-IN')}
                </small>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function AddressesView({ user, setUser }) {
  const [label, setLabel] = useState('Home');
  const [place, setPlace] = useState({ label: '', lat: null, lon: null });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function add() {
    if (!place.label.trim()) {
      setErr('Please search and choose an address.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const r = await api.post('/auth/addresses', {
        label,
        address: place.label.trim(),
        latitude: place.lat ?? undefined,
        longitude: place.lon ?? undefined,
      });
      setUser({ ...user, addresses: r.addresses });
      setPlace({ label: '', lat: null, lon: null });
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    try {
      const r = await api.del(`/auth/addresses/${id}`);
      setUser({ ...user, addresses: r.addresses });
    } catch (e) {
      setErr(e.message);
    }
  }

  const addresses = user.addresses || [];
  return (
    <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-md p-6 space-y-6 shadow-sm">
      <div>
        <h2 className="font-headline text-headline-md">Saved Addresses</h2>
        <p className="text-body-sm text-light-muted dark:text-dark-muted">
          Quick-fill pickup and drop addresses for faster booking.
        </p>
      </div>

      {addresses.length === 0 ? (
        <p className="text-body-md text-light-muted dark:text-dark-muted py-4">No saved addresses yet.</p>
      ) : (
        <div className="space-y-3">
          {addresses.map((a) => (
            <div
              key={a._id}
              className="p-4 rounded-md border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-taxi-amber-soft text-on-taxi-amber-soft text-label-sm mb-1">
                  {a.label || 'Address'}
                </span>
                <p className="text-body-md font-medium">{a.address}</p>
              </div>
              <button
                type="button"
                onClick={() => remove(a._id)}
                className="px-3 py-1.5 rounded border border-error text-error hover:bg-error-soft text-label-md font-semibold shrink-0"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="pt-4 border-t border-light-border dark:border-dark-border space-y-4">
        <h3 className="font-headline text-headline-sm">Add New Address</h3>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3">
            <label className="block text-label-md mb-1.5">Label</label>
            <select
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full h-[46px] px-3 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md"
            >
              <option>Home</option>
              <option>Office</option>
              <option>Other</option>
            </select>
          </div>
          <div className="sm:col-span-6">
            <LocationField
              key={addresses.length}
              kind="address"
              place={place}
              onChange={setPlace}
              placeholder="Search an address"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="button"
              disabled={busy}
              onClick={add}
              className="w-full h-[46px] rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg transition-colors disabled:opacity-60"
            >
              {busy ? 'Saving…' : 'Save Address'}
            </button>
          </div>
        </div>
        {err && <p className="text-body-sm text-error font-medium">{err}</p>}
      </div>
    </section>
  );
}

function PaymentsView({ data, onViewReceipt }) {
  const all = data.groups ? Object.values(data.groups).flat() : [];
  const rows = all
    .filter((b) => b.paidAmount > 0 || b.paymentStatus === 'PENDING' || b.paymentStatus === 'PARTIALLY_PAID')
    .sort((a, b) => new Date(b.updatedAt || b.createdAt || b.journeyDate || 0) - new Date(a.updatedAt || a.createdAt || a.journeyDate || 0));
  const totalPaid = all.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
  const paidTrips = all.filter((b) => b.paidAmount > 0).length;

  return (
    <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-md p-5 sm:p-6 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-headline-md">Payment History</h2>
          <p className="text-body-sm text-light-muted dark:text-dark-muted">
            Date-wise breakdown of all verified trip payments and pending balances.
          </p>
        </div>
        {!data.loading && (
          <div className="px-3.5 py-2 rounded-md bg-success-soft text-on-success-soft text-label-md font-semibold tabular-nums">
            Total Verified: {inr(totalPaid)} ({paidTrips} {paidTrips === 1 ? 'ride' : 'rides'})
          </div>
        )}
      </div>
      {data.loading && <p className="text-body-md text-light-muted dark:text-dark-muted py-6">Loading…</p>}
      {!data.loading && rows.length === 0 && (
        <p className="text-body-md text-light-muted dark:text-dark-muted py-6">No payments yet.</p>
      )}
      <div className="space-y-3">
        {rows.map((b) => {
          const paymentStatusLabel =
            b.paymentStatus === 'NOT_REQUESTED'
              ? 'Awaiting Approval'
              : b.paymentStatus.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
          const paidDate = b.updatedAt || b.createdAt || b.journeyDate;
          return (
            <div
              key={b._id}
              className="p-4 rounded-md border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-mono-sm font-semibold">{b.bookingId}</span>
                  <span className={`px-2 py-0.5 rounded-full text-label-sm ${badgeToneClasses(b.paymentStatus)}`}>
                    {paymentStatusLabel}
                  </span>
                  <span className="text-body-sm text-light-muted dark:text-dark-muted">
                    {b.cabId ? `${b.cabId.name} · ` : ''}
                    {tripLabel(b)}
                  </span>
                </div>
                <p className="text-body-md font-medium truncate">
                  {b.pickup.address} → {b.drop.address}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-light-muted dark:text-dark-muted tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Icon name="calendar_today" className="text-[14px] text-taxi-amber" />
                    Trip: {fmtDate(b.journeyDate)}, {fmtTime(b.journeyTime)}
                  </span>
                  {b.paidAmount > 0 && paidDate && (
                    <span className="inline-flex items-center gap-1">
                      <Icon name="event_available" className="text-[14px] text-success" />
                      Paid on: {fmtDate(paidDate)}
                    </span>
                  )}
                </div>
                <p className="text-body-sm tabular-nums">
                  <span className="font-semibold text-success">Paid {inr(b.paidAmount)}</span>{' '}
                  <span className="text-light-muted dark:text-dark-muted">of {inr(b.fare.finalAmount)}</span>
                  {b.balanceDue > 0 && (
                    <span className="text-warning font-semibold"> · Balance due {inr(b.balanceDue)}</span>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
                {b.paidAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => onViewReceipt?.(b)}
                    className="px-3.5 min-h-[40px] rounded border border-light-border-strong dark:border-dark-border-strong hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant text-label-md font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Icon name="receipt_long" className="text-[17px]" />
                    <span>Receipt</span>
                  </button>
                )}
                {PAYABLE.includes(b.bookingStatus) && b.balanceDue > 0 && (
                  <Link
                    to={`/pay/${b.bookingId}`}
                    onClick={() => {
                      try {
                        sessionStorage.removeItem(`d2cabsConfirmedPay:${b.bookingId}`);
                      } catch {
                        // ignore
                      }
                    }}
                    className="px-4 min-h-[40px] inline-flex items-center rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-md shrink-0"
                  >
                    Pay {inr(b.balanceDue)}
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ReviewsView({ data }) {
  const all = data.groups ? data.groups.completed : [];
  const rated = all.filter((b) => data.ratings[b._id]);
  return (
    <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-md p-6 space-y-4 shadow-sm">
      <div>
        <h2 className="font-headline text-headline-md">Ratings &amp; Reviews</h2>
        <p className="text-body-sm text-light-muted dark:text-dark-muted">
          Feedback you&apos;ve shared on completed D2Cabs rides.
        </p>
      </div>
      {!data.loading && rated.length === 0 && (
        <p className="text-body-md text-light-muted dark:text-dark-muted py-6">
          You haven&apos;t rated a ride yet. Rate a completed trip from My Bookings.
        </p>
      )}
      <div className="space-y-3">
        {rated.map((b) => (
          <div
            key={b._id}
            className="p-4 rounded-md border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background space-y-1.5"
          >
            <div className="text-taxi-amber text-body-lg">
              {'★'.repeat(data.ratings[b._id].rating)}
              {'☆'.repeat(5 - data.ratings[b._id].rating)}
            </div>
            <p className="text-body-md font-medium">
              {b.pickup.address} → {b.drop.address}
            </p>
            {data.ratings[b._id].comment && (
              <p className="text-body-sm text-light-muted dark:text-dark-muted">{data.ratings[b._id].comment}</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function AccountSettings({ user, onSave, onLogout }) {
  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  async function handleUpdate(e) {
    e.preventDefault();
    setErr('');
    try {
      const r = await api.put('/auth/profile', { name, email });
      onSave({ ...user, ...r.user });
      setMsg('Saved!');
      setTimeout(() => setMsg(''), 2000);
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handlePassword(e) {
    e.preventDefault();
    setPwErr('');
    setPwMsg('');
    try {
      await api.post('/auth/change-password', { currentPassword: cur, newPassword: next });
      setCur('');
      setNext('');
      setPwMsg('Password changed.');
    } catch (e2) {
      setPwErr(e2.message);
    }
  }

  return (
    <section className="space-y-6">
      <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-md p-6 space-y-4 shadow-sm">
        <div>
          <h2 className="font-headline text-headline-md">Account Settings</h2>
          <p className="text-body-sm text-light-muted dark:text-dark-muted">Personal Info</p>
        </div>
        <form onSubmit={handleUpdate} className="space-y-4 max-w-xl">
          <div>
            <label htmlFor="accName" className="block text-label-md mb-1">Name</label>
            <input
              id="accName"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md"
            />
          </div>
          <div>
            <label htmlFor="accEmail" className="block text-label-md mb-1">Email</label>
            <input
              id="accEmail"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md"
            />
          </div>
          <div>
            <label htmlFor="accPhone" className="block text-label-md mb-1">Phone Number</label>
            <input
              id="accPhone"
              type="tel"
              value={user.phone || ''}
              disabled
              className="w-full h-11 px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-surface-variant dark:bg-dark-surface-variant opacity-70 text-[16px] sm:text-body-md tabular-nums"
            />
            <small className="block text-[12px] text-light-muted dark:text-dark-muted mt-1">
              To change your mobile number, please contact D2Cabs support.
            </small>
          </div>
          {err && <p className="text-body-sm text-error">{err}</p>}
          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="px-5 h-10 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg transition-colors"
            >
              Update
            </button>
            {msg && <span className="text-body-sm font-semibold text-success">{msg}</span>}
          </div>
        </form>
      </div>

      <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-md p-6 space-y-4 shadow-sm">
        <h3 className="font-headline text-headline-sm">Change Password</h3>
        <form onSubmit={handlePassword} className="space-y-4 max-w-xl">
          <div>
            <label htmlFor="accCurPassword" className="block text-label-md mb-1">Current password</label>
            <input
              id="accCurPassword"
              type="password"
              value={cur}
              onChange={(e) => setCur(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md"
            />
          </div>
          <div>
            <label htmlFor="accNewPassword" className="block text-label-md mb-1">New password (min 8 characters)</label>
            <input
              id="accNewPassword"
              type="password"
              minLength={8}
              maxLength={72}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              required
              className="w-full h-11 px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md"
            />
          </div>
          {pwErr && <p className="text-body-sm text-error">{pwErr}</p>}
          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="px-5 h-10 rounded bg-navy-brand hover:bg-navy-hover text-on-navy-brand dark:bg-taxi-amber dark:hover:bg-taxi-amber-hover dark:text-on-taxi-amber font-semibold text-label-lg transition-colors"
            >
              Change Password
            </button>
            {pwMsg && <span className="text-body-sm font-semibold text-success">{pwMsg}</span>}
          </div>
        </form>
      </div>

      <button
        type="button"
        onClick={onLogout}
        className="px-5 h-11 rounded border border-error text-error hover:bg-error-soft font-semibold text-label-lg inline-flex items-center gap-2 transition-colors"
      >
        <Icon name="logout" className="text-[18px]" />
        <span>Log Out</span>
      </button>
    </section>
  );
}

const DASH_VIEWS = [
  { key: 'bookings', label: 'My Bookings', icon: 'local_taxi' },
  { key: 'notifications', label: 'Notifications', icon: 'notifications' },
  { key: 'addresses', label: 'Saved Addresses', icon: 'bookmark' },
  { key: 'payments', label: 'Payment History', icon: 'receipt_long' },
  { key: 'reviews', label: 'Ratings & Reviews', icon: 'star' },
  { key: 'support', label: 'Help & Support', icon: 'support_agent' },
  { key: 'settings', label: 'Account Settings', icon: 'manage_accounts' },
];

export default function Dashboard() {
  const { user, setUser, authReady, openAuth, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlView = searchParams.get('view');
  const urlTab = searchParams.get('tab');
  const validView = DASH_VIEWS.some((v) => v.key === urlView) ? urlView : 'bookings';
  const [view, setView] = useState(validView);
  const [unread, setUnread] = useState(0);
  const [receiptBooking, setReceiptBooking] = useState(null);
  const viewSectionRef = useRef(null);
  const bookings = useMyBookings();

  useEffect(() => {
    setView(validView);
  }, [validView]);

  function selectView(nextView) {
    setView(nextView);
    const next = {};
    if (nextView && nextView !== 'bookings') next.view = nextView;
    else if (urlTab) next.tab = urlTab;
    setSearchParams(next);
  }

  function selectBookingTab(nextTab) {
    const next = {};
    if (view !== 'bookings') next.view = view;
    if (nextTab) next.tab = nextTab;
    setSearchParams(next);
  }

  function handleSelectKpiCard(cardKey) {
    if (cardKey === 'total') {
      setView('bookings');
      setSearchParams({ tab: 'all' });
    } else if (cardKey === 'scheduled') {
      const activeLen = bookings.groups?.active?.length || 0;
      const upcomingLen = bookings.groups?.upcoming?.length || 0;
      const nextTab = activeLen > 0 && upcomingLen > 0 ? 'scheduled' : activeLen > 0 ? 'active' : 'upcoming';
      setView('bookings');
      setSearchParams({ tab: nextTab });
    } else if (cardKey === 'payments') {
      setView('payments');
      setSearchParams({ view: 'payments' });
    } else if (cardKey === 'addresses') {
      setView('addresses');
      setSearchParams({ view: 'addresses' });
    }
    requestAnimationFrame(() => {
      if (window.innerWidth < 1024) {
        viewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  useEffect(() => {
    document.title = 'D2Cabs — Dashboard';
  }, []);

  useEffect(() => {
    if (!user) {
      setUnread(0);
      return;
    }
    api
      .get('/notifications')
      .then((n) => setUnread(n.unread || 0))
      .catch(() => {});
  }, [user]);

  const firstName = user?.name ? user.name.split(' ')[0] : 'there';
  const initial = (user?.name || 'A').trim().charAt(0).toUpperCase() || 'A';

  return (
    <div className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      <Navbar />

      {!authReady ? (
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
          <div className="hidden lg:block lg:col-span-3 h-96 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border" />
          <div className="lg:col-span-9 space-y-4">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-28 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border" />
              ))}
            </div>
            <div className="h-64 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border" />
          </div>
        </main>
      ) : !user ? (
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="w-full max-w-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-8 text-center flex flex-col items-center gap-5 shadow-sm">
            <div className="w-14 h-14 rounded-full bg-taxi-amber-soft text-on-taxi-amber-soft flex items-center justify-center">
              <Icon name="lock" className="text-[28px]" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Dashboard Locked
              </h1>
              <p className="text-body-md text-light-muted dark:text-dark-muted">
                You need to log in to see your dashboard.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="w-full h-11 inline-flex items-center justify-center gap-2 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg transition-colors"
            >
              <Icon name="login" className="text-[18px]" />
              <span>Login to Continue</span>
            </button>
          </div>
        </main>
      ) : (
        <div className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6 items-start">
          {/* Desktop Sticky Sidebar */}
          <aside
            aria-label="Account navigation"
            className="hidden lg:flex lg:flex-col lg:w-[260px] shrink-0 sticky top-24 rounded-md bg-navy-brand text-on-navy-brand border border-dark-border overflow-hidden shadow-sm no-print"
          >
            <div className="p-5 border-b border-navy-hover flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full bg-taxi-amber text-on-taxi-amber flex items-center justify-center font-headline font-bold text-headline-sm shrink-0">
                {initial}
              </div>
              <div className="min-w-0">
                <p className="font-headline text-label-lg text-on-navy-brand truncate">
                  {user.name || 'D2Cabs Rider'}
                </p>
                <p className="text-body-sm text-navy-muted tabular-nums truncate">
                  {user.phone ? `+91 ${user.phone}` : user.email}
                </p>
              </div>
            </div>

            <nav className="p-3 flex flex-col gap-1">
              {DASH_VIEWS.map((item) => {
                const isActive = view === item.key;
                const badge = item.key === 'notifications' ? unread : 0;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => selectView(item.key)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded text-left text-label-lg transition-colors ${
                      isActive ? 'bg-taxi-amber text-on-taxi-amber' : 'text-on-navy-brand hover:bg-navy-hover'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon name={item.icon} className="text-[20px] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {badge > 0 && (
                      <span
                        className={`inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full text-label-sm tabular-nums shrink-0 ${
                          isActive ? 'bg-navy-brand text-on-navy-brand' : 'bg-taxi-amber text-on-taxi-amber'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-3 mt-2 border-t border-navy-hover">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded text-left text-label-lg text-navy-muted hover:text-on-navy-brand hover:bg-navy-hover transition-colors"
              >
                <Icon name="logout" className="text-[20px]" />
                <span>Log Out</span>
              </button>
            </div>
          </aside>

          {/* Mobile Horizontal Pill Nav */}
          <div className="lg:hidden relative w-full no-print">
            <nav
              aria-label="Dashboard sections"
              role="tablist"
              className="w-full flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 pr-8"
            >
              {DASH_VIEWS.map((item) => {
                const isActive = view === item.key;
                const badge = item.key === 'notifications' ? unread : 0;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectView(item.key)}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full text-label-md whitespace-nowrap shrink-0 border transition-colors ${
                      isActive
                        ? 'bg-taxi-amber border-taxi-amber text-on-taxi-amber'
                        : 'bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    <Icon name={item.icon} className="text-[17px]" />
                    <span>{item.label}</span>
                    {badge > 0 && (
                      <span
                        className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-label-sm tabular-nums ${
                          isActive ? 'bg-navy-brand text-on-navy-brand' : 'bg-taxi-amber text-on-taxi-amber'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full text-label-md whitespace-nowrap shrink-0 border border-error text-error bg-light-surface dark:bg-dark-surface"
              >
                <Icon name="logout" className="text-[17px]" />
                <span>Log Out</span>
              </button>
            </nav>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0 bottom-1 w-10 bg-gradient-to-l from-light-background via-light-background/80 dark:from-dark-background dark:via-dark-background/80 to-transparent"
            />
          </div>

          {/* Main Content */}
          <main className="flex-1 min-w-0 w-full flex flex-col gap-6">
            <DashboardStats
              addressCount={(user.addresses || []).length}
              groups={bookings.groups}
              activeView={view}
              activeTab={urlTab}
              onSelectCard={handleSelectKpiCard}
            />

            <div ref={viewSectionRef} key={view} className="animate-fade-in-up scroll-mt-24">
              {view === 'bookings' && (
                <BookingsView
                  addresses={user.addresses || []}
                  data={bookings}
                  firstName={firstName}
                  urlTab={urlTab}
                  onChangeTab={selectBookingTab}
                  onViewReceipt={setReceiptBooking}
                />
              )}
              {view === 'notifications' && <NotificationsView onUnreadChange={setUnread} />}
              {view === 'addresses' && <AddressesView user={user} setUser={setUser} />}
              {view === 'payments' && <PaymentsView data={bookings} onViewReceipt={setReceiptBooking} />}
              {view === 'reviews' && <ReviewsView data={bookings} />}
              {view === 'settings' && <AccountSettings user={user} onSave={setUser} onLogout={handleLogout} />}
              {view === 'support' && (
                <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-md p-6 space-y-3 shadow-sm">
                  <h2 className="font-headline text-headline-md">Help &amp; Support</h2>
                  <a
                    href="https://wa.me/918889633535"
                    target="_blank"
                    rel="noreferrer"
                    className="p-4 rounded-md border border-light-border dark:border-dark-border hover:border-taxi-amber flex items-center justify-between text-body-md font-semibold transition-colors"
                  >
                    <span>Chat on WhatsApp</span>
                    <Icon name="chevron_right" className="text-[20px] text-taxi-amber" />
                  </a>
                  <Link
                    to="/faq"
                    className="p-4 rounded-md border border-light-border dark:border-dark-border hover:border-taxi-amber flex items-center justify-between text-body-md font-semibold transition-colors"
                  >
                    <span>FAQs</span>
                    <Icon name="chevron_right" className="text-[20px] text-taxi-amber" />
                  </Link>
                  <Link
                    to="/contact"
                    className="p-4 rounded-md border border-light-border dark:border-dark-border hover:border-taxi-amber flex items-center justify-between text-body-md font-semibold transition-colors"
                  >
                    <span>Contact Us</span>
                    <Icon name="chevron_right" className="text-[20px] text-taxi-amber" />
                  </Link>
                </section>
              )}
            </div>
          </main>
        </div>
      )}

      <ReceiptModal booking={receiptBooking} onClose={() => setReceiptBooking(null)} />
      <AuthModal />
    </div>
  );
}
