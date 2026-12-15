import { useState } from 'react';

const FAQ_CATEGORIES = [
  { key: 'booking', label: 'Booking' },
  { key: 'service', label: 'Services' },
  { key: 'ride', label: 'Your Ride' },
  { key: 'payment', label: 'Payment' },
];

const FAQ_ITEMS = {
  booking: [
    { q: 'Can I book a ride in advance?', a: 'Yes. Select your future date and time in the booking form and submit your request.' },
    { q: 'How do I confirm my booking?', a: 'Submit your booking request with the required trip details and wait for confirmation from D2cabs.' },
    { q: 'Can I modify my booking after confirmation?', a: 'Yes. Contact D2cabs support as early as possible and we will help you with available changes.' },
    { q: 'Can I cancel my booking?', a: 'Yes. Contact D2cabs support as soon as possible to request cancellation and check the applicable terms.' },
    { q: 'What details are needed to book a cab?', a: 'You will need your pickup location, destination, travel date and time, and basic contact details.' },
    { q: 'Can I book a cab for someone else?', a: "Yes. Provide the passenger's correct contact and pickup details while making the booking." },
    { q: 'Can I book a one-way or round trip?', a: 'Yes. Choose the trip type that matches your travel requirement while submitting the booking request.' },
    { q: 'Can I request an outstation cab?', a: 'Yes. Share your route and travel schedule with D2cabs to check available outstation cab options.' },
  ],
  service: [
    { q: 'What cab services does D2cabs offer?', a: 'D2cabs provides convenient cab services for local rides, airport transfers and outstation travel.' },
    { q: 'Do you provide local city rides?', a: 'Yes. You can request a cab for local travel within the city based on cab availability.' },
    { q: 'Do you provide airport transfers?', a: 'Yes. Airport pickup and drop requests are available, including night transfers, subject to cab availability.' },
    { q: 'Can I book an outstation cab?', a: 'Yes. Share your route and travel schedule with D2cabs to check available outstation cab options.' },
    { q: 'Do you offer one-way cab service?', a: 'Yes. You can request a one-way trip when submitting your booking details.' },
    { q: 'Do you offer round-trip cab service?', a: 'Yes. Round-trip requests can be made by selecting the trip type that matches your travel requirement.' },
    { q: 'Can I choose my pickup location?', a: 'Yes. Enter the exact pickup point along with a useful landmark or location note in your booking.' },
    { q: 'Are airport transfers available 24/7?', a: 'Yes. Airport transfer requests are accepted 24/7, subject to cab availability.' },
  ],
  ride: [
    { q: 'Are drivers verified?', a: 'Yes. D2cabs works with verified, experienced drivers and shares cab details before departure.' },
    { q: 'Is airport pickup available at night?', a: 'Yes, airport transfer requests are accepted 24/7, subject to cab availability.' },
    { q: 'How will I receive my cab details?', a: 'Cab and driver details are shared before departure once your ride is confirmed.' },
    { q: 'Can I track my cab?', a: 'Ride tracking or driver updates depend on the booking and available service features.' },
    { q: 'Can I request a specific pickup point?', a: 'Yes. Enter the exact pickup point and any useful landmark or location note in your booking.' },
    { q: 'Can I carry luggage in the cab?', a: 'Yes. Normal travel luggage is allowed, subject to the available space in the selected cab.' },
    { q: 'What if my driver is delayed?', a: 'Contact D2cabs support if your driver is delayed so we can help with the ride status.' },
    { q: 'What should I do if I cannot find my cab?', a: 'Check the shared driver details and contact D2cabs support for assistance with the pickup.' },
  ],
  payment: [
    { q: 'What payment options are available?', a: 'You can complete payment securely using the options shown after your booking is accepted.' },
    { q: 'Do I need to pay in advance?', a: 'Payment requirements can vary by booking. Follow the payment instructions shown after your booking is accepted.' },
    { q: 'Can I pay in cash?', a: 'Cash availability depends on the ride and payment options offered for your confirmed booking.' },
    { q: 'Is online payment secure?', a: 'Yes. Use the secure payment option presented for your booking and avoid sharing payment credentials with anyone.' },
    { q: 'Will I receive a payment confirmation?', a: 'Payment confirmation is provided according to the payment method used for your booking.' },
    { q: 'What if I am charged the wrong amount?', a: 'Contact D2cabs support with your booking and payment details so the amount can be reviewed.' },
    { q: 'Are cancellation charges applicable?', a: 'Cancellation charges, if any, depend on the booking terms applicable to your ride.' },
    { q: 'How can I ask about a refund?', a: 'Contact D2cabs support with your booking details and we will guide you through the applicable refund process.' },
  ],
};

export default function FaqAccordion() {
  const [category, setCategory] = useState('booking');
  const [openIndex, setOpenIndex] = useState(null);

  const items = FAQ_ITEMS[category] || FAQ_ITEMS.booking;

  return (
    <section aria-labelledby="faqHeading" className="d2-section">
      <h2 className="d2-heading" id="faqHeading">
        <span>Frequently Asked Questions</span>
      </h2>

      <div aria-label="FAQ categories" className="faq-category-strip" role="tablist">
        {FAQ_CATEGORIES.map((cat) => {
          const active = cat.key === category;
          return (
            <button
              key={cat.key}
              aria-selected={active}
              className={`faq-cat${active ? ' active' : ''}`}
              role="tab"
              type="button"
              onClick={() => {
                setCategory(cat.key);
                setOpenIndex(null);
              }}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <div className="d2-panel d2-faq">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <details
              key={`${category}-${idx}`}
              data-cat={category}
              open={isOpen}
              onClick={(e) => {
                e.preventDefault();
                setOpenIndex(isOpen ? null : idx);
              }}
            >
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          );
        })}
      </div>
    </section>
  );
}
