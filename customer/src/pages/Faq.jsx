import SiteLayout from '../components/SiteLayout';
import FaqAccordion from '../components/FaqAccordion';
import ContactHelpSection from '../components/ContactHelpSection';
import { NewsletterSection } from '../components/Footer';

export default function Faq() {
  return (
    <SiteLayout
      heroTitle="FAQ"
      heroSubtitle="Quick answers about bookings, fares, driver verification, and payments with D2Cabs."
      title="D2Cabs — Frequently Asked Questions"
    >
      <FaqAccordion />
      <ContactHelpSection />
      <NewsletterSection />
    </SiteLayout>
  );
}
