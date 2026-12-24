import { Link } from 'react-router-dom';
import { formatFareAmount } from '../../utils/bookingDates';
import { BookingStageHeader } from './BookingWidgets';
import Icon from '../Icon';

export function PendingApprovalScreen({ bookingId, onResetHome }) {
  return (
    <div id="pendingApprovalScreen" className="flex-1 flex flex-col">
      <BookingStageHeader
        step={4}
        routeLine="Booking Request Submitted"
        timeLine="Awaiting Indore dispatch confirmation"
      />
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 py-10">
        <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 sm:p-8 text-center space-y-5 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-warning-soft text-on-warning-soft mx-auto flex items-center justify-center">
            <Icon name="hourglass_top" className="text-[28px]" />
          </div>
          {bookingId && (
            <div className="inline-block px-3.5 py-1 rounded bg-light-surface-variant dark:bg-dark-surface-variant font-mono text-mono-md font-semibold">
              {bookingId}
            </div>
          )}
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Booking Request Sent — Pending Dispatch Approval
          </h2>
          <p className="text-body-md text-light-muted dark:text-dark-muted max-w-md mx-auto">
            Your booking request has been sent successfully. We&apos;ll send the payment link and confirmation update to your email and dashboard.
          </p>
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-info-soft text-on-info-soft text-label-md">
            <Icon name="mark_email_read" className="text-[17px]" />
            <span>You can safely close this page</span>
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/dashboard"
              className="px-6 min-h-[44px] rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-bold text-label-lg inline-flex items-center gap-2 transition-colors"
            >
              <span>View My Bookings</span>
              <Icon name="arrow_forward" className="text-[18px]" />
            </Link>
            <button
              type="button"
              onClick={onResetHome}
              className="px-5 min-h-[44px] rounded border border-light-border-strong dark:border-dark-border-strong font-semibold text-label-lg hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
            >
              Book Another Ride
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export function ConfirmationScreen({ bookingInfo, onBookAnother }) {
  return (
    <div id="confirmationScreen" className="flex-1 flex flex-col">
      <BookingStageHeader
        step={4}
        routeLine={`${bookingInfo.from} → ${bookingInfo.to}`}
        timeLine={`${bookingInfo.dateISO}, ${bookingInfo.timeStr}`}
      />
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 py-10">
        <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-full bg-success-soft text-on-success-soft mx-auto flex items-center justify-center">
              <Icon name="verified" className="text-[34px]" />
            </div>
            <h2 id="confirmationTitle" className="font-headline text-headline-md">
              Payment Successful &amp; Booking Confirmed!
            </h2>
            <p id="confirmationSubtitle" className="text-body-sm text-light-muted dark:text-dark-muted">
              Your payment has been verified and your cab is booked. Driver details will be shared shortly.
            </p>
          </div>

          <div className="rounded-md bg-light-surface-variant dark:bg-dark-surface-variant p-4 space-y-2.5 text-body-sm">
            {[
              ['Trip', `${bookingInfo.from} → ${bookingInfo.to}`],
              ['Trip Type', bookingInfo.tripType],
              ['Distance & Duration', bookingInfo.distanceKm != null ? `${bookingInfo.distanceKm.toFixed(1)} km · ${bookingInfo.travelTimeText}` : '—'],
              ['Trip Date & Time', `${bookingInfo.dateISO}, ${bookingInfo.timeStr}`],
              ['Cab', bookingInfo.cabName],
              ['Base Fare', formatFareAmount(Math.round(bookingInfo.fare || 0))],
              ['Driver Allowance', formatFareAmount(Math.round(bookingInfo.driverAllowance || 0))],
              ['GST', formatFareAmount(Math.round(bookingInfo.gst || 0))],
              ...(bookingInfo.addonAmount > 0
                ? [['Additional Requests', formatFareAmount(Math.round(bookingInfo.addonAmount))]]
                : []),
              ['Discount', `${formatFareAmount(Math.round(bookingInfo.discountAmount || 0))} (${Math.round(bookingInfo.discountPercent || 0)}% OFF)`],
              ['Customer', `${bookingInfo.customerName} · ${bookingInfo.customerPhone}`],
              ['Booking ID', bookingInfo.bookingId || '—', true],
              ['Payment Status', bookingInfo.paymentStatus],
              ['Payment ID', bookingInfo.paymentId || '—', true],
              ['Booked On', `${bookingInfo.bookingDate}, ${bookingInfo.bookingTime}`],
            ].map(([label, val, mono]) => (
              <div key={label} className="flex justify-between gap-4">
                <span className="text-light-muted dark:text-dark-muted">{label}</span>
                <span className={`font-medium text-right ${mono ? 'font-mono' : 'tabular-nums'}`}>{val}</span>
              </div>
            ))}
            <div className="pt-2.5 border-t border-light-border-strong dark:border-dark-border-strong flex justify-between gap-4 font-bold text-body-md">
              <span>Final Amount Paid</span>
              <span className="tabular-nums text-success">{formatFareAmount(Math.round(bookingInfo.finalAmount || 0))}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/dashboard"
              className="flex-1 min-w-[180px] h-12 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-bold text-body-lg inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>View in Dashboard</span>
              <Icon name="arrow_forward" className="text-[20px]" />
            </Link>
            <button
              id="bookAnotherBtn"
              type="button"
              onClick={onBookAnother}
              className="flex-1 min-w-[160px] h-12 rounded border border-light-border-strong dark:border-dark-border-strong font-semibold text-label-lg hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
            >
              Book Another Ride
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
