import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, qs } from '../api';
import {
  Badge,
  ErrorText,
  Field,
  Icon,
  Loading,
  Modal,
  Pager,
  fmtDate,
  fmtDateTime,
  inr,
  telUrl,
  useFetch,
  whatsappUrl,
} from '../components/ui';

const toDateInput = (d) => (d ? String(d).slice(0, 10) : '');

function getDocAlert(d) {
  const dates = [d.licenseExpiry, d.rcExpiry, d.insuranceExpiry, d.permitExpiry].filter(Boolean).map((v) => new Date(v).getTime());
  if (!dates.length) return null;
  const now = Date.now();
  if (dates.some((ts) => ts < now)) return { label: 'Doc expired', cls: 'bg-error-container text-on-error-container' };
  if (dates.some((ts) => ts - now <= 30 * 86400000)) return { label: 'Expiring <30d', cls: 'bg-warning-container text-on-warning-container' };
  return null;
}

function DriverForm({ driver, cabs, onClose, onSaved }) {
  const [f, setF] = useState({
    name: driver?.name || '',
    phone: driver?.phone || '',
    licenseNumber: driver?.licenseNumber || '',
    licenseExpiry: toDateInput(driver?.licenseExpiry),
    rcExpiry: toDateInput(driver?.rcExpiry),
    insuranceExpiry: toDateInput(driver?.insuranceExpiry),
    permitExpiry: toDateInput(driver?.permitExpiry),
    cabId: driver?.cabId?._id || '',
    vehicleName: driver?.vehicleName || '',
    vehicleNumber: driver?.vehicleNumber || '',
    commissionPercent: String(driver?.commissionPercent ?? 80),
    status: driver?.status || 'AVAILABLE',
    active: driver ? driver.active : true,
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const body = {
      ...f,
      cabId: f.cabId || null,
      licenseExpiry: f.licenseExpiry || null,
      rcExpiry: f.rcExpiry || null,
      insuranceExpiry: f.insuranceExpiry || null,
      permitExpiry: f.permitExpiry || null,
      commissionPercent: Number(f.commissionPercent),
    };
    try {
      if (driver) await api.put(`/admin/drivers/${driver._id}`, body);
      else await api.post('/admin/drivers', body);
      onSaved();
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  return (
    <Modal title={driver ? 'Edit driver' : 'Add driver'} onClose={onClose}>
      <form className="flex flex-col gap-md" onSubmit={save}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Field label="Name"><input required value={f.name} onChange={set('name')} /></Field>
          <Field label="Mobile number"><input maxLength={10} required value={f.phone} onChange={set('phone')} /></Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Field label="Licence number"><input value={f.licenseNumber} onChange={set('licenseNumber')} /></Field>
          <Field label="Usual cab type">
            <select value={f.cabId} onChange={set('cabId')}>
              <option value="">—</option>
              {cabs.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Field label="Car name"><input value={f.vehicleName} onChange={set('vehicleName')} /></Field>
          <Field label="Car number"><input placeholder="MP09 AB 1234" value={f.vehicleNumber} onChange={set('vehicleNumber')} /></Field>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Field label="Status">
            <select value={f.status} onChange={set('status')}>
              <option value="AVAILABLE">Available</option>
              <option value="ON_TRIP">On trip</option>
              <option value="OFF_DUTY">Off duty</option>
            </select>
          </Field>
          <Field hint="Driver share % on completed trips" label="Driver Share (%)">
            <input max="100" min="0" type="number" value={f.commissionPercent} onChange={set('commissionPercent')} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-md">
          <Field label="Licence Expiry"><input type="date" value={f.licenseExpiry} onChange={set('licenseExpiry')} /></Field>
          <Field label="RC Expiry"><input type="date" value={f.rcExpiry} onChange={set('rcExpiry')} /></Field>
          <Field label="Insurance Expiry"><input type="date" value={f.insuranceExpiry} onChange={set('insuranceExpiry')} /></Field>
          <Field label="Permit Expiry"><input type="date" value={f.permitExpiry} onChange={set('permitExpiry')} /></Field>
        </div>
        <label className="flex items-center gap-sm text-body-sm cursor-pointer">
          <input checked={f.active} type="checkbox" onChange={(e) => setF({ ...f, active: e.target.checked })} />
          <span>Active (can be assigned)</span>
        </label>
        <ErrorText>{err}</ErrorText>
        <div className="flex justify-end gap-sm pt-sm">
          <button className="px-lg py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-lg" type="button" onClick={onClose}>
            Cancel
          </button>
          <button
            className="px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold disabled:opacity-50"
            disabled={busy}
            type="submit"
          >
            {busy ? 'Saving…' : 'Save driver'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function TripsModal({ driver, onClose }) {
  const { data, error, loading } = useFetch(() => api.get(`/admin/drivers/${driver._id}/trips`), [driver._id]);
  return (
    <Modal wide title={`Trips: ${driver.name}`} onClose={onClose}>
      <ErrorText>{error}</ErrorText>
      {loading && !data ? (
        <Loading />
      ) : (
        data && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-variant dark:bg-dark-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant">
                <tr>
                  <th className="px-md py-sm text-label-sm uppercase">Booking</th>
                  <th className="px-md py-sm text-label-sm uppercase">Route</th>
                  <th className="px-md py-sm text-label-sm uppercase">Date</th>
                  <th className="px-md py-sm text-label-sm uppercase text-right">Fare</th>
                  <th className="px-md py-sm text-label-sm uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-body-sm">
                {data.trips.length === 0 && (
                  <tr>
                    <td className="p-lg text-light-on-surface-variant dark:text-dark-on-surface-variant" colSpan={5}>
                      No trips yet.
                    </td>
                  </tr>
                )}
                {data.trips.map((t) => (
                  <tr key={t._id}>
                    <td className="px-md py-sm font-mono font-semibold">
                      <Link className="text-info dark:text-taxi-amber hover:underline" to={`/bookings/${t._id}`} onClick={onClose}>
                        {t.bookingId}
                      </Link>
                    </td>
                    <td className="px-md py-sm">{t.pickup.address} → {t.drop.address}</td>
                    <td className="px-md py-sm tabular-nums">{fmtDate(t.journeyDate)} {t.journeyTime}</td>
                    <td className="px-md py-sm text-right tabular-nums font-semibold">{inr(t.fare.finalAmount)}</td>
                    <td className="px-md py-sm"><Badge status={t.bookingStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </Modal>
  );
}

export default function Drivers() {
  const [params, setParams] = useSearchParams();
  const search = params.get('q') || '';
  const statusFilter = params.get('status') || ''; // '' | 'AVAILABLE' | 'ON_TRIP' | 'OFF_DUTY' | 'DISABLED'
  const cabFilter = params.get('cabId') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [q, setQ] = useState(search);
  const [form, setForm] = useState(null);
  const [trips, setTrips] = useState(null);
  const [ledgerDriver, setLedgerDriver] = useState(null);
  const [msg, setMsg] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    setQ(search);
  }, [search]);

  function updateParams(patch) {
    const cur = {
      q: search,
      status: statusFilter,
      cabId: cabFilter,
      page: page > 1 ? String(page) : '',
      ...patch,
    };
    const next = {};
    if (cur.q) next.q = cur.q;
    if (cur.status) next.status = cur.status;
    if (cur.cabId) next.cabId = cur.cabId;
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

  const queryParams = {
    q: search,
    page,
    cabId: cabFilter,
    ...(statusFilter === 'DISABLED'
      ? { active: 'false' }
      : statusFilter
        ? { active: 'true', status: statusFilter }
        : {}),
  };

  const { data, error, loading, reload } = useFetch(
    () => api.get(`/admin/drivers${qs(queryParams)}`),
    [search, statusFilter, cabFilter, page]
  );
  const cabs = useFetch(() => api.get('/admin/cabs'));

  async function toggle(d) {
    setMsg('');
    setBusyId(d._id);
    try {
      await api.put(`/admin/drivers/${d._id}`, { active: !d.active });
      reload();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusyId('');
    }
  }

  async function changeStatus(d, nextStatus) {
    if (d.status === nextStatus) return;
    setMsg('');
    setBusyId(d._id);
    try {
      await api.put(`/admin/drivers/${d._id}`, { status: nextStatus });
      reload();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusyId('');
    }
  }

  async function remove(d) {
    if (!window.confirm(`Delete ${d.name}?`)) return;
    setMsg('');
    try {
      await api.del(`/admin/drivers/${d._id}`);
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  }

  const summary = data?.summary || { total: 0, available: 0, onTrip: 0, offDuty: 0, disabled: 0 };
  const kpiCards = [
    { key: '', label: 'Total Drivers', val: summary.total, icon: 'badge', tone: 'text-light-on-surface dark:text-dark-on-surface' },
    { key: 'AVAILABLE', label: 'Available Now', val: summary.available, icon: 'check_circle', tone: 'text-success' },
    { key: 'ON_TRIP', label: 'On Trip', val: summary.onTrip, icon: 'directions_car', tone: 'text-info dark:text-taxi-amber' },
    { key: 'DISABLED', label: 'Disabled / Inactive', val: summary.disabled, icon: 'block', tone: 'text-error' },
  ];

  return (
    <div className="flex flex-col gap-xl">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
        {kpiCards.map((c) => {
          const selected = statusFilter === c.key;
          return (
            <button
              key={c.label}
              className={`text-left bg-light-surface dark:bg-dark-surface border rounded-md p-lg shadow-sm transition-colors ${
                selected
                  ? 'border-taxi-amber ring-1 ring-taxi-amber/40'
                  : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-taxi-amber/60'
              }`}
              type="button"
              onClick={() => {
                updateParams({ status: selected && c.key !== '' ? '' : c.key, page: '' });
              }}
            >
              <div className="flex items-center justify-between gap-sm">
                <span className="text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {c.label}
                </span>
                <Icon className={`text-[18px] ${c.tone}`} name={c.icon} />
              </div>
              <div className="text-headline-sm font-title font-bold tabular-nums mt-xs">{c.val}</div>
            </button>
          );
        })}
      </div>

      <ErrorText>{error || msg}</ErrorText>

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden">
        <div className="p-lg border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-col lg:flex-row lg:items-center lg:justify-between gap-md">
          <div className="flex flex-wrap items-center gap-sm w-full lg:flex-1 min-w-0">
            <form
              className="flex items-center gap-sm w-full sm:w-auto sm:min-w-[260px] lg:max-w-sm"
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
                  placeholder="Search name, phone or plate…"
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                {q && (
                  <button
                    aria-label="Clear driver search"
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
                className="px-md py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-md hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant shrink-0"
                type="submit"
              >
                Search
              </button>
            </form>

            <select
              aria-label="Filter drivers by status"
              className="flex-1 sm:flex-none w-auto min-w-[130px] py-sm px-md"
              value={statusFilter}
              onChange={(e) => {
                updateParams({ status: e.target.value, page: '' });
              }}
            >
              <option value="">All statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="ON_TRIP">On trip</option>
              <option value="OFF_DUTY">Off duty</option>
              <option value="DISABLED">Disabled</option>
            </select>

            <select
              aria-label="Filter drivers by cab type"
              className="flex-1 sm:flex-none w-auto min-w-[140px] py-sm px-md"
              value={cabFilter}
              onChange={(e) => {
                updateParams({ cabId: e.target.value, page: '' });
              }}
            >
              <option value="">All cab types</option>
              {(cabs.data?.cabs || []).map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-md w-full lg:w-auto shrink-0">
            {data && (
              <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                Showing {data.drivers.length} of {data.total}
              </span>
            )}
            <button
              className="inline-flex items-center gap-sm px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold shrink-0"
              type="button"
              onClick={() => setForm('new')}
            >
              <Icon name="add" />
              <span>Add driver</span>
            </button>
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
                      <th className="pl-md pr-sm py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Driver</th>
                      <th className="px-sm py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Vehicle</th>
                      <th className="px-sm py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Licence</th>
                      <th className="px-sm py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Status</th>
                      <th className="pl-sm pr-md py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {data.drivers.length === 0 && (
                      <tr>
                        <td className="p-xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" colSpan={5}>
                          No drivers match this filter.
                        </td>
                      </tr>
                    )}
                    {data.drivers.map((d) => {
                      const phoneHref = telUrl(d.phone);
                      const waHref = whatsappUrl(d.phone, `Hi ${d.name}, D2Cabs dispatch team here.`);
                      const busyRow = busyId === d._id;
                      return (
                        <tr key={d._id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low">
                          <td className="pl-md pr-sm py-md whitespace-nowrap">
                            <div className="font-medium text-body-sm">{d.name}</div>
                            <div className="tabular-nums text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {d.phone}
                            </div>
                          </td>
                          <td className="px-sm py-md text-body-sm">
                            <div className="font-medium">{d.vehicleName || d.cabId?.name || '—'}</div>
                            {d.vehicleNumber && (
                              <div className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {d.vehicleNumber}
                              </div>
                            )}
                          </td>
                          <td className="px-sm py-md font-mono text-label-sm whitespace-nowrap">
                            <div>{d.licenseNumber || '—'}</div>
                            {getDocAlert(d) && (
                              <span className={`inline-block mt-xs px-sm py-0.5 rounded-full text-[11px] font-sans font-semibold ${getDocAlert(d).cls}`}>
                                {getDocAlert(d).label}
                              </span>
                            )}
                          </td>
                          <td className="px-sm py-md whitespace-nowrap">
                            {d.active ? (
                              <div className="flex items-center gap-xs">
                                <Badge status={d.status} />
                                <select
                                  aria-label={`Status for ${d.name}`}
                                  className="w-auto py-1 px-xs text-label-sm bg-transparent border border-light-outline-variant dark:border-dark-outline-variant rounded-xs"
                                  disabled={busyRow}
                                  value={d.status}
                                  onChange={(e) => changeStatus(d, e.target.value)}
                                >
                                  <option value="AVAILABLE">Available</option>
                                  <option value="ON_TRIP">On trip</option>
                                  <option value="OFF_DUTY">Off duty</option>
                                </select>
                              </div>
                            ) : (
                              <span className="inline-flex px-md py-xs rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface-variant dark:text-dark-on-surface-variant text-label-sm font-semibold">
                                Disabled
                              </span>
                            )}
                          </td>
                          <td className="pl-sm pr-md py-md text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {phoneHref && (
                                <a
                                  aria-label={`Call ${d.name}`}
                                  className="w-7 h-7 rounded-xs border border-light-outline-variant dark:border-dark-outline-variant hover:border-taxi-amber flex items-center justify-center"
                                  href={phoneHref}
                                  title="Call driver"
                                >
                                  <Icon name="call" className="text-[15px]" />
                                </a>
                              )}
                              {waHref && (
                                <a
                                  aria-label={`WhatsApp ${d.name}`}
                                  className="w-7 h-7 rounded-xs border border-light-outline-variant dark:border-dark-outline-variant hover:border-success text-success flex items-center justify-center"
                                  href={waHref}
                                  rel="noreferrer"
                                  target="_blank"
                                  title="WhatsApp driver"
                                >
                                  <Icon name="chat" className="text-[15px]" />
                                </a>
                              )}
                              <button className="px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant" type="button" onClick={() => setTrips(d)}>
                                Trips
                              </button>
                              <button className="px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant" type="button" onClick={() => setLedgerDriver(d)}>
                                Ledger
                              </button>
                              <button className="px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant" type="button" onClick={() => setForm(d)}>
                                Edit
                              </button>
                              <button className="px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant disabled:opacity-50" disabled={busyRow} type="button" onClick={() => toggle(d)}>
                                {d.active ? 'Disable' : 'Enable'}
                              </button>
                              <button className="px-sm py-xs rounded-xs text-error text-label-sm hover:bg-error-container" type="button" onClick={() => remove(d)}>
                                Delete
                              </button>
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

      {form && (
        <DriverForm
          cabs={cabs.data?.cabs || []}
          driver={form === 'new' ? null : form}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            reload();
          }}
        />
      )}
      {trips && <TripsModal driver={trips} onClose={() => setTrips(null)} />}
      {ledgerDriver && <LedgerModal driver={ledgerDriver} onClose={() => setLedgerDriver(null)} />}
    </div>
  );
}

function LedgerModal({ driver, onClose }) {
  const { data, error, loading, reload } = useFetch(() => api.get(`/admin/drivers/${driver._id}/ledger`), [driver._id]);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('upi');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function recordPayout(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await api.post(`/admin/drivers/${driver._id}/payout`, { amount: Number(amount), method, note });
      setAmount('');
      setNote('');
      reload();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  const l = data?.ledger;

  return (
    <Modal title={`Ledger & Payouts — ${driver.name}`} onClose={onClose}>
      <ErrorText>{error || err}</ErrorText>
      {loading && !data ? (
        <Loading />
      ) : (
        l && (
          <div className="flex flex-col gap-md text-body-sm">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-sm tabular-nums">
              <div className="p-md rounded-sm bg-light-surface-variant dark:bg-dark-surface-variant">
                <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Completed Trips</div>
                <div className="text-title-md font-bold mt-xs">{l.completedCount} ({inr(l.grossRevenue)})</div>
              </div>
              <div className="p-md rounded-sm bg-light-surface-variant dark:bg-dark-surface-variant">
                <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Driver Share ({l.sharePercent}%)</div>
                <div className="text-title-md font-bold text-success mt-xs">{inr(l.driverEarnings)}</div>
              </div>
              <div className="p-md rounded-sm bg-light-surface-variant dark:bg-dark-surface-variant">
                <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Cash Collected</div>
                <div className="text-title-md font-bold mt-xs">{inr(l.cashCollected)}</div>
              </div>
              <div className="p-md rounded-sm bg-light-surface-variant dark:bg-dark-surface-variant">
                <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Payouts Settled</div>
                <div className="text-title-md font-bold mt-xs">{inr(l.totalPaidOut)}</div>
              </div>
              <div className="p-md rounded-sm bg-warning-container text-on-warning-container col-span-2">
                <div className="text-label-sm">{l.netBalance >= 0 ? 'Payable to Driver' : 'Recoverable from Driver'}</div>
                <div className="text-title-md font-bold mt-xs">{inr(Math.abs(l.netBalance))}</div>
              </div>
            </div>

            <form className="p-md rounded-sm border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-sm" onSubmit={recordPayout}>
              <div className="text-label-md font-semibold">Record Payout / Settlement</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-sm">
                <input min="1" placeholder="Amount ₹" required type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
                <select value={method} onChange={(e) => setMethod(e.target.value)}>
                  <option value="upi">UPI</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="cash">Cash</option>
                </select>
                <button
                  className="px-md py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-md font-semibold disabled:opacity-50"
                  disabled={busy}
                  type="submit"
                >
                  {busy ? 'Saving…' : 'Record'}
                </button>
              </div>
              <input placeholder="Note (e.g. Weekly settlement)" value={note} onChange={(e) => setNote(e.target.value)} />
            </form>

            {l.payouts.length > 0 && (
              <div className="max-h-40 overflow-y-auto divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {l.payouts.map((p) => (
                  <div key={p._id} className="py-xs flex justify-between gap-md tabular-nums">
                    <div>
                      <span className="font-semibold">{inr(p.amount)}</span> · {p.method}
                      {p.note ? ` · ${p.note}` : ''}
                    </div>
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {fmtDateTime(p.paidAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      )}
    </Modal>
  );
}
