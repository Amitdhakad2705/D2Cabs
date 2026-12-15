import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About Us' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const { user, openAuth } = useAuth();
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
        </nav>
      </header>
    </>
  );
}
