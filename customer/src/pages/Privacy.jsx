import { Link } from 'react-router-dom';
import SiteLayout from '../components/SiteLayout';
import { NewsletterSection } from '../components/Footer';

const PRIVACY_SECTIONS = [
  {
    title: 'Information We Collect',
    items: [
      { label: 'Basic details:', text: 'When you contact us, create an account, or make a booking, we may collect your name, mobile number, email address and other details you choose to provide.' },
      { label: 'Booking details:', text: 'We may collect your pickup point, drop location, travel date, preferred time, trip type, booking history and other information needed to arrange your journey.' },
      { label: 'Location information:', text: 'If location access is enabled, we may use your location to help with pickup, navigation, ride coordination and other location-based features.' },
      { label: 'Payment information:', text: 'If you pay online, payment details are handled through the relevant payment service provider. We may receive transaction information needed to confirm and manage your payment.' },
      { label: 'Device and usage information:', text: 'Our website or app may collect basic technical information such as device type, browser, IP address, pages visited and information about how the service is used.' },
      { label: 'Communication information:', text: 'If you contact our support team, we may keep the messages, call details or other information you provide so that we can understand and resolve your request.' },
    ],
  },
  {
    title: 'How We Use Your Information',
    items: [
      { text: 'We use your information to confirm and manage bookings, arrange your cab and help make sure your trip runs smoothly.' },
      { text: 'We may use your contact details to send booking confirmations, driver or trip updates, important service messages and support responses.' },
      { text: 'Location information may be used to coordinate pickup and drop-off, provide navigation-related features and improve the accuracy of the service.' },
      { text: 'We may use booking and service information to understand what is working well and improve our website, booking experience, customer support and overall service.' },
      { text: 'Where permitted, we may use your details to share relevant offers or updates from D2Cabs. You can choose not to receive promotional communications where an opt-out option is available.' },
    ],
  },
  {
    title: 'How We Share Information',
    items: [
      { text: 'To complete your booking, we may share necessary trip information with the driver or service partner assigned to your journey, such as your name, pickup point, drop location and contact information needed for coordination.' },
      { text: 'We may use trusted service providers for payments, technology, hosting, customer support, communications and other activities that help us operate D2Cabs. They receive only the information reasonably needed for their work.' },
      { text: 'We may share information when required by law, a valid legal request, or to protect the safety, rights and property of D2Cabs, our customers, drivers or other people.' },
      { text: 'We do not sell your personal information simply as a product to third parties.' },
    ],
  },
  {
    title: 'Location and Ride Information',
    items: [
      { text: 'Cab services naturally depend on location information. We may use pickup and drop details to match your booking with the right driver and help complete the journey.' },
      { text: 'Some location features may continue to depend on the permissions you give through your device. You can manage location permissions from your phone settings, although some features may not work properly without them.' },
      { text: 'After a trip, information about the journey may be retained for legitimate purposes such as booking records, customer support, safety, dispute handling and legal or accounting requirements.' },
    ],
  },
  {
    title: 'Payments and Transactions',
    items: [
      { text: 'For online payments, your payment may be processed by a third-party payment provider. D2Cabs does not need to keep your complete card or banking credentials simply to confirm a booking.' },
      { text: 'We may retain transaction references, payment status, booking amount and related records so that we can provide receipts, resolve payment issues and maintain accurate business records.' },
    ],
  },
  {
    title: 'Cookies and Website Technology',
    items: [
      { text: 'Our website may use cookies or similar technologies to remember preferences, understand website usage, improve performance and make the experience more useful.' },
      { text: 'Some cookies may be provided by services we use for analytics, security or website functionality. You can control many cookie settings through your browser.' },
    ],
  },
  {
    title: 'Customer Support and Feedback',
    items: [
      { text: 'When you contact D2Cabs for help, we may use the information you provide to investigate your issue, respond to you and improve our service.' },
      { text: 'If you share feedback, reviews, suggestions or complaints, we may use that information to improve our services and customer experience.' },
    ],
  },
  {
    title: 'Keeping Your Information Safe',
    items: [
      { text: 'We take reasonable technical and organisational steps to protect the information we handle against unauthorised access, misuse, loss or disclosure.' },
      { text: 'Even with appropriate safeguards, no website, app or online transmission can be guaranteed to be completely secure. We continuously aim to improve the way we protect information.' },
    ],
  },
  {
    title: 'How Long We Keep Information',
    items: [
      { text: 'We keep information for as long as it is reasonably needed to provide our services, maintain booking and transaction records, handle support requests, meet legal obligations and protect our legitimate interests.' },
      { text: 'When information is no longer needed for these purposes, we aim to delete it or keep it in a form that no longer directly identifies you, where appropriate.' },
    ],
  },
  {
    title: 'Your Choices and Rights',
    items: [
      { text: 'You can contact us to ask about the personal information we hold about you, subject to applicable law and reasonable verification requirements.' },
      { text: 'If your information is incorrect or outdated, you can ask us to update or correct it.' },
      { text: 'You can ask us about deletion of your information where deletion is legally and operationally possible. Some records may need to be retained for legal, safety, accounting or transaction purposes.' },
      { text: 'You can manage certain device permissions, such as location access, through your phone or browser settings.' },
      { text: 'You may choose not to receive promotional communications where an unsubscribe or opt-out option is provided. Service-related messages may still be sent when they are necessary for your booking or account.' },
    ],
  },
  {
    title: "Children's Privacy",
    items: [
      { text: 'D2Cabs services are intended for users who can legally use the service. We do not knowingly collect personal information from children for independent use of our services where such collection is not permitted.' },
      { text: 'If you believe a child has provided personal information to us inappropriately, please contact us so we can review the situation.' },
    ],
  },
  {
    title: 'Changes to This Privacy Policy',
    items: [
      { text: 'As D2Cabs grows, our services, technology and legal requirements may change. We may update this Privacy Policy from time to time to reflect those changes.' },
      { text: 'When we make an important change, we will take reasonable steps to make the updated policy noticeable on our website. We encourage you to check this page occasionally so you know how your information is being handled.' },
    ],
  },
];

export default function Privacy() {
  return (
    <SiteLayout
      heroTitle="Privacy Policy"
      heroSubtitle="How D2Cabs collects, protects, and uses your booking and contact information."
      title="D2Cabs — Privacy Policy"
    >
      <section aria-labelledby="privacyHeading" className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-12 space-y-6">
        <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 space-y-3 shadow-sm">
          <h2 id="privacyHeading" className="font-headline text-headline-md">
            Your Privacy Matters at D2Cabs
          </h2>
          <p className="text-body-md text-light-muted dark:text-dark-muted">
            At D2Cabs, we believe booking a cab should feel simple and trustworthy. When you use our website or
            services, you may share some personal information with us. This Privacy Policy explains in simple language
            what information we may collect, why we need it, how we use it, and the choices you have. We only use
            information for genuine business and service needs and aim to handle it responsibly.
          </p>
        </div>

        <div className="rounded-lg bg-info-soft/50 dark:bg-dark-surface-variant border border-light-border dark:border-dark-border p-4 text-body-sm text-light-on-surface dark:text-dark-on-surface">
          For more information about India&apos;s data-protection framework, you can read the{' '}
          <a
            href="https://www.meity.gov.in/data-protection-act2023"
            rel="noopener noreferrer"
            target="_blank"
            className="text-info dark:text-taxi-amber underline font-medium"
          >
            Digital Personal Data Protection Act, 2023
          </a>
          .
        </div>

        <div className="space-y-4">
          {PRIVACY_SECTIONS.map((sec) => (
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

          <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 space-y-3 shadow-sm">
            <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Contact D2Cabs
            </h3>
            <ul className="space-y-2 list-disc pl-5 text-body-md text-light-muted dark:text-dark-muted">
              <li>
                If you have a question, concern or request about this Privacy Policy or the way we handle your
                information, please contact the{' '}
                <Link to="/contact" className="text-info dark:text-taxi-amber underline font-medium">
                  D2Cabs team
                </Link>{' '}
                at <strong className="text-light-on-surface dark:text-dark-on-surface">d2cabs@gmail.com</strong> or{' '}
                <strong className="text-light-on-surface dark:text-dark-on-surface">+91 88896 33535</strong>.
              </li>
              <li>We will try to understand your concern and respond as reasonably and clearly as possible.</li>
            </ul>
          </div>
        </div>
      </section>

      <NewsletterSection />
    </SiteLayout>
  );
}
