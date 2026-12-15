import { Link } from 'react-router-dom';
import SiteLayout from '../components/SiteLayout';
import TestimonialCarousel from '../components/TestimonialCarousel';
import { NewsletterSection } from '../components/Footer';

const SERVICES = [
  {
    icon: '/images/img_n205.png',
    title: 'Outstation Trips',
    desc: 'One-way or round trips to nearby cities and towns with comfortable rides and flexible travel options and transparent pricing, so every long-distance journey stays relaxed.',
  },
  {
    icon: '/images/img_n206.png',
    title: 'Airport Transfers',
    desc: 'On-time airport pickup and drop with reliable drivers, smooth transfers, and a hassle-free travel experience for every flight schedule.',
  },
  {
    icon: '/images/img_n207.png',
    title: 'Local Rentals',
    desc: 'Hourly or daily rentals for meetings, shopping, sightseeing, and easy travel around the city, with flexible hours to match your plans.',
  },
  {
    icon: '/images/img_n208.png',
    title: 'Corporate Travel',
    desc: 'Reliable rides for business trips and client visits with professional service, flexible schedules, and comfortable travel that keeps your workday on time.',
  },
  {
    icon: '/images/img_n209.png',
    title: 'One-Way Drop',
    desc: 'Convenient one-way rides with simple pricing, comfortable journeys, and no return charges for unused travel, so you only pay for the distance you need.',
  },
  {
    icon: '/images/img_n210.png',
    title: 'Wedding & Events',
    desc: 'Stylish, comfortable cars for weddings and events, celebrations, and special occasions with dependable service that makes every occasion memorable.',
  },
];

export default function Services() {
  return (
    <SiteLayout heroTitle="Services" title="D2Cabs — Services">
      <section aria-labelledby="servicesHeading" className="d2-section">
        <div className="svc-grid">
          {SERVICES.map((svc) => (
            <div key={svc.title} className="svc-card">
              <span className="svc-icon">
                <span
                  className="svc-icon-mask"
                  style={{ WebkitMaskImage: `url(${svc.icon})`, maskImage: `url(${svc.icon})` }}
                />
              </span>
              <h3>{svc.title}</h3>
              <p>{svc.desc}</p>
              <Link to="/#bookingForm">Know More →</Link>
            </div>
          ))}
        </div>
      </section>

      <TestimonialCarousel />
      <NewsletterSection />
    </SiteLayout>
  );
}
