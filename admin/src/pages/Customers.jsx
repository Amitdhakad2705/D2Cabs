import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, qs } from '../api';
import { Badge, ErrorText, Icon, Loading, Pager, fmtDate, fmtDateTime, inr, useFetch } from '../components/ui';

function CustomerDrawer({ id, onChanged, onClose }) {
  const { data, error, loading, reload } = useFetch(() => api.get(`/admin/customers/${id}`), [id]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function toggle() {
    setBusy(true);
    setErr('');
    try {
      await api.patch(`/admin/customers/${id}/active`, { active: !data.customer.isActive });
      reload();
      onChanged();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div aria-hidden="true" className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px]" onClick={onClose} />
      <aside
        aria-label="Customer details"
        className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-light-surface dark:bg-dark-surface border-l border-light-outline-variant dark:border-dark-outline-variant shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-xl py-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-md shrink-0">
          <span className="text-label-md uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Customer Profile
          </span>
          <button
            aria-label="Close customer details"
            className="w-8 h-8 rounded-sm flex items-center justify-center hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant"
            type="button"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <ErrorText>{error || err}</ErrorText>
          {loading && !data ? (
            <Loading />
          ) : (
            data && (
              <>
                <header className="px-xl py-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex items-start justify-between gap-md">
                  <div className="min-w-0">
                    <h2 className="text-title-lg font-title truncate">{data.customer.name}</h2>
                    <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {data.customer.phone} · {data.customer.email}
                    </p>
                    <p className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-xs">
                      Joined {fmtDateTime(data.customer.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`inline-flex px-md py-xs rounded-full text-label-sm font-semibold shrink-0 ${
                      data.customer.isActive
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-error-container text-on-error-container'
                    }`}
                  >
                    {data.customer.isActive ? 'Active' : 'Blocked'}
                  </span>
                </header>

                <div className="p-xl flex flex-col gap-lg">
                  <div className="flex items-center justify-between">
                    <h3 className="text-title-md font-title">Booking history ({data.bookings.length})</h3>
                  </div>

                  {data.bookings.length === 0 ? (
                    <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">No bookings yet.</p>
                  ) : (
                    <div className="flex flex-col gap-sm max-h-96 overflow-y-auto">
                      {data.bookings.map((b) => (
                        <Link
                          key={b._id}
                          className="p-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-md hover:border-taxi-amber transition-colors"
                          to={`/bookings/${b._id}`}
                          onClick={onClose}
                        >
                          <div className="min-w-0">
                            <div className="font-mono text-mono-sm font-semibold text-info dark:text-taxi-amber">{b.bookingId}</div>
                            <div className="text-body-sm truncate">{b.pickup.address} → {b.drop.address}</div>
                            <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                              {fmtDate(b.journeyDate)}
                            </div>
                          </div>
                          <div className="text-right shrink-0 flex flex-col items-end gap-xs">
                            <div className="font-semibold tabular-nums">{inr(b.fare.finalAmount)}</div>
                            <Badge status={b.bookingStatus} />
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  <div className="pt-md border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <button
                      className={`w-full px-lg py-sm rounded-sm text-label-lg font-semibold hover:opacity-90 disabled:opacity-50 ${
                        data.customer.isActive ? 'bg-error text-on-error' : 'bg-success text-on-success'
                      }`}
                      disabled={busy}
                      type="button"
                      onClick={toggle}
                    >
                      {busy ? 'Updating…' : data.customer.isActive ? 'Block customer' : 'Unblock customer'}
                    </button>
                  </div>
                </div>
              </>
            )
          )}
        </div>
      </aside>
    </>
  );
}

export default function Customers() {
  const [params, setParams] = useSearchParams();
  const search = params.get('q') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const selectedId = params.get('customer') || null;
  const [q, setQ] = useState(search);
  const { data, error, loading, reload } = useFetch(() => api.get(`/admin/customers${qs({ q: search, page })}`), [search, page]);

  useEffect(() => {
    setQ(search);
  }, [search]);

  function updateParams(patch) {
    const cur = { q: search, page: page > 1 ? String(page) : '', customer: selectedId || '', ...patch };
    const next = {};
    if (cur.q) next.q = cur.q;
    if (cur.page && Number(cur.page) > 1) next.page = String(cur.page);
    if (cur.customer) next.customer = cur.customer;
    setParams(next);
  }

  return (
    <div className="flex flex-col gap-xl">
      <section className="w-full bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
        <div className="p-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-md">
          <form
            className="flex items-center gap-sm w-full max-w-md"
            onSubmit={(e) => {
              e.preventDefault();
              updateParams({ q: q.trim(), page: '', customer: '' });
            }}
          >
            <div className="relative flex-1">
              <Icon
                className="text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                name="search"
              />
              <input
                className="pl-9 pr-md py-sm"
                placeholder="Search customers by name, email or phone…"
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <button className="px-md py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-md hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant shrink-0" type="submit">
              Search
            </button>
          </form>

          {data && (
            <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {data.customers.length} shown
            </span>
          )}
        </div>

        <ErrorText>{error}</ErrorText>

        {loading && !data ? (
          <Loading />
        ) : (
          data && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-light-surface-variant dark:bg-dark-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <tr>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Name</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Phone</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Email</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Bookings</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Joined</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {data.customers.length === 0 && (
                      <tr>
                        <td className="p-xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" colSpan={6}>
                          No customers found.
                        </td>
                      </tr>
                    )}
                    {data.customers.map((c) => {
                      const activeRow = selectedId === c._id;
                      return (
                        <tr
                          key={c._id}
                          className={`cursor-pointer ${
                            activeRow
                              ? 'bg-taxi-amber-soft/25 dark:bg-dark-surface-container'
                              : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'
                          }`}
                          onClick={() => updateParams({ customer: c._id })}
                        >
                          <td className="px-lg py-md font-medium">{c.name}</td>
                          <td className="px-lg py-md tabular-nums text-body-sm">{c.phone}</td>
                          <td className="px-lg py-md text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{c.email}</td>
                          <td className="px-lg py-md text-right tabular-nums font-semibold">{c.bookingCount}</td>
                          <td className="px-lg py-md text-body-sm tabular-nums">{fmtDateTime(c.createdAt)}</td>
                          <td className="px-lg py-md">
                            <span
                              className={`inline-flex px-md py-xs rounded-full text-label-sm font-semibold ${
                                c.isActive
                                  ? 'bg-success-container text-on-success-container'
                                  : 'bg-error-container text-on-error-container'
                              }`}
                            >
                              {c.isActive ? 'Active' : 'Blocked'}
                            </span>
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

      {selectedId && <CustomerDrawer id={selectedId} onChanged={reload} onClose={() => updateParams({ customer: '' })} />}
    </div>
  );
}
