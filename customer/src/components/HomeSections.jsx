import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CAB_CATALOG, HOME_FLEET_ORDER } from '../data/cabs';
import TestimonialCarousel from './TestimonialCarousel';
import FaqAccordion from './FaqAccordion';
import Footer, { NewsletterSection } from './Footer';

const FLEET_CABS = HOME_FLEET_ORDER.map((key) => CAB_CATALOG.find((c) => c.key === key)).filter(Boolean);
const POPULAR_CITIES = ['Indore', 'Bhopal', 'Ujjain', 'Gwalior', 'Dewas', 'Mumbai'];

export default function HomeSections({ onChooseCab, onChooseService }) {
  const navigate = useNavigate();
  const railRef = useRef(null);
  const [activeDot, setActiveDot] = useState(0);
  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('d2cabsWishlist') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;
    let frame = 0;

    function sync() {
      frame = 0;
      const cards = [...rail.querySelectorAll('.d2-cab')];
      const railCenter = rail.scrollLeft + rail.clientWidth / 2;
      let best = Infinity;
      let active = 0;
      cards.forEach((card, i) => {
        const dist = Math.abs(card.offsetLeft + card.offsetWidth / 2 - railCenter);
        if (dist < best) {
          best = dist;
          active = i;
        }
      });
      setActiveDot(active);
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(sync);
    }

    rail.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    frame = requestAnimationFrame(sync);

    return () => {
      rail.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', sync);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  function toggleWishlist(name) {
    setWishlist((prev) => {
      const next = prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name];
      try {
        localStorage.setItem('d2cabsWishlist', JSON.stringify(next));
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  }

  function scrollToFleetCard(index) {
    const rail = railRef.current;
    if (!rail) return;
    const card = rail.querySelectorAll('.d2-cab')[index];
    if (!card) return;
    rail.scrollTo({ left: Math.max(0, card.offsetLeft - rail.offsetLeft), behavior: 'smooth' });
  }

  return (
    <main id="d2Homepage">
      {/* Fleet Carousel */}
      <section aria-labelledby="cabHeading" className="d2-section">
        <h2 className="d2-heading" id="cabHeading">
          <span>Choose Your Perfect Cab</span>
        </h2>
        <p className="d2-sub">Clean cars, verified drivers and the right space for every journey.</p>

        <div ref={railRef} className="d2-cab-scroll">
          {FLEET_CABS.map((cab) => {
            const saved = wishlist.includes(cab.homeName);
            return (
              <article key={cab.key} className="d2-cab" data-service="outstation">
                <div className="d2-cab-art">
                  <button
                    aria-label={saved ? `Remove ${cab.homeName} from wishlist` : `Add ${cab.homeName} to wishlist`}
                    aria-pressed={saved}
                    className={`d2-wishlist${saved ? ' active' : ''}`}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleWishlist(cab.homeName);
                    }}
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24">
                      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
                    </svg>
                  </button>
                  <img alt={cab.homeName} decoding="async" loading="lazy" src={cab.homeImg} />
                </div>

                <div className="d2-cab-body">
                  <div className="d2-cab-top">
                    <span className="d2-cab-title-stack">
                      <span className="d2-cab-variant">{cab.homeVariant}</span>
                      <span className="d2-cab-name">{cab.homeName}</span>
                    </span>
                    <span className="d2-rating">★ {cab.homeRating}</span>
                  </div>

                  <div className="d2-cab-meta">
                    <span>
                      <svg aria-hidden="true" viewBox="0 0 24 24">
                        <circle cx="12" cy="8" r="3" />
                        <path d="M6.5 19c.5-4 2.4-6 5.5-6s5 2 5.5 6" />
                      </svg>
                      <b>{cab.seats.split(' ')[0]}</b>
                      <small>Seats</small>
                    </span>
                    <span>
                      <svg aria-hidden="true" viewBox="0 0 24 24">
                        <rect height="11" rx="2" width="12" x="6" y="8" />
                        <path d="M9 8V6.5C9 5.1 10.1 4 11.5 4h1C13.9 4 15 5.1 15 6.5V8M9 12h6" />
                      </svg>
                      <b>{cab.bags.split(' ')[0]}</b>
                      <small>Bags</small>
                    </span>
                    <span>
                      <svg aria-hidden="true" viewBox="0 0 24 24">
                        <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M12 3l-2 2m2-2 2 2M12 21l-2-2m2 2 2-2" />
                      </svg>
                      <b>AC</b>
                    </span>
                  </div>

                  <div className="d2-cab-bottom">
                    <span className="d2-cab-price">
                      <small>Starting from</small>
                      <b>₹{cab.startingPerKm}/km</b>
                    </span>
                    <button
                      aria-label={`Book ${cab.homeName}`}
                      className="d2-arrow"
                      type="button"
                      onClick={() => onChooseCab(cab.homeName)}
                    >
                      Choose
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div aria-label="Choose cab card" className="d2-cab-dots">
          {FLEET_CABS.map((cab, i) => (
            <button
              key={cab.key}
              aria-label={`Show cab ${i + 1}`}
              className={`d2-cab-dot${activeDot === i ? ' active' : ''}`}
              type="button"
              onClick={() => scrollToFleetCard(i)}
            />
          ))}
        </div>
      </section>

      {/* Services Grid */}
      <section aria-labelledby="serviceHeading" className="d2-section">
        <h2 className="d2-heading" id="serviceHeading">
          <span>Travel Solutions For Every Journey</span>
        </h2>
        <div className="d2-service-grid">
          <button className="d2-service" data-service="outstation" type="button" onClick={() => onChooseService('outstation')}>
            <span aria-hidden="true" className="d2-service-icon">
              <svg viewBox="0 0 24 24">
                <path d="M5 19.5V7l5-2.5 4 2.5 5-2.5V17l-5 2.5-4-2.5-5 2.5zM10 4.5V17M14 7v12.5" />
                <path d="M7.2 9.5h1.3m7 5h1.3" strokeDasharray="1.3 2" />
              </svg>
            </span>
            <b>Outstation &amp;<br />Round Trips</b>
            <small>Scenic routes. Safe rides.<br />Memorable journeys.</small>
          </button>

          <button className="d2-service" data-service="airport" type="button" onClick={() => onChooseService('airport')}>
            <span aria-hidden="true" className="d2-service-icon">
              <svg viewBox="0 0 24 24">
                <path d="M21 16.2l-7.1-3.4V6.3c0-1.4-.8-3.3-1.9-3.3s-1.9 1.9-1.9 3.3v6.5L3 16.2v2l7.1-1.7v3.1L8 21v1l4-1 4 1v-1l-2.1-1.4v-3.1L21 18.2z" />
              </svg>
            </span>
            <b>Airport<br />Transfers</b>
            <small>On-time pickups.<br />Hassle-free drops.</small>
          </button>

          <button className="d2-service" data-service="local" type="button" onClick={() => onChooseService('local')}>
            <span aria-hidden="true" className="d2-service-icon">
              <svg viewBox="0 0 24 24">
                <path d="M12 21s6-5.2 6-11a6 6 0 10-12 0c0 5.8 6 11 6 11z" />
                <circle cx="12" cy="10" r="2.1" />
              </svg>
            </span>
            <b>Local<br />Rentals</b>
            <small>Hourly or daily.<br />Travel your way.</small>
          </button>

          <button className="d2-service" data-service="corporate" type="button" onClick={() => navigate('/contact')}>
            <span aria-hidden="true" className="d2-service-icon">
              <svg viewBox="0 0 24 24">
                <rect height="12" rx="2" width="18" x="3" y="7" />
                <path d="M8 7V5.5A1.5 1.5 0 019.5 4h5A1.5 1.5 0 0116 5.5V7M3 12h18M10 12v2h4v-2" />
              </svg>
            </span>
            <b>Corporate<br />Travel</b>
            <small>Reliable. Professional.<br />Built for business.</small>
          </button>
        </div>
      </section>

      {/* Help CTA */}
      <section className="d2-section d2-help">
        <div>
          <h3>Need help planning your ride?</h3>
          <p>Share your route with us. We will help you choose the right cab.</p>
          <a href="tel:+919993939666">Call our expert</a>
        </div>
        <div aria-hidden="true" className="d2-car-mark">
          <img alt="" className="d2-support-agent" src="/images/img_047.png" />
        </div>
      </section>

      {/* Proof Grid */}
      <section aria-labelledby="whyHeading" className="d2-section">
        <div className="d2-proof-grid">
          <div className="d2-panel d2-proof">
            <div className="d2-proof-icon">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z" /><circle cx="12" cy="10" r="2" /></svg>
            </div>
            <strong>2000+</strong>
            <span>Rides completed</span>
          </div>
          <div className="d2-panel d2-proof">
            <div className="d2-proof-icon">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" /></svg>
            </div>
            <strong>4.9/5</strong>
            <span>Customer rating</span>
          </div>
          <div className="d2-panel d2-proof">
            <div className="d2-proof-icon">
              <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
            </div>
            <strong>24/7</strong>
            <span>Booking support</span>
          </div>
          <div className="d2-panel d2-proof">
            <div className="d2-proof-icon">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.6 2.8 8.1 7 10 4.2-1.9 7-5.4 7-10V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></svg>
            </div>
            <strong>100%</strong>
            <span>Verified drivers</span>
          </div>
        </div>
      </section>

      {/* Coverage */}
      <section aria-labelledby="coverageHeading" className="d2-section">
        <h2 className="d2-heading" id="coverageHeading">
          <span>Cabs Across India</span>
        </h2>
        <div className="d2-panel d2-coverage-fresh">
          <div className="d2-coverage-fresh-main">
            <div className="d2-coverage-fresh-side">
              <h3>One booking<br />Many destinations</h3>
              <p>Plan your intercity ride with<br />dependable doorstep pickup.</p>
              <div aria-label="Popular cities" className="d2-destination-pills">
                {POPULAR_CITIES.map((city) => (
                  <span key={city}>{city}</span>
                ))}
              </div>
            </div>
            <div className="d2-coverage-fresh-map">
              <img alt="D2cabs coverage across India" src="/images/img_048.png" />
            </div>
          </div>
          <div className="d2-coverage-fresh-bottom">
            <span>From metros to small towns,<br />D2cabs takes you farther.</span>
            <button type="button" onClick={() => onChooseService('outstation')}>
              Explore Cities <b>→</b>
            </button>
          </div>
        </div>
      </section>

      {/* About Preview */}
      <section aria-labelledby="aboutHeading" className="d2-section" id="aboutD2">
        <h2 className="d2-heading" id="aboutHeading">
          <span>About D2cabs</span>
        </h2>
        <article className="d2-panel d2-about-exact">
          <div className="d2-about-exact-visual">
            <img alt="D2cabs Dzire" className="d2-about-exact-cab" src="/images/img_044.jpg" />
          </div>
          <div aria-hidden="true" className="d2-about-left-visual-fixed">
            <img alt="" src="/images/img_049.png" />
          </div>
          <div className="d2-about-exact-copy">
            <h3>Your Journey.<br />Our Responsibility.</h3>
            <p>
              D2cabs is dedicated to making every ride safe, reliable and comfortable. From local trips to outstation, we
              ensure a smooth experience every time.
            </p>
            <div className="d2-about-exact-benefits">
              <div className="d2-about-benefit">
                <span className="d2-about-benefit-icon">
                  <svg fill="none" viewBox="0 0 24 24"><path d="M12 3 18 5v5c0 4-2.5 7.2-6 9-3.5-1.8-6-5-6-9V5l6-2Z" /><path d="m9.4 11.5 1.7 1.8 3.5-3.8" /></svg>
                </span>
                <strong>Verified<br />Drivers</strong>
              </div>
              <div className="d2-about-benefit">
                <span className="d2-about-benefit-icon">
                  <svg fill="none" viewBox="0 0 24 24"><path d="M4 13v-2a8 8 0 0 1 16 0v2" /><path d="M4 13h3v5H5a1 1 0 0 1-1-1v-4ZM20 13h-3v5h2a1 1 0 0 0 1-1v-4Z" /><path d="M17 18c0 2-2 3-5 3" /></svg>
                </span>
                <strong>24/7<br />Support</strong>
              </div>
              <div className="d2-about-benefit">
                <span aria-hidden="true" className="d2-about-benefit-icon">
                  <svg fill="none" viewBox="0 0 24 24"><path d="m12 3 2.3 4.7 5.2.8-3.7 3.6.9 5.1-4.7-2.4-4.7 2.4.9-5.1-3.7-3.6 5.2-.8L12 3Z" /></svg>
                </span>
                <strong>Customer<br />Rating</strong>
              </div>
              <div className="d2-about-benefit">
                <span className="d2-about-benefit-icon">
                  <svg fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></svg>
                </span>
                <strong>On-Time<br />Pickup</strong>
              </div>
            </div>
            <button className="d2-about-exact-cta" type="button" onClick={() => onChooseService(null)}>
              Learn More <span>→</span>
            </button>
          </div>
        </article>
      </section>

      {/* Steps */}
      <section aria-labelledby="stepsHeading" className="d2-section">
        <h2 className="d2-heading" id="stepsHeading">
          <span>How Your Ride Works</span>
        </h2>
        <div className="d2-steps">
          <div className="d2-step">
            <div aria-hidden="true" className="d2-step-num d2-visible-icon">
              <img alt="" className="d2-first-uploaded-icon" src="/images/img_050.png" />
            </div>
            <strong>Enter Trip</strong>
            <span>Add route, date<br />and pickup<br />time</span>
          </div>
          <div className="d2-step">
            <div aria-hidden="true" className="d2-step-num d2-visible-icon">
              <img alt="" className="d2-second-uploaded-icon" src="/images/img_051.png" />
            </div>
            <strong>Choose Cab</strong>
            <span>Compare cars,<br />comfort and<br />fares</span>
          </div>
          <div className="d2-step">
            <div aria-hidden="true" className="d2-step-num d2-visible-icon">
              <img alt="" className="d2-third-uploaded-icon" src="/images/img_052.png" />
            </div>
            <strong>Ride Easy</strong>
            <span>Get driver details<br />and enjoy your<br />ride</span>
          </div>
        </div>
      </section>

      <TestimonialCarousel />
      <FaqAccordion />
      <NewsletterSection />
      <Footer />
    </main>
  );
}
