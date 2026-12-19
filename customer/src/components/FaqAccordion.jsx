import { useState } from 'react';
import Icon from './Icon';

const FAQ_CATEGORIES = [
  { key: 'booking', label: 'Booking' },
  { key: 'service', label: 'Services' },
  { key: 'ride', label: 'Your Ride' },
  { key: 'payment', label: 'Payment' },
];

export const FAQ_ITEMS = {
  booking: [
    { q: 'Can I book a ride in advance?', a: 'Yes. Select your future date and time in the booking form and submit your request.' },
    { q: 'How do I confirm my booking?', a: 'Submit your booking request with the required trip details and wait for confirmation from D2Cabs.' },
    { q: 'Can I modify my booking after confirmation?', a: 'Yes. Contact D2Cabs support as early as possible and we will help you with available changes.' },
    { q: 'Can I cancel my booking?', a: 'Yes. You can cancel eligible trips directly from your dashboard or contact support for assistance.' },
    { q: 'What details are needed to book a cab?', a: 'You will need your pickup location, destination, travel date and time, and basic contact details.' },
    { q: 'Can I book a cab for someone else?', a: "Yes. Provide the passenger's correct contact and pickup details while making the booking." },
    { q: 'Can I book a one-way or round trip?', a: 'Yes. Choose the trip type that matches your travel requirement while submitting the booking request.' },
    { q: 'Can I request an outstation cab?', a: 'Yes. Share your route and travel schedule with D2Cabs to check available outstation cab options.' },
  ],
  service: [
    { q: 'What cab services does D2Cabs offer?', a: 'D2Cabs provides convenient cab services for local rides, airport transfers and outstation travel.' },
    { q: 'Do you provide local city rides?', a: 'Yes. You can request a cab for local travel within the city based on cab availability.' },
    { q: 'Do you provide airport transfers?', a: 'Yes. Airport pickup and drop requests are available, including night transfers, subject to cab availability.' },
    { q: 'Can I book an outstation cab?', a: 'Yes. Share your route and travel schedule with D2Cabs to check available outstation cab options.' },
    { q: 'Do you offer one-way cab service?', a: 'Yes. You can request a one-way trip when submitting your booking details.' },
    { q: 'Do you offer round-trip cab service?', a: 'Yes. Round-trip requests can be made by selecting the trip type that matches your travel requirement.' },
    { q: 'Can I choose my pickup location?', a: 'Yes. Enter the exact pickup point along with a useful landmark or location note in your booking.' },
    { q: 'Are airport transfers available 24/7?', a: 'Yes. Airport transfer requests are accepted 24/7, subject to cab availability.' },
  ],
  ride: [
    { q: 'Are drivers verified?', a: 'Yes. D2Cabs works with verified, experienced drivers and shares cab details before departure.' },
    { q: 'Is airport pickup available at night?', a: 'Yes, airport transfer requests are accepted 24/7, subject to cab availability.' },
    { q: 'How will I receive my cab details?', a: 'Cab and driver details are shared before departure once your ride is confirmed.' },
    { q: 'Can I track my cab?', a: 'Live ride progress updates are available inside your Customer Dashboard.' },
    { q: 'Can I request a specific pickup point?', a: 'Yes. Enter the exact pickup point and any useful landmark or location note in your booking.' },
    { q: 'Can I carry luggage in the cab?', a: 'Yes. Normal travel luggage is allowed, subject to the available space in the selected cab.' },
    { q: 'What if my driver is delayed?', a: 'Contact D2Cabs support if your driver is delayed so we can help with the ride status.' },
    { q: 'What should I do if I cannot find my cab?', a: 'Check the shared driver details in your dashboard and call support for immediate pickup help.' },
  ],
  payment: [
    { q: 'What payment options are available?', a: 'You can complete payment securely via UPI, Cards, Net Banking, or Wallets through Razorpay once accepted.' },
    { q: 'Do I need to pay in advance?', a: 'You can choose between paying 25% advance or 100% upfront once your booking is accepted.' },
    { q: 'Can I pay in cash?', a: 'Remaining balance on 25% advance bookings can be settled directly at trip completion.' },
    { q: 'Is online payment secure?', a: 'Yes. All payments run through Razorpay encrypted checkout and we never store card or UPI credentials.' },
    { q: 'Will I receive a payment confirmation?', a: 'Yes, instant confirmation and itemized Trip Receipts are available inside your dashboard.' },
    { q: 'What if I am charged the wrong amount?', a: 'Contact D2Cabs support with your Booking ID and Payment ID so we can resolve it quickly.' },
    { q: 'Are cancellation charges applicable?', a: 'Free cancellation up to 1 hour before departure; terms depend on the booking stage.' },
    { q: 'How can I ask about a refund?', a: 'Contact D2Cabs support with your Booking ID and we will guide you through the refund process.' },
  ],
};

export default function FaqAccordion() {
  const [category, setCategory] = useState('booking');
  const [openIndex, setOpenIndex] = useState(0);

  const items = FAQ_ITEMS[category] || FAQ_ITEMS.booking;

  return (
    <section aria-labelledby="faqHeading" className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-label-sm uppercase tracking-wider text-on-taxi-amber-soft dark:text-taxi-amber font-bold">
            HELP CENTER
          </span>
          <h2 id="faqHeading" className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
            Frequently Asked Questions
          </h2>
        </div>

        <div aria-label="FAQ categories" role="tablist" className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {FAQ_CATEGORIES.map((cat) => {
            const active = cat.key === category;
            return (
              <button
                key={cat.key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setCategory(cat.key);
                  setOpenIndex(0);
                }}
                className={`px-4 py-2 rounded-full text-label-md whitespace-nowrap border transition-colors ${
                  active
                    ? 'bg-navy-brand text-on-navy-brand border-navy-brand dark:bg-taxi-amber dark:text-on-taxi-amber dark:border-taxi-amber'
                    : 'bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border text-light-muted dark:text-dark-muted hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={`${category}-${idx}`}
              className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border overflow-hidden shadow-sm"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant/60 dark:hover:bg-dark-surface-variant/60 transition-colors"
              >
                <span>{item.q}</span>
                <Icon name={isOpen ? 'expand_less' : 'expand_more'} className="text-[20px] shrink-0 text-taxi-amber" />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 pt-3 text-body-sm text-light-muted dark:text-dark-muted border-t border-light-border dark:border-dark-border">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
