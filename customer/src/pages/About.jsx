import SiteLayout from '../components/SiteLayout';
import { NewsletterSection } from '../components/Footer';
import Icon from '../components/Icon';

const TEAM = [
  { initials: 'DS', name: 'Devendra Singh', role: 'Founder & CEO' },
  { initials: 'RK', name: 'Rakesh Kumar', role: 'Operations Head' },
  { initials: 'SM', name: 'Sanjay Mehta', role: 'Fleet Manager' },
  { initials: 'AP', name: 'Anita Patil', role: 'Customer Support' },
];

const JOURNEY = [
  {
    year: '2019',
    title: 'The Beginning',
    desc: 'D2Cabs launched in Indore with a handful of cars and one promise: a cab you can trust.',
  },
  {
    year: '2021',
    title: 'Going Outstation',
    desc: 'Expanded beyond Indore to outstation trips across Madhya Pradesh and neighbouring cities.',
  },
  {
    year: '2023',
    title: '2000+ Rides',
    desc: 'Crossed 2000+ completed rides with a growing fleet of verified drivers.',
  },
  {
    year: 'Today',
    title: 'All-in-One Mobility',
    desc: 'Serving outstation, local rental, airport and corporate travel needs every single day.',
  },
];

const VISION = [
  {
    icon: 'visibility',
    title: 'Our Vision',
    desc: 'To be the most trusted and customer-loved cab service for safe, simple travel.',
  },
  {
    icon: 'flag',
    title: 'Our Mission',
    desc: 'To provide reliable, affordable rides through technology and a strong driver community.',
  },
  {
    icon: 'workspace_premium',
    title: 'Our Goals',
    desc: 'Expand across cities, improve customer care, and set safer standards for dependable mobility.',
  },
];

const WHY_STATS = [
  { icon: 'local_taxi', val: '2,000+', label: 'Rides completed' },
  { icon: 'star', val: '4.9/5', label: 'Customer rating' },
  { icon: 'support_agent', val: '24/7', label: 'Booking support' },
  { icon: 'verified_user', val: '100%', label: 'Verified drivers' },
];

export default function About() {
  return (
    <SiteLayout
      heroTitle="About Us"
      heroSubtitle="Built in Indore to bring punctual, transparent, and courteous cab travel to Madhya Pradesh."
      heroImage="/images/about-rajwada.jpg"
      title="D2Cabs — About Us"
    >
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-12 space-y-12">
        <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 overflow-hidden rounded-lg bg-light-surface-variant dark:bg-dark-surface-variant">
            <img
              alt="D2Cabs cab service"
              decoding="async"
              loading="lazy"
              src="/images/img_n201.jpg"
              className="w-full h-64 sm:h-72 object-cover"
            />
          </div>
          <div className="lg:col-span-7 space-y-4">
            <span className="text-label-sm uppercase tracking-wider text-on-taxi-amber-soft dark:text-taxi-amber font-bold">
              OUR STORY
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Your Journey. Our Responsibility.
            </h2>
            <p className="text-body-md text-light-muted dark:text-dark-muted">
              D2Cabs is an Indore-based outstation and local cab service built around one idea: your journey is our
              responsibility. We started with a simple goal — give people in Indore a cab service they can trust, with
              clean cars, verified drivers, and fair, transparent pricing.
            </p>
            <p className="text-body-md text-light-muted dark:text-dark-muted">
              Whether you are heading out of town for a family trip, catching a flight, commuting for work, or just
              need a cab for a few hours around the city, every driver on our platform is verified and every cab is
              checked for cleanliness and safety before it reaches you.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {WHY_STATS.map((s) => (
            <div
              key={s.label}
              className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 text-center space-y-2 shadow-sm"
            >
              <div className="w-10 h-10 rounded-md bg-taxi-amber-soft text-on-taxi-amber-soft mx-auto flex items-center justify-center">
                <Icon name={s.icon} className="text-[20px]" />
              </div>
              <div className="font-headline font-bold text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {s.val}
              </div>
              <div className="text-body-sm text-light-muted dark:text-dark-muted">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {VISION.map((item) => (
            <div
              key={item.title}
              className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-6 space-y-3 shadow-sm"
            >
              <div className="w-11 h-11 rounded-md bg-taxi-amber-soft text-on-taxi-amber-soft flex items-center justify-center">
                <Icon name={item.icon} className="text-[22px]" />
              </div>
              <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                {item.title}
              </h3>
              <p className="text-body-sm text-light-muted dark:text-dark-muted">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          <h2 className="font-headline text-headline-md">Our Journey</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {JOURNEY.map((m) => (
              <div
                key={m.year}
                className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 space-y-2 shadow-sm"
              >
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-taxi-amber text-on-taxi-amber text-label-sm font-bold tabular-nums">
                  {m.year}
                </span>
                <h3 className="font-headline font-semibold text-body-lg text-light-on-surface dark:text-dark-on-surface">
                  {m.title}
                </h3>
                <p className="text-body-sm text-light-muted dark:text-dark-muted">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="font-headline text-headline-md">Leadership Team</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TEAM.map((t) => (
              <div
                key={t.name}
                className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-5 flex items-center gap-4 shadow-sm"
              >
                <div className="w-12 h-12 rounded-full bg-navy-brand text-taxi-amber font-headline font-bold flex items-center justify-center shrink-0">
                  {t.initials}
                </div>
                <div>
                  <div className="font-semibold text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {t.name}
                  </div>
                  <div className="text-body-sm text-light-muted dark:text-dark-muted">{t.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <NewsletterSection />
    </SiteLayout>
  );
}
