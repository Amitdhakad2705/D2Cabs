import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About Us' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

function ThemeIcon({ theme }) {
  if (theme === 'dark') {
    return (
      <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="2" />
        <path
          d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2"
        />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

export default function Navbar() {
  const { user, openAuth } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);

  const navRef = useRef(null);
  const menuBtnRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
    setHidden(false);
  }, [pathname]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (
        menuOpen &&
        navRef.current &&
        !navRef.current.contains(e.target) &&
        menuBtnRef.current &&
        !menuBtnRef.current.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [menuOpen]);

  useEffect(() => {
    let lastY = window.scrollY || window.pageYOffset || 0;
    let ticking = false;

    function onScroll() {
      const y = window.scrollY || window.pageYOffset || 0;
      if (y > lastY && y > 80) {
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
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <header aria-label="D2Cabs header" className={`faq-header${hidden ? ' d2-header-hidden' : ''}`}>
        <button
          ref={menuBtnRef}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          className="faq-header-menu"
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            {menuOpen ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>

        <nav aria-label="Quick navigation" className="d2-desktop-links">
          {NAV_LINKS.map((item) => {
            const isActive =
              item.to === '/' ? pathname === '/' || pathname === '/index.html' : pathname.startsWith(item.to);
            return (
              <Link key={item.to} className={isActive ? 'active' : undefined} to={item.to}>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Link aria-label="D2Cabs home" className="faq-header-brand" to="/">
          <span className="faq-header-logo">D2Cabs</span>
          <small>DRIVE TO COMFORT</small>
        </Link>

        <div className="d2-header-actions">
          <button
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="d2-theme-btn"
            title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            type="button"
            onClick={toggleTheme}
          >
            <ThemeIcon theme={theme} />
          </button>

          <button
            aria-label={user ? 'My Account' : 'Login or Sign up'}
            className={`faq-header-cta-right${user ? ' is-logged-in' : ''}`}
            id="authBtn"
            title={user ? user.name || 'My Account' : 'Login'}
            type="button"
            onClick={() => {
              setMenuOpen(false);
              if (user) {
                navigate('/dashboard');
              } else {
                openAuth('login');
              }
            }}
          >
            {user ? (
              <svg aria-hidden="true" className="d2-account-icon" fill="none" viewBox="0 0 24 24">
                <circle cx="12" cy="8.5" r="4" stroke="currentColor" strokeWidth="2.1" />
                <path
                  d="M4.5 20c0-3.6 3.36-6.2 7.5-6.2s7.5 2.6 7.5 6.2"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="2.1"
                />
              </svg>
            ) : (
              <>
                <svg aria-hidden="true" className="d2-login-icon" fill="none" viewBox="0 0 24 24">
                  <path
                    d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.1"
                  />
                  <path
                    d="M10 17l5-5-5-5M15 12H3"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.1"
                  />
                </svg>
                <span>Login</span>
              </>
            )}
          </button>
        </div>

        <nav
          ref={navRef}
          aria-label="Primary navigation"
          className={`faq-header-nav${menuOpen ? ' d2-menu-open' : ''}`}
          hidden={!menuOpen}
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              item.to === '/' ? pathname === '/' || pathname === '/index.html' : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                className={isActive ? 'active' : undefined}
                to={item.to}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            );
          })}
          {user && (
            <Link
              className={pathname.startsWith('/dashboard') ? 'active' : undefined}
              to="/dashboard"
              onClick={() => setMenuOpen(false)}
            >
              My Account
            </Link>
          )}
          <button className="d2-mobile-theme-btn" type="button" onClick={toggleTheme}>
            <ThemeIcon theme={theme} />
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </nav>
      </header>
    </>
  );
}
