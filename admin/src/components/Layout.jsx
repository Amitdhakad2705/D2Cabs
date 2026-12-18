import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { Icon, fmtHeaderToday } from './ui';

const NAV = [
  ['/', 'dashboard', 'Dashboard'],
  ['/bookings', 'receipt_long', 'Bookings'],
  ['/customers', 'group', 'Customers'],
  ['/cabs', 'directions_car', 'Cabs'],
  ['/drivers', 'badge', 'Drivers'],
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
  const [unread, setUnread] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    let stop = false;
    const tick = () => api.get('/admin/notifications').then((r) => !stop && setUnread(r.unread || 0)).catch(() => {});
    tick();
    const id = setInterval(tick, 30000);
    window.addEventListener('admin-notifications-changed', tick);
    return () => {
      stop = true;
      clearInterval(id);
      window.removeEventListener('admin-notifications-changed', tick);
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
        className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-navy-sidebar text-on-navy-sidebar flex flex-col justify-between border-r border-navy-sidebar-border transform transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="h-16 px-xl flex items-center justify-between gap-md border-b border-navy-sidebar-border">
            <div className="flex items-center gap-md">
              <div className="w-9 h-9 rounded-sm bg-taxi-amber text-on-taxi-amber flex items-center justify-center shrink-0">
                <Icon name="local_taxi" className="text-title-lg" />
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
        <header className="h-16 bg-light-surface dark:bg-dark-surface border-b border-light-outline-variant dark:border-dark-outline-variant px-lg lg:px-2xl flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-md min-w-0">
            <button
              aria-label="Open navigation"
              className="lg:hidden w-9 h-9 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant"
              type="button"
              onClick={() => setMenuOpen(true)}
            >
              <Icon name="menu" />
            </button>
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-md lg:gap-lg shrink-0">
            <span className="hidden sm:inline text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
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
          <Outlet />
        </main>
      </div>
    </div>
  );
}
