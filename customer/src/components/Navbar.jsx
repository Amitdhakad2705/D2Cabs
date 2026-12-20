import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Icon from './Icon';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About Us' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

function isRouteActive(to, pathname) {
  if (to === '/') return pathname === '/' || pathname === '/index.html';
  return pathname.startsWith(to);
}

export default function Navbar() {
  const { user, openAuth } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const darkMode = theme === 'dark';

  useEffect(() => {
    setMenuOpen(false);
    setHidden(false);
  }, [pathname]);

  useEffect(() => {
    let lastY = window.scrollY || window.pageYOffset || 0;
    let ticking = false;

    function onScroll() {
      const y = window.scrollY || window.pageYOffset || 0;
      if (y <= 16) {
        setHidden(false);
      } else if (y > lastY && y > 80) {
        setHidden(true);
        setMenuOpen(false);
      } else if (y < lastY) {
        setHidden(false);
      }
      lastY = y < 0 ? 0 : y;
      ticking = false;
    }

    function handleScroll() {
      if (!ticking) {
        window.requestAnimationFrame(onScroll);
        ticking = true;
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const firstName = String(user?.name || 'Account').trim().split(/\s+/)[0];

  return (
    <>
      <header
        className={`sticky top-0 z-40 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-sm border-b border-light-border dark:border-dark-border transition-transform duration-300 ease-out no-print ${
          hidden && !menuOpen ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 lg:h-[76px] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="lg:hidden w-11 h-11 rounded flex items-center justify-center border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
          >
            <Icon name={menuOpen ? 'close' : 'menu'} className="text-[22px]" />
          </button>

          <Link to="/" className="flex items-center gap-2.5 sm:gap-3 group">
            <div className="w-9 h-9 lg:w-12 lg:h-12 rounded-lg bg-taxi-amber flex items-center justify-center shrink-0 p-1 lg:p-1.5 transition-transform group-hover:scale-[1.02] shadow-sm overflow-hidden">
              <img alt="D2Cabs logo" src="/images/d2cabs-logo.png" className="w-full h-full object-contain" />
            </div>
            <div className="leading-tight">
              <div className="font-headline font-bold text-[18px] lg:text-[20px] tracking-tight text-light-on-surface dark:text-dark-on-surface">
                D2Cabs
              </div>
              <div className="text-[10px] lg:text-[11px] font-semibold tracking-[0.12em] uppercase text-light-muted dark:text-dark-muted">
                DRIVE TO COMFORT
              </div>
            </div>
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {NAV_LINKS.map((link) => {
            const active = isRouteActive(link.to, pathname);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`px-3.5 py-2 rounded-full text-label-lg transition-colors ${
                  active
                    ? 'bg-taxi-amber-soft text-on-taxi-amber-soft dark:bg-dark-surface-variant dark:text-taxi-amber'
                    : 'text-light-muted dark:text-dark-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Light Mode' : 'Dark Mode'}
            className="w-11 h-11 rounded flex items-center justify-center border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
          >
            <Icon name={darkMode ? 'light_mode' : 'dark_mode'} className="text-[20px]" />
          </button>

          {user ? (
            <Link
              to="/dashboard"
              aria-label="My Account"
              title={user.name || 'My Account'}
              className="flex items-center justify-center sm:justify-start sm:gap-2 w-11 h-11 sm:w-auto sm:h-auto sm:min-h-[44px] sm:pl-1.5 sm:pr-3 rounded-full border border-light-border dark:border-dark-border bg-light-surface-variant/60 dark:bg-dark-surface-variant hover:border-taxi-amber transition-colors shrink-0"
            >
              <span className="w-8 h-8 sm:w-7 sm:h-7 rounded-full bg-navy-brand text-on-navy-brand dark:bg-taxi-amber dark:text-on-taxi-amber flex items-center justify-center shrink-0">
                <Icon name="person" className="text-[18px] sm:text-[17px] leading-none" />
              </span>
              <span className="hidden sm:inline text-label-lg text-light-on-surface dark:text-dark-on-surface">
                {firstName}
              </span>
            </Link>
          ) : (
            <button
              type="button"
              id="authBtn"
              onClick={() => {
                setMenuOpen(false);
                openAuth('login');
              }}
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 min-h-[44px] rounded bg-navy-brand hover:bg-navy-hover text-on-navy-brand dark:bg-taxi-amber dark:hover:bg-taxi-amber-hover dark:text-on-taxi-amber text-label-lg font-semibold transition-colors"
            >
              <Icon name="login" className="text-[18px]" />
              <span>Login</span>
            </button>
          )}
        </div>
      </div>
    </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-navy-brand/60 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <div className="relative w-[300px] max-w-[85vw] bg-light-surface dark:bg-dark-surface h-full flex flex-col justify-between shadow-2xl border-r border-light-border dark:border-dark-border">
            <div>
              <div className="h-16 px-4 border-b border-light-border dark:border-dark-border flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-taxi-amber flex items-center justify-center p-1 overflow-hidden">
                    <img alt="D2Cabs logo" src="/images/d2cabs-logo.png" className="w-full h-full object-contain" />
                  </div>
                  <span className="font-headline font-bold text-[18px] text-light-on-surface dark:text-dark-on-surface">
                    D2Cabs
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-11 h-11 rounded flex items-center justify-center hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface"
                >
                  <Icon name="close" className="text-[22px]" />
                </button>
              </div>
              <nav className="p-4 space-y-1.5" aria-label="Mobile navigation">
                {NAV_LINKS.map((link) => {
                  const active = isRouteActive(link.to, pathname);
                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      onClick={() => setMenuOpen(false)}
                      className={`flex items-center justify-between px-4 min-h-[48px] rounded-md text-label-lg ${
                        active
                          ? 'bg-taxi-amber-soft text-on-taxi-amber-soft dark:bg-dark-surface-variant dark:text-taxi-amber'
                          : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
                      }`}
                    >
                      <span>{link.label}</span>
                      <Icon name="chevron_right" className="text-[18px]" />
                    </Link>
                  );
                })}
                <Link
                  to="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center justify-between px-4 min-h-[48px] rounded-md text-label-lg ${
                    pathname.startsWith('/dashboard')
                      ? 'bg-taxi-amber-soft text-on-taxi-amber-soft dark:bg-dark-surface-variant dark:text-taxi-amber'
                      : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
                  }`}
                >
                  <span>My Account</span>
                  <Icon name="dashboard" className="text-[18px]" />
                </Link>
              </nav>
            </div>
            <div className="p-4 border-t border-light-border dark:border-dark-border space-y-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full min-h-[48px] px-4 rounded-md border border-light-border dark:border-dark-border flex items-center justify-between text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
                <Icon name={darkMode ? 'light_mode' : 'dark_mode'} className="text-[20px]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  if (user) navigate('/dashboard');
                  else openAuth('login');
                }}
                className="w-full min-h-[48px] px-4 rounded-md bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg flex items-center justify-center gap-2 transition-colors"
              >
                <Icon name={user ? 'person' : 'login'} className="text-[18px]" />
                <span>{user ? 'Open Dashboard' : 'Login / Sign Up'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
