import { useMemo, useRef, useState } from 'react';
import { BookingStageHeader, CircleCabStrip } from './BookingWidgets';
import { formatFareAmount } from '../../utils/bookingDates';
import Icon from '../Icon';

const RESULT_FILTERS = [
  { key: 'all', label: 'All Cabs' },
  { key: 'Hatchback', label: 'Hatchback' },
  { key: 'Sedan', label: 'Sedan' },
  { key: 'suv_mpv', label: 'SUV & MPV' },
];

export default function CabResultsScreen({
  cabs,
  fareByCab,
  selectedCabKey,
  routeLine,
  timeLine,
  onBack,
  onEditBooking,
  onHighlightCab,
  onSelectCabForConfirm,
}) {
  const listRef = useRef(null);
  const [catFilter, setCatFilter] = useState('all');
  const [sortBy, setSortBy] = useState('price_asc'); // price_asc | rating_desc

  function handleCircleSelect(key) {
    setCatFilter('all');
    onHighlightCab(key);
    requestAnimationFrame(() => {
      const el = listRef.current?.querySelector(`.cab-card[data-cab="${key}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  const lowestCabKey = cabs.reduce((bestKey, cab) => {
    const curAmt = fareByCab[cab.key] ? Math.round(fareByCab[cab.key].finalAmount) : cab.defaultPrice;
    if (!bestKey) return cab.key;
    const bestAmt = fareByCab[bestKey] ? Math.round(fareByCab[bestKey].finalAmount) : Infinity;
    return curAmt < bestAmt ? cab.key : bestKey;
  }, null);

  const visibleCabs = useMemo(() => {
    const filtered = cabs.filter((cab) => {
      if (catFilter === 'all') return true;
      if (catFilter === 'suv_mpv') return cab.category === 'SUV' || cab.category === 'MPV';
      return cab.category === catFilter;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'rating_desc') {
        return Number(b.rating || 0) - Number(a.rating || 0);
      }
      const priceA = fareByCab[a.key] ? Math.round(fareByCab[a.key].finalAmount) : a.defaultPrice;
      const priceB = fareByCab[b.key] ? Math.round(fareByCab[b.key].finalAmount) : b.defaultPrice;
      return priceA - priceB;
    });
  }, [cabs, catFilter, sortBy, fareByCab]);

  return (
    <div id="resultsScreen" className="flex-1 flex flex-col animate-fade-in-up">
      <BookingStageHeader
        step={2}
        routeLine={routeLine}
        timeLine={timeLine}
        onBack={onBack}
        onEditBooking={onEditBooking}
      />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        <CircleCabStrip cabs={cabs} selectedCabKey={selectedCabKey} onSelect={handleCircleSelect} />

        {/* Filter & Sort Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
            {RESULT_FILTERS.map((f) => {
              const active = catFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setCatFilter(f.key)}
                  className={`px-3.5 py-1.5 rounded-full text-label-md whitespace-nowrap border transition-colors ${
                    active
                      ? 'bg-navy-brand text-on-navy-brand border-navy-brand dark:bg-taxi-amber dark:text-on-taxi-amber dark:border-taxi-amber'
                      : 'bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border text-light-muted dark:text-dark-muted hover:border-taxi-amber'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-label-md text-light-muted dark:text-dark-muted">Sort:</span>
            <select
              aria-label="Sort cabs"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded border border-light-border-strong dark:border-dark-border-strong bg-light-surface dark:bg-dark-surface px-3 py-1.5 text-label-md text-light-on-surface dark:text-dark-on-surface focus:border-taxi-amber focus:ring-1 focus:ring-taxi-amber"
            >
              <option value="price_asc">Price: Low to High</option>
              <option value="rating_desc">Top Rated</option>
            </select>
          </div>
        </div>

        <div ref={listRef} id="cabList" className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleCabs.map((cab) => {
            const q = fareByCab[cab.key];
            const orig = q ? Math.round(q.originalAmount) : cab.defaultOrig;
            const finalAmt = q ? Math.round(q.finalAmount) : cab.defaultPrice;
            const disc = q ? `${Math.round(q.discountPercent)}% OFF` : cab.defaultDisc;
            const isSelected = selectedCabKey === cab.key;
            const highlightTag =
              cab.key === lowestCabKey
                ? { cls: 'bg-success-soft text-on-success-soft', text: 'Lowest Fare' }
                : cab.key === 'dzire' || cab.key === 'ertiga'
                  ? { cls: 'bg-taxi-amber-soft text-on-taxi-amber-soft', text: 'Most Popular' }
                  : null;

            return (
              <div
                key={cab.key}
                data-cab={cab.key}
                onClick={() => onHighlightCab(cab.key)}
                className={`cab-card smooth-card cursor-pointer rounded-lg bg-light-surface dark:bg-dark-surface border p-4 sm:p-5 flex flex-col sm:flex-row gap-4 justify-between shadow-sm ${
                  isSelected
                    ? 'border-taxi-amber ring-1 ring-taxi-amber'
                    : 'border-light-border dark:border-dark-border hover:border-taxi-amber/60'
                }`}
              >
                <div className="flex gap-4 items-center">
                  <div className="w-28 h-24 sm:w-32 sm:h-28 rounded-md bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-300/90 dark:to-slate-400/85 ring-1 ring-light-border dark:ring-dark-border-strong p-2 shrink-0 flex items-center justify-center overflow-hidden">
                    <img
                      alt={cab.shortName}
                      decoding="async"
                      src={cab.listImg}
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-label-sm">
                        {cab.category}
                      </span>
                      {highlightTag && (
                        <span className={`px-2.5 py-0.5 rounded-full text-label-sm ${highlightTag.cls}`}>
                          {highlightTag.text}
                        </span>
                      )}
                    </div>
                    <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                      {cab.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2.5 text-body-sm text-light-muted dark:text-dark-muted">
                      <span className="text-on-taxi-amber-soft dark:text-taxi-amber font-semibold tabular-nums">
                        ★ {cab.rating}
                      </span>
                      <span>
                        {cab.transmission} · {cab.ac !== false ? 'AC' : 'Non-AC'} · {cab.seats}
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1 text-[12px] text-success font-medium">
                      <Icon name="check_circle" className="text-[14px]" />
                      <span>Fuel &amp; driver included · Free 1h cancel</span>
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-light-border dark:border-dark-border gap-2 shrink-0">
                  <div className="text-left sm:text-right">
                    <div className="flex items-center sm:justify-end gap-2">
                      <span className="text-body-sm line-through text-light-muted dark:text-dark-muted tabular-nums">
                        {formatFareAmount(orig)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-success-soft text-on-success-soft text-label-sm tabular-nums">
                        {disc}
                      </span>
                    </div>
                    <div className="font-headline font-bold text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
                      {formatFareAmount(finalAmt)}
                    </div>
                  </div>
                  <button
                    aria-pressed={isSelected}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCabForConfirm(cab.key);
                    }}
                    className="px-5 min-h-[44px] rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg inline-flex items-center gap-1 transition-all active:scale-[0.98]"
                  >
                    <span>Select</span>
                    <Icon name="arrow_forward" className="text-[17px]" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
