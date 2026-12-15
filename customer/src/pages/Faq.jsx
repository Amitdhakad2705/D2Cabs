import SiteLayout from '../components/SiteLayout';
import FaqAccordion from '../components/FaqAccordion';
import ContactHelpSection from '../components/ContactHelpSection';
import { NewsletterSection } from '../components/Footer';

export default function Faq() {
  return (
    <SiteLayout heroTitle="FAQ" title="D2Cabs — Frequently Asked Questions">
      <FaqAccordion />
      <ContactHelpSection />
      <NewsletterSection />
    </SiteLayout>
  );
}
