import { useCallback, useEffect, useRef, useState } from 'react';

const REVIEWS = [
  { initials: 'RK', name: 'Rahul K.', text: 'Excellent service! The driver was on time and the car was extremely clean.' },
  { initials: 'PS', name: 'Priya S.', text: 'Very comfortable ride and super polite driver. Highly recommend!' },
  { initials: 'AJ', name: 'Aman J.', text: 'Smooth booking experience and on-time pickup. Will definitely book again.' },
  { initials: 'NM', name: 'Neha M.', text: 'Clean cab, clear pricing and a safe journey with my family.' },
  { initials: 'VS', name: 'Vikas S.', text: 'Airport pickup was perfectly on time, even for our early flight.' },
  { initials: 'PD', name: 'Pooja D.', text: 'Quick support and a courteous driver made the trip completely stress-free.' },
];

const STATES = ['pos-center', 'pos-right', 'pos-far-right', 'pos-hidden', 'pos-far-left', 'pos-left'];

export default function TestimonialCarousel() {
  const [active, setActive] = useState(0);
  const [transition, setTransition] = useState({ incoming: -1, outgoing: -1 });
  const touchXRef = useRef(0);
  const touchingRef = useRef(false);
  const timerRef = useRef(null);
  const finishRef = useRef(null);

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const mod = useCallback((v) => ((v % REVIEWS.length) + REVIEWS.length) % REVIEWS.length, []);

  const move = useCallback(
    (direction, targetIndex) => {
      setActive((prev) => {
        const next = typeof targetIndex === 'number' ? mod(targetIndex) : mod(prev + direction);
        if (next === prev) return prev;
        setTransition({ incoming: next, outgoing: prev });
        clearTimeout(finishRef.current);
        finishRef.current = setTimeout(() => {
          setTransition({ incoming: -1, outgoing: -1 });
        }, reducedMotion ? 0 : 780);
        return next;
      });
    },
    [mod, reducedMotion]
  );

  useEffect(() => {
    if (reducedMotion) return undefined;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (!touchingRef.current) move(1);
    }, 3000);
    return () => clearTimeout(timerRef.current);
  }, [active, move, reducedMotion]);

  useEffect(() => () => clearTimeout(finishRef.current), []);

  function goTo(idx) {
    const delta = mod(idx - active);
    if (delta === 0) return;
    move(delta <= REVIEWS.length / 2 ? 1 : -1, idx);
  }

  return (
    <section aria-labelledby="reviewHeading" className="d2-section">
      <div className="d2-review-stage">
        <h2 className="d2-review-title" id="reviewHeading">
          Loved By Our Riders
        </h2>
        <div
          className="d2-flow-viewport"
          onTouchStart={(e) => {
            if (!e.touches.length) return;
            touchingRef.current = true;
            touchXRef.current = e.touches[0].clientX;
            clearTimeout(timerRef.current);
          }}
          onTouchEnd={(e) => {
            const delta = e.changedTouches.length ? e.changedTouches[0].clientX - touchXRef.current : 0;
            touchingRef.current = false;
            if (Math.abs(delta) > 38) move(delta < 0 ? 1 : -1);
          }}
          onTouchCancel={() => {
            touchingRef.current = false;
          }}
        >
          {REVIEWS.map((rev, i) => {
            const posClass = STATES[mod(i - active)];
            const extra =
              transition.incoming === i ? ' is-incoming' : transition.outgoing === i ? ' is-outgoing' : '';
            return (
              <article key={rev.name} className={`d2-flow-card ${posClass}${extra}`}>
                <span className="d2-avatar">{rev.initials}</span>
                <div className="d2-review-stars">★★★★★</div>
                <p>{rev.text}</p>
                <b>{rev.name}</b>
              </article>
            );
          })}
        </div>

        <div aria-label="Choose testimonial" className="d2-flow-dots">
          {REVIEWS.map((rev, i) => (
            <span
              key={rev.name}
              aria-current={i === active ? 'true' : 'false'}
              aria-label={`Show testimonial ${i + 1}`}
              className={i === active ? 'active' : ''}
              role="button"
              tabIndex={0}
              onClick={() => goTo(i)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  goTo(i);
                }
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
