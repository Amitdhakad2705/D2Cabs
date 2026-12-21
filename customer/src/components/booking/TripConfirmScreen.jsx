import {
  BookingStageHeader,
  CircleCabStrip,
  InfoCarousel,
  DetailsTabs,
} from './BookingWidgets';
import { formatFareAmount } from '../../utils/bookingDates';
import Icon from '../Icon';

export default function TripConfirmScreen({
  cabs,
  selectedCab,
  fareQuote,
  perKmRate,
  routeLine,
  timeLine,
  onBack,
  onEditBooking,
  onSwitchCab,
  onContinue,
}) {
  if (!selectedCab) return null;

  const orig = fareQuote ? Math.round(fareQuote.originalAmount) : selectedCab.defaultOrig;
  const price = fareQuote ? Math.round(fareQuote.finalAmount) : selectedCab.defaultPrice;
  const disc = fareQuote ? `${Math.round(fareQuote.discountPercent)}% OFF` : selectedCab.defaultDisc;

  return (
    <div id="confirmScreen" className="flex-1 flex flex-col animate-fade-in-up">
      <BookingStageHeader
        step={2}
        routeLine={routeLine}
        timeLine={timeLine}
        onBack={onBack}
        onEditBooking={onEditBooking}
      />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 pt-6 pb-24 md:py-8 space-y-6">
        <CircleCabStrip cabs={cabs} selectedCabKey={selectedCab.key} onSelect={onSwitchCab} />

        <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="w-full sm:w-44 h-28 rounded-md bg-light-surface-variant dark:bg-dark-surface-variant ring-1 ring-light-border dark:ring-dark-border-strong flex items-center justify-center shrink-0 overflow-hidden">
                <img
                  alt={selectedCab.name}
                  id="confirmImg"
                  src={selectedCab.confirmImg || selectedCab.listImg}
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span id="confirmType" className="px-2.5 py-0.5 rounded-full bg-taxi-amber-soft text-on-taxi-amber-soft text-label-sm">
                    {selectedCab.category}
                  </span>
                  <span id="confirmRating" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-soft text-on-success-soft text-label-sm tabular-nums">
                    ★ <span className="rating-num">{selectedCab.rating}</span>
                  </span>
                </div>
                <h2 id="confirmName" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {selectedCab.name}
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-body-sm text-light-muted dark:text-dark-muted">
                  <span className="inline-flex items-center gap-1"><Icon name="group" className="text-[16px]" /> {selectedCab.seats}</span>
                  <span className="inline-flex items-center gap-1"><Icon name="luggage" className="text-[16px]" /> {selectedCab.bags}</span>
                  <span className="inline-flex items-center gap-1"><Icon name="ac_unit" className="text-[16px]" /> {selectedCab.ac !== false ? 'AC' : 'Non-AC'}</span>
                  <span className="inline-flex items-center gap-1"><Icon name="local_gas_station" className="text-[16px]" /> {selectedCab.fuel}</span>
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right border-t sm:border-t-0 pt-4 sm:pt-0 border-light-border dark:border-dark-border shrink-0">
              <div className="flex sm:justify-end items-center gap-2">
                <span id="confirmOrig" className="text-body-sm line-through text-light-muted dark:text-dark-muted tabular-nums">
                  {formatFareAmount(orig)}
                </span>
                <span id="confirmDisc" className="px-2 py-0.5 rounded-full bg-success-soft text-on-success-soft text-label-sm tabular-nums">
                  {disc}
                </span>
              </div>
              <div id="confirmPrice" className="font-headline font-bold text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-0.5">
                {formatFareAmount(price)}
              </div>
              <div className="text-body-sm text-light-muted dark:text-dark-muted">Estimated Total Fare</div>
            </div>
          </div>

          <div className="hidden md:flex items-center justify-between gap-4 pt-4 border-t border-light-border dark:border-dark-border">
            <button
              type="button"
              onClick={onBack}
              className="px-5 h-11 rounded border border-light-border-strong dark:border-dark-border-strong font-semibold text-label-lg hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
            >
              ← Change Cab
            </button>
            <button
              id="confirmBookBtn"
              type="button"
              onClick={onContinue}
              className="px-7 h-11 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-bold text-label-lg transition-colors"
            >
              Continue →
            </button>
          </div>
        </div>

        <InfoCarousel />
        <DetailsTabs perKmRate={perKmRate} />
      </main>

      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-light-surface dark:bg-dark-surface border-t border-light-border dark:border-dark-border px-4 py-3 flex items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="text-label-sm text-light-muted dark:text-dark-muted">{selectedCab.name}</div>
          <div className="font-headline font-bold text-headline-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {formatFareAmount(price)}
          </div>
        </div>
        <button
          type="button"
          onClick={onContinue}
          className="px-6 min-h-[48px] rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-bold text-label-lg transition-colors shrink-0"
        >
          Continue →
        </button>
      </div>
    </div>
  );
}
