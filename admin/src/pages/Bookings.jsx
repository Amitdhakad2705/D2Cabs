import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, qs } from '../api';
import ManualBookingModal from '../components/ManualBookingModal';
import {
  Badge,
  ErrorText,
  Field,
  Icon,
  Loading,
  Modal,
  Pager,
  downloadCsv,
  fmtDate,
  inr,
  istDateISO,
  label,
  telUrl,
  useFetch,
  whatsappUrl,
} from '../components/ui';

const TABS = [
  ['', 'All'],
  ['PENDING', 'Pending'],
  ['CONFIRMED', 'Confirmed'],
  ['DRIVER_ASSIGNED', 'Driver assigned'],
  ['DRIVER_ON_THE_WAY,TRIP_STARTED', 'Ongoing'],
  ['COMPLETED', 'Completed'],
  ['CANCELLED', 'Cancelled'],
  ['REJECTED', 'Rejected'],
];

function QuickRejectModal({ booking, onDone, onClose }) {
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!reason.trim()) return setErr('Please write a reason.');
    setBusy(true);
    setErr('');
    try {
      await api.post(`/admin/bookings/${booking._id}/reject`, { reason: reason.trim() });
      window.dispatchEvent(new Event('admin-bookings-changed'));
      onDone();
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  return (
    <Modal title={`Reject ${booking.bookingId}`} onClose={onClose}>
      <form className="flex flex-col gap-md" onSubmit={submit}>
        <Field label="Reason (the customer will see this)">
          <textarea autoFocus rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <ErrorText>{err}</ErrorText>
        <div className="flex justify-end gap-sm pt-sm">
          <button
            className="px-lg py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-lg"
            type="button"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="px-lg py-sm rounded-sm bg-error text-on-error text-label-lg font-semibold disabled:opacity-50"
            disabled={busy}
            type="submit"
          >
            {busy ? 'Rejecting…' : 'Reject booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Bookings() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const search = params.get('q') || '';
  const serviceType = params.get('service') || '';
  const dateFilter = params.get('date') || ''; // '' | 'today' | 'tomorrow'
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [q, setQ] = useState(search);
  const [actionBusyId, setActionBusyId] = useState('');
  const [actionErr, setActionErr] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    setQ(search);
  }, [search]);

  function updateParams(patch) {
    const cur = {
      status,
      q: search,
      service: serviceType,
      date: dateFilter,
      page: page > 1 ? String(page) : '',
      ...patch,
    };
    const next = {};
    if (cur.status) next.status = cur.status;
    if (cur.q) next.q = cur.q;
    if (cur.service) next.service = cur.service;
    if (cur.date) next.date = cur.date;
    if (cur.page && Number(cur.page) > 1) next.page = String(cur.page);
    setParams(next);
  }

  useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = q.trim();
      if (trimmed !== search) {
        updateParams({ q: trimmed, page: '' });
      }
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, search]);

  const dateIso = dateFilter === 'today' ? istDateISO(0) : dateFilter === 'tomorrow' ? istDateISO(1) : '';
  const { data, error, loading, reload } = useFetch(
    () =>
      api.get(
        `/admin/bookings${qs({
          status,
          serviceType,
          from: dateIso,
          to: dateIso,
          q: search,
          page,
        })}`
      ),
    [status, serviceType, dateIso, search, page]
  );

  const count = (key) =>
    key
      ? key.split(',').reduce((n, k) => n + ((data && data.counts[k]) || 0), 0)
      : data
        ? Object.values(data.counts).reduce((a, b) => a + b, 0)
        : 0;

  async function quickApprove(b) {
    setActionBusyId(b._id);
    setActionErr('');
    try {
      await api.post(`/admin/bookings/${b._id}/approve`, {});
      window.dispatchEvent(new Event('admin-bookings-changed'));
      reload();
    } catch (e) {
      setActionErr(e.message);
    } finally {
      setActionBusyId('');
    }
  }

  function handleExportCsv() {
    if (!data?.bookings?.length) return;
    const headers = [
      'Booking ID',
      'Customer',
      'Phone',
      'Service',
      'Trip Type',
      'Pickup',
      'Drop',
      'Journey Date',
      'Journey Time',
      'Cab',
      'Total Fare (INR)',
      'Paid (INR)',
      'Status',
      'Payment Status',
    ];
    const rows = data.bookings.map((b) => [
      b.bookingId,
      b.customerDetails?.name || '',
      b.customerDetails?.phone || '',
      label(b.serviceType),
      b.tripType === 'round_trip' ? 'Round trip' : 'One way',
      b.pickup?.address || '',
      b.drop?.address || '',
      fmtDate(b.journeyDate),
      b.journeyTime || '',
      b.cabId?.name || '',
      Math.round(b.fare?.finalAmount || 0),
      Math.round(b.paidAmount || 0),
      label(b.bookingStatus),
      label(b.paymentStatus),
    ]);
    downloadCsv(`d2cabs-bookings-${istDateISO(0)}.csv`, headers, rows);
  }

  return (
    <div className="flex flex-col gap-xl">
      <div aria-label="Booking status filter" className="flex flex-wrap items-center gap-sm" role="tablist">
        {TABS.map(([key, text]) => {
          const active = status === key;
          return (
            <button
              key={text}
              className={`inline-flex items-center gap-xs px-md py-sm rounded-full text-label-sm transition-colors ${
                active
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                  : 'bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
              }`}
              type="button"
              onClick={() => {
                updateParams({ status: key, page: '' });
              }}
            >
              <span>{text}</span>
              {data && <span className="tabular-nums opacity-80">{count(key)}</span>}
            </button>
          );
        })}
      </div>

      <ErrorText>{error || actionErr}</ErrorText>

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
        <div className="p-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-col lg:flex-row lg:items-center lg:justify-between gap-md">
          <div className="flex flex-wrap items-center gap-sm w-full lg:flex-1 min-w-0">
            <form
              className="flex items-center gap-sm w-full sm:w-auto sm:min-w-[300px] lg:max-w-md"
              onSubmit={(e) => {
                e.preventDefault();
                updateParams({ q: q.trim(), page: '' });
              }}
            >
              <div className="relative flex-1 min-w-0">
                <Icon
                  className="text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  name="search"
                />
                <input
                  className="w-full pl-9 pr-8 py-sm"
                  placeholder="Search ID, name or phone…"
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                {q && (
                  <button
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"
                    type="button"
                    onClick={() => {
                      setQ('');
                      updateParams({ q: '', page: '' });
                    }}
                  >
                    <Icon name="close" className="text-[16px]" />
                  </button>
                )}
              </div>
              <button
                className="px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-md font-semibold shrink-0"
                type="submit"
              >
                Search
              </button>
            </form>

            <select
              aria-label="Filter by service type"
              className="flex-1 sm:flex-none w-auto min-w-[140px] py-sm px-md"
              value={serviceType}
              onChange={(e) => {
                updateParams({ service: e.target.value, page: '' });
              }}
            >
              <option value="">All services</option>
              <option value="outstation">Outstation</option>
              <option value="local">Local</option>
              <option value="airport">Airport</option>
            </select>

            <select
              aria-label="Filter by trip date"
              className="flex-1 sm:flex-none w-auto min-w-[130px] py-sm px-md"
              value={dateFilter}
              onChange={(e) => {
                updateParams({ date: e.target.value, page: '' });
              }}
            >
              <option value="">All dates</option>
              <option value="today">Today</option>
              <option value="tomorrow">Tomorrow</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-sm w-full lg:w-auto shrink-0">
            {data && (
              <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                Showing {data.bookings.length} of {data.total}
              </span>
            )}
            <div className="flex flex-wrap items-center gap-sm">
              <button
                className="inline-flex items-center gap-xs px-md py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-md hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant disabled:opacity-40"
                disabled={!data?.bookings?.length}
                type="button"
                onClick={handleExportCsv}
              >
                <Icon name="download" className="text-[17px]" />
                <span>Export CSV</span>
              </button>
              <button
                className="inline-flex items-center gap-xs px-md py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-md font-semibold"
                type="button"
                onClick={() => setShowCreate(true)}
              >
                <Icon name="add" className="text-[17px]" />
                <span>New booking</span>
              </button>
            </div>
          </div>
        </div>

        {loading && !data ? (
          <Loading />
        ) : (
          data && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-light-surface-variant dark:bg-dark-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <tr>
                      <th className="pl-md pr-sm py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">Booking ID</th>
                      <th className="px-sm py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Customer</th>
                      <th className="px-sm py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Route</th>
                      <th className="px-sm py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">Trip date</th>
                      <th className="px-sm py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Cab</th>
                      <th className="px-sm py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Fare</th>
                      <th className="px-sm py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Status</th>
                      <th className="pl-sm pr-md py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {data.bookings.length === 0 && (
                      <tr>
                        <td className="p-xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" colSpan={8}>
                          No bookings found.
                        </td>
                      </tr>
                    )}
                    {data.bookings.map((b) => {
                      const phoneHref = telUrl(b.customerDetails?.phone);
                      const waHref = whatsappUrl(
                        b.customerDetails?.phone,
                        `Hello ${b.customerDetails?.name || ''}, regarding your D2Cabs booking ${b.bookingId} (${b.pickup?.address} → ${b.drop?.address}).`
                      );
                      const busyRow = actionBusyId === b._id;
                      return (
                        <tr
                          key={b._id}
                          className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low cursor-pointer"
                          onClick={() => navigate(`/bookings/${b._id}`)}
                        >
                          <td className="pl-md pr-sm py-md font-mono text-label-sm font-semibold whitespace-nowrap">
                            <Link
                              className="text-info dark:text-taxi-amber hover:underline"
                              to={`/bookings/${b._id}`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {b.bookingId}
                            </Link>
                          </td>
                          <td className="px-sm py-md">
                            <div className="text-body-sm font-medium whitespace-nowrap">{b.customerDetails.name}</div>
                            <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums whitespace-nowrap">
                              {b.customerDetails.phone}
                            </div>
                          </td>
                          <td className="px-sm py-md text-body-sm max-w-[140px]">
                            <div className="truncate" title={b.pickup.address}>{b.pickup.address}</div>
                            <div className="truncate text-light-on-surface-variant dark:text-dark-on-surface-variant" title={b.drop.address}>
                              → {b.drop.address}
                            </div>
                          </td>
                          <td className="px-sm py-md tabular-nums text-label-sm whitespace-nowrap">
                            <div className="font-medium text-light-on-surface dark:text-dark-on-surface">{fmtDate(b.journeyDate)}</div>
                            <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{b.journeyTime}</div>
                          </td>
                          <td className="px-sm py-md text-label-sm whitespace-nowrap">
                            <div className="font-medium text-light-on-surface dark:text-dark-on-surface">{b.cabId ? b.cabId.name : '—'}</div>
                            <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {label(b.serviceType)}
                            </div>
                          </td>
                          <td className="px-sm py-md text-right tabular-nums whitespace-nowrap">
                            <div className="text-body-sm font-semibold">{inr(b.fare.finalAmount)}</div>
                            <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              paid {inr(b.paidAmount)}
                            </div>
                          </td>
                          <td className="px-sm py-md">
                            <div className="flex flex-col items-start gap-xs">
                              <Badge status={b.bookingStatus} />
                              <Badge status={b.paymentStatus} />
                            </div>
                          </td>
                          <td className="pl-sm pr-md py-md whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1">
                              {b.bookingStatus === 'PENDING' && (
                                <>
                                  <button
                                    aria-label={`Approve ${b.bookingId}`}
                                    className="w-7 h-7 rounded-xs bg-success-container text-on-success-container hover:opacity-85 flex items-center justify-center disabled:opacity-50"
                                    disabled={busyRow}
                                    title="Approve & ask for payment"
                                    type="button"
                                    onClick={() => quickApprove(b)}
                                  >
                                    <Icon name="check" className="text-[16px]" />
                                  </button>
                                  <button
                                    aria-label={`Reject ${b.bookingId}`}
                                    className="w-7 h-7 rounded-xs bg-error-container text-on-error-container hover:opacity-85 flex items-center justify-center disabled:opacity-50"
                                    disabled={busyRow}
                                    title="Reject booking"
                                    type="button"
                                    onClick={() => setRejectTarget(b)}
                                  >
                                    <Icon name="close" className="text-[16px]" />
                                  </button>
                                </>
                              )}
                              {phoneHref && (
                                <a
                                  aria-label={`Call ${b.customerDetails.name}`}
                                  className="w-7 h-7 rounded-xs border border-light-outline-variant dark:border-dark-outline-variant hover:border-taxi-amber flex items-center justify-center text-light-on-surface dark:text-dark-on-surface"
                                  href={phoneHref}
                                  title="Call customer"
                                >
                                  <Icon name="call" className="text-[15px]" />
                                </a>
                              )}
                              {waHref && (
                                <a
                                  aria-label={`WhatsApp ${b.customerDetails.name}`}
                                  className="w-7 h-7 rounded-xs border border-light-outline-variant dark:border-dark-outline-variant hover:border-success text-success flex items-center justify-center"
                                  href={waHref}
                                  rel="noreferrer"
                                  target="_blank"
                                  title="WhatsApp customer"
                                >
                                  <Icon name="chat" className="text-[15px]" />
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pager page={data.page} pages={data.pages} onPage={(p) => updateParams({ page: p > 1 ? String(p) : '' })} />
            </>
          )
        )}
      </section>

      {rejectTarget && (
        <QuickRejectModal
          booking={rejectTarget}
          onClose={() => setRejectTarget(null)}
          onDone={() => {
            setRejectTarget(null);
            reload();
          }}
        />
      )}
      {showCreate && (
        <ManualBookingModal
          onClose={() => setShowCreate(false)}
          onCreated={(created) => {
            setShowCreate(false);
            reload();
            if (created?._id) navigate(`/bookings/${created._id}`);
          }}
        />
      )}
    </div>
  );
}
