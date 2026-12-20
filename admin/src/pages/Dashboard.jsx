import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { ErrorText, Icon, Loading, fmtDate, inr, useFetch } from '../components/ui';

function buildRevenueChart(rows) {
  const slice = rows.slice(-7);
  if (!slice.length) return null;
  const max = Math.max(1, ...slice.map((r) => r.revenue || 0));
  const peak = Math.max(...slice.map((r) => r.revenue || 0));
  const pts = slice.map((r, i) => {
    const x = slice.length === 1 ? 180 : 14 + (i / (slice.length - 1)) * 332;
    const y = 122 - ((r.revenue || 0) / max) * 90;
    return { x: Math.round(x), y: Math.round(y), label: r.period.slice(-5) };
  });
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const area = `${line} L ${pts[pts.length - 1].x} 135 L ${pts[0].x} 135 Z`;
  const last = pts[pts.length - 1];
  return { pts, line, area, peak, last };
}

function buildBarChart(rows) {
  const slice = rows.slice(-7);
  if (!slice.length) return null;
  const max = Math.max(1, ...slice.map((r) => Math.max(r.completed || 0, r.cancelled || 0)));
  return slice.map((r, i) => {
    const baseX = slice.length === 1 ? 165 : 14 + (i / Math.max(1, slice.length - 1)) * 300;
    const compH = Math.max(r.completed ? 4 : 0, Math.round(((r.completed || 0) / max) * 96));
    const cancH = Math.max(r.cancelled ? 4 : 0, Math.round(((r.cancelled || 0) / max) * 96));
    return {
      label: r.period.slice(-5),
      x: Math.round(baseX),
      compY: 130 - compH,
      compH,
      cancY: 130 - cancH,
      cancH,
    };
  });
}

export default function Dashboard() {
  const [period, setPeriod] = useState('daily');
  const { data, error, loading } = useFetch(() => api.get('/admin/dashboard'));
  const rep = useFetch(() => api.get(`/admin/reports?period=${period}`), [period]);

  if (loading && !data) return <Loading />;
  if (error) return <ErrorText>{error}</ErrorText>;

  const s = data.stats;
  const rows = rep.data?.rows || [];
  const revChart = buildRevenueChart(rows);
  const barChart = buildBarChart(rows);

  const circumference = 2 * Math.PI * 66;
  const splitParts = [
    { label: 'Completed', count: s.completedTrips, color: '#15803D', dot: 'bg-success' },
    { label: 'Confirmed', count: s.confirmedBookings, color: '#1D4ED8', dot: 'bg-info' },
    { label: 'Pending', count: s.pendingRequests, color: '#F59E0B', dot: 'bg-taxi-amber' },
    { label: 'Cancelled', title: 'Cancelled / Rejected', count: s.cancelledTrips, color: '#DC2626', dot: 'bg-error' },
  ];
  const splitSum = Math.max(1, splitParts.reduce((a, p) => a + p.count, 0));
  let offsetAcc = 0;
  const arcs = splitParts.map((p) => {
    const len = (p.count / splitSum) * circumference;
    const arc = { ...p, len, offset: -offsetAcc };
    offsetAcc += len;
    return arc;
  });

  return (
    <div className="flex flex-col gap-2xl">
      {s.pendingRequests > 0 && (
        <section className="bg-warning-container text-on-warning-container border border-taxi-amber rounded-md px-xl py-lg flex flex-wrap items-center justify-between gap-lg">
          <div className="flex items-center gap-md">
            <Icon name="notification_important" className="text-headline-md shrink-0" />
            <div>
              <p className="text-title-md font-title">
                {s.pendingRequests} pending booking {s.pendingRequests === 1 ? 'request' : 'requests'} awaiting approval
              </p>
              <p className="text-body-sm">Review new requests to confirm rides or send payment links.</p>
            </div>
          </div>
          <Link
            className="inline-flex items-center justify-center gap-sm px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-label font-semibold shrink-0 transition-colors"
            to="/bookings?status=PENDING"
          >
            <span className="text-label-lg">Review now</span>
          </Link>
        </section>
      )}

      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-xl items-stretch">
        <article className="h-full bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col justify-between gap-md">
          <div className="flex items-start justify-between gap-md">
            <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Total Revenue</span>
            <div className="w-10 h-10 rounded-sm bg-success-container text-on-success-container flex items-center justify-center shrink-0">
              <Icon name="currency_rupee" className="text-title-lg" />
            </div>
          </div>
          <p className="text-display-md font-headline text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {inr(s.totalRevenue)}
          </p>
        </article>

        <article className="h-full bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col justify-between gap-md">
          <div className="flex items-start justify-between gap-md">
            <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Today&apos;s Trips</span>
            <div className="w-10 h-10 rounded-sm bg-info-container text-on-info-container flex items-center justify-center shrink-0">
              <Icon name="directions_car" className="text-title-lg" />
            </div>
          </div>
          <p className="text-display-md font-headline text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {s.todaysTrips}
          </p>
        </article>

        <article className="h-full bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col justify-between gap-md">
          <div className="flex items-start justify-between gap-md">
            <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Pending Requests</span>
            <div className="w-10 h-10 rounded-sm bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
              <Icon name="pending_actions" className="text-title-lg" />
            </div>
          </div>
          <p className="text-display-md font-headline text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {s.pendingRequests}
          </p>
        </article>

        <article className="h-full bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col justify-between gap-md">
          <div className="flex items-start justify-between gap-md">
            <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Pending Payments</span>
            <div className="w-10 h-10 rounded-sm bg-error-container text-on-error-container flex items-center justify-center shrink-0">
              <Icon name="account_balance_wallet" className="text-title-lg" />
            </div>
          </div>
          <p className="text-display-md font-headline text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {s.pendingPayments}
          </p>
        </article>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-5 gap-md items-stretch">
        <div className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md px-lg py-md flex items-center justify-between gap-sm">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Total Bookings</span>
          <span className="text-title-md font-title tabular-nums">{s.totalBookings}</span>
        </div>
        <div className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md px-lg py-md flex items-center justify-between gap-sm">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Confirmed</span>
          <span className="text-title-md font-title text-info dark:text-taxi-amber tabular-nums">{s.confirmedBookings}</span>
        </div>
        <div className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md px-lg py-md flex items-center justify-between gap-sm">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Completed</span>
          <span className="text-title-md font-title text-success tabular-nums">{s.completedTrips}</span>
        </div>
        <div className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md px-lg py-md flex items-center justify-between gap-sm">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Cancelled / Rejected</span>
          <span className="text-title-md font-title text-error tabular-nums">{s.cancelledTrips}</span>
        </div>
        <div className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md px-lg py-md flex items-center justify-between gap-sm">
          <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Total Customers</span>
          <span className="text-title-md font-title tabular-nums">{s.totalCustomers}</span>
        </div>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-stretch">
        <div className="xl:col-span-8 bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-xl">
          <div className="flex flex-wrap items-center justify-between gap-md">
            <h2 className="text-title-lg font-title">Revenue &amp; Bookings Overview</h2>
            <div aria-label="Chart period" className="inline-flex rounded-sm bg-light-surface-variant dark:bg-dark-surface-variant p-xs gap-xs" role="tablist">
              {[
                ['daily', 'Daily'],
                ['weekly', 'Weekly'],
                ['monthly', 'Monthly'],
              ].map(([k, text]) => (
                <button
                  key={k}
                  className={`px-md py-xs rounded-xs text-label-sm transition-colors ${
                    period === k
                      ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-sm font-semibold'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                  type="button"
                  onClick={() => setPeriod(k)}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-xl">
            <div className="flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Revenue (INR)</span>
                <span className="text-label-md tabular-nums font-semibold">
                  Peak: {inr(revChart?.peak || 0)}
                </span>
              </div>
              {revChart ? (
                <svg aria-label="Revenue area chart" className="w-full h-44 overflow-visible" role="img" viewBox="0 0 360 160">
                  <defs>
                    <linearGradient id="amberArea" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  <line stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" x1="0" x2="360" y1="30" y2="30" />
                  <line stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" x1="0" x2="360" y1="75" y2="75" />
                  <line stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" x1="0" x2="360" y1="120" y2="120" />
                  <path d={revChart.area} fill="url(#amberArea)" />
                  <path d={revChart.line} fill="none" stroke="#F59E0B" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
                  <circle cx={revChart.last.x} cy={revChart.last.y} fill="#F59E0B" r="4" stroke="#FFFFFF" strokeWidth="2" />
                  {revChart.pts.map((p, idx) => (
                    <text key={idx} fill="#64748B" fontSize="10" textAnchor="middle" x={p.x} y="152">
                      {p.label}
                    </text>
                  ))}
                </svg>
              ) : (
                <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-2xl text-center">
                  No revenue data for this period yet.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <span className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Completed vs Cancelled</span>
                <div className="flex items-center gap-md text-label-sm">
                  <span className="inline-flex items-center gap-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="w-2.5 h-2.5 rounded-xs bg-success inline-block" />
                    Completed
                  </span>
                  <span className="inline-flex items-center gap-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="w-2.5 h-2.5 rounded-xs bg-error inline-block" />
                    Cancelled
                  </span>
                </div>
              </div>
              {barChart ? (
                <svg aria-label="Completed vs cancelled bookings bar chart" className="w-full h-44 overflow-visible" role="img" viewBox="0 0 360 160">
                  <line stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" x1="0" x2="360" y1="30" y2="30" />
                  <line stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" x1="0" x2="360" y1="80" y2="80" />
                  <line stroke="#CBD5E1" strokeWidth="1" x1="0" x2="360" y1="130" y2="130" />
                  {barChart.map((b, idx) => (
                    <g key={idx}>
                      <rect fill="#15803D" height={b.compH} rx="3" width="14" x={b.x} y={b.compY} />
                      <rect fill="#DC2626" height={b.cancH} rx="3" width="14" x={b.x + 16} y={b.cancY} />
                      <text fill="#64748B" fontSize="10" textAnchor="middle" x={b.x + 15} y="150">
                        {b.label}
                      </text>
                    </g>
                  ))}
                </svg>
              ) : (
                <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-2xl text-center">
                  No booking history for this period yet.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="xl:col-span-4 bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col justify-between gap-lg">
          <h2 className="text-title-lg font-title">Booking Status Split</h2>
          <div className="flex items-center justify-center">
            <svg aria-label="Booking status split donut chart" className="w-44 h-44" role="img" viewBox="0 0 180 180">
              <circle cx="90" cy="90" fill="none" r="66" stroke="#E2E8F0" strokeWidth="22" />
              {s.totalBookings > 0 &&
                arcs.map((a) =>
                  a.len > 0 ? (
                    <circle
                      key={a.label}
                      cx="90"
                      cy="90"
                      fill="none"
                      r="66"
                      stroke={a.color}
                      strokeDasharray={`${a.len} ${circumference}`}
                      strokeDashoffset={a.offset}
                      strokeWidth="22"
                      transform="rotate(-90 90 90)"
                    />
                  ) : null
                )}
              <text fill="currentColor" fontSize="22" fontWeight="700" textAnchor="middle" x="90" y="86">
                {s.totalBookings}
              </text>
              <text fill="#64748B" fontSize="11" textAnchor="middle" x="90" y="104">
                Bookings
              </text>
            </svg>
          </div>
          <div className="grid grid-cols-2 gap-sm text-body-sm">
            {splitParts.map((p) => (
              <div
                key={p.label}
                title={p.title || p.label}
                className="flex items-center justify-between px-sm py-xs rounded-xs bg-light-surface-container-low dark:bg-dark-surface-container-low"
              >
                <span className="flex items-center gap-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${p.dot}`} />
                  <span className="truncate">{p.label}</span>
                </span>
                <span className="font-semibold tabular-nums">{p.count}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
        <div className="px-xl py-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
          <h2 className="text-title-lg font-title">New booking requests</h2>
          <Link className="text-label-md text-info dark:text-taxi-amber hover:underline" to="/bookings?status=PENDING">
            View all bookings
          </Link>
        </div>
        {data.recentPending.length === 0 ? (
          <p className="p-xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No requests waiting.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-variant dark:bg-dark-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                <tr>
                  <th className="px-xl py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Booking ID</th>
                  <th className="px-xl py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Customer</th>
                  <th className="px-xl py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Route</th>
                  <th className="px-xl py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Trip date and time</th>
                  <th className="px-xl py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Fare</th>
                  <th className="px-xl py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {data.recentPending.map((b) => (
                  <tr key={b._id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low">
                    <td className="px-xl py-md font-mono text-mono-md font-semibold">
                      <Link className="text-info dark:text-taxi-amber hover:underline" to={`/bookings/${b._id}`}>
                        {b.bookingId}
                      </Link>
                    </td>
                    <td className="px-xl py-md text-body-md font-medium">{b.customerDetails.name}</td>
                    <td className="px-xl py-md text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {b.pickup.address} → {b.drop.address}
                    </td>
                    <td className="px-xl py-md tabular-nums text-body-sm">
                      {fmtDate(b.journeyDate)}, {b.journeyTime}
                    </td>
                    <td className="px-xl py-md text-right tabular-nums text-body-md font-semibold">
                      {inr(b.fare.finalAmount)}
                    </td>
                    <td className="px-xl py-md text-right">
                      <Link
                        className="inline-flex items-center px-md py-xs rounded-sm border border-light-outline dark:border-dark-outline hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant text-label-md"
                        to={`/bookings/${b._id}`}
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
