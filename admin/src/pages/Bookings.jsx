import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, qs } from '../api';
import { Badge, ErrorText, Icon, Loading, Pager, fmtDate, inr, useFetch } from '../components/ui';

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

export default function Bookings() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading } = useFetch(
    () => api.get(`/admin/bookings${qs({ status, q: search, page })}`),
    [status, search, page]
  );

  const count = (key) =>
    key
      ? key.split(',').reduce((n, k) => n + ((data && data.counts[k]) || 0), 0)
      : data
        ? Object.values(data.counts).reduce((a, b) => a + b, 0)
        : 0;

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
                setParams(key ? { status: key } : {});
                setPage(1);
              }}
            >
              <span>{text}</span>
              {data && <span className="tabular-nums opacity-80">{count(key)}</span>}
            </button>
          );
        })}
      </div>

      <ErrorText>{error}</ErrorText>

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
        <div className="p-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-md">
          <form
            className="flex items-center gap-sm w-full max-w-md"
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(q.trim());
              setPage(1);
            }}
          >
            <div className="relative flex-1">
              <Icon
                className="text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                name="search"
              />
              <input
                className="pl-9 pr-md py-sm"
                placeholder="Search by booking ID, customer name or phone…"
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <button
              className="px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-md font-semibold shrink-0"
              type="submit"
            >
              Search
            </button>
          </form>

          {data && (
            <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Showing {data.bookings.length} of {count(status)} bookings
            </span>
          )}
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
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Booking ID</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Customer</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Route</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Trip date</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Cab</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Fare</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Status</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Payment</th>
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
                    {data.bookings.map((b) => (
                      <tr
                        key={b._id}
                        className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low cursor-pointer"
                        onClick={() => navigate(`/bookings/${b._id}`)}
                      >
                        <td className="px-lg py-md font-mono text-mono-md font-semibold">
                          <Link
                            className="text-info dark:text-taxi-amber hover:underline"
                            to={`/bookings/${b._id}`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {b.bookingId}
                          </Link>
                        </td>
                        <td className="px-lg py-md">
                          <div className="text-body-md font-medium">{b.customerDetails.name}</div>
                          <div className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                            {b.customerDetails.phone}
                          </div>
                        </td>
                        <td className="px-lg py-md text-body-sm">
                          <div>{b.pickup.address}</div>
                          <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            → {b.drop.address}
                          </div>
                        </td>
                        <td className="px-lg py-md tabular-nums text-body-sm">
                          <div>{fmtDate(b.journeyDate)}</div>
                          <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{b.journeyTime}</div>
                        </td>
                        <td className="px-lg py-md text-body-sm">{b.cabId ? b.cabId.name : '—'}</td>
                        <td className="px-lg py-md text-right tabular-nums">
                          <div className="text-body-md font-semibold">{inr(b.fare.finalAmount)}</div>
                          <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            paid {inr(b.paidAmount)}
                          </div>
                        </td>
                        <td className="px-lg py-md">
                          <Badge status={b.bookingStatus} />
                        </td>
                        <td className="px-lg py-md">
                          <Badge status={b.paymentStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={data.page} pages={data.pages} onPage={setPage} />
            </>
          )
        )}
      </section>
    </div>
  );
}
