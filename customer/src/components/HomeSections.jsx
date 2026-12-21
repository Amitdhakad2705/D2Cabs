import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CAB_CATALOG, HOME_FLEET_ORDER, POPULAR_ROUTES } from '../data/cabs';
import TestimonialCarousel from './TestimonialCarousel';
import { FAQ_ITEMS } from './FaqAccordion';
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
  { routeKey: 'indore-ujjain', city: 'Ujjain', dist: '58 km', time: '~1 hr', fare: '₹1,460' },
  { routeKey: 'indore-bhopal', city: 'Bhopal', dist: '192 km', time: '~3.5 hrs', fare: '₹2,690' },
  { routeKey: 'indore-omkareshwar', city: 'Omkareshwar', dist: '78 km', time: '~2 hrs', fare: '₹1,590' },
  { routeKey: 'indore-airport', city: 'IDR Airport', dist: '14 km', time: '~30 mins', fare: '₹390' },
];

const RIDE_STEPS = [
  {
    step: '01',
    icon: 'edit_location_alt',
    title: 'Enter Trip',
    desc: 'Add route, date and pickup time for One Way, Round Trip, Local, or Airport rides.',
  },
  {
    step: '02',
    icon: 'directions_car',
    title: 'Choose Cab',
    desc: 'Compare clean Hatchback, Sedan, and SUV cars with transparent upfront fares.',
  },
  {
    step: '03',
    icon: 'verified',
    title: 'Ride Easy',
    desc: 'Get verified driver details, track live progress, and enjoy a comfortable ride.',
  },
];

export default function HomeSections({ cabs, onChooseCab, onChooseService, onSelectRoute }) {
  const navigate = useNavigate();
  const [fleetFilter, setFleetFilter] = useState('all');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('d2cabsWishlist') || '[]');
    } catch {
      return [];
    }
  });

  const activeFleet = Array.isArray(cabs) && cabs.length ? cabs : FLEET_CABS;
  const visibleCabs = activeFleet.filter((cab) => {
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

  const topFaqs = [
    ...FAQ_ITEMS.booking.slice(0, 2),
    ...FAQ_ITEMS.service.slice(0, 1),
    ...FAQ_ITEMS.ride.slice(0, 1),
    ...FAQ_ITEMS.payment.slice(0, 1),
  ];
  const totalFaqCount = Object.values(FAQ_ITEMS).reduce((sum, list) => sum + list.length, 0);

  return (
    <main id="d2Homepage">
      {/* 1. Fleet Showcase */}
      <section aria-labelledby="cabHeading" className="py-12 px-4 sm:px-6 max-w-7xl mx-auto w-full space-y-7">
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
                  className={`px-4 py-2 rounded-full text-label-md whitespace-nowrap border transition-all duration-150 ${
                    active
                      ? 'bg-navy-brand text-on-navy-brand border-navy-brand dark:bg-taxi-amber dark:text-on-taxi-amber dark:border-taxi-amber shadow-sm'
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
                className="smooth-card snap-center min-w-[290px] sm:min-w-[320px] lg:min-w-0 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-sm overflow-hidden flex flex-col justify-between"
              >
                <div className="p-3 bg-light-surface-variant/60 dark:bg-dark-surface-variant/70 border-b border-light-border dark:border-dark-border">
                  <div className="relative aspect-[16/10] rounded-md bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-300/90 dark:to-slate-400/85 ring-1 ring-light-border dark:ring-dark-border-strong p-3.5 flex items-center justify-center overflow-hidden">
                    <img
                      alt={cab.homeName}
                      decoding="async"
                      src={cab.homeImg}
                      className="w-full h-full object-contain mix-blend-multiply transition-transform duration-300 hover:scale-[1.03]"
                    />
                    <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-navy-brand/90 text-on-navy-brand text-label-sm uppercase tracking-wide">
                      {cab.homeVariant} · {cab.fuel}
                    </div>
                    <button
                      type="button"
                      aria-label={saved ? `Remove ${cab.homeName} from wishlist` : `Add ${cab.homeName} to wishlist`}
                      aria-pressed={saved}
                      onClick={() => toggleWishlist(cab.homeName)}
                      className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full flex items-center justify-center bg-light-surface/95 border border-light-border shadow-sm transition-transform active:scale-95 ${
                        saved ? 'text-error' : 'text-light-muted hover:text-error'
                      }`}
                    >
                      <Icon name="favorite" className="text-[18px]" />
                    </button>
                  </div>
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
                        <Icon name="ac_unit" className="text-[16px]" /> {cab.ac !== false ? 'AC' : 'Non-AC'}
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
                      className="px-4 min-h-[44px] rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg inline-flex items-center gap-1 transition-all active:scale-[0.98]"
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
        <div className="max-w-7xl mx-auto space-y-7">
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
                className="smooth-card text-left p-5 rounded-lg bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border hover:border-taxi-amber space-y-3"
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

      {/* 3. Trust Stats + Ride Desk Support Strip */}
      <section aria-labelledby="whyHeading" className="bg-navy-brand text-on-navy-brand py-10 px-4 sm:px-6">
        <h2 id="whyHeading" className="sr-only">
          Why Choose D2Cabs
        </h2>
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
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

          <div className="rounded-lg bg-navy-hover/90 border border-dark-border-strong p-5 sm:p-6 flex flex-col md:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-4 text-center md:text-left flex-col sm:flex-row">
              <div className="w-14 h-14 rounded-full bg-taxi-amber text-on-taxi-amber flex items-center justify-center shrink-0">
                <Icon name="support_agent" className="text-[28px]" />
              </div>
              <div>
                <h3 className="font-headline text-headline-sm text-on-navy-brand">
                  Need help planning your ride?
                </h3>
                <p className="text-body-sm text-navy-muted mt-0.5">
                  Share your route with our Indore dispatch desk — we&apos;ll recommend the best cab &amp; fare.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <a
                href="tel:+918889633535"
                className="px-4 min-h-[42px] rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-bold text-label-md inline-flex items-center gap-1.5 transition-colors"
              >
                <Icon name="call" className="text-[17px]" />
                <span>Call Our Expert</span>
              </a>
              <a
                href="https://wa.me/918889633535"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 min-h-[42px] rounded bg-navy-brand hover:bg-dark-surface-variant border border-dark-border-strong text-on-navy-brand font-semibold text-label-md inline-flex items-center gap-1.5 transition-colors"
              >
                <Icon name="chat" className="text-[17px] text-taxi-amber" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Compact MP Corridors + Cabs Across India */}
      <section aria-labelledby="coverageHeading" className="py-12 px-4 sm:px-6 max-w-7xl mx-auto w-full space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Popular MP Corridors */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
            <div>
              <span className="text-label-sm uppercase tracking-wider text-on-taxi-amber-soft dark:text-taxi-amber font-bold">
                POPULAR CORRIDORS
              </span>
              <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
                Madhya Pradesh Route Coverage
              </h2>
              <p className="text-body-sm text-light-muted dark:text-dark-muted mt-1">
                Tap any corridor below to pre-fill your route and get an instant fare estimate.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {CORRIDORS.map((corridor) => {
                const matchedRoute = POPULAR_ROUTES.find((r) => r.id === corridor.routeKey);
                return (
                  <button
                    key={corridor.routeKey}
                    type="button"
                    onClick={() => matchedRoute && onSelectRoute?.(matchedRoute)}
                    className="smooth-card p-4 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border hover:border-taxi-amber text-left flex items-center justify-between gap-2 shadow-sm"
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
                      <div className="text-label-sm text-light-muted dark:text-dark-muted">From</div>
                      <div className="font-headline font-bold text-body-lg text-on-taxi-amber-soft dark:text-taxi-amber tabular-nums">
                        {corridor.fare}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-label-md text-light-muted dark:text-dark-muted mr-1">Cities:</span>
                {POPULAR_CITIES.map((city) => (
                  <span
                    key={city}
                    className="px-2.5 py-0.5 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-label-sm font-medium"
                  >
                    {city}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onChooseService('outstation')}
                className="text-label-md font-semibold text-on-taxi-amber-soft dark:text-taxi-amber hover:underline inline-flex items-center gap-1"
              >
                <span>Explore Cities</span>
                <Icon name="arrow_forward" className="text-[16px]" />
              </button>
            </div>
          </div>

          {/* Right: About D2Cabs Story Card (Compact & Unified) */}
          <div id="aboutD2" className="lg:col-span-5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 flex flex-col justify-between gap-5 shadow-sm">
            <div className="space-y-3">
              <span className="text-label-sm uppercase tracking-wider text-on-taxi-amber-soft dark:text-taxi-amber font-bold">
                ABOUT D2CABS
              </span>
              <h2 id="coverageHeading" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                Your Journey. Our Responsibility.
              </h2>
              <p className="text-body-sm text-light-muted dark:text-dark-muted">
                Indore&apos;s trusted intercity &amp; airport cab team — clean sanitized cabs, verified chauffeurs, and clear rupee billing on every trip.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: 'verified_user', title: 'Verified Drivers' },
                { icon: 'support_agent', title: '24/7 Support' },
                { icon: 'star', title: '4.9/5 Rating' },
                { icon: 'schedule', title: 'On-Time Pickup' },
              ].map((b) => (
                <div
                  key={b.title}
                  className="p-3 rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border flex items-center gap-2.5"
                >
                  <span className="w-8 h-8 rounded-full bg-taxi-amber-soft text-on-taxi-amber-soft flex items-center justify-center shrink-0">
                    <Icon name={b.icon} className="text-[17px]" />
                  </span>
                  <span className="text-label-md font-semibold">{b.title}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <Link
                to="/about"
                className="px-4 min-h-[42px] rounded bg-navy-brand hover:bg-navy-hover text-on-navy-brand dark:bg-taxi-amber dark:hover:bg-taxi-amber-hover dark:text-on-taxi-amber font-semibold text-label-md inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Our Story</span>
                <Icon name="arrow_forward" className="text-[16px]" />
              </Link>
              <span className="text-body-sm text-light-muted dark:text-dark-muted">Indore · Serving since 2019</span>
            </div>
          </div>
        </div>
      </section>

      {/* 5. How Your Ride Works (Consistent Material Symbols Icon Cards) */}
      <section aria-labelledby="stepsHeading" className="py-12 px-4 sm:px-6 bg-light-surface dark:bg-dark-surface border-y border-light-border dark:border-dark-border">
        <div className="max-w-7xl mx-auto space-y-7">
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
                className="smooth-card p-6 rounded-lg bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-center space-y-3 shadow-sm"
              >
                <div className="relative w-14 h-14 mx-auto rounded-full bg-taxi-amber-soft text-on-taxi-amber-soft flex items-center justify-center">
                  <Icon name={item.icon} className="text-[26px]" />
                  <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-taxi-amber text-on-taxi-amber font-mono font-bold text-[11px] flex items-center justify-center shadow">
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
        </div>
      </section>

      {/* 6. Testimonials & Compact Top-5 FAQ Preview */}
      <section className="py-12 px-4 sm:px-6 bg-light-background dark:bg-dark-background">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5">
            <TestimonialCarousel />
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-label-sm uppercase tracking-wider text-on-taxi-amber-soft dark:text-taxi-amber font-bold">
                  QUICK ANSWERS
                </span>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mt-1">
                  Frequently Asked Questions
                </h2>
              </div>
              <Link
                to="/faq"
                className="inline-flex items-center gap-1 text-label-lg text-info dark:text-taxi-amber hover:underline shrink-0"
              >
                <span>View All {totalFaqCount} FAQs</span>
                <Icon name="arrow_forward" className="text-[16px]" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {topFaqs.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-lg border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface overflow-hidden shadow-sm"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                      className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 font-semibold text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant/60 dark:hover:bg-dark-surface-variant/60 transition-colors"
                    >
                      <span>{item.q}</span>
                      <Icon name={isOpen ? 'expand_less' : 'expand_more'} className="text-[20px] shrink-0 text-taxi-amber" />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 text-body-sm text-light-muted dark:text-dark-muted border-t border-light-border dark:border-dark-border pt-3 animate-fade-in-up">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <NewsletterSection />
      <Footer />
    </main>
  );
}
