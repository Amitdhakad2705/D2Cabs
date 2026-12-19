import SiteLayout from '../components/SiteLayout';
import ContactHelpSection from '../components/ContactHelpSection';
import { NewsletterSection } from '../components/Footer';

export default function Contact() {
  return (
    <SiteLayout
      heroTitle="Contact Us"
      heroSubtitle="Reach our Indore dispatch hub 24×7 for bookings, corporate tie-ups, or trip assistance."
      title="D2Cabs — Contact Us"
    >
      <ContactHelpSection />

      <section aria-label="D2Cabs location map" className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-12">
        <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border overflow-hidden shadow-sm">
          <div className="p-5 border-b border-light-border dark:border-dark-border flex items-center justify-between gap-4">
            <div>
              <h2 className="font-headline text-headline-sm">Indore Dispatch Hub</h2>
              <p className="text-body-sm text-light-muted dark:text-dark-muted">101 H.S Tower MR9 Indore</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-success-soft text-on-success-soft text-label-sm shrink-0">
              Live 24×7
            </span>
          </div>
          <div className="w-full h-80 sm:h-96 bg-light-surface-variant dark:bg-dark-surface-variant">
            <iframe
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src="https://maps.google.com/maps?q=22.741583,75.900139&t=k&z=18&output=embed"
              title="D2Cabs location on Google Maps satellite view"
              className="w-full h-full border-0"
            />
          </div>
        </div>
      </section>

      <NewsletterSection />
    </SiteLayout>
  );
}
