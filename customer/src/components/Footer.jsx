import { useState } from 'react';
import { Link } from 'react-router-dom';

export function NewsletterSection() {
  const [email, setEmail] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const val = email.trim();
    if (!val) return;
    window.location.href = `mailto:d2cabs@gmail.com?subject=${encodeURIComponent(
      'Newsletter Subscription'
    )}&body=${encodeURIComponent(`Please subscribe this email to the D2Cabs newsletter: ${val}`)}`;
  }

  return (
    <section aria-labelledby="newsletterTitle" className="newsletter-section">
      <h2 id="newsletterTitle">Subscribe to Our Newsletter</h2>
      <p>Stay updated with D2Cabs news, offers and updates.</p>
      <form className="newsletter-form" onSubmit={handleSubmit}>
        <input
          aria-label="Email address"
          placeholder="Enter your email address"
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit">Subscribe</button>
      </form>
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
    <footer className="d2-footer">
      <img alt="D2cabs logo" className="d2-footer-logo-mark" src="/images/img_053.png" />
      <div className="d2-footer-brand">D2cabs</div>

      <div className="d2-footer-contact">
        <a href="tel:+918889633535">
          <span className="contact-icon">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path
                d="M6.6 3.8 3.9 5.1a2 2 0 0 0-1.1 2.2c1.1 6.5 6.4 11.8 12.9 12.9a2 2 0 0 0 2.2-1.1l1.3-2.7a2 2 0 0 0-.9-2.7l-2.6-1.3a2 2 0 0 0-2.4.5l-1.1 1.4a12.4 12.4 0 0 1-5.6-5.6l1.4-1.1a2 2 0 0 0 .5-2.4L9.3 4.7a2 2 0 0 0-2.7-.9Z"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
            </svg>
          </span>
          <span>+91 88896 33535</span>
        </a>

        <a href="mailto:d2cabs@gmail.com">
          <span className="contact-icon">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <rect fill="none" height="13.6" rx="1.8" stroke="currentColor" strokeWidth="1.8" width="17.6" x="3.2" y="5.2" />
              <path d="m4.2 7 7.8 6 7.8-6" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
            </svg>
          </span>
          <span>D2cabss@gmail.com</span>
        </a>

        <div className="d2-address">
          <span className="contact-icon">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M12 21s6.2-6.2 6.2-11.1A6.2 6.2 0 0 0 5.8 9.9C5.8 14.8 12 21 12 21Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="12" cy="9.9" fill="none" r="2.2" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </span>
          <span>101 H.S Tower MR9 Indore</span>
        </div>
      </div>

      <div className="d2-social-title">Follow Us</div>
      <div aria-label="Social media links" className="d2-socials">
        <a aria-label="Facebook" href="#facebook" onClick={(e) => e.preventDefault()}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M13.5 21v-7.7h2.6l.4-3h-3V8.4c0-.9.3-1.6 1.7-1.6h1.8V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2H7.5v3h2.8V21h3.2Z" />
          </svg>
        </a>
        <a aria-label="Instagram" href="#instagram" onClick={(e) => e.preventDefault()}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <rect height="18" rx="5" width="18" x="3" y="3" />
            <circle cx="12" cy="12" r="4" />
            <circle className="dot" cx="17.3" cy="6.7" r="1.1" />
          </svg>
        </a>
        <a aria-label="X" href="#x" onClick={(e) => e.preventDefault()}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M18.9 2h3.6l-7.9 9 9.3 11h-7.3l-5.7-6.7L5 22H1.4l8.4-9.6L.9 2h7.5l5.2 6.1L18.9 2Zm-1.3 18h2L7.4 4H5.2l12.4 16Z" />
          </svg>
        </a>
        <a aria-label="LinkedIn" href="#linkedin" onClick={(e) => e.preventDefault()}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M5.2 7.8H2V21h3.2V7.8ZM3.6 2A1.9 1.9 0 1 0 3.6 5.8 1.9 1.9 0 0 0 3.6 2ZM22 13.4c0-4-2.1-5.9-5-5.9-2.3 0-3.4 1.3-4 2.2V7.8H9.8V21H13v-6.5c0-1.7.3-3.4 2.5-3.4s2.5 2 2.5 3.5V21H22v-7.6Z" />
          </svg>
        </a>
      </div>

      <div className="d2-footer-nav">
        {FOOTER_LINKS.map((item) => (
          <Link key={item.to} to={item.to}>
            {item.label}
          </Link>
        ))}
      </div>

      <div className="d2-footer-rights">&copy; 2025 D2cabs. All rights reserved.</div>
    </footer>
  );
}
