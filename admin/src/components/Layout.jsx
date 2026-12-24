import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { Icon, fmtHeaderToday } from './ui';

function playAlertTone() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Ignore audio context autoplay errors
  }
}

const NAV = [
  ['/', 'dashboard', 'Dashboard'],
  ['/bookings', 'receipt_long', 'Bookings'],
  ['/customers', 'group', 'Customers'],
  ['/cabs', 'directions_car', 'Cabs'],
  ['/drivers', 'badge', 'Drivers'],
  ['/coupons', 'local_offer', 'Promo Codes'],
  ['/inquiries', 'contact_mail', 'Inquiries'],
  ['/payments', 'payments', 'Payments'],
  ['/feedback', 'star', 'Feedback'],
  ['/notifications', 'notifications', 'Notifications'],
  ['/reports', 'bar_chart', 'Reports'],
  ['/settings', 'settings', 'Settings'],
];

const TITLES = {
  '/': 'Dashboard',
  '/bookings': 'Bookings',
  '/customers': 'Customers',
  '/cabs': 'Cabs & Pricing',
  '/drivers': 'Drivers',
  '/coupons': 'Promo Codes',
  '/inquiries': 'Inquiries & Leads',
  '/payments': 'Payments',
  '/feedback': 'Feedback & Ratings',
  '/notifications': 'Notifications',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

const navBase = 'flex items-center justify-between gap-md px-md py-sm rounded-sm transition-colors duration-state-change';
const navActive = 'bg-taxi-amber text-on-taxi-amber font-label font-semibold';
const navIdle = 'text-navy-sidebar-muted hover:bg-navy-sidebar-hover hover:text-on-navy-sidebar';

function getInitials(name) {
  const parts = String(name || 'A').trim().split(/\s+/);
  return (parts[0]?.[0] || 'A') + (parts[1]?.[0] || '');
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [newInquiries, setNewInquiries] = useState(0);
  const [newAlertBanner, setNewAlertBanner] = useState(false);
  const prevPendingRef = useRef(null);
  const [quickQ, setQuickQ] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    let stop = false;
    const tick = () => {
      api.get('/admin/notifications').then((r) => !stop && setUnread(r.unread || 0)).catch(() => {});
      api
        .get('/admin/inquiries?limit=1')
        .then((r) => !stop && setNewInquiries(r.newCount || 0))
        .catch(() => {});
      api
        .get('/admin/dashboard')
        .then((r) => {
          if (stop) return;
          const nextPending = r.stats?.pendingRequests || 0;
          if (prevPendingRef.current !== null && nextPending > prevPendingRef.current) {
            setNewAlertBanner(true);
            playAlertTone();
          }
          prevPendingRef.current = nextPending;
          setPendingCount(nextPending);
        })
        .catch(() => {});
    };
    tick();
    const id = setInterval(tick, 30000);
    window.addEventListener('admin-notifications-changed', tick);
    window.addEventListener('admin-bookings-changed', tick);
    return () => {
      stop = true;
      clearInterval(id);
      window.removeEventListener('admin-notifications-changed', tick);
      window.removeEventListener('admin-bookings-changed', tick);
    };
  }, []);

  function toggleDark() {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('d2cabs-admin-dark', isDark ? '1' : '0');
    setDark(isDark);
  }

  const pageTitle = pathname.startsWith('/bookings/') ? 'Booking Detail' : TITLES[pathname] || 'D2Cabs Admin';

  return (
    <div className="min-h-screen flex bg-light-background dark:bg-dark-background">
      {menuOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-navy-sidebar text-on-navy-sidebar flex flex-col justify-between border-r border-navy-sidebar-border transform transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="h-16 px-xl flex items-center justify-between gap-md border-b border-navy-sidebar-border">
            <div className="flex items-center gap-md">
              <div className="w-9 h-9 rounded-sm bg-taxi-amber text-on-taxi-amber flex items-center justify-center p-1 overflow-hidden shrink-0">
                <img alt="D2Cabs logo" src="/images/d2cabs-logo.png" className="w-full h-full object-contain" />
              </div>
              <div>
                <div className="text-title-md font-title text-on-navy-sidebar leading-none">D2Cabs</div>
                <div className="text-label-sm text-navy-sidebar-muted mt-xs">Operations Console</div>
              </div>
            </div>
            <button
              aria-label="Close navigation"
              className="lg:hidden w-8 h-8 rounded-sm flex items-center justify-center text-navy-sidebar-muted hover:text-on-navy-sidebar"
              type="button"
              onClick={() => setMenuOpen(false)}
            >
              <Icon name="close" />
            </button>
          </div>

          <nav aria-label="Main navigation" className="p-md flex flex-col gap-xs" onClick={() => setMenuOpen(false)}>
            {NAV.map(([to, icon, text]) => (
              <NavLink
                key={to}
                className={({ isActive }) => `${navBase} ${isActive ? navActive : navIdle}`}
                end={to === '/'}
                to={to}
              >
                <span className="flex items-center gap-md">
                  <Icon name={icon} className="text-title-md" />
                  <span className="text-label-md">{text}</span>
                </span>
                {to === '/notifications' && unread > 0 && (
                  <span className="inline-flex items-center justify-center min-w-6 h-6 px-xs rounded-full bg-error text-on-error text-label-sm font-semibold tabular-nums">
                    {unread}
                  </span>
                )}
                {to === '/inquiries' && newInquiries > 0 && (
                  <span className="inline-flex items-center justify-center min-w-6 h-6 px-xs rounded-full bg-taxi-amber text-on-taxi-amber text-label-sm font-semibold tabular-nums">
                    {newInquiries}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-md border-t border-navy-sidebar-border flex flex-col gap-sm">
          <div className="flex items-center gap-md px-sm py-xs">
            <div className="w-9 h-9 rounded-full bg-navy-sidebar-hover text-taxi-amber flex items-center justify-center font-label text-label-md font-semibold shrink-0 uppercase">
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0">
              <div className="text-label-md text-on-navy-sidebar truncate">{user?.name || 'Admin'}</div>
              <div className="text-label-sm text-navy-sidebar-muted truncate">{user?.email || 'Operations'}</div>
            </div>
          </div>
          <button
            className="flex items-center gap-md px-md py-sm rounded-sm text-navy-sidebar-muted hover:bg-navy-sidebar-hover hover:text-on-navy-sidebar transition-colors duration-state-change text-left"
            type="button"
            onClick={logout}
          >
            <Icon name="logout" className="text-title-md" />
            <span className="text-label-md">Log out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print h-16 bg-light-surface dark:bg-dark-surface border-b border-light-outline-variant dark:border-dark-outline-variant px-md sm:px-lg lg:px-2xl flex items-center justify-between gap-sm sm:gap-md sticky top-0 z-20">
          <div className="flex items-center gap-sm sm:gap-md min-w-0">
            <button
              aria-label="Open navigation"
              className="lg:hidden w-10 h-10 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant shrink-0"
              type="button"
              onClick={() => setMenuOpen(true)}
            >
              <Icon name="menu" />
            </button>
            <h1 className="font-headline text-title-md sm:text-headline-md text-light-on-surface dark:text-dark-on-surface truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-sm lg:gap-md shrink-0">
            <form
              className="hidden md:flex items-center relative w-60 lg:w-72"
              onSubmit={(e) => {
                e.preventDefault();
                const term = quickQ.trim();
                navigate(term ? `/bookings?q=${encodeURIComponent(term)}` : '/bookings');
              }}
            >
              <Icon
                name="search"
                className="text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                aria-label="Quick search bookings"
                className="pl-8 pr-md py-xs h-9 text-body-sm"
                placeholder="Quick search ID or phone…"
                type="search"
                value={quickQ}
                onChange={(e) => setQuickQ(e.target.value)}
              />
            </form>

            {pendingCount > 0 && (
              <Link
                className="inline-flex items-center gap-xs px-2.5 sm:px-md py-1 rounded-full bg-warning-container text-on-warning-container text-label-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                title="Pending booking requests awaiting approval"
                to="/bookings?status=PENDING"
              >
                <Icon name="notification_important" className="text-[16px]" />
                <span className="tabular-nums">{pendingCount} Pending</span>
              </Link>
            )}

            <span className="hidden xl:inline text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {fmtHeaderToday()}
            </span>
            <button
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-9 h-9 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
              type="button"
              onClick={toggleDark}
            >
              <Icon name={dark ? 'light_mode' : 'dark_mode'} />
            </button>
          </div>
        </header>

        <main className="p-lg lg:p-2xl flex-1">
          {newAlertBanner && (
            <div className="no-print mb-lg p-md rounded-md bg-warning-container border border-taxi-amber text-on-warning-container flex flex-wrap items-center justify-between gap-md">
              <div className="flex items-center gap-sm text-body-sm font-semibold">
                <Icon name="notifications_active" className="text-[20px] text-taxi-amber" />
                <span>New booking request received! ({pendingCount} pending approval)</span>
              </div>
              <div className="flex items-center gap-sm">
                <Link
                  className="px-md py-xs rounded-sm bg-taxi-amber text-on-taxi-amber text-label-sm font-semibold"
                  to="/bookings?status=PENDING"
                  onClick={() => setNewAlertBanner(false)}
                >
                  Review now
                </Link>
                <button
                  aria-label="Dismiss alert"
                  className="p-1 rounded-sm hover:opacity-75"
                  type="button"
                  onClick={() => setNewAlertBanner(false)}
                >
                  <Icon name="close" className="text-[18px]" />
                </button>
              </div>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
