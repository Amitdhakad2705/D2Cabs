import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CAB_CATALOG, HOME_FLEET_ORDER, POPULAR_ROUTES } from '../data/cabs';
import TestimonialCarousel from './TestimonialCarousel';
import FaqAccordion from './FaqAccordion';
import Footer, { NewsletterSection } from './Footer';
import Icon from './Icon';

const FLEET_CABS = HOME_FLEET_ORDER.map((key) => CAB_CATALOG.find((c) => c.key === key)).filter(Boolean);
const FLEET_FILTERS = [
  { key: 'all', label: 'All Cabs' },
  { key: 'Hatchback', label: 'Hatchback' },
  { key: 'Sedan', label: 'Sedan' },
  { key: 'suv_mpv', label: 'SUV & MPV' },
];

const POPULAR_CITIES = ['Indore', 'Bhopal', 'Ujjain', 'Gwalior', 'Dewas', 'Mumbai'];

const TRAVEL_SOLUTIONS = [
  {
    key: 'outstation',
    icon: 'route',
    title: 'Outstation & Round Trips',
    desc: 'Indore to Ujjain, Bhopal, Omkareshwar, Maheshwar, and across MP with fixed highway fares.',
  },
  {
    key: 'airport',
    icon: 'flight_takeoff',
    title: 'Airport Transfers',
    desc: 'Punctual 24×7 pickups and drops at Devi Ahilya Bai Holkar Airport (IDR) with zero surge.',
  },
  {
    key: 'local',
    icon: 'location_city',
    title: 'Local Rentals',
    desc: 'Flexible hourly & full-day Indore city packages for meetings, shopping, and errands.',
  },
  {
    key: 'corporate',
    icon: 'business_center',
    title: 'Corporate Travel',
    desc: 'GST-ready monthly invoicing, priority executive sedans, and dedicated account support.',
  },
];

const CORRIDORS = [
  { routeKey: 'indore-ujjain', city: 'Ujjain', dist: '58 km', time: '~1 hr', fare: '₹1,190' },
  { routeKey: 'indore-bhopal', city: 'Bhopal', dist: '192 km', time: '~3.5 hrs', fare: '₹2,690' },
  { routeKey: 'indore-omkareshwar', city: 'Omkareshwar', dist: '78 km', time: '~2 hrs', fare: '₹1,590' },
  { routeKey: 'indore-airport', city: 'IDR Airport', dist: '14 km', time: '~30 mins', fare: '₹390' },
];

const RIDE_STEPS = [
  {
    step: '01',
    img: '/images/img_050.png',
    title: 'Enter Trip',
    desc: 'Add route, date and pickup time for One Way, Round Trip, Local, or Airport rides.',
  },
  {
    step: '02',
    img: '/images/img_051.png',
    title: 'Choose Cab',
    desc: 'Compare clean Hatchback, Sedan, and SUV cars with transparent upfront fares.',
  },
  {
    step: '03',
    img: '/images/img_052.png',
    title: 'Ride Easy',
    desc: 'Get verified driver details, track live progress, and enjoy a comfortable ride.',
  },
];

export default function HomeSections({ onChooseCab, onChooseService, onSelectRoute }) {
  const navigate = useNavigate();
  const [fleetFilter, setFleetFilter] = useState('all');
  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('d2cabsWishlist') || '[]');
    } catch {
      return [];
    }
  });

  const visibleCabs = FLEET_CABS.filter((cab) => {
    if (fleetFilter === 'all') return true;
    if (fleetFilter === 'suv_mpv') return cab.category === 'SUV' || cab.category === 'MPV';
    return cab.category === fleetFilter;
  });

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

  return (
    <main id="d2Homepage">
      {/* 1. Fleet Showcase */}
      <section aria-labelledby="cabHeading" className="py-14 px-4 sm:px-6 max-w-7xl mx-auto w-full space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-label-sm uppercase tracking-wider text-on-taxi-amber-soft dark:text-taxi-amber font-bold">
              SANITIZED &amp; GPS TRACKED
            </span>
            <h2 id="cabHeading" className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
              Choose Your Perfect Cab
            </h2>
            <p className="text-body-md text-light-muted dark:text-dark-muted mt-1">
              Clean cars, verified drivers and the right space for every journey.
            </p>
          </div>

          <div aria-label="Filter fleet by category" role="tablist" className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {FLEET_FILTERS.map((f) => {
              const active = fleetFilter === f.key;
              return (
                <button
                  key={f.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setFleetFilter(f.key)}
                  className={`px-4 py-2 rounded-full text-label-md whitespace-nowrap border transition-colors ${
                    active
                      ? 'bg-navy-brand text-on-navy-brand border-navy-brand dark:bg-taxi-amber dark:text-on-taxi-amber dark:border-taxi-amber'
                      : 'bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border text-light-muted dark:text-dark-muted hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex lg:grid lg:grid-cols-3 gap-5 overflow-x-auto lg:overflow-visible snap-x snap-mandatory no-scrollbar pb-2">
          {visibleCabs.map((cab) => {
            const saved = wishlist.includes(cab.homeName);
            return (
              <article
                key={cab.key}
                className="snap-center min-w-[290px] sm:min-w-[320px] lg:min-w-0 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-sm overflow-hidden flex flex-col justify-between"
              >
                <div className="relative aspect-[16/10] bg-white border-b border-light-border dark:border-dark-border p-4 flex items-center justify-center overflow-hidden">
                  <img
                    alt={cab.homeName}
                    decoding="async"
                    src={cab.homeImg}
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-navy-brand/90 text-on-navy-brand text-label-sm uppercase tracking-wide">
                    {cab.homeVariant} · {cab.fuel}
                  </div>
                  <button
                    type="button"
                    aria-label={saved ? `Remove ${cab.homeName} from wishlist` : `Add ${cab.homeName} to wishlist`}
                    aria-pressed={saved}
                    onClick={() => toggleWishlist(cab.homeName)}
                    className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center bg-light-surface/95 border border-light-border shadow-sm transition-colors ${
                      saved ? 'text-error' : 'text-light-muted hover:text-error'
                    }`}
                  >
                    <Icon name="favorite" className="text-[18px]" />
                  </button>
                </div>

                <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                        {cab.homeName}
                      </h3>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-soft text-on-success-soft text-label-sm tabular-nums shrink-0">
                        ★ {cab.homeRating}
                      </span>
                    </div>

                    {cab.bestFor && (
                      <div>
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-taxi-amber-soft text-on-taxi-amber-soft text-label-sm">
                          {cab.bestFor}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-body-sm text-light-muted dark:text-dark-muted pt-1">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Icon name="group" className="text-[16px]" /> {cab.seats}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Icon name="luggage" className="text-[16px]" /> {cab.bags}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Icon name="ac_unit" className="text-[16px]" /> AC
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-light-border dark:border-dark-border flex items-center justify-between gap-3">
                    <div>
                      <div className="text-body-sm text-light-muted dark:text-dark-muted">Starting from</div>
                      <div className="font-headline font-bold text-headline-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        ₹{cab.startingPerKm}/km
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Book ${cab.homeName}`}
                      onClick={() => onChooseCab(cab)}
                      className="px-4 min-h-[44px] rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg inline-flex items-center gap-1 transition-colors"
                    >
                      <span>Choose</span>
                      <Icon name="arrow_forward" className="text-[17px]" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 2. Travel Solutions */}
      <section aria-labelledby="serviceHeading" className="py-12 px-4 sm:px-6 bg-light-surface dark:bg-dark-surface border-y border-light-border dark:border-dark-border">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-label-sm uppercase tracking-wider text-on-taxi-amber-soft dark:text-taxi-amber font-bold">
                TAILORED FOR MP
              </span>
              <h2 id="serviceHeading" className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
                Travel Solutions For Every Journey
              </h2>
            </div>
            <Link to="/services" className="text-label-lg text-info dark:text-taxi-amber hover:underline inline-flex items-center gap-1">
              <span>View all services</span>
              <Icon name="arrow_forward" className="text-[16px]" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TRAVEL_SOLUTIONS.map((sol) => (
              <button
                key={sol.key}
                type="button"
                onClick={() => {
                  if (sol.key === 'corporate') navigate('/contact');
                  else onChooseService(sol.key);
                }}
                className="text-left p-5 rounded-lg bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border hover:border-taxi-amber space-y-3 transition-colors"
              >
                <div className="w-11 h-11 rounded-md bg-taxi-amber-soft text-on-taxi-amber-soft flex items-center justify-center">
                  <Icon name={sol.icon} className="text-[22px]" />
                </div>
                <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  {sol.title}
                </h3>
                <p className="text-body-sm text-light-muted dark:text-dark-muted">{sol.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Need Help Planning Your Ride CTA Banner (restored from classic UI) */}
      <section className="py-12 px-4 sm:px-6 max-w-7xl mx-auto w-full">
        <div className="rounded-lg bg-navy-brand text-on-navy-brand border border-navy-hover p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-md overflow-hidden relative">
          <div className="space-y-3 max-w-xl relative z-10 text-center md:text-left">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy-hover text-taxi-amber text-label-sm font-semibold">
              <Icon name="support_agent" className="text-[15px]" />
              <span>24×7 RIDE DESK</span>
            </span>
            <h2 className="font-headline text-headline-lg">Need help planning your ride?</h2>
            <p className="text-body-md text-navy-muted">
              Share your route with us. Our Indore dispatch team will help you choose the right cab and transparent package.
            </p>
            <div className="pt-1 flex flex-wrap items-center justify-center md:justify-start gap-3">
              <a
                href="tel:+918889633535"
                className="px-5 min-h-[44px] rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-bold text-label-lg inline-flex items-center gap-2 transition-colors"
              >
                <Icon name="call" className="text-[18px]" />
                <span>Call Our Expert</span>
              </a>
              <a
                href="https://wa.me/918889633535"
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 min-h-[44px] rounded bg-navy-hover hover:bg-dark-surface-variant border border-dark-border-strong text-on-navy-brand font-semibold text-label-lg inline-flex items-center gap-2 transition-colors"
              >
                <Icon name="chat" className="text-[18px] text-taxi-amber" />
                <span>WhatsApp Support</span>
              </a>
            </div>
          </div>

          <div className="w-40 sm:w-48 shrink-0 relative z-10">
            <img
              alt="D2Cabs Ride Expert"
              src="/images/img_047.png"
              className="w-full h-auto object-contain mx-auto"
            />
          </div>
        </div>
      </section>

      {/* 4. Trust Stats Strip */}
      <section aria-labelledby="whyHeading" className="bg-navy-brand text-on-navy-brand py-10 px-4 sm:px-6">
        <h2 id="whyHeading" className="sr-only">
          Why Choose D2Cabs
        </h2>
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
          {[
            { val: '2,000+', label: 'Rides completed' },
            { val: '4.9/5', label: 'Customer rating' },
            { val: '24/7', label: 'Booking support' },
            { val: '100%', label: 'Verified drivers' },
          ].map((stat) => (
            <div key={stat.label} className="space-y-1">
              <div className="font-headline font-bold text-headline-lg text-taxi-amber tabular-nums">{stat.val}</div>
              <div className="text-body-sm text-navy-muted">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Cabs Across India (restored with map) + Popular MP Corridors */}
      <section aria-labelledby="coverageHeading" className="py-14 px-4 sm:px-6 max-w-7xl mx-auto w-full space-y-10">
        <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-label-sm uppercase tracking-wider text-on-taxi-amber-soft dark:text-taxi-amber font-bold">
              CABS ACROSS INDIA
            </span>
            <h2 id="coverageHeading" className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              One booking. Many destinations.
            </h2>
            <p className="text-body-md text-light-muted dark:text-dark-muted">
              Plan your intercity ride with dependable doorstep pickup. From metros to small towns, D2Cabs takes you farther.
            </p>
            <div aria-label="Popular cities" className="flex flex-wrap gap-2">
              {POPULAR_CITIES.map((city) => (
                <span
                  key={city}
                  className="px-3 py-1 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant border border-light-border dark:border-dark-border text-label-md font-medium"
                >
                  {city}
                </span>
              ))}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onChooseService('outstation')}
                className="px-5 min-h-[44px] rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg inline-flex items-center gap-2 transition-colors"
              >
                <span>Explore Cities</span>
                <Icon name="arrow_forward" className="text-[18px]" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex items-center justify-center">
            <img
              alt="D2Cabs coverage across India"
              src="/images/img_048.png"
              className="w-full max-w-md h-auto object-contain rounded-md"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <span className="text-label-sm uppercase tracking-wider text-on-taxi-amber-soft dark:text-taxi-amber font-bold">
              POPULAR CORRIDORS
            </span>
            <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mt-1">
              Madhya Pradesh Route Coverage
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {CORRIDORS.map((corridor) => {
              const matchedRoute = POPULAR_ROUTES.find((r) => r.id === corridor.routeKey);
              return (
                <button
                  key={corridor.routeKey}
                  type="button"
                  onClick={() => matchedRoute && onSelectRoute?.(matchedRoute)}
                  className="p-4 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border hover:border-taxi-amber text-left flex items-center justify-between gap-2 transition-colors shadow-sm"
                >
                  <div className="min-w-0">
                    <div className="font-headline font-semibold text-body-lg text-light-on-surface dark:text-dark-on-surface truncate">
                      Indore → {corridor.city}
                    </div>
                    <div className="text-body-sm text-light-muted dark:text-dark-muted tabular-nums">
                      {corridor.dist} · {corridor.time}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-label-sm text-light-muted dark:text-dark-muted">Starting</div>
                    <div className="font-headline font-bold text-body-lg text-on-taxi-amber-soft dark:text-taxi-amber tabular-nums">
                      {corridor.fare}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. About D2Cabs Preview Section (restored from classic UI) */}
      <section aria-labelledby="aboutHeading" id="aboutD2" className="py-12 px-4 sm:px-6 bg-light-surface dark:bg-dark-surface border-y border-light-border dark:border-dark-border">
        <div className="max-w-7xl mx-auto rounded-lg bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-sm">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-lg bg-white border border-light-border p-4 flex items-center justify-center overflow-hidden">
              <img
                alt="D2Cabs Dzire"
                src="/images/img_044.jpg"
                className="w-full max-h-60 object-contain"
              />
            </div>
            <div className="flex items-center justify-center gap-3">
              <img alt="D2Cabs verified badge" src="/images/img_049.png" className="h-14 w-auto object-contain" />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div>
              <span className="text-label-sm uppercase tracking-wider text-on-taxi-amber-soft dark:text-taxi-amber font-bold">
                ABOUT D2CABS
              </span>
              <h2 id="aboutHeading" className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
                Your Journey. Our Responsibility.
              </h2>
            </div>
            <p className="text-body-md text-light-muted dark:text-dark-muted">
              D2Cabs is dedicated to making every ride safe, reliable and comfortable. From local trips in Indore to outstation journeys across MP, we ensure a smooth experience every time.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { icon: 'verified_user', title: 'Verified Drivers' },
                { icon: 'support_agent', title: '24/7 Support' },
                { icon: 'star', title: '4.9/5 Rating' },
                { icon: 'schedule', title: 'On-Time Pickup' },
              ].map((b) => (
                <div
                  key={b.title}
                  className="p-3 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-center space-y-1.5"
                >
                  <div className="w-9 h-9 rounded-full bg-taxi-amber-soft text-on-taxi-amber-soft mx-auto flex items-center justify-center">
                    <Icon name={b.icon} className="text-[18px]" />
                  </div>
                  <div className="text-label-md font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {b.title}
                  </div>
                </div>
              ))}
            </div>
            <div>
              <Link
                to="/about"
                className="px-5 min-h-[44px] rounded bg-navy-brand hover:bg-navy-hover text-on-navy-brand dark:bg-taxi-amber dark:hover:bg-taxi-amber-hover dark:text-on-taxi-amber font-semibold text-label-lg inline-flex items-center gap-2 transition-colors"
              >
                <span>Learn More</span>
                <Icon name="arrow_forward" className="text-[18px]" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. How Your Ride Works (restored with custom icons img_050..052) */}
      <section aria-labelledby="stepsHeading" className="py-14 px-4 sm:px-6 max-w-7xl mx-auto w-full space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-1">
          <span className="text-label-sm uppercase tracking-wider text-on-taxi-amber-soft dark:text-taxi-amber font-bold">
            SIMPLE PROCESS
          </span>
          <h2 id="stepsHeading" className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            How Your Ride Works
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {RIDE_STEPS.map((item) => (
            <div
              key={item.step}
              className="p-6 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-center space-y-4 shadow-sm"
            >
              <div className="relative w-20 h-20 mx-auto rounded-full bg-taxi-amber-soft/70 flex items-center justify-center p-3">
                <img alt={item.title} src={item.img} className="w-full h-full object-contain" />
                <span className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-taxi-amber text-on-taxi-amber font-mono font-bold text-label-sm flex items-center justify-center shadow">
                  {item.step}
                </span>
              </div>
              <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                {item.title}
              </h3>
              <p className="text-body-sm text-light-muted dark:text-dark-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Testimonials Carousel */}
      <section className="py-12 px-4 sm:px-6 bg-light-surface dark:bg-dark-surface border-t border-light-border dark:border-dark-border">
        <div className="max-w-4xl mx-auto">
          <TestimonialCarousel />
        </div>
      </section>

      {/* 9. Full 4-Category FAQ Accordion (restored 32 FAQs on Home) */}
      <div className="bg-light-background dark:bg-dark-background border-t border-light-border dark:border-dark-border">
        <FaqAccordion />
      </div>

      <NewsletterSection />
      <Footer />
    </main>
  );
}
