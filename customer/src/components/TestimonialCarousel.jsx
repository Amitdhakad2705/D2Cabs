import { useState } from 'react';
import Icon from './Icon';

const REVIEWS = [
  {
    initials: 'RK',
    name: 'Rahul K.',
    route: 'Indore → Ujjain · Swift Dzire',
    text: 'Excellent service! The driver was on time and the car was extremely clean.',
  },
  {
    initials: 'PS',
    name: 'Priya S.',
    route: 'Vijay Nagar → IDR Airport · Honda Amaze',
    text: 'Very comfortable ride and super polite driver. Highly recommend!',
  },
  {
    initials: 'AJ',
    name: 'Aman J.',
    route: 'Indore → Bhopal · Innova Crysta',
    text: 'Smooth booking experience and on-time pickup. Will definitely book again.',
  },
  {
    initials: 'NM',
    name: 'Neha M.',
    route: 'Indore → Omkareshwar · Maruti Ertiga',
    text: 'Clean cab, clear pricing and a safe journey with my family.',
  },
  {
    initials: 'VS',
    name: 'Vikas S.',
    route: 'Super Corridor → Airport · WagonR',
    text: 'Airport pickup was perfectly on time, even for our early flight.',
  },
  {
    initials: 'PD',
    name: 'Pooja D.',
    route: 'Indore → Dewas · Swift Dzire',
    text: 'Quick support and a courteous driver made the trip completely stress-free.',
  },
];

export default function TestimonialCarousel() {
  const [index, setIndex] = useState(0);
  const current = REVIEWS[index];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-label-sm uppercase tracking-wider text-on-taxi-amber-soft dark:text-taxi-amber font-bold">
            RIDER STORIES
          </span>
          <h2 id="reviewHeading" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mt-1">
            Trusted Across Indore
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous review"
            onClick={() => setIndex((i) => (i - 1 + REVIEWS.length) % REVIEWS.length)}
            className="w-9 h-9 rounded-full border border-light-border dark:border-dark-border flex items-center justify-center hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
          >
            <Icon name="chevron_left" className="text-[18px]" />
          </button>
          <button
            type="button"
            aria-label="Next review"
            onClick={() => setIndex((i) => (i + 1) % REVIEWS.length)}
            className="w-9 h-9 rounded-full border border-light-border dark:border-dark-border flex items-center justify-center hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
          >
            <Icon name="chevron_right" className="text-[18px]" />
          </button>
        </div>
      </div>

      <div className="p-6 rounded-lg bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border space-y-4">
        <div className="flex items-center gap-1 text-taxi-amber">
          {[1, 2, 3, 4, 5].map((s) => (
            <Icon key={s} name="star" className="text-[18px]" />
          ))}
        </div>
        <p className="text-body-md text-light-on-surface dark:text-dark-on-surface italic">
          &ldquo;{current.text}&rdquo;
        </p>
        <div className="pt-3 border-t border-light-border dark:border-dark-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-navy-brand text-taxi-amber font-bold text-label-md flex items-center justify-center shrink-0">
              {current.initials}
            </span>
            <div>
              <div className="font-semibold text-body-md text-light-on-surface dark:text-dark-on-surface">
                {current.name}
              </div>
              <div className="text-body-sm text-light-muted dark:text-dark-muted">{current.route}</div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-success-soft text-on-success-soft text-label-sm shrink-0">
            Verified Ride
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5" aria-label="Choose testimonial">
        {REVIEWS.map((rev, i) => (
          <button
            key={rev.name}
            type="button"
            aria-label={`Show review ${i + 1}`}
            onClick={() => setIndex(i)}
            className={`h-2 rounded-full transition-all ${
              i === index ? 'w-6 bg-taxi-amber' : 'w-2 bg-light-border-strong dark:bg-dark-border-strong'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
