import { Link } from 'react-router-dom';
import { formatFareAmount } from '../../utils/bookingDates';

export function PendingApprovalScreen({ bookingId, onResetHome }) {
  return (
    <div className="card results-card" id="pendingApprovalScreen">
      <div className="pending-wrap">
        <div className="pending-icon">
          <svg fill="none" viewBox="0 0 24 24">
            <path d="M4 6h16v12H4z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
            <path d="M5 7l7 6 7-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
          </svg>
        </div>
        <div className="pending-title">Request Sent</div>
        <p className="pending-copy">
          Your booking request has been sent successfully. We’ll send the payment link or booking update to your email.
        </p>
        <div className="pending-email-note">
          <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
            <path d="M4 6h16v12H4z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
            <path d="M5 7l7 6 7-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
          </svg>
          You can safely close this page
        </div>
        {bookingId && (
          <div className="pending-id">
            Booking ID <strong>{bookingId}</strong>
          </div>
        )}
        <div style={{ display: 'flex', gap: '10px', marginTop: '18px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link className="confirm-book-btn" style={{ textDecoration: 'none', padding: '12px 20px', width: 'auto' }} to="/dashboard">
            View My Bookings
          </Link>
          <button
            className="back-btn"
            style={{ height: 'auto', padding: '12px 18px' }}
            type="button"
            onClick={onResetHome}
          >
            Book Another Ride
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmationScreen({ bookingInfo, onBookAnother }) {
  return (
    <div className="card results-card" id="confirmationScreen">
      <div className="confirmation-wrap">
        <div className="confirmation-icon">
          <svg height="72" viewBox="0 0 52 52" width="72">
            <circle cx="26" cy="26" fill="none" r="25" stroke="var(--brand)" strokeWidth="2" />
            <path d="M14 27l8 8 16-16" fill="none" stroke="var(--brand)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />
          </svg>
        </div>

        <div className="confirmation-title" id="confirmationTitle">
          Payment Successful &amp; Booking Confirmed!
        </div>
        <div className="confirmation-subtitle" id="confirmationSubtitle">
          Your payment has been verified and your cab is booked. Driver details will be shared shortly.
        </div>

        <div className="confirmation-summary">
          <div className="confirmation-row"><span>Trip</span><span>{`${bookingInfo.from} → ${bookingInfo.to}`}</span></div>
          <div className="confirmation-row"><span>Trip Type</span><span>{bookingInfo.tripType}</span></div>
          <div className="confirmation-row">
            <span>Distance &amp; Duration</span>
            <span>
              {bookingInfo.distanceKm != null ? `${bookingInfo.distanceKm.toFixed(1)} km · ${bookingInfo.travelTimeText}` : '—'}
            </span>
          </div>
          <div className="confirmation-row"><span>Trip Date &amp; Time</span><span>{`${bookingInfo.dateISO}, ${bookingInfo.timeStr}`}</span></div>
          <div className="confirmation-row"><span>Cab</span><span>{bookingInfo.cabName}</span></div>
          <div className="confirmation-row"><span>Base Fare</span><span>{formatFareAmount(Math.round(bookingInfo.fare || 0))}</span></div>
          <div className="confirmation-row"><span>Driver Allowance</span><span>{formatFareAmount(Math.round(bookingInfo.driverAllowance || 0))}</span></div>
          <div className="confirmation-row"><span>GST</span><span>{formatFareAmount(Math.round(bookingInfo.gst || 0))}</span></div>
          <div className="confirmation-row">
            <span>Discount</span>
            <span>{`${formatFareAmount(Math.round(bookingInfo.discountAmount || 0))} (${Math.round(bookingInfo.discountPercent || 0)}% OFF)`}</span>
          </div>
          <div className="confirmation-row"><span>Offer Price</span><span>{formatFareAmount(Math.round(bookingInfo.offerPrice || 0))}</span></div>
          <div className="confirmation-row"><span>Customer</span><span>{`${bookingInfo.customerName} · ${bookingInfo.customerPhone}`}</span></div>
          <div className="confirmation-row"><span>Booking ID</span><span>{bookingInfo.bookingId || '—'}</span></div>
          <div className="confirmation-row"><span>Payment Status</span><span>{bookingInfo.paymentStatus}</span></div>
          <div className="confirmation-row"><span>Payment ID</span><span>{bookingInfo.paymentId || '—'}</span></div>
          <div className="confirmation-row"><span>Booked On</span><span>{`${bookingInfo.bookingDate}, ${bookingInfo.bookingTime}`}</span></div>
          <div className="confirmation-row confirmation-row-total">
            <span>Final Amount Paid</span>
            <span>{formatFareAmount(Math.round(bookingInfo.finalAmount || 0))}</span>
          </div>
        </div>

        <button className="confirm-book-btn" id="bookAnotherBtn" type="button" onClick={onBookAnother}>
          Book Another Ride
        </button>
      </div>
    </div>
  );
}
