import { useEffect, useRef, useState } from 'react';
import Icon from '../Icon';

const PROGRESS_STEPS = [
  { full: 'Trip Details', short: 'Trip' },
  { full: 'Select Cab', short: 'Cab' },
  { full: 'Your Details', short: 'Details' },
  { full: 'Payment', short: 'Pay' },
];

export function BookingStageHeader({ step, routeLine, timeLine, onBack, onEditBooking }) {
  return (
    <div className="bg-navy-brand text-on-navy-brand border-b border-navy-hover">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                className="w-10 h-10 rounded bg-navy-hover border border-dark-border-strong flex items-center justify-center hover:bg-taxi-amber hover:text-on-taxi-amber transition-colors shrink-0"
              >
                <Icon name="arrow_back" className="text-[19px]" />
              </button>
            )}
            <div className="min-w-0">
              <div className="font-headline font-semibold text-body-lg truncate">{routeLine}</div>
              <div className="text-body-sm text-navy-muted tabular-nums truncate">{timeLine}</div>
            </div>
          </div>
          {onEditBooking && (
            <button
              type="button"
              onClick={onEditBooking}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-navy-hover border border-dark-border-strong text-label-md hover:border-taxi-amber transition-colors self-start sm:self-auto shrink-0"
            >
              <Icon name="edit" className="text-[16px] text-taxi-amber" />
              <span>Edit Booking</span>
            </button>
          )}
        </div>

        <div aria-label={`Booking progress: step ${step} of 4`} className="grid grid-cols-4 gap-1.5 sm:gap-2 pt-1">
          {PROGRESS_STEPS.map((item, idx) => {
            const num = idx + 1;
            const done = num < step;
            const active = num === step;
            return (
              <div key={item.full} className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <span
                  className={`w-6 h-6 rounded-full text-label-sm font-bold flex items-center justify-center shrink-0 tabular-nums ${
                    done
                      ? 'bg-success text-on-success'
                      : active
                        ? 'bg-taxi-amber text-on-taxi-amber'
                        : 'bg-navy-hover text-navy-muted border border-dark-border-strong'
                  }`}
                >
                  {done ? '✓' : num}
                </span>
                <span
                  className={`text-label-sm sm:text-label-md truncate ${
                    active ? 'text-taxi-amber font-semibold' : done ? 'text-on-navy-brand' : 'text-navy-muted'
                  }`}
                >
                  <span className="sm:hidden">{item.short}</span>
                  <span className="hidden sm:inline">{item.full}</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function BookingProgress({ step }) {
  return (
    <div aria-label={`Booking progress: step ${step} of 4`} className="grid grid-cols-4 gap-2 py-2">
      {PROGRESS_LABELS.map((label, idx) => {
        const num = idx + 1;
        const done = num < step;
        const active = num === step;
        return (
          <div key={label} className="flex items-center gap-2 min-w-0">
            <span
              className={`w-6 h-6 rounded-full text-label-sm font-bold flex items-center justify-center shrink-0 tabular-nums ${
                done
                  ? 'bg-success text-on-success'
                  : active
                    ? 'bg-taxi-amber text-on-taxi-amber'
                    : 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-muted dark:text-dark-muted border border-light-border dark:border-dark-border'
              }`}
            >
              {done ? '✓' : num}
            </span>
            <span
              className={`text-label-sm sm:text-label-md truncate ${
                active
                  ? 'text-on-taxi-amber-soft dark:text-taxi-amber font-semibold'
                  : done
                    ? 'text-light-on-surface dark:text-dark-on-surface'
                    : 'text-light-muted dark:text-dark-muted'
              }`}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function ResultsHeader({ routeLine, timeLine, onEditBooking }) {
  return (
    <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
      <div className="min-w-0">
        <div className="font-headline font-semibold text-body-lg truncate">{routeLine}</div>
        <div className="text-body-sm text-light-muted dark:text-dark-muted tabular-nums truncate">{timeLine}</div>
      </div>
      {onEditBooking && (
        <button
          type="button"
          onClick={onEditBooking}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-light-border-strong dark:border-dark-border-strong text-label-md hover:border-taxi-amber transition-colors shrink-0 self-start sm:self-auto"
        >
          <Icon name="edit" className="text-[16px] text-taxi-amber" />
          <span>Edit Booking</span>
        </button>
      )}
    </div>
  );
}

export function CircleCabStrip({ cabs, selectedCabKey, onSelect }) {
  return (
    <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
      {cabs.map((cab) => {
        const active = selectedCabKey === cab.key;
        return (
          <button
            key={cab.key}
            type="button"
            data-cab={cab.key}
            onClick={() => onSelect(cab.key)}
            className={`flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-full border shrink-0 transition-colors ${
              active
                ? 'bg-taxi-amber-soft border-taxi-amber text-on-taxi-amber-soft'
                : 'bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:border-taxi-amber'
            }`}
          >
            <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center overflow-hidden p-0.5 shrink-0 border border-light-border">
              <img alt={cab.shortName} src={cab.circleImg} className="w-full h-full object-contain" />
            </span>
            <span className="text-label-md whitespace-nowrap font-semibold">{cab.shortName}</span>
          </button>
        );
      })}
    </div>
  );
}

const INFO_ITEMS = [
  { icon: 'info', text: 'Cab operator will be assigned on booking completion' },
  { icon: 'verified_user', text: 'Free cancellation till 1 hour before departure' },
  { icon: 'directions_car', text: 'Cab & driver details shared 30 mins before departure' },
];

export function InfoCarousel() {
  const [index, setIndex] = useState(0);
  const touchStartXRef = useRef(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % INFO_ITEMS.length);
    }, 5500);
    return () => clearInterval(id);
  }, []);

  const current = INFO_ITEMS[index];

  return (
    <div
      className="rounded-lg bg-info-soft/50 dark:bg-dark-surface-variant border border-light-border dark:border-dark-border px-4 py-3 flex items-center justify-between gap-3"
      onTouchStart={(e) => {
        if (e.touches.length) touchStartXRef.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (!e.changedTouches.length) return;
        const diff = touchStartXRef.current - e.changedTouches[0].clientX;
        if (Math.abs(diff) > 50) {
          setIndex((i) => (diff > 0 ? (i + 1) % INFO_ITEMS.length : (i - 1 + INFO_ITEMS.length) % INFO_ITEMS.length));
        }
      }}
    >
      <div className="flex items-center gap-2.5 text-body-sm font-medium text-light-on-surface dark:text-dark-on-surface min-w-0">
        <Icon name={current.icon} className="text-[18px] text-info dark:text-taxi-amber shrink-0" />
        <span>{current.text}</span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {INFO_ITEMS.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Highlight ${i + 1}`}
            onClick={() => setIndex(i)}
            className={`h-2 rounded-full transition-all ${
              i === index ? 'w-5 bg-taxi-amber' : 'w-2 bg-light-border-strong dark:bg-dark-border-strong'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

const DETAILS_TABS = [
  { key: 'inclusions', label: 'Inclusions' },
  { key: 'exclusions', label: 'Exclusions' },
  { key: 'facilities', label: 'Facilities' },
  { key: 'tc', label: 'T&C' },
];

export function DetailsTabs({ perKmRate = 14 }) {
  const [activeTab, setActiveTab] = useState('inclusions');
  const rateText = `₹${Number(perKmRate || 14).toFixed(1)}/km`;

  const panels = {
    inclusions: [
      { icon: 'speed', tone: 'text-success', title: 'Included Distance & Route Fare', desc: `${rateText} will apply beyond the included kms` },
      { icon: 'receipt_long', tone: 'text-success', title: 'Toll, tax and other charges', desc: 'Toll, State Tax, Parking charges as per plan' },
      { icon: 'person', tone: 'text-success', title: 'Driver allowance', desc: 'Driver food and accommodation (stay) charges included' },
      { icon: 'local_gas_station', tone: 'text-success', title: 'Fuel charges included', desc: 'Fuel cost for your trip is included in the fare' },
    ],
    exclusions: [
      { icon: 'add_road', tone: 'text-warning', title: 'Extra km charges', desc: `${rateText} applies for distance beyond the included kms` },
      { icon: 'schedule', tone: 'text-warning', title: 'Waiting charges', desc: 'Charges apply beyond 30 mins of free waiting time' },
      { icon: 'nights_stay', tone: 'text-warning', title: 'Night halt charges', desc: 'Applicable for multi-day trips as per city guidelines' },
      { icon: 'flag', tone: 'text-warning', title: 'State permit charges', desc: 'Interstate permit fees, if applicable, are extra at actuals' },
    ],
    facilities: [
      { icon: 'ac_unit', tone: 'text-info', title: 'Air Conditioning', desc: 'Fully air-conditioned cab for a comfortable ride' },
      { icon: 'cleaning_services', tone: 'text-info', title: 'Tissue Box & Hygiene', desc: 'Sanitized cabin with tissues available onboard' },
      { icon: 'charging_station', tone: 'text-info', title: 'Charging Point', desc: 'Keep your devices charged on the go' },
      { icon: 'water_drop', tone: 'text-info', title: 'Water Bottle', desc: 'Complimentary drinking water bottle for your trip' },
    ],
    tc: [
      { icon: 'payments', tone: 'text-light-muted dark:text-dark-muted', title: 'Fare & extra usage', desc: `${rateText} applies beyond the included kms` },
      { icon: 'alt_route', tone: 'text-light-muted dark:text-dark-muted', title: 'Applies to booked route', desc: 'Applies only to your booked route and schedule' },
      { icon: 'event_available', tone: 'text-light-muted dark:text-dark-muted', title: 'Cancellation policy', desc: 'Free cancellation up to 1 hour before departure' },
      { icon: 'badge', tone: 'text-light-muted dark:text-dark-muted', title: 'Driver & cab details', desc: 'Shared closer to pickup time, once assigned' },
    ],
  };

  return (
    <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border overflow-hidden shadow-sm">
      <div className="grid grid-cols-4 border-b border-light-border dark:border-dark-border">
        {DETAILS_TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-1.5 sm:px-5 min-h-[44px] py-2.5 text-[12px] sm:text-label-lg whitespace-nowrap text-center flex items-center justify-center border-b-2 transition-colors ${
                active
                  ? 'border-taxi-amber text-on-taxi-amber-soft dark:text-taxi-amber font-semibold'
                  : 'border-transparent text-light-muted dark:text-dark-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {(panels[activeTab] || []).map((item) => (
          <div key={item.title} className="flex items-start gap-3">
            <span className={`w-9 h-9 rounded-md bg-light-surface-variant dark:bg-dark-surface-variant flex items-center justify-center shrink-0 ${item.tone}`}>
              <Icon name={item.icon} className="text-[19px]" />
            </span>
            <div>
              <h4 className="font-semibold text-body-md text-light-on-surface dark:text-dark-on-surface">
                {item.title}
              </h4>
              <p className="text-body-sm text-light-muted dark:text-dark-muted">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
