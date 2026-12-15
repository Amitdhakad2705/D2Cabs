import { useEffect, useRef, useState } from 'react';

const PROGRESS_LABELS = ['Trip Details', 'Select Cab', 'Your Details', 'Payment'];

export function BookingProgress({ step }) {
  return (
    <div aria-label={`Booking progress: step ${step} of 4`} className="booking-progress" data-step={step}>
      <div className="booking-progress-track">
        <div className="booking-progress-fill" />
        {PROGRESS_LABELS.map((label, i) => {
          const itemStep = i + 1;
          const cls = itemStep < step ? 'done' : itemStep === step ? 'active' : '';
          return (
            <div key={label} className={`booking-progress-item ${cls}`.trim()}>
              <span className="booking-progress-dot">{itemStep < step ? '✓' : itemStep}</span>
              <span>{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ResultsHeader({ routeLine, timeLine, onEditBooking }) {
  return (
    <div className="results-header">
      <div className="route-info">
        <div className="route-line">{routeLine}</div>
        <div className="time-line">{timeLine}</div>
      </div>
      <button className="edit-booking-btn" type="button" onClick={onEditBooking}>
        <svg fill="none" height="14" viewBox="0 0 24 24" width="14">
          <path d="M12 20H21" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" />
          <path
            d="M16.5 3.5C17.33 2.67 18.67 2.67 19.5 3.5C20.33 4.33 20.33 5.67 19.5 6.5L7 19L3 20L4 16L16.5 3.5Z"
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth="2.2"
          />
        </svg>
        Edit Booking
      </button>
    </div>
  );
}

export function CircleCabStrip({ cabs, selectedCabKey, onSelect }) {
  return (
    <div className="circle-row">
      {cabs.map((cab) => (
        <div
          key={cab.key}
          className={`circle-option${selectedCabKey === cab.key ? ' active' : ''}`}
          data-cab={cab.key}
          role="button"
          tabIndex={0}
          onClick={() => onSelect(cab.key)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(cab.key);
            }
          }}
        >
          <div className="circle-avatar">
            <img alt={cab.shortName} src={cab.circleImg} style={{ width: '76%', height: '76%', objectFit: 'contain' }} />
          </div>
          <div className="circle-name">{cab.shortName}</div>
        </div>
      ))}
    </div>
  );
}

const INFO_ITEMS = [
  {
    text: 'Cab operator will be assigned on booking completion',
    icon: (
      <svg fill="none" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
        <path d="M12 16v-4m0-4h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      </svg>
    ),
  },
  {
    text: 'Free cancellation till 1 hour before departure',
    icon: (
      <svg fill="none" viewBox="0 0 24 24">
        <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
        <path d="M4 20c0-3.314 3.582-6 8-6s8 2.686 8 6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      </svg>
    ),
  },
  {
    text: 'Cab & driver details shared 30 mins before departure',
    icon: (
      <svg fill="none" viewBox="0 0 24 24">
        <path d="M4.5 12l1.3-3.8A2 2 0 017.7 6.8h8.6a2 2 0 011.9 1.4L19.5 12" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        <rect height="5.5" rx="2" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" width="18" x="3" y="12" />
        <circle cx="7.5" cy="17.5" fill="currentColor" r="1.3" />
        <circle cx="16.5" cy="17.5" fill="currentColor" r="1.3" />
      </svg>
    ),
  },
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

  return (
    <div className="info-carousel-wrap">
      <div className="confirm-info-box">
        <div
          className="confirm-info-carousel"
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
          {INFO_ITEMS.map((item, i) => (
            <div key={item.text} className={`carousel-item${i === index ? ' active animate' : ''}`}>
              <span className="carousel-icon">{item.icon}</span>
              <span className="carousel-text">{item.text}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="carousel-dots">
        {INFO_ITEMS.map((_, i) => (
          <span
            key={i}
            className={`dot${i === index ? ' active' : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => setIndex(i)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIndex(i);
              }
            }}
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

  return (
    <div className="details-tabs-section">
      <div className="details-tabs">
        {DETAILS_TABS.map((tab) => (
          <button
            key={tab.key}
            className={`details-tab${activeTab === tab.key ? ' active' : ''}`}
            type="button"
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'inclusions' && (
        <div className="details-panel active">
          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <path d="M12 15a3 3 0 100-6 3 3 0 000 6z" stroke="currentColor" strokeWidth="2" />
                <path d="M12 3a9 9 0 00-9 9c0 2.6 1.2 4.9 3 6.5M12 3a9 9 0 019 9c0 2.6-1.2 4.9-3 6.5" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
                <path d="M13.8 10.8L17 8" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>250 Km included</h4>
              <p>{rateText} will apply beyond the included kms</p>
            </div>
          </div>

          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <path d="M6 3h12v17l-2-1.5L14 20l-2-1.5L10 20l-2-1.5L6 20V3z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
                <path d="M9 8h6M9 12h6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Toll, tax and other charges</h4>
              <p>Toll, State Tax, Parking charges are included</p>
            </div>
          </div>

          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
                <path d="M4 20c0-3.314 3.582-6 8-6s8 2.686 8 6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Driver allowance</h4>
              <p>Driver food and accommodation (stay) charges are included</p>
            </div>
          </div>

          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <path d="M5 21V8a2 2 0 012-2h6a2 2 0 012 2v13" stroke="currentColor" strokeWidth="2" />
                <path d="M3 21h12" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
                <path d="M15 9h2l2 2v6a1.5 1.5 0 01-3 0v-2h-2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Fuel charges included</h4>
              <p>Fuel cost for your trip is included in the fare</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'exclusions' && (
        <div className="details-panel active">
          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <path d="M12 15a3 3 0 100-6 3 3 0 000 6z" stroke="currentColor" strokeWidth="2" />
                <path d="M12 3a9 9 0 00-9 9c0 2.6 1.2 4.9 3 6.5M12 3a9 9 0 019 9c0 2.6-1.2 4.9-3 6.5" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Extra km charges</h4>
              <p>{rateText} applies for distance beyond the included kms</p>
            </div>
          </div>

          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                <path d="M12 7v5l3 3" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Waiting charges</h4>
              <p>Charges apply beyond 30 mins of free waiting time</p>
            </div>
          </div>

          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <rect height="13" rx="2" stroke="currentColor" strokeWidth="2" width="16" x="4" y="6" />
                <path d="M8 3v6M16 3v6M4 11h16" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Night halt charges</h4>
              <p>Applicable for multi-day trips as per city guidelines</p>
            </div>
          </div>

          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <path d="M12 2l2.4 4.8L20 8l-4 3.9.9 5.5L12 15l-4.9 2.4.9-5.5L4 8l5.6-1.2z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>State permit charges</h4>
              <p>Interstate permit fees, if applicable, are not included</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'facilities' && (
        <div className="details-panel active">
          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <path d="M12 2v20M4.5 6.5l15 11M19.5 6.5l-15 11" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Air Conditioning</h4>
              <p>Fully air-conditioned cab for a comfortable ride</p>
            </div>
          </div>

          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <rect height="16" rx="2" stroke="currentColor" strokeWidth="2" width="14" x="5" y="4" />
                <path d="M9 4v2a1 1 0 001 1h4a1 1 0 001-1V4" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
                <path d="M9 12h6M9 16h4" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Tissue Box</h4>
              <p>Tissues available onboard for a fresh, clean ride</p>
            </div>
          </div>

          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <rect height="20" rx="2" stroke="currentColor" strokeWidth="2" width="10" x="7" y="2" />
                <path d="M13 6.5l-2.6 3.5H13l-2.6 3.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                <path d="M12 18.5h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Charging Point</h4>
              <p>Keep your devices charged on the go</p>
            </div>
          </div>

          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <path d="M10 2h4v3.2l1.5 2.3V20a2 2 0 01-2 2h-3a2 2 0 01-2-2V7.5L10 5.2V2z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
                <path d="M9 13h6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Water Bottle</h4>
              <p>Complimentary drinking water bottle for your trip</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'tc' && (
        <div className="details-panel active">
          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <path d="M12 15a3 3 0 100-6 3 3 0 000 6z" stroke="currentColor" strokeWidth="2" />
                <path d="M12 3a9 9 0 00-9 9c0 2.6 1.2 4.9 3 6.5M12 3a9 9 0 019 9c0 2.6-1.2 4.9-3 6.5" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Fare &amp; extra usage</h4>
              <p>{rateText} applies beyond the included kms</p>
            </div>
          </div>

          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <path d="M6 3h12v17l-2-1.5L14 20l-2-1.5L10 20l-2-1.5L6 20V3z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
                <path d="M9 8h6M9 12h6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Applies to booked route</h4>
              <p>Applies only to your booked route</p>
            </div>
          </div>

          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                <path d="M12 7v5l3 3" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Cancellation policy</h4>
              <p>Free cancellation up to 1 hour before departure</p>
            </div>
          </div>

          <div className="details-item">
            <div className="details-icon">
              <svg fill="none" viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
                <path d="M4 20c0-3.314 3.582-6 8-6s8 2.686 8 6" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
              </svg>
            </div>
            <div className="details-text">
              <h4>Driver &amp; cab details</h4>
              <p>Shared closer to pickup time, once assigned</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
