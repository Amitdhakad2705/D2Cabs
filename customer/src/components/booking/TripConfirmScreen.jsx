import { BookingProgress, ResultsHeader, CircleCabStrip, InfoCarousel, DetailsTabs } from './BookingWidgets';
import { formatFareAmount } from '../../utils/bookingDates';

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
    <div className="card results-card" id="confirmScreen">
      <div className="back-row">
        <button className="back-btn" id="confirmBackBtn" type="button" onClick={onBack}>
          Back
        </button>
      </div>

      <ResultsHeader routeLine={routeLine} timeLine={timeLine} onEditBooking={onEditBooking} />
      <BookingProgress step={2} />
      <CircleCabStrip cabs={cabs} selectedCabKey={selectedCab.key} onSelect={onSwitchCab} />

      <div className="confirm-car-card">
        <div className="confirm-car-img-wrap">
          <img alt={selectedCab.name} id="confirmImg" src={selectedCab.confirmImg || selectedCab.listImg} />
          <span className="confirm-rating-badge" id="confirmRating">
            <span className="rating-star">★</span> <span className="rating-num">{selectedCab.rating}</span>
          </span>
        </div>

        <div className="confirm-car-body">
          <div className="confirm-top-row">
            <div className="confirm-left-col">
              <span className="cab-type-badge" id="confirmType">
                {selectedCab.category}
              </span>
              <div className="confirm-car-name" id="confirmName">
                {selectedCab.name}
              </div>
            </div>
            <div className="confirm-price-block">
              <div className="cab-original-price" id="confirmOrig">
                {formatFareAmount(orig)}
              </div>
              <div className="cab-price" id="confirmPrice">
                {formatFareAmount(price)}
              </div>
              <span className="cab-discount-tag" id="confirmDisc">
                {disc}
              </span>
            </div>
          </div>

          <div className="confirm-spec-grid" id="confirmSpecGrid">
            <div className="cab-spec-item">
              <span className="spec-icon-circle">
                <svg fill="none" height="16" viewBox="0 0 24 24" width="16">
                  <path d="M12 12a4 4 0 100-8 4 4 0 000 8z" stroke="currentColor" strokeWidth="2" />
                  <path d="M4 20c0-3.5 3.5-6 8-6s8 2.5 8 6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
                </svg>
              </span>
              {selectedCab.seats}
            </div>
            <div className="cab-spec-item spec-shift-right">
              <span className="spec-icon-circle">
                <svg fill="none" height="16" viewBox="0 0 24 24" width="16">
                  <rect height="13" rx="2" stroke="currentColor" strokeWidth="2" width="12" x="6" y="8" />
                  <path d="M9 8V6a3 3 0 016 0v2" stroke="currentColor" strokeWidth="2" />
                </svg>
              </span>
              {selectedCab.bags}
            </div>
            <div className="cab-spec-item">
              <span className="spec-icon-circle">
                <svg fill="none" height="16" viewBox="0 0 24 24" width="16">
                  <path d="M12 2v20M4.5 6.5l15 11M19.5 6.5l-15 11" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
                </svg>
              </span>
              AC
            </div>
            <div className="cab-spec-item spec-shift-right">
              <span className="spec-icon-circle">
                <svg fill="none" height="16" viewBox="0 0 24 24" width="16">
                  <path d="M5 21V8a2 2 0 012-2h6a2 2 0 012 2v13" stroke="currentColor" strokeWidth="2" />
                  <path d="M3 21h12" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
                  <path d="M15 9h2l2 2v6a1.5 1.5 0 01-3 0v-2h-2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </svg>
              </span>
              {selectedCab.fuel}
            </div>
          </div>

          <button className="confirm-book-btn" id="confirmBookBtn" type="button" onClick={onContinue}>
            Continue
          </button>
        </div>
      </div>

      <InfoCarousel />
      <DetailsTabs perKmRate={perKmRate} />
    </div>
  );
}
