import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { formatFareAmount, localDateISO } from '../../utils/bookingDates';
import { BookingProgress } from './BookingWidgets';

const METHODS = [
  {
    key: 'upi',
    name: 'UPI',
    desc: 'Google Pay, PhonePe, Paytm and UPI apps',
    icon: (
      <svg fill="none" height="22" viewBox="0 0 24 24" width="22">
        <path d="M7 4l5 8-5 8M13 4l5 8-5 8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      </svg>
    ),
  },
  {
    key: 'card',
    name: 'Debit / Credit Card',
    desc: 'Visa, Mastercard and RuPay cards',
    icon: (
      <svg fill="none" height="22" viewBox="0 0 24 24" width="22">
        <rect height="14" rx="2.5" stroke="currentColor" strokeWidth="1.8" width="19" x="2.5" y="5" />
        <path d="M3 9h18" stroke="currentColor" strokeWidth="1.8" />
        <path d="M6 15h4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    key: 'netbanking',
    name: 'Net Banking',
    desc: 'Pay securely through your bank',
    icon: (
      <svg fill="none" height="22" viewBox="0 0 24 24" width="22">
        <path d="M3 9l9-5 9 5M5 10v7M10 10v7M14 10v7M19 10v7M3 20h18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    key: 'wallet',
    name: 'Wallets',
    desc: 'Use an enabled mobile wallet',
    icon: (
      <svg fill="none" height="22" viewBox="0 0 24 24" width="22">
        <path d="M4 7.5A2.5 2.5 0 016.5 5H19a1 1 0 011 1v12a1 1 0 01-1 1H6.5A2.5 2.5 0 014 16.5v-9z" stroke="currentColor" strokeWidth="1.8" />
        <path d="M15 10h6v5h-6a2.5 2.5 0 010-5z" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="16" cy="12.5" fill="currentColor" r=".8" />
      </svg>
    ),
  },
];

const METHOD_LABELS = { upi: 'UPI', card: 'CARD', netbanking: 'NET BANKING', wallet: 'WALLET' };

export default function CheckoutScreen({ bookingInfo, onBack, onConfirmed }) {
  const [selectedMethod, setSelectedMethod] = useState('');
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [status, setStatus] = useState({ message: '', type: '' });
  const [busy, setBusy] = useState(false);
  const [pendingRazorpayResponse, setPendingRazorpayResponse] = useState(null);
  const [processingState, setProcessingState] = useState('idle'); // 'idle' | 'processing' | 'success'

  useEffect(() => {
    if (processingState === 'idle') return undefined;
    document.documentElement.style.overflowY = 'hidden';
    document.body.style.overflowY = 'hidden';
    return () => {
      document.documentElement.style.overflowY = '';
      document.body.style.overflowY = '';
    };
  }, [processingState]);

  const addonAmount = Math.round(bookingInfo.addonAmount || 0);
  const totalFare = Math.round((bookingInfo.offerPrice || bookingInfo.finalAmount || 0) + addonAmount);
  const originalFare = Math.round((bookingInfo.originalPrice || totalFare - addonAmount) + addonAmount);
  const offPct = originalFare > 0 ? Math.round(((originalFare - totalFare) / originalFare) * 100) : 0;

  async function verifyAndConfirmPayment(razorpayResponse) {
    setPendingRazorpayResponse(razorpayResponse);
    const startedAt = Date.now();
    setProcessingState('processing');
    setStatus({ message: 'Payment received. Verifying it securely…', type: 'success' });

    try {
      const verification = await api.post('/payments/verify-payment', {
        razorpay_payment_id: razorpayResponse.razorpay_payment_id,
        razorpay_order_id: razorpayResponse.razorpay_order_id,
        razorpay_signature: razorpayResponse.razorpay_signature,
      });

      if (verification.verified !== true || verification.captured !== true) {
        throw new Error(verification.message || 'Payment is not verified and captured yet. Booking is not confirmed.');
      }

      const remaining = Math.max(0, 3000 - (Date.now() - startedAt));
      if (remaining) await new Promise((r) => setTimeout(r, remaining));

      const bookedAt = new Date();
      const confirmedData = {
        ...bookingInfo,
        paymentVerified: true,
        paymentStatus: 'Verified & Captured',
        paymentId: razorpayResponse.razorpay_payment_id,
        orderId: razorpayResponse.razorpay_order_id,
        bookingId: verification.bookingId || bookingInfo.bookingId || '',
        bookingDate: localDateISO(bookedAt),
        bookingTime: `${String(bookedAt.getHours()).padStart(2, '0')}:${String(bookedAt.getMinutes()).padStart(2, '0')}`,
        finalAmount:
          Number(verification.amountPaidRupees) > 0 ? Number(verification.amountPaidRupees) : bookingInfo.finalAmount,
      };

      setProcessingState('success');
      setTimeout(() => {
        setProcessingState('idle');
        setBusy(false);
        setPendingRazorpayResponse(null);
        onConfirmed(confirmedData);
      }, 2300);
    } catch (err) {
      setProcessingState('idle');
      setBusy(false);
      const reason = err.message || 'Payment could not be verified.';
      setStatus({
        message: `${reason} Do not pay again; retry verification or contact support.`,
        type: 'error',
      });
    }
  }

  async function handlePayClick() {
    if (busy) return;
    if (pendingRazorpayResponse) {
      setBusy(true);
      await verifyAndConfirmPayment(pendingRazorpayResponse);
      return;
    }

    if (!bookingInfo.customerName || !bookingInfo.customerPhone || !(bookingInfo.finalAmount > 0)) {
      setStatus({ message: 'Booking or payment details are incomplete. Please go back and check them.', type: 'error' });
      return;
    }
    if (!selectedMethod) {
      setStatus({ message: 'Please select a payment method first.', type: 'error' });
      return;
    }
    if (typeof window.Razorpay !== 'function') {
      setStatus({
        message: 'Secure payment service could not load. Check your internet connection and try again.',
        type: 'error',
      });
      return;
    }

    setBusy(true);
    setStatus({ message: 'Opening secure payment checkout…', type: '' });

    try {
      const order = await api.post('/payments/create-order', {
        bookingId: bookingInfo.bookingId,
        payPercent: bookingInfo.paidPercent,
      });

      const orderId = order.orderId || order.id;
      const orderAmount = Number(order.amount);
      const checkoutKey = order.keyId;
      if (!orderId || !(orderAmount > 0) || !checkoutKey || checkoutKey.includes('REPLACE_WITH')) {
        throw new Error('Razorpay setup is incomplete. Add the Key ID and connect the payment server.');
      }

      const gateway = new window.Razorpay({
        key: checkoutKey,
        amount: orderAmount,
        currency: order.currency || 'INR',
        name: 'D2 Cabs',
        description: `${bookingInfo.paidPercent}% cab booking payment`,
        order_id: orderId,
        handler: verifyAndConfirmPayment,
        prefill: {
          name: bookingInfo.customerName,
          contact: bookingInfo.customerPhone,
          email: bookingInfo.customerEmail || '',
        },
        notes: {
          cab: bookingInfo.cabName || '',
          route: `${bookingInfo.from || ''} to ${bookingInfo.to || ''}`,
          preferred_method: selectedMethod || 'upi',
        },
        config: {
          display: {
            blocks: {
              preferred: {
                name: 'Your Selected Payment Method',
                instruments: [{ method: selectedMethod }],
              },
            },
            sequence: ['block.preferred'],
            preferences: { show_default_blocks: true },
          },
        },
        theme: { color: '#123A5C' },
        modal: {
          ondismiss: () => {
            setBusy(false);
            setStatus({ message: 'Payment was cancelled. Your booking is not confirmed.', type: 'error' });
          },
        },
      });

      gateway.on('payment.failed', (response) => {
        setBusy(false);
        const reason = response?.error?.description;
        setStatus({ message: `${reason || 'Payment failed.'} Booking is not confirmed. Please try again.`, type: 'error' });
      });

      setStatus({ message: '', type: '' });
      gateway.open();
    } catch (err) {
      setBusy(false);
      setStatus({ message: err.message || 'Unable to start payment. Booking is not confirmed.', type: 'error' });
    }
  }

  const payAmountText = formatFareAmount(Math.round(bookingInfo.finalAmount || 0));
  const buttonLabel = pendingRazorpayResponse
    ? 'RETRY PAYMENT VERIFICATION'
    : selectedMethod
      ? `PAY ${payAmountText} VIA ${METHOD_LABELS[selectedMethod] || 'RAZORPAY'}`
      : 'SELECT PAYMENT METHOD';

  return (
    <>
      <div className="card results-card" id="checkoutScreen">
        <div className="back-row">
          <button className="back-btn" id="checkoutBackBtn" type="button" onClick={onBack}>
            Back
          </button>
        </div>

        <div className="checkout-content">
          <div className="checkout-hero">
            <div className="checkout-shield">
              <svg fill="none" height="30" viewBox="0 0 24 24" width="30">
                <path d="M12 3l7 3v5c0 4.6-2.9 8.2-7 10-4.1-1.8-7-5.4-7-10V6l7-3z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
                <path d="M9 12l2 2 4-4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
              </svg>
            </div>
            <h2 className="checkout-title">Complete Your Booking</h2>
            <p className="checkout-subtitle">
              Your booking will be confirmed only after the payment is successfully received and verified.
            </p>
          </div>

          <BookingProgress step={4} />

          <div className="checkout-section-title">Trip Details</div>
          <div className="trip-details-box checkout-trip-details-box">
            <div className="trip-detail-row"><span className="trip-detail-label">Trip Type</span><span className="trip-detail-value">{bookingInfo.tripType || '—'}</span></div>
            <div className="trip-detail-row"><span className="trip-detail-label">Pickup &amp; Drop</span><span className="trip-detail-value">{`${bookingInfo.from || 'Pickup'} → ${bookingInfo.to || 'Drop'}`}</span></div>
            <div className="trip-detail-row"><span className="trip-detail-label">Date &amp; Time</span><span className="trip-detail-value">{`${bookingInfo.dateISO || '—'}, ${bookingInfo.timeStr || '—'}`}</span></div>
            <div className="trip-detail-row"><span className="trip-detail-label">Car Type</span><span className="trip-detail-value">{`${bookingInfo.cabType || 'Cab'} · ${bookingInfo.cabName || 'Selected cab'}`}</span></div>
          </div>

          <div className="checkout-fare-summary">
            <div
              aria-expanded={breakdownOpen}
              className="psb-fare-row"
              id="checkoutFareToggle"
              role="button"
              tabIndex={0}
              onClick={() => setBreakdownOpen((v) => !v)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setBreakdownOpen((v) => !v);
                }
              }}
            >
              <div className="psb-fare-left"><span className="psb-fare-label">Total Price</span><span className="psb-info-icon">i</span></div>
              <div className="psb-fare-price-block">
                <span className="psb-fare-original">{formatFareAmount(originalFare)}</span>
                <span className="psb-fare-amount">{formatFareAmount(totalFare)}</span>
                <span className="psb-fare-off">{offPct}% OFF</span>
              </div>
            </div>

            <div className={`psb-breakdown${breakdownOpen ? ' open' : ''}`} id="checkoutFareBreakdown">
              <div className="psb-breakdown-row"><span>Base Fare</span><span>{formatFareAmount(Math.round(bookingInfo.fare || totalFare * 0.7058))}</span></div>
              <div className="psb-breakdown-row"><span>Driver Allowance</span><span>{formatFareAmount(Math.round(bookingInfo.driverAllowance || totalFare * 0.2466))}</span></div>
              <div className="psb-breakdown-row"><span>GST</span><span>{formatFareAmount(Math.round(bookingInfo.gst || totalFare * 0.0476))}</span></div>
              <div className="psb-breakdown-row"><span>Additional Requests</span><span>{formatFareAmount(addonAmount)}</span></div>
              <div className="psb-breakdown-row psb-breakdown-total"><span>Total Price</span><span>{formatFareAmount(totalFare)}</span></div>
            </div>
          </div>

          <div className="checkout-methods-box">
            <div className="checkout-methods-heading">Choose Payment Method</div>
            <div className="checkout-methods-subtitle">Select one method. The secure Razorpay window will open next.</div>
            <div className="checkout-method-grid">
              {METHODS.map((m) => {
                const isSelected = selectedMethod === m.key;
                return (
                  <label
                    key={m.key}
                    className={`checkout-method${isSelected ? ' selected' : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setSelectedMethod(isSelected ? '' : m.key);
                      setStatus({ message: '', type: '' });
                    }}
                  >
                    <span className="checkout-method-icon">{m.icon}</span>
                    <span className="checkout-method-copy">
                      <span className="checkout-method-name">{m.name}</span>
                      <span className="checkout-method-desc">{m.desc}</span>
                    </span>
                    <input checked={isSelected} name="checkoutMethod" readOnly type="radio" value={m.key} />
                  </label>
                );
              })}
            </div>
          </div>

          <div className="checkout-security-note">
            <svg fill="none" height="18" viewBox="0 0 24 24" width="18">
              <rect height="10" rx="2" stroke="currentColor" strokeWidth="2" width="14" x="5" y="10" />
              <path d="M8 10V7a4 4 0 018 0v3" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            </svg>
            <span>
              Payment details are entered securely in Razorpay Checkout. Card or UPI details are never stored in this
              booking form.
            </span>
          </div>

          <button
            className="checkout-pay-btn"
            disabled={busy || (!selectedMethod && !pendingRazorpayResponse)}
            id="openGatewayBtn"
            type="button"
            onClick={handlePayClick}
          >
            {buttonLabel}
          </button>

          <div className="premium-reassurance">
            <svg fill="none" height="14" viewBox="0 0 24 24" width="14">
              <path d="M12 3l7 3v5c0 4.6-2.9 8.2-7 10-4.1-1.8-7-5.4-7-10V6l7-3z" stroke="currentColor" strokeWidth="2" />
              <path d="M9 12l2 2 4-4" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            </svg>
            <span>Secure checkout • No payment details stored</span>
          </div>

          <div
            aria-live="polite"
            className={`checkout-status${status.message ? ' show' : ''}${status.type ? ` ${status.type}` : ''}`}
            id="checkoutStatus"
            role="status"
          >
            {status.message}
          </div>
        </div>
      </div>

      {processingState !== 'idle' && (
        <div
          aria-hidden="false"
          aria-live="assertive"
          className="payment-processing-overlay show"
          id="paymentProcessingOverlay"
          role="status"
        >
          <div className={`payment-processing-card${processingState === 'success' ? ' success' : ''}`}>
            <div className="payment-processing-main">
              <div aria-hidden="true" className="payment-speed-car-loader">
                <div className="payment-city-track" />
                <div className="payment-speed-shadow" />
                <div className="payment-moving-road" />
                <div className="payment-racing-car">
                  <img alt="" className="payment-racing-car-image" src="/images/img_054.webp" />
                  <span className="payment-photo-wheel rear" />
                  <span className="payment-photo-wheel front" />
                </div>
              </div>
              <div className="payment-processing-title">Payment Processing</div>
              <div className="payment-processing-text">
                Please wait while we securely confirm your payment. Do not close this page.
              </div>
              <div className="payment-processing-dots"><span /><span /><span /></div>
            </div>
            <div className="payment-success-stage">
              <div className="payment-confetti"><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
              <div className="payment-success-rings" />
              <div className="payment-success-check">
                <svg aria-hidden="true" viewBox="0 0 92 92">
                  <path d="M27 47l13 13 26-29" />
                </svg>
              </div>
              <div className="payment-success-title">Payment Successful!</div>
              <div className="payment-success-amount" id="paymentSuccessAmount">
                {`${formatFareAmount(Math.round(bookingInfo.finalAmount || 0))} Paid`}
              </div>
              <div className="payment-success-copy">Your booking is now confirmed</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
