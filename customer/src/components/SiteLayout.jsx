import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import AuthModal from './AuthModal';

export default function SiteLayout({
  title,
  heroTitle,
  heroSubtitle,
  heroImage,
  isNonHome = false,
  pageClass = '',
  children,
}) {
  const { pathname } = useLocation();

  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (heroTitle) {
    return (
      <div className={`min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background ${pageClass}`.trim()}>
        <Navbar />
        <section className={`relative bg-navy-brand text-on-navy-brand ${heroImage ? 'py-14 sm:py-16' : 'py-12'} px-4 sm:px-6 overflow-hidden`}>
          {heroImage && (
            <>
              <img
                src={heroImage}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-[center_35%] pointer-events-none"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-navy-brand/80 via-navy-brand/45 to-navy-brand/25 pointer-events-none" />
            </>
          )}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(245,158,11,0.14),transparent_55%)] pointer-events-none" />
          <div className="max-w-7xl mx-auto relative z-10 space-y-2">
            <div className="text-body-sm text-navy-muted flex items-center gap-1.5">
              <Link to="/" className="hover:text-taxi-amber transition-colors">
                Home
              </Link>
              <span>/</span>
              <span className="text-taxi-amber">{heroTitle}</span>
            </div>
            <h1 className="font-headline font-bold text-headline-lg sm:text-[34px]">{heroTitle}</h1>
            {heroSubtitle && (
              <p className="text-body-lg text-navy-muted max-w-2xl">{heroSubtitle}</p>
            )}
          </div>
        </section>
        <main id="d2Homepage" className="flex-1">
          {children}
        </main>
        <Footer />
        <AuthModal />
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background ${pageClass}`.trim()}>
      {!isNonHome && <Navbar />}
      <div className="flex-1 flex flex-col">{children}</div>
      <AuthModal />
    </div>
  );
}
