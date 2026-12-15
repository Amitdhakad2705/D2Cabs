import SiteLayout from '../components/SiteLayout';
import ContactHelpSection from '../components/ContactHelpSection';
import { NewsletterSection } from '../components/Footer';

export default function Contact() {
  return (
    <SiteLayout heroTitle="Contact Us" title="D2Cabs — Contact Us">
      <ContactHelpSection />

      <section aria-label="D2Cabs location map" className="find-us-section">
        <div className="find-us-map-wrap">
          <iframe
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            src="https://maps.google.com/maps?q=22.741583,75.900139&t=k&z=18&output=embed"
            title="D2Cabs location on Google Maps satellite view"
          />
        </div>
      </section>

      <NewsletterSection />
    </SiteLayout>
  );
}
