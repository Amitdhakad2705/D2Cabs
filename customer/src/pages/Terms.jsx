import { Link } from 'react-router-dom';
import SiteLayout from '../components/SiteLayout';
import { NewsletterSection } from '../components/Footer';

const TERMS_SECTIONS = [
  {
    title: '1. Booking & Confirmation Policy',
    items: [
      { label: 'Approval & Dispatch:', text: 'All cab requests are reviewed by our Indore dispatch desk and confirmed once vehicle and driver availability is verified.' },
      { label: 'Advance Payment:', text: 'A booking confirmation advance (typically 25% unless 100% is selected) is required after request approval to lock in your cab and chauffeur.' },
      { label: 'Driver Details:', text: 'Assigned driver name, mobile number, and vehicle registration are shared via Dashboard, email, and SMS/WhatsApp prior to pickup.' },
    ],
  },
  {
    title: '2. Cancellation & Refund Policy',
    items: [
      { label: 'Free Cancellation:', text: 'Cancellations made at least 1 hour before scheduled pickup time qualify for a 100% refund of any advance paid.' },
      { label: 'Late Cancellation:', text: 'Cancellations within 1 hour of pickup, or no-show after 45 minutes of driver wait at pickup, may incur a nominal dispatch fee up to ₹300 or the minimum slab charge.' },
      { label: 'Refund Timeline:', text: 'Approved online refunds are initiated immediately to the original Razorpay payment method and typically reflect within 5–7 business days.' },
    ],
  },
  {
    title: '3. Fare, Tolls, Parking & Night Charges',
    items: [
      { label: 'Included in Quote:', text: 'Your quoted fare includes base vehicle charge, driver allowance (where listed), and applicable 5% GST.' },
      { label: 'Actual Extras:', text: 'Highway toll taxes, state border permits, airport parking fees, and extra waiting charges (beyond 30 mins grace at pickup) are payable directly at actuals unless specified otherwise.' },
      { label: 'Round-Trip Billing:', text: 'Round-trip outstation bookings carry a minimum daily billing distance (typically 250 km/day) and calendar-day driver allowance.' },
    ],
  },
  {
    title: '4. Passenger Conduct & Safety',
    items: [
      { text: 'All D2Cabs vehicles are strictly non-smoking. Please carry valid photo ID when requested for outstation travel or hotel pickups.' },
      { text: 'For any route change, extra stop, or emergency support during a ride, contact our 24×7 Indore dispatch helpline on +91 88896 33535.' },
    ],
  },
];

export default function Terms() {
  return (
    <SiteLayout
      heroTitle="Terms & Cancellation Policy"
      heroSubtitle="Clear fare rules, cancellation windows, and refund guidelines for every D2Cabs journey."
      title="D2Cabs — Terms, Cancellation & Refund Policy"
    >
      <section aria-labelledby="termsHeading" className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-12 space-y-6">
        <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 space-y-3 shadow-sm">
          <h2 id="termsHeading" className="font-headline text-headline-md">
            Transparent Terms for Worry-Free Rides
          </h2>
          <p className="text-body-md text-light-muted dark:text-dark-muted">
            By requesting or confirming a cab booking through D2Cabs, you agree to the service, cancellation, and billing terms outlined below.
          </p>
        </div>

        <div className="space-y-4">
          {TERMS_SECTIONS.map((sec) => (
            <div
              key={sec.title}
              className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 space-y-3 shadow-sm"
            >
              <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                {sec.title}
              </h3>
              <ul className="space-y-2 list-disc pl-5 text-body-md text-light-muted dark:text-dark-muted">
                {sec.items.map((item, idx) => (
                  <li key={idx}>
                    {item.label ? <strong className="text-light-on-surface dark:text-dark-on-surface">{item.label} </strong> : null}
                    {item.text}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 space-y-2 shadow-sm">
            <h3 className="font-headline text-headline-sm">Need Support or Clarification?</h3>
            <p className="text-body-md text-light-muted dark:text-dark-muted">
              Reach our 24×7 Indore dispatch desk at{' '}
              <a href="tel:+918889633535" className="text-info dark:text-taxi-amber underline font-medium tabular-nums">
                +91 88896 33535
              </a>{' '}
              or submit a message via our{' '}
              <Link to="/contact" className="text-info dark:text-taxi-amber underline font-medium">
                Contact page
              </Link>
              . Also review our{' '}
              <Link to="/privacy" className="text-info dark:text-taxi-amber underline font-medium">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
      <NewsletterSection />
    </SiteLayout>
  );
}
