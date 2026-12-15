import { useRef } from 'react';
import { BookingProgress, ResultsHeader, CircleCabStrip } from './BookingWidgets';
import { formatFareAmount } from '../../utils/bookingDates';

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

  function handleCircleSelect(key) {
    onHighlightCab(key);
    const el = listRef.current?.querySelector(`.cab-card[data-cab="${key}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  return (
    <div className="card results-card" id="resultsScreen">
      <div className="back-row">
        <button className="back-btn" id="resultsBackBtn" type="button" onClick={onBack}>
          Back
        </button>
      </div>

      <ResultsHeader routeLine={routeLine} timeLine={timeLine} onEditBooking={onEditBooking} />
      <BookingProgress step={2} />

      <CircleCabStrip cabs={cabs} selectedCabKey={selectedCabKey} onSelect={handleCircleSelect} />

      <div ref={listRef} className="cab-list" id="cabList">
        {cabs.map((cab) => {
          const q = fareByCab[cab.key];
          const orig = q ? Math.round(q.originalAmount) : cab.defaultOrig;
          const finalAmt = q ? Math.round(q.finalAmount) : cab.defaultPrice;
          const disc = q ? `${Math.round(q.discountPercent)}% OFF` : cab.defaultDisc;
          const isSelected = selectedCabKey === cab.key;

          return (
            <div
              key={cab.key}
              className={`cab-card${isSelected ? ' selected' : ''}`}
              data-cab={cab.key}
              onClick={() => onHighlightCab(cab.key)}
            >
              <div className="cab-image" style={{ background: 'linear-gradient(155deg, #fff, #edf5f9)', padding: '6px' }}>
                <img
                  alt={cab.shortName}
                  decoding="async"
                  src={cab.listImg}
                  style={{ width: '100%', height: '100%', objectFit: 'contain', mixBlendMode: 'multiply', borderRadius: '14px' }}
                />
              </div>

              <div className="cab-info">
                <div className="cab-top-row">
                  <span className="cab-type-badge">{cab.category}</span>
                  <span className="cab-rating">
                    <span className="rating-star">★</span> {cab.rating}
                  </span>
                </div>
                <div className="cab-name">{cab.name}</div>
                <div className="cab-specs">
                  {cab.transmission} · AC · {cab.seats}
                </div>
                <div className="cab-price-row">
                  <div className="cab-original-price">{formatFareAmount(orig)}</div>
                  <div className="cab-price">{formatFareAmount(finalAmt)}</div>
                  <span className="cab-discount-tag">{disc}</span>
                  <button
                    aria-pressed={isSelected}
                    className="cab-select-btn"
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCabForConfirm(cab.key);
                    }}
                  >
                    Select
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
