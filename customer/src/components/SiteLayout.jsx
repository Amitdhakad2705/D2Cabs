import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import AuthModal from './AuthModal';

export default function SiteLayout({ title, heroTitle, isNonHome = false, pageClass = '', children }) {
  const { pathname } = useLocation();

  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (heroTitle) {
    return (
      <div className={`page-shell d2-subpage ${pageClass}`.trim()}>
        <Navbar />
        <div className="faq-page source-style-page">
          <section className="faq-hero">
            <div className="faq-content">
              <h1>{heroTitle}</h1>
            </div>
          </section>
          <main id="d2Homepage">{children}</main>
          <Footer />
        </div>
        <AuthModal />
      </div>
    );
  }

  return (
    <div className={`page-shell d2-home-page ${pageClass}`.trim()}>
      <div className={`phone${isNonHome ? ' d2-non-home-phone' : ''}`}>
        {!isNonHome && <Navbar />}
        {children}
      </div>
      <AuthModal />
    </div>
  );
}
