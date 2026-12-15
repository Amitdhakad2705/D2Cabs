import { useState } from 'react';
import { ADDONS } from '../../data/cabs';
import { formatFareAmount } from '../../utils/bookingDates';
import { BookingProgress, ResultsHeader, InfoCarousel, DetailsTabs } from './BookingWidgets';

export default function PaymentDetailsScreen({
  bookingInfo,
  fareBreakdown,
  perKmRate,
  routeLine,
  timeLine,
  customer,
  setCustomer,
  addons,
  onToggleAddon,
  payPercent,
  onChangePayPercent,
  submitting,
  custError,
  onBack,
  onEditBooking,
  onSubmitBooking,
}) {
  const [breakdownOpen, setBreakdownOpen] = useState(false);

  const base = Math.round(fareBreakdown?.fare || 0);
  const driver = Math.round(fareBreakdown?.driverAllowance || 0);
  const gst = Math.round(fareBreakdown?.gst || 0);
  const offerTotal = Math.round(fareBreakdown?.finalAmount || 0);
  const origBaseTotal = Math.round(fareBreakdown?.originalAmount || offerTotal);
  const addonAmount = fareBreakdown?.addonAmount || 0;

  const totalWithAddons = offerTotal + addonAmount;
  const originalWithAddons = origBaseTotal + addonAmount;
  const offPct =
    originalWithAddons > 0 ? Math.round(((originalWithAddons - totalWithAddons) / originalWithAddons) * 100) : 0;
  const payNowAmt = Math.round((totalWithAddons * payPercent) / 100);

  return (
    <>
      <div className="card results-card" id="paymentScreen">
        <div className="back-row">
          <button className="back-btn" id="paymentBackBtn" type="button" onClick={onBack}>
            Back
          </button>
        </div>

        <ResultsHeader routeLine={routeLine} timeLine={timeLine} onEditBooking={onEditBooking} />
        <BookingProgress step={3} />

        <div className="payment-section-title" style={{ marginTop: '2px' }}>
          Trip Details
        </div>
        <div className="trip-details-box">
          <div className="trip-detail-row">
            <span className="trip-detail-label">Trip Type</span>
            <span className="trip-detail-value">
              <span id="tripTypeVal">{bookingInfo.serviceType || 'OUTSTATION'}</span> ·{' '}
              <span id="journeyVal">{bookingInfo.tripType}</span>
            </span>
          </div>
          <div className="trip-detail-row">
            <span className="trip-detail-label">Pickup &amp; Drop</span>
            <span className="trip-detail-value">
              <span id="fromVal">{bookingInfo.from}</span> → <span id="toVal">{bookingInfo.to}</span>
            </span>
          </div>
          <div className="trip-detail-row">
            <span className="trip-detail-label">Date &amp; Time</span>
            <span className="trip-detail-value">
              <span id="dateVal">{bookingInfo.dateISO}</span>, <span id="timeVal">{bookingInfo.timeStr}</span>
            </span>
          </div>
        </div>

        <InfoCarousel />

        <div className="payment-section-title">Customer Details</div>
        <div className="detail-box">
          <div className="icon-field">
            <span className="field-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
                <path d="M4 20c0-3.314 3.582-6 8-6s8 2.686 8 6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </span>
            <div className="icon-field-input">
              <label htmlFor="custName">FULL NAME</label>
              <input
                id="custName"
                placeholder="Enter your full name"
                type="text"
                value={customer.name}
                onChange={(e) => setCustomer((c) => ({ ...c, name: e.target.value }))}
              />
            </div>
          </div>

          <div className="icon-field">
            <span className="field-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <path
                  d="M6.6 10.8c1.4 2.8 3.8 5.2 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C11.9 21 3 12.1 3 3c0-.6.4-1 1-1h3.4c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.4 0 .8-.2 1L6.6 10.8z"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="1.6"
                />
              </svg>
            </span>
            <div className="icon-field-input">
              <label htmlFor="custPhone">MOBILE NUMBER</label>
              <input
                id="custPhone"
                maxLength={10}
                placeholder="10-digit mobile number"
                type="tel"
                value={customer.phone}
                onChange={(e) => setCustomer((c) => ({ ...c, phone: e.target.value }))}
              />
            </div>
          </div>

          <div className="icon-field">
            <span className="field-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <rect height="14" rx="2" stroke="currentColor" strokeWidth="2" width="18" x="3" y="5" />
                <path d="M4 7l8 6 8-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            </span>
            <div className="icon-field-input">
              <label htmlFor="custEmail">EMAIL</label>
              <input
                id="custEmail"
                placeholder="Enter your email"
                required
                type="email"
                value={customer.email}
                onChange={(e) => setCustomer((c) => ({ ...c, email: e.target.value }))}
              />
            </div>
          </div>

          <div className="gender-options" id="genderOptions">
            {['male', 'female'].map((g) => (
              <label key={g} className="gender-option">
                <span className="gender-option-label">{g === 'male' ? 'Male' : 'Female'}</span>
                <input
                  checked={customer.gender === g}
                  name="gender"
                  type="radio"
                  value={g}
                  onChange={() => setCustomer((c) => ({ ...c, gender: g }))}
                />
              </label>
            ))}
          </div>
        </div>

        {custError && <div className="error show" id="custError">{custError}</div>}

        <div className="payment-section-title">Additional Requests</div>
        <div className="detail-box">
          <div className="addon-chips" id="addonChips">
            {ADDONS.map((addon) => (
              <label key={addon.key} className="addon-chip" data-addon={addon.key}>
                <span className="addon-chip-text">
                  <span className="addon-chip-title">
                    {addon.title} <span className="addon-chip-price">+₹{addon.price}</span>
                  </span>
                  <div className="addon-chip-desc">{addon.desc}</div>
                </span>
                <input
                  checked={addons.includes(addon.key)}
                  name="addon"
                  type="checkbox"
                  value={addon.key}
                  onChange={() => onToggleAddon(addon.key)}
                />
              </label>
            ))}
          </div>
        </div>

        <DetailsTabs perKmRate={perKmRate} />
      </div>

      <div className="payment-sticky-bar" id="paymentStickyBar" style={{ display: 'block' }}>
        <div className="psb-fare-row" id="psbFareToggle" onClick={() => setBreakdownOpen((v) => !v)}>
          <div className="psb-fare-left">
            <span className="psb-fare-label">Total Price</span>
            <span className="psb-info-icon">i</span>
          </div>
          <div className="psb-fare-price-block">
            <span className="psb-fare-original">{formatFareAmount(originalWithAddons)}</span>
            <span className="psb-fare-amount">{formatFareAmount(totalWithAddons)}</span>
            <span className="psb-fare-off">{offPct}% OFF</span>
          </div>
        </div>

        <div className={`psb-breakdown${breakdownOpen ? ' open' : ''}`} id="psbBreakdown">
          <div className="psb-breakdown-row"><span>Base Fare</span><span>{formatFareAmount(base)}</span></div>
          <div className="psb-breakdown-row"><span>Driver Allowance</span><span>{formatFareAmount(driver)}</span></div>
          <div className="psb-breakdown-row"><span>GST</span><span>{formatFareAmount(gst)}</span></div>
          <div className="psb-breakdown-row"><span>Additional Requests</span><span>{formatFareAmount(addonAmount)}</span></div>
          <div className="psb-breakdown-row psb-breakdown-total"><span>Total Price</span><span>{formatFareAmount(totalWithAddons)}</span></div>
        </div>

        <div className="psb-pay-options-row">
          {[25, 100].map((pct) => (
            <button
              key={pct}
              className={`psb-pay-option${payPercent === pct ? ' active' : ''}`}
              type="button"
              onClick={() => onChangePayPercent(pct)}
            >
              Pay {pct}%
            </button>
          ))}
        </div>

        <button className="psb-pay-now" disabled={submitting} id="finalPayBtn" type="button" onClick={onSubmitBooking}>
          {submitting ? (
            'SENDING REQUEST…'
          ) : (
            <>
              REQUEST BOOKING<span id="psbPayNowAmt">{formatFareAmount(payNowAmt)}</span>
            </>
          )}
        </button>
      </div>
    </>
  );
}
