import SiteLayout from '../components/SiteLayout';
import { NewsletterSection } from '../components/Footer';

const TEAM = [
  { initials: 'DS', name: 'Devendra Singh', role: 'Founder & CEO' },
  { initials: 'RK', name: 'Rakesh Kumar', role: 'Operations Head' },
  { initials: 'SM', name: 'Sanjay Mehta', role: 'Fleet Manager' },
  { initials: 'AP', name: 'Anita Patil', role: 'Customer Support' },
];

const JOURNEY = [
  {
    title: '2019 — The Beginning',
    desc: 'D2Cabs launched in Indore with a handful of cars and one promise: a cab you can trust.',
  },
  {
    title: '2021 — Going Outstation',
    desc: 'Expanded beyond Indore to outstation trips across Madhya Pradesh and neighbouring cities.',
  },
  {
    title: '2023 — 2000+ Rides',
    desc: 'Crossed 2000+ completed rides with a growing fleet of verified drivers.',
  },
  {
    title: 'Today',
    desc: 'Serving outstation, local rental, airport and corporate travel needs, every single day.',
  },
];

const VISION = [
  {
    icon: '/images/img_n202.png',
    title: 'Vision',
    desc: 'To be the most trusted and customer-loved cab service for safe, simple travel.',
  },
  {
    icon: '/images/img_n203.png',
    title: 'Mission',
    desc: 'To provide reliable, affordable rides through technology and a strong driver community.',
  },
  {
    icon: '/images/img_n204.png',
    title: 'Goals',
    desc: 'Expand across cities, improve customer care, set safer standards for dependable mobility.',
  },
];

export default function About() {
  return (
    <SiteLayout heroTitle="About Us" title="D2Cabs — About Us">
      <section aria-labelledby="aboutHeading" className="d2-section">
        <div className="d2-panel about-story-panel">
          <img alt="D2Cabs cab service" className="about-panel-image" src="/images/img_n201.jpg" />
          <div className="about-panel-text">
            <p>
              D2Cabs is an Indore-based outstation and local cab service built around one idea: your journey is our
              responsibility. We started with a simple goal — give people in Indore a cab service they can trust, with
              clean cars, verified drivers, and fair, transparent pricing.
            </p>
            <p>
              Whether you are heading out of town for a family trip, catching a flight, commuting for work, or just
              need a cab for a few hours around the city, our team works to make the booking simple and the ride
              dependable.
            </p>
            <p>
              Every driver on our platform is verified, and every cab is checked for cleanliness and safety before it
              reaches you. We are a small, local team, and we take that responsibility seriously.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="whyHeading" className="d2-section">
        <h2 className="d2-heading" id="whyHeading">
          <span>Why Choose Us</span>
        </h2>
        <div className="why-grid">
          <div className="why-tile">
            <svg viewBox="0 0 24 24">
              <path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z" />
              <circle cx="12" cy="10" r="2" />
            </svg>
            <b>2000+</b>
            <span>Rides completed</span>
          </div>
          <div className="why-tile">
            <svg viewBox="0 0 24 24">
              <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
            </svg>
            <b>4.9/5</b>
            <span>Customer rating</span>
          </div>
          <div className="why-tile">
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            <b>24/7</b>
            <span>Booking support</span>
          </div>
          <div className="why-tile">
            <svg viewBox="0 0 24 24">
              <path d="M12 3 5 6v5c0 4.6 2.8 8.1 7 10 4.2-1.9 7-5.4 7-10V6l-7-3Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <b>100%</b>
            <span>Verified drivers</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="teamHeading" className="d2-section">
        <h2 className="d2-heading" id="teamHeading">
          <span>Meet Our Team</span>
        </h2>
        <div className="d2-team-grid">
          {TEAM.map((m) => (
            <div key={m.name} className="d2-panel d2-team-card">
              <div className="d2-person-avatar">{m.initials}</div>
              <h3>{m.name}</h3>
              <span>{m.role}</span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="founderHeading" className="d2-section">
        <h2 className="d2-heading" id="founderHeading">
          <span>From Our Founder</span>
        </h2>
        <div className="d2-panel d2-founder-card">
          <div className="d2-person-avatar">UD</div>
          <h3>Upendra Dhakad</h3>
          <span className="d2-founder-role">Founder, D2Cabs</span>
          <p>
            "We started D2Cabs because we wanted Indore to have a cab service we would trust with our own families.
            Every policy we follow — verified drivers, clean cars, fair pricing — comes from that one promise."
          </p>
        </div>
      </section>

      <section aria-labelledby="journeyHeading" className="d2-section">
        <h2 className="d2-heading" id="journeyHeading">
          <span>Our Journey</span>
        </h2>
        <div className="d2-panel d2-journey">
          {JOURNEY.map((step) => (
            <div key={step.title} className="d2-journey-item">
              <b>{step.title}</b>
              <p>{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Our Vision, Mission and Goals" id="ourVisionSection">
        <div className="ov-card">
          <div aria-hidden="true" className="ov-image" />
          <div className="ov-content">
            {VISION.map((row) => (
              <div key={row.title} className="ov-row">
                <div aria-hidden="true" className="ov-icon">
                  <img alt="" className="ov-custom-icon" src={row.icon} />
                </div>
                <div className="ov-copy">
                  <h3>{row.title}</h3>
                  <p>{row.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <NewsletterSection />
    </SiteLayout>
  );
}
