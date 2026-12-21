import { useState } from 'react';
import { ADDONS } from '../../data/cabs';
import { formatFareAmount } from '../../utils/bookingDates';
import { BookingStageHeader, InfoCarousel, DetailsTabs } from './BookingWidgets';
import Icon from '../Icon';

export default function PaymentDetailsScreen({
  bookingInfo,
  fareBreakdown,
  perKmRate,
  routeLine,
  timeLine,
  customer,
  setCustomer,
  customerNote = '',
  setCustomerNote,
  addons,
  onToggleAddon,
  advancePercent = 25,
  payPercent,
  onChangePayPercent,
  submitting,
  custError,
  onBack,
  onEditBooking,
  onSubmitBooking,
}) {
  const [breakdownOpen, setBreakdownOpen] = useState(true);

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
    <div id="paymentScreen" className="flex-1 flex flex-col animate-fade-in-up">
      <BookingStageHeader
        step={3}
        routeLine={routeLine}
        timeLine={timeLine}
        onBack={onBack}
        onEditBooking={onEditBooking}
      />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 pt-6 pb-28 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 sm:p-6 space-y-3 shadow-sm">
              <h2 className="font-headline text-headline-sm">Trip Details</h2>
              <div className="space-y-2 text-body-md">
                <div className="flex justify-between gap-4">
                  <span className="text-light-muted dark:text-dark-muted">Trip Type</span>
                  <span className="font-medium text-right">
                    <span id="tripTypeVal">{bookingInfo.serviceType || 'OUTSTATION'}</span> ·{' '}
                    <span id="journeyVal">{bookingInfo.tripType}</span>
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-light-muted dark:text-dark-muted shrink-0">Route</span>
                  <span className="font-medium text-right">
                    <span id="fromVal">{bookingInfo.from}</span> → <span id="toVal">{bookingInfo.to}</span>
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-light-muted dark:text-dark-muted">Date &amp; Time</span>
                  <span className="font-medium tabular-nums text-right">
                    <span id="dateVal">{bookingInfo.dateISO}</span>, <span id="timeVal">{bookingInfo.timeStr}</span>
                  </span>
                </div>
              </div>
            </div>

            <InfoCarousel />

            <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 sm:p-6 space-y-4 shadow-sm">
              <h2 className="font-headline text-headline-sm">Customer Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="custName" className="block text-label-md mb-1">
                    Full Name
                  </label>
                  <input
                    id="custName"
                    placeholder="Enter your full name"
                    type="text"
                    value={customer.name}
                    onChange={(e) => setCustomer((c) => ({ ...c, name: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md focus:outline-none focus:ring-2 focus:ring-taxi-amber"
                  />
                </div>
                <div>
                  <label htmlFor="custPhone" className="block text-label-md mb-1">
                    10-Digit Mobile
                  </label>
                  <input
                    id="custPhone"
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    type="tel"
                    value={customer.phone}
                    onChange={(e) => setCustomer((c) => ({ ...c, phone: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md tabular-nums focus:outline-none focus:ring-2 focus:ring-taxi-amber"
                  />
                </div>
                <div>
                  <label htmlFor="custEmail" className="block text-label-md mb-1">
                    Email Address
                  </label>
                  <input
                    id="custEmail"
                    placeholder="Enter your email"
                    required
                    type="email"
                    value={customer.email}
                    onChange={(e) => setCustomer((c) => ({ ...c, email: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md focus:outline-none focus:ring-2 focus:ring-taxi-amber"
                  />
                </div>
                <div>
                  <span className="block text-label-md mb-1">Gender</span>
                  <div id="genderOptions" className="grid grid-cols-2 gap-2 h-11">
                    {['male', 'female'].map((g) => {
                      const active = customer.gender === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setCustomer((c) => ({ ...c, gender: g }))}
                          className={`rounded border text-label-lg capitalize transition-colors ${
                            active
                              ? 'bg-taxi-amber-soft border-taxi-amber text-on-taxi-amber-soft'
                              : 'border-light-border-strong dark:border-dark-border-strong text-light-muted dark:text-dark-muted'
                          }`}
                        >
                          {g}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="custNote" className="block text-label-md mb-1">
                    Pickup Landmark / Flight No. (Optional)
                  </label>
                  <input
                    id="custNote"
                    maxLength={250}
                    placeholder="e.g. Near C21 Mall Main Gate, or Flight 6E-2041"
                    type="text"
                    value={customerNote}
                    onChange={(e) => setCustomerNote?.(e.target.value)}
                    className="w-full h-11 px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md focus:outline-none focus:ring-2 focus:ring-taxi-amber"
                  />
                </div>
              </div>
              {custError && (
                <div id="custError" className="p-3 rounded bg-error-soft text-on-error-soft text-body-sm font-medium">
                  {custError}
                </div>
              )}
            </div>

            <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 sm:p-6 space-y-4 shadow-sm">
              <h2 className="font-headline text-headline-sm">Additional Requests</h2>
              <div id="addonChips" className="space-y-3">
                {ADDONS.map((addon) => {
                  const checked = addons.includes(addon.key);
                  return (
                    <label
                      key={addon.key}
                      data-addon={addon.key}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-md border cursor-pointer transition-colors ${
                        checked
                          ? 'border-taxi-amber bg-taxi-amber-soft/30 dark:bg-dark-surface-variant'
                          : 'border-light-border dark:border-dark-border'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          checked={checked}
                          name="addon"
                          type="checkbox"
                          value={addon.key}
                          onChange={() => onToggleAddon(addon.key)}
                          className="mt-1 rounded text-taxi-amber focus:ring-taxi-amber"
                        />
                        <div>
                          <div className="font-semibold text-body-md">{addon.title}</div>
                          <div className="text-body-sm text-light-muted dark:text-dark-muted">{addon.desc}</div>
                        </div>
                      </div>
                      <span className="font-semibold text-body-md tabular-nums shrink-0">+₹{addon.price}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 sm:p-6 space-y-4 shadow-sm">
              <h2 className="font-headline text-headline-sm">Payment Option</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    pct: advancePercent,
                    title: `Pay ${advancePercent}% Advance`,
                    sub: `Pay ${formatFareAmount(Math.round((totalWithAddons * advancePercent) / 100))} now, rest to driver`,
                  },
                  ...(advancePercent < 100
                    ? [
                        {
                          pct: 100,
                          title: 'Pay 100% Full',
                          sub: `Pay ${formatFareAmount(totalWithAddons)} now, cashless ride`,
                        },
                      ]
                    : []),
                ].map((opt) => (
                  <button
                    key={opt.pct}
                    type="button"
                    onClick={() => onChangePayPercent(opt.pct)}
                    className={`p-4 rounded-md border text-left transition-colors ${
                      payPercent === opt.pct
                        ? 'border-taxi-amber bg-taxi-amber-soft/40 dark:bg-dark-surface-variant'
                        : 'border-light-border dark:border-dark-border hover:border-taxi-amber/60'
                    }`}
                  >
                    <div className="font-semibold text-body-md">{opt.title}</div>
                    <div className="text-body-sm text-light-muted dark:text-dark-muted mt-0.5 tabular-nums">
                      {opt.sub}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <DetailsTabs perKmRate={perKmRate} />
          </div>

          <div className="lg:col-span-5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 sm:p-6 space-y-4 shadow-sm lg:sticky lg:top-24">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm">Fare Summary</h2>
              <button
                type="button"
                id="psbFareToggle"
                onClick={() => setBreakdownOpen((v) => !v)}
                className="text-label-md text-info dark:text-taxi-amber inline-flex items-center gap-1"
              >
                <span>{breakdownOpen ? 'Hide' : 'Breakdown'}</span>
                <Icon name={breakdownOpen ? 'expand_less' : 'expand_more'} className="text-[18px]" />
              </button>
            </div>

            {breakdownOpen && (
              <div id="psbBreakdown" className="space-y-2.5 text-body-md">
                <div className="flex justify-between">
                  <span className="text-light-muted dark:text-dark-muted">Base Fare</span>
                  <span className="tabular-nums font-medium">{formatFareAmount(base)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-muted dark:text-dark-muted">Driver Allowance</span>
                  <span className="tabular-nums font-medium">{formatFareAmount(driver)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-muted dark:text-dark-muted">GST</span>
                  <span className="tabular-nums font-medium">{formatFareAmount(gst)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-light-muted dark:text-dark-muted">Additional Requests</span>
                  <span className="tabular-nums font-medium">{formatFareAmount(addonAmount)}</span>
                </div>
              </div>
            )}

            <div className="border-t border-light-border dark:border-dark-border pt-3 flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-body-lg">Total Price</div>
                <div className="flex items-center gap-2 text-body-sm">
                  <span className="line-through text-light-muted dark:text-dark-muted tabular-nums">
                    {formatFareAmount(originalWithAddons)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-success-soft text-on-success-soft text-label-sm tabular-nums">
                    {offPct}% OFF
                  </span>
                </div>
              </div>
              <div className="font-headline font-bold text-headline-md tabular-nums">
                {formatFareAmount(totalWithAddons)}
              </div>
            </div>

            <div className="p-3 rounded bg-taxi-amber-soft/60 dark:bg-dark-surface-variant flex justify-between items-center">
              <span className="font-semibold text-on-taxi-amber-soft dark:text-taxi-amber">
                Payable Now ({payPercent}%)
              </span>
              <span id="psbPayNowAmt" className="font-headline font-bold text-headline-sm text-on-taxi-amber-soft dark:text-taxi-amber tabular-nums">
                {formatFareAmount(payNowAmt)}
              </span>
            </div>

            <div className="flex items-center gap-2 text-body-sm text-success font-medium">
              <Icon name="verified_user" className="text-[17px] shrink-0" />
              <span>Free cancellation up to 1 hour before pickup</span>
            </div>

            <button
              id="finalPayBtn"
              disabled={submitting}
              type="button"
              onClick={onSubmitBooking}
              className="hidden lg:flex w-full h-12 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-bold text-body-lg items-center justify-center transition-colors disabled:opacity-60"
            >
              {submitting ? 'Sending Request…' : `Request Booking · ${formatFareAmount(payNowAmt)}`}
            </button>
          </div>
        </div>
      </main>

      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-light-surface dark:bg-dark-surface border-t border-light-border dark:border-dark-border px-4 py-3 flex items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="text-label-sm text-light-muted dark:text-dark-muted">Payable Now ({payPercent}%)</div>
          <div className="font-headline font-bold text-headline-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {formatFareAmount(payNowAmt)}
          </div>
        </div>
        <button
          disabled={submitting}
          type="button"
          onClick={onSubmitBooking}
          className="px-5 min-h-[48px] rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-bold text-label-lg transition-colors shrink-0 disabled:opacity-60"
        >
          {submitting ? 'Sending…' : 'Request Booking'}
        </button>
      </div>
    </div>
  );
}
