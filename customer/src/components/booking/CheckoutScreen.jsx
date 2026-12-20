import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { formatFareAmount, localDateISO } from '../../utils/bookingDates';
import { BookingStageHeader } from './BookingWidgets';
import Icon from '../Icon';

const METHODS = [
  { key: 'upi', name: 'UPI', desc: 'Google Pay, PhonePe, Paytm and UPI apps', icon: 'qr_code_2' },
  { key: 'card', name: 'Debit / Credit Card', desc: 'Visa, Mastercard and RuPay cards', icon: 'credit_card' },
  { key: 'netbanking', name: 'Net Banking', desc: 'Pay securely through your bank', icon: 'account_balance' },
  { key: 'wallet', name: 'Wallets', desc: 'Use an enabled mobile wallet', icon: 'account_balance_wallet' },
];

const METHOD_LABELS = { upi: 'UPI', card: 'CARD', netbanking: 'NET BANKING', wallet: 'WALLET' };

export default function CheckoutScreen({ bookingInfo, onBack, onConfirmed }) {
  const [selectedMethod, setSelectedMethod] = useState('');
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [status, setStatus] = useState({ message: '', type: '' });
  const [busy, setBusy] = useState(false);
  const [pendingRazorpayResponse, setPendingRazorpayResponse] = useState(null);
  const [processingState, setProcessingState] = useState('idle'); // 'idle' | 'processing' | 'success'
  const [demoPayment, setDemoPayment] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/config')
      .then((cfg) => {
        if (active && cfg?.demoPayment) setDemoPayment(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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

  async function verifyAndConfirmPayment(gatewayResponse) {
    setPendingRazorpayResponse(gatewayResponse);
    const startedAt = Date.now();
    setProcessingState('processing');
    setStatus({
      message: gatewayResponse.demoMode
        ? 'Processing local demo payment…'
        : 'Payment received. Verifying it securely…',
      type: 'success',
    });

    try {
      const verification = gatewayResponse.demoMode
        ? await api.post('/payments/demo-complete', {
            orderId: gatewayResponse.orderId,
            method: gatewayResponse.method,
          })
        : await api.post('/payments/verify-payment', {
            razorpay_payment_id: gatewayResponse.razorpay_payment_id,
            razorpay_order_id: gatewayResponse.razorpay_order_id,
            razorpay_signature: gatewayResponse.razorpay_signature,
          });

      if (verification.verified !== true || verification.captured !== true) {
        throw new Error(verification.message || 'Payment is not verified and captured yet. Booking is not confirmed.');
      }

      const waitTargetMs = gatewayResponse.demoMode ? 1200 : 3000;
      const remaining = Math.max(0, waitTargetMs - (Date.now() - startedAt));
      if (remaining) await new Promise((r) => setTimeout(r, remaining));

      const bookedAt = new Date();
      const confirmedData = {
        ...bookingInfo,
        paymentVerified: true,
        paymentStatus: gatewayResponse.demoMode ? 'Demo Test Paid' : 'Verified & Captured',
        paymentId: verification.paymentId || gatewayResponse.razorpay_payment_id,
        orderId: gatewayResponse.orderId || gatewayResponse.razorpay_order_id,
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
      }, 1800);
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

    setBusy(true);
    setStatus({ message: 'Starting payment checkout…', type: '' });

    try {
      const order = await api.post('/payments/create-order', {
        bookingId: bookingInfo.bookingId,
        payPercent: bookingInfo.paidPercent,
      });

      const orderId = order.orderId || order.id;
      const orderAmount = Number(order.amount);

      if (order.demoMode) {
        setDemoPayment(true);
        await verifyAndConfirmPayment({
          demoMode: true,
          orderId,
          method: selectedMethod,
        });
        return;
      }

      if (typeof window.Razorpay !== 'function') {
        throw new Error('Secure payment service could not load. Check your internet connection and try again.');
      }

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
        theme: { color: '#0F172A' },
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
      ? `${demoPayment ? 'DEMO PAY' : 'PAY'} ${payAmountText} VIA ${METHOD_LABELS[selectedMethod] || 'RAZORPAY'}`
      : 'SELECT PAYMENT METHOD';

  const routeLine = `${bookingInfo.from || 'Pickup'} → ${bookingInfo.to || 'Drop'}`;
  const timeLine = `${bookingInfo.tripType || 'ONE WAY'} · ${bookingInfo.dateISO || '—'}, ${bookingInfo.timeStr || '—'}`;

  return (
    <div id="checkoutScreen" className="flex-1 flex flex-col">
      <BookingStageHeader step={4} routeLine={routeLine} timeLine={timeLine} onBack={onBack} />

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
        <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex items-start justify-between gap-4 border-b border-light-border dark:border-dark-border pb-4">
            <div className="space-y-1">
              <div className="text-label-sm uppercase tracking-wider text-info dark:text-taxi-amber font-bold">
                {demoPayment ? 'LOCAL DEMO TEST CHECKOUT (NO REAL MONEY)' : 'RAZORPAY SECURE CHECKOUT'}
              </div>
              <h2 className="font-headline text-headline-md">Complete Your Payment</h2>
              <p className="text-body-sm text-light-muted dark:text-dark-muted">
                Your booking is confirmed once payment is verified and captured.
              </p>
            </div>
            {bookingInfo.bookingId && (
              <span className="font-mono text-mono-sm px-2.5 py-1 rounded bg-light-surface-variant dark:bg-dark-surface-variant shrink-0">
                {bookingInfo.bookingId}
              </span>
            )}
          </div>

          <div className="p-4 rounded-md bg-light-surface-variant dark:bg-dark-surface-variant space-y-2 text-body-sm">
            <div className="flex justify-between gap-2">
              <span className="text-light-muted dark:text-dark-muted">Route</span>
              <span className="font-medium text-right">{routeLine}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-light-muted dark:text-dark-muted">Cab</span>
              <span className="font-medium text-right">
                {bookingInfo.cabType || 'Cab'} · {bookingInfo.cabName || 'Selected cab'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-light-muted dark:text-dark-muted">Schedule</span>
              <span className="font-medium tabular-nums text-right">
                {bookingInfo.dateISO || '—'}, {bookingInfo.timeStr || '—'}
              </span>
            </div>
          </div>

          <div className="rounded-md border border-light-border dark:border-dark-border p-4 space-y-3">
            <button
              type="button"
              id="checkoutFareToggle"
              aria-expanded={breakdownOpen}
              onClick={() => setBreakdownOpen((v) => !v)}
              className="w-full flex items-center justify-between gap-2 text-left"
            >
              <div>
                <div className="text-label-md text-light-muted dark:text-dark-muted flex items-center gap-1">
                  <span>Total Trip Price</span>
                  <Icon name={breakdownOpen ? 'expand_less' : 'expand_more'} className="text-[16px]" />
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-body-sm line-through text-light-muted dark:text-dark-muted tabular-nums">
                    {formatFareAmount(originalFare)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-success-soft text-on-success-soft text-label-sm tabular-nums">
                    {offPct}% OFF
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="font-headline font-bold text-headline-md tabular-nums">
                  {formatFareAmount(totalFare)}
                </div>
                <div className="text-label-sm text-on-taxi-amber-soft dark:text-taxi-amber tabular-nums">
                  Payable now: {payAmountText}
                </div>
              </div>
            </button>

            {breakdownOpen && (
              <div id="checkoutFareBreakdown" className="pt-3 border-t border-light-border dark:border-dark-border space-y-1.5 text-body-sm">
                <div className="flex justify-between">
                  <span className="text-light-muted dark:text-dark-muted">Base Fare</span>
                  <span className="tabular-nums">{formatFareAmount(Math.round(bookingInfo.fare || totalFare * 0.7058))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-muted dark:text-dark-muted">Driver Allowance</span>
                  <span className="tabular-nums">{formatFareAmount(Math.round(bookingInfo.driverAllowance || totalFare * 0.2466))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-muted dark:text-dark-muted">GST</span>
                  <span className="tabular-nums">{formatFareAmount(Math.round(bookingInfo.gst || totalFare * 0.0476))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-muted dark:text-dark-muted">Additional Requests</span>
                  <span className="tabular-nums">{formatFareAmount(addonAmount)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <h3 className="font-headline text-headline-sm">Choose Payment Method</h3>
              <p className="text-body-sm text-light-muted dark:text-dark-muted">
                Select one method. The secure Razorpay window will open next.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {METHODS.map((m) => {
                const isSelected = selectedMethod === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      setSelectedMethod(isSelected ? '' : m.key);
                      setStatus({ message: '', type: '' });
                    }}
                    className={`p-3.5 rounded-md border text-left flex items-start gap-3 transition-colors ${
                      isSelected
                        ? 'border-taxi-amber bg-taxi-amber-soft/40 dark:bg-dark-surface-variant'
                        : 'border-light-border dark:border-dark-border hover:border-taxi-amber/60'
                    }`}
                  >
                    <span className="w-9 h-9 rounded bg-light-surface-variant dark:bg-dark-surface-variant flex items-center justify-center text-taxi-amber shrink-0">
                      <Icon name={m.icon} className="text-[20px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-body-md">{m.name}</span>
                      <span className="block text-body-sm text-light-muted dark:text-dark-muted">{m.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3 rounded bg-light-surface-variant dark:bg-dark-surface-variant flex items-center gap-2.5 text-body-sm text-light-muted dark:text-dark-muted">
            <Icon name="lock" className="text-[18px] text-success shrink-0" />
            <span>
              Payment details are entered securely in Razorpay Checkout. Card or UPI details are never stored here.
            </span>
          </div>

          <button
            id="openGatewayBtn"
            disabled={busy || (!selectedMethod && !pendingRazorpayResponse)}
            type="button"
            onClick={handlePayClick}
            className="w-full h-12 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-bold text-body-lg transition-colors disabled:opacity-50"
          >
            {buttonLabel}
          </button>

          {status.message && (
            <div
              id="checkoutStatus"
              role="status"
              aria-live="polite"
              className={`p-3 rounded text-body-sm font-medium ${
                status.type === 'error'
                  ? 'bg-error-soft text-on-error-soft'
                  : status.type === 'success'
                    ? 'bg-success-soft text-on-success-soft'
                    : 'bg-info-soft text-on-info-soft'
              }`}
            >
              {status.message}
            </div>
          )}
        </div>
      </main>

      {processingState !== 'idle' && (
        <div
          id="paymentProcessingOverlay"
          role="status"
          aria-live="assertive"
          className="fixed inset-0 z-50 bg-navy-brand/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-8 text-center space-y-4 shadow-2xl">
            {processingState === 'processing' ? (
              <>
                <div className="w-16 h-16 rounded-full bg-taxi-amber-soft text-on-taxi-amber-soft mx-auto flex items-center justify-center">
                  <Icon name="progress_activity" className="text-[32px] animate-spin" />
                </div>
                <h3 className="font-headline text-headline-md">Payment Processing</h3>
                <p className="text-body-sm text-light-muted dark:text-dark-muted">
                  Please wait while we securely verify your payment. Do not close this page.
                </p>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-full bg-success-soft text-on-success-soft mx-auto flex items-center justify-center">
                  <Icon name="verified" className="text-[34px]" />
                </div>
                <h3 className="font-headline text-headline-md">Payment Successful!</h3>
                <div id="paymentSuccessAmount" className="font-headline font-bold text-headline-lg text-success tabular-nums">
                  {payAmountText} Paid
                </div>
                <p className="text-body-sm text-light-muted dark:text-dark-muted">
                  Your booking is now confirmed
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
