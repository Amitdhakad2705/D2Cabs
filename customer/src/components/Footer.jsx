import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';

export function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    const val = email.trim();
    if (!val) return;
    setSubscribed(true);
    setEmail('');
    window.location.href = `mailto:d2cabs@gmail.com?subject=${encodeURIComponent(
      'Newsletter Subscription'
    )}&body=${encodeURIComponent(`Please subscribe this email to the D2Cabs newsletter: ${val}`)}`;
  }

  return (
    <section className="py-12 px-4 sm:px-6 bg-light-background dark:bg-dark-background border-t border-light-border dark:border-dark-border">
      <div className="max-w-7xl mx-auto">
        <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-sm">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-taxi-amber-soft text-on-taxi-amber-soft text-label-sm">
              <Icon name="local_offer" className="text-[14px]" />
              <span>INDORE EXCLUSIVE OFFERS</span>
            </div>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Stay Updated with D2Cabs Offers
            </h2>
            <p className="text-body-md text-light-muted dark:text-dark-muted">
              Get seasonal Ujjain, Omkareshwar, and Airport transfer discounts straight to your inbox.
            </p>
          </div>

          {subscribed ? (
            <div className="flex items-center gap-2 px-4 py-3 rounded bg-success-soft text-on-success-soft text-label-lg">
              <Icon name="check_circle" className="text-[20px]" />
              <span>Subscribed! Watch your inbox for D2Cabs deals.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="w-full lg:w-auto flex flex-col sm:flex-row gap-3">
              <input
                aria-label="Email address"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address..."
                className="w-full sm:w-72 h-11 px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-taxi-amber focus:border-taxi-amber"
              />
              <button
                type="submit"
                className="h-11 px-6 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg transition-colors whitespace-nowrap"
              >
                Subscribe
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

const FOOTER_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About Us' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Privacy Policy' },
];

export default function Footer() {
  return (
    <footer className="bg-navy-brand text-on-navy-brand border-t border-navy-hover no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-md bg-taxi-amber text-on-taxi-amber flex items-center justify-center shrink-0 p-1 overflow-hidden">
              <img alt="D2Cabs logo" src="/images/d2cabs-logo.png" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="font-headline font-bold text-[18px]">D2Cabs</div>
              <div className="text-[11px] tracking-[0.12em] uppercase text-navy-muted">DRIVE TO COMFORT</div>
            </div>
          </div>
          <p className="text-body-md text-navy-muted max-w-sm">
            Indore&apos;s trusted intercity, airport, and corporate cab service. Verified chauffeurs, sanitized vehicles, and transparent billing across Madhya Pradesh.
          </p>

          <div className="pt-1 space-y-2">
            <div className="text-label-sm uppercase tracking-wider text-navy-muted">Follow Us</div>
            <div aria-label="Social media links" className="flex items-center gap-2.5">
              <a
                aria-label="Facebook"
                href="#facebook"
                onClick={(e) => e.preventDefault()}
                className="w-9 h-9 rounded-md bg-navy-hover border border-dark-border-strong flex items-center justify-center text-navy-muted hover:text-taxi-amber hover:border-taxi-amber transition-colors"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                  <path d="M13.5 21v-7.7h2.6l.4-3h-3V8.4c0-.9.3-1.6 1.7-1.6h1.8V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2H7.5v3h2.8V21h3.2Z" />
                </svg>
              </a>
              <a
                aria-label="Instagram"
                href="#instagram"
                onClick={(e) => e.preventDefault()}
                className="w-9 h-9 rounded-md bg-navy-hover border border-dark-border-strong flex items-center justify-center text-navy-muted hover:text-taxi-amber hover:border-taxi-amber transition-colors"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.9">
                  <rect height="18" rx="5" width="18" x="3" y="3" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.3" cy="6.7" r="1.1" className="fill-current" />
                </svg>
              </a>
              <a
                aria-label="X"
                href="#x"
                onClick={(e) => e.preventDefault()}
                className="w-9 h-9 rounded-md bg-navy-hover border border-dark-border-strong flex items-center justify-center text-navy-muted hover:text-taxi-amber hover:border-taxi-amber transition-colors"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                  <path d="M18.9 2h3.6l-7.9 9 9.3 11h-7.3l-5.7-6.7L5 22H1.4l8.4-9.6L.9 2h7.5l5.2 6.1L18.9 2Zm-1.3 18h2L7.4 4H5.2l12.4 16Z" />
                </svg>
              </a>
              <a
                aria-label="LinkedIn"
                href="#linkedin"
                onClick={(e) => e.preventDefault()}
                className="w-9 h-9 rounded-md bg-navy-hover border border-dark-border-strong flex items-center justify-center text-navy-muted hover:text-taxi-amber hover:border-taxi-amber transition-colors"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                  <path d="M5.2 7.8H2V21h3.2V7.8ZM3.6 2A1.9 1.9 0 1 0 3.6 5.8 1.9 1.9 0 0 0 3.6 2ZM22 13.4c0-4-2.1-5.9-5-5.9-2.3 0-3.4 1.3-4 2.2V7.8H9.8V21H13v-6.5c0-1.7.3-3.4 2.5-3.4s2.5 2 2.5 3.5V21H22v-7.6Z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-headline font-semibold text-body-lg mb-4">Quick Links</h3>
          <ul className="grid grid-cols-2 gap-2.5 text-body-md text-navy-muted">
            {FOOTER_LINKS.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="hover:text-taxi-amber transition-colors">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="font-headline font-semibold text-body-lg mb-4">Indore Dispatch &amp; Support</h3>
          <div className="flex items-start gap-2.5 text-body-md text-navy-muted">
            <Icon name="location_on" className="text-[18px] text-taxi-amber mt-0.5 shrink-0" />
            <span>101 H.S Tower MR9 Indore</span>
          </div>
          <a href="tel:+918889633535" className="flex items-center gap-2.5 text-body-md text-navy-muted hover:text-taxi-amber tabular-nums transition-colors">
            <Icon name="call" className="text-[18px] text-taxi-amber shrink-0" />
            <span>+91 88896 33535 (24×7)</span>
          </a>
          <a href="mailto:d2cabs@gmail.com" className="flex items-center gap-2.5 text-body-md text-navy-muted hover:text-taxi-amber transition-colors">
            <Icon name="mail" className="text-[18px] text-taxi-amber shrink-0" />
            <span>d2cabs@gmail.com</span>
          </a>
        </div>
      </div>

      <div className="border-t border-navy-hover">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col md:flex-row items-center justify-between gap-2 text-body-sm text-navy-muted text-center md:text-left">
          <span>&copy; 2026 D2Cabs — Drive to Comfort. All rights reserved.</span>
          <span className="inline-flex items-center gap-1.5 text-on-navy-brand/90 font-medium">
            <span>Made &amp; Designed </span>
            <svg aria-label="love" viewBox="0 0 24 24" className="w-4 h-4 fill-red-500 shrink-0">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
            <span>Amit &amp; Krishna</span>
          </span>
          <span>Indore, Madhya Pradesh, India</span>
        </div>
      </div>
    </footer>
  );
}
