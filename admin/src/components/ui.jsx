import { useCallback, useEffect, useState } from 'react';

export const inr = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;
export const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—';
export const fmtDateTime = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '—');
export const fmtHeaderToday = () =>
  new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
export const label = (s) => String(s || '').replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

export function Icon({ name, className = 'text-title-md', fill = false }) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-outlined ${className}`}
      style={fill ? { fontVariationSettings: "'FILL' 1" } : undefined}
    >
      {name}
    </span>
  );
}

/** Loads data when the page opens (and again when `deps` change). */
export function useFetch(loader, deps = []) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    loader()
      .then((data) => setState({ data, error: '', loading: false }))
      .catch((e) => setState({ data: null, error: e.message, loading: false }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    run();
  }, [run]);
  return { ...state, reload: run };
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center p-lg overflow-y-auto"
      role="dialog"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className={`w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} max-h-[90vh] flex flex-col rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-xl text-light-on-surface dark:text-dark-on-surface`}
      >
        <div className="px-xl py-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between shrink-0">
          <h3 className="text-title-lg font-title m-0">{title}</h3>
          <button
            aria-label="Close"
            className="w-8 h-8 rounded-sm flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
            type="button"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="p-xl overflow-y-auto flex flex-col gap-md">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label: text, children, hint }) {
  return (
    <label className="flex flex-col gap-xs text-body-sm">
      <span className="text-label-md font-medium text-light-on-surface dark:text-dark-on-surface">{text}</span>
      {children}
      {hint && <small className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{hint}</small>}
    </label>
  );
}

const BADGE_CLS = {
  PENDING: 'bg-warning-container text-on-warning-container',
  CONFIRMED: 'bg-info-container text-on-info-container',
  DRIVER_ASSIGNED: 'bg-info-container text-on-info-container',
  DRIVER_ON_THE_WAY: 'bg-purple-container text-on-purple-container',
  TRIP_STARTED: 'bg-purple-container text-on-purple-container',
  COMPLETED: 'bg-success-container text-on-success-container',
  REJECTED: 'bg-error-container text-on-error-container',
  CANCELLED: 'bg-error-container text-on-error-container',
  NOT_REQUESTED: 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface-variant dark:text-dark-on-surface-variant',
  PARTIALLY_PAID: 'bg-warning-container text-on-warning-container',
  PAID: 'bg-success-container text-on-success-container',
  FAILED: 'bg-error-container text-on-error-container',
  REFUNDED: 'bg-info-container text-on-info-container',
  AVAILABLE: 'bg-success-container text-on-success-container',
  ON_TRIP: 'bg-info-container text-on-info-container',
  OFF_DUTY: 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface-variant dark:text-dark-on-surface-variant',
};

export const Badge = ({ status }) => (
  <span className={`inline-flex items-center px-md py-xs rounded-full text-label-sm font-semibold whitespace-nowrap ${BADGE_CLS[status] || BADGE_CLS.NOT_REQUESTED}`}>
    {label(status)}
  </span>
);

export function Pager({ page, pages, onPage }) {
  if (!pages || pages <= 1) return null;
  return (
    <div className="px-lg py-md border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
      <span className="tabular-nums">Page {page} of {pages}</span>
      <div className="flex items-center gap-xs">
        <button
          className="px-md py-xs rounded-xs border border-light-outline dark:border-dark-outline hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant text-label-sm disabled:opacity-40 disabled:cursor-not-allowed"
          disabled={page <= 1}
          type="button"
          onClick={() => onPage(page - 1)}
        >
          Previous
        </button>
        <button
          className="px-md py-xs rounded-xs border border-light-outline dark:border-dark-outline hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant text-label-sm disabled:opacity-40 disabled:cursor-not-allowed"
          disabled={page >= pages}
          type="button"
          onClick={() => onPage(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export const ErrorText = ({ children }) =>
  children ? (
    <div className="rounded-sm bg-error-container text-on-error-container px-md py-sm text-body-sm font-medium">
      {children}
    </div>
  ) : null;

export const SuccessText = ({ children }) =>
  children ? (
    <div className="rounded-sm bg-success-container text-on-success-container px-md py-sm text-body-sm font-medium">
      {children}
    </div>
  ) : null;

export const Loading = () => (
  <div className="p-2xl flex items-center gap-sm text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
    <Icon name="progress_activity" className="text-title-lg animate-spin text-taxi-amber" />
    <span>Loading…</span>
  </div>
);

export const istDateISO = (offsetDays = 0) => {
  const ms = Date.now() + 5.5 * 3600 * 1000 + offsetDays * 86400 * 1000;
  return new Date(ms).toISOString().slice(0, 10);
};

export const telUrl = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? `tel:+91${digits}` : `tel:+${digits}`;
};

export const whatsappUrl = (phone, text = '') => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
};

export function downloadCsv(filename, headers, rows) {
  const safeCell = (val) => {
    const s = String(val ?? '');
    const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${neutralized.replace(/"/g, '""')}"`;
  };
  const lines = [headers.map(safeCell).join(','), ...rows.map((r) => r.map(safeCell).join(','))];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
