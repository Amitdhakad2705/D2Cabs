import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { ErrorText, Icon, Loading, downloadCsv, inr, istDateISO, label, useFetch } from '../components/ui';

function buildCharts(rows) {
  const slice = rows.slice(-8);
  if (!slice.length) return { line: null, bars: null };
  const maxRev = Math.max(1, ...slice.map((r) => r.revenue || 0));
  const revPts = slice.map((r, i) => {
    const x = slice.length === 1 ? 200 : 16 + (i / (slice.length - 1)) * 368;
    const y = 122 - ((r.revenue || 0) / maxRev) * 90;
    return { x: Math.round(x), y: Math.round(y), label: r.period.slice(-5) };
  });
  const linePath = revPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  const maxCount = Math.max(1, ...slice.map((r) => Math.max(r.completed || 0, r.cancelled || 0)));
  const bars = slice.map((r, i) => {
    const x = slice.length === 1 ? 185 : 18 + (i / Math.max(1, slice.length - 1)) * 332;
    const compH = Math.max(r.completed ? 4 : 0, Math.round(((r.completed || 0) / maxCount) * 96));
    const cancH = Math.max(r.cancelled ? 4 : 0, Math.round(((r.cancelled || 0) / maxCount) * 96));
    return {
      x: Math.round(x),
      compY: 130 - compH,
      compH,
      cancY: 130 - cancH,
      cancH,
      label: r.period.slice(-5),
    };
  });
  return { line: { pts: revPts, path: linePath }, bars };
}

export default function Reports() {
  const [params, setParams] = useSearchParams();
  const rawPeriod = params.get('period') || 'daily';
  const period = ['daily', 'weekly', 'monthly'].includes(rawPeriod) ? rawPeriod : 'daily';
  const setPeriod = (k) => setParams(k === 'daily' ? {} : { period: k });
  const { data, error, loading } = useFetch(() => api.get(`/admin/reports?period=${period}`), [period]);

  const rows = data?.rows || [];
  const byCab = data?.byCab || [];
  const byService = data?.byService || [];
  const maxRevenue = Math.max(1, ...rows.map((r) => r.revenue));
  const totals = rows.reduce((t, r) => ({ bookings: t.bookings + r.bookings, revenue: t.revenue + r.revenue }), {
    bookings: 0,
    revenue: 0,
  });
  const charts = buildCharts(rows);

  return (
    <div className="flex flex-col gap-xl">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="inline-flex rounded-sm bg-light-surface-variant dark:bg-dark-surface-variant p-xs gap-xs">
          {[
            ['daily', 'Daily (30 days)'],
            ['weekly', 'Weekly (12 weeks)'],
            ['monthly', 'Monthly (12 months)'],
          ].map(([k, t]) => (
            <button
              key={k}
              className={`px-md py-xs rounded-xs text-label-sm transition-colors ${
                period === k
                  ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-semibold shadow-sm'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
              type="button"
              onClick={() => setPeriod(k)}
            >
              {t}
            </button>
          ))}
        </div>

        {data && (
          <div className="flex flex-wrap items-center gap-md">
            <div className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              <strong className="text-light-on-surface dark:text-dark-on-surface">{totals.bookings}</strong> bookings · revenue{' '}
              <strong className="text-light-on-surface dark:text-dark-on-surface">{inr(totals.revenue)}</strong> (net after refunds)
            </div>
            <button
              className="inline-flex items-center gap-xs px-md py-xs rounded-sm border border-light-outline dark:border-dark-outline text-label-md hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant disabled:opacity-40"
              disabled={!rows.length}
              type="button"
              onClick={() =>
                downloadCsv(
                  `d2cabs-report-${period}-${istDateISO(0)}.csv`,
                  ['Period', 'Bookings', 'Completed', 'Cancelled / Rejected', 'Net Revenue (INR)'],
                  rows.map((r) => [r.period, r.bookings, r.completed, r.cancelled, Math.round(r.revenue || 0)])
                )
              }
            >
              <Icon name="download" className="text-[17px]" />
              <span>Export CSV</span>
            </button>
          </div>
        )}
      </div>

      <ErrorText>{error}</ErrorText>

      {loading && !data ? (
        <Loading />
      ) : (
        data && (
          <>
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-xl">
              <div className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-md">
                <h2 className="text-title-md font-title">Revenue trend (INR)</h2>
                {charts.line ? (
                  <svg aria-label="Revenue trend chart" className="w-full h-44 overflow-visible" role="img" viewBox="0 0 400 160">
                    <line stroke="#CBD5E1" strokeDasharray="3 3" x1="0" x2="400" y1="30" y2="30" />
                    <line stroke="#CBD5E1" strokeDasharray="3 3" x1="0" x2="400" y1="80" y2="80" />
                    <line stroke="#CBD5E1" x1="0" x2="400" y1="130" y2="130" />
                    <path d={charts.line.path} fill="none" stroke="#F59E0B" strokeLinecap="round" strokeWidth="3" />
                    {charts.line.pts.map((p, idx) => (
                      <text key={idx} fill="#64748B" fontSize="10" textAnchor="middle" x={p.x} y="150">
                        {p.label}
                      </text>
                    ))}
                  </svg>
                ) : (
                  <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-xl text-center">
                    No revenue data for this period.
                  </p>
                )}
              </div>

              <div className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-md">
                <h2 className="text-title-md font-title">Completed vs Cancelled / Rejected</h2>
                {charts.bars ? (
                  <svg aria-label="Completed vs Cancelled bookings chart" className="w-full h-44 overflow-visible" role="img" viewBox="0 0 400 160">
                    <line stroke="#CBD5E1" strokeDasharray="3 3" x1="0" x2="400" y1="30" y2="30" />
                    <line stroke="#CBD5E1" strokeDasharray="3 3" x1="0" x2="400" y1="80" y2="80" />
                    <line stroke="#CBD5E1" x1="0" x2="400" y1="130" y2="130" />
                    {charts.bars.map((b, idx) => (
                      <g key={idx}>
                        <rect fill="#15803D" height={b.compH} rx="3" width="16" x={b.x} y={b.compY} />
                        <rect fill="#DC2626" height={b.cancH} rx="3" width="16" x={b.x + 18} y={b.cancY} />
                        <text fill="#64748B" fontSize="10" textAnchor="middle" x={b.x + 17} y="150">
                          {b.label}
                        </text>
                      </g>
                    ))}
                  </svg>
                ) : (
                  <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-xl text-center">
                    No booking history for this period.
                  </p>
                )}
              </div>
            </section>

            <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-light-surface-variant dark:bg-dark-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <tr>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Period</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Bookings</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Completed</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Cancelled / Rejected</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Revenue</th>
                      <th className="px-lg py-md w-40" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant tabular-nums">
                    {rows.length === 0 && (
                      <tr>
                        <td className="p-xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" colSpan={6}>
                          No data for this period.
                        </td>
                      </tr>
                    )}
                    {rows.map((r) => (
                      <tr key={r.period} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low">
                        <td className="px-lg py-md font-medium">{r.period}</td>
                        <td className="px-lg py-md text-right">{r.bookings}</td>
                        <td className="px-lg py-md text-right text-success font-semibold">{r.completed}</td>
                        <td className="px-lg py-md text-right text-error">{r.cancelled}</td>
                        <td className="px-lg py-md text-right font-semibold">{inr(r.revenue)}</td>
                        <td className="px-lg py-md">
                          <div className="h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                            <div
                              className="h-full rounded-full bg-taxi-amber"
                              style={{ width: `${Math.round((r.revenue / maxRevenue) * 100)}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
              <div className="lg:col-span-4 bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-md">
                <h2 className="text-title-md font-title">By Service Type</h2>
                {byService.length === 0 ? (
                  <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No bookings in this period.
                  </p>
                ) : (
                  <div className="flex flex-col gap-sm">
                    {byService.map((sv) => {
                      const pct = totals.bookings > 0 ? Math.round((sv.bookings / totals.bookings) * 100) : 0;
                      return (
                        <div
                          key={sv.serviceType}
                          className="p-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low flex flex-col gap-xs"
                        >
                          <div className="flex items-center justify-between text-body-sm">
                            <span className="font-semibold">{label(sv.serviceType)}</span>
                            <span className="tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {sv.bookings} ({pct}%) · <strong className="text-light-on-surface dark:text-dark-on-surface">{inr(sv.paidTotal)}</strong>
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                            <div className="h-full rounded-full bg-taxi-amber" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="lg:col-span-8 bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
                <div className="px-xl py-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
                  <h2 className="text-title-md font-title">Fleet Performance (By Cab)</h2>
                  <button
                    className="inline-flex items-center gap-xs px-md py-xs rounded-sm border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant disabled:opacity-40"
                    disabled={!byCab.length}
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        `d2cabs-fleet-${period}-${istDateISO(0)}.csv`,
                        ['Cab', 'Category', 'Bookings', 'Completed', 'Booked Value (INR)', 'Collected (INR)'],
                        byCab.map((c) => [c.name, c.category, c.bookings, c.completed, Math.round(c.fareTotal || 0), Math.round(c.paidTotal || 0)])
                      )
                    }
                  >
                    <Icon name="download" className="text-[16px]" />
                    <span>Export Fleet CSV</span>
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-light-surface-variant dark:bg-dark-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                      <tr>
                        <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Cab</th>
                        <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Bookings</th>
                        <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Completed</th>
                        <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Booked Value</th>
                        <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Collected</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant tabular-nums text-body-sm">
                      {byCab.length === 0 && (
                        <tr>
                          <td className="p-xl text-light-on-surface-variant dark:text-dark-on-surface-variant" colSpan={5}>
                            No cab bookings in this period.
                          </td>
                        </tr>
                      )}
                      {byCab.map((c) => (
                        <tr key={c.cabId || c.name} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low">
                          <td className="px-lg py-md">
                            <span className="font-medium">{c.name}</span>{' '}
                            {c.category && (
                              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                · {c.category}
                              </span>
                            )}
                          </td>
                          <td className="px-lg py-md text-right font-semibold">{c.bookings}</td>
                          <td className="px-lg py-md text-right text-success font-semibold">{c.completed}</td>
                          <td className="px-lg py-md text-right">{inr(c.fareTotal)}</td>
                          <td className="px-lg py-md text-right font-semibold">{inr(c.paidTotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </>
        )
      )}
    </div>
  );
}
