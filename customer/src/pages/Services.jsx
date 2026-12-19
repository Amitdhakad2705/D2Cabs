import { Link } from 'react-router-dom';
import SiteLayout from '../components/SiteLayout';
import TestimonialCarousel from '../components/TestimonialCarousel';
import { NewsletterSection } from '../components/Footer';
import Icon from '../components/Icon';

const SERVICES = [
  {
    icon: 'route',
    title: 'Outstation Trips',
    desc: 'One-way or round trips to nearby cities and towns with comfortable rides, flexible travel options, and transparent pricing.',
  },
  {
    icon: 'flight_takeoff',
    title: 'Airport Transfers',
    desc: 'On-time airport pickup and drop at Devi Ahilya Bai Holkar Airport (IDR) with reliable drivers and smooth transfers.',
  },
  {
    icon: 'location_city',
    title: 'Local Rentals',
    desc: 'Hourly or daily rentals for meetings, shopping, sightseeing, and easy travel around Indore with flexible hours.',
  },
  {
    icon: 'business_center',
    title: 'Corporate Travel',
    desc: 'Reliable rides for business trips and client visits with professional service, flexible schedules, and GST-ready billing.',
  },
  {
    icon: 'swap_horiz',
    title: 'One-Way Drop',
    desc: 'Convenient one-way intercity rides with transparent pricing and zero return charges — pay only for the distance you travel.',
  },
  {
    icon: 'celebration',
    title: 'Wedding & Events',
    desc: 'Stylish, comfortable cars for weddings, celebrations, and special occasions with dependable chauffeur service.',
  },
];

export default function Services() {
  return (
    <SiteLayout
      heroTitle="Services"
      heroSubtitle="Dependable mobility solutions tailored for Indore commuters, families, and corporate teams."
      title="D2Cabs — Services"
    >
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-12 space-y-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICES.map((svc) => (
            <div
              key={svc.title}
              className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 shadow-sm flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-md bg-taxi-amber-soft text-on-taxi-amber-soft flex items-center justify-center">
                  <Icon name={svc.icon} className="text-[24px]" />
                </div>
                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  {svc.title}
                </h2>
                <p className="text-body-md text-light-muted dark:text-dark-muted">{svc.desc}</p>
              </div>
              <Link
                to="/#bookingForm"
                className="inline-flex items-center gap-1.5 text-label-lg font-semibold text-on-taxi-amber-soft dark:text-taxi-amber hover:underline"
              >
                <span>Book Now</span>
                <Icon name="arrow_forward" className="text-[17px]" />
              </Link>
            </div>
          ))}
        </div>

        <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 sm:p-8 shadow-sm">
          <TestimonialCarousel />
        </div>
      </div>

      <NewsletterSection />
    </SiteLayout>
  );
}
