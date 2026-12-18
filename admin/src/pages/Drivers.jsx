import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../api';
import { Badge, ErrorText, Field, Icon, Loading, Modal, Pager, fmtDate, inr, useFetch } from '../components/ui';

function DriverForm({ driver, cabs, onClose, onSaved }) {
  const [f, setF] = useState({
    name: driver?.name || '',
    phone: driver?.phone || '',
    licenseNumber: driver?.licenseNumber || '',
    cabId: driver?.cabId?._id || '',
    vehicleName: driver?.vehicleName || '',
    vehicleNumber: driver?.vehicleNumber || '',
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
    const body = { ...f, cabId: f.cabId || null };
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
        <Field label="Status">
          <select value={f.status} onChange={set('status')}>
            <option value="AVAILABLE">Available</option>
            <option value="ON_TRIP">On trip</option>
            <option value="OFF_DUTY">Off duty</option>
          </select>
        </Field>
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
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [trips, setTrips] = useState(null);
  const [msg, setMsg] = useState('');
  const { data, error, loading, reload } = useFetch(() => api.get(`/admin/drivers${qs({ q: search, page })}`), [search, page]);
  const cabs = useFetch(() => api.get('/admin/cabs'));

  async function toggle(d) {
    setMsg('');
    try {
      await api.put(`/admin/drivers/${d._id}`, { active: !d.active });
      reload();
    } catch (e) {
      setMsg(e.message);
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

  return (
    <div className="flex flex-col gap-xl">
      <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Drivers do not log in anywhere. Add them here and assign them to bookings.
      </p>

      <ErrorText>{error || msg}</ErrorText>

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
                placeholder="Search drivers by name, phone or car…"
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <button className="px-md py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-md hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant shrink-0" type="submit">
              Search
            </button>
          </form>

          <button
            className="inline-flex items-center gap-sm px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold shrink-0"
            type="button"
            onClick={() => setForm('new')}
          >
            <Icon name="add" />
            <span>Add driver</span>
          </button>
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
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Name</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Phone</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Car</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Licence</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">Status</th>
                      <th className="px-lg py-md text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {data.drivers.length === 0 && (
                      <tr>
                        <td className="p-xl text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" colSpan={6}>
                          No drivers yet.
                        </td>
                      </tr>
                    )}
                    {data.drivers.map((d) => (
                      <tr key={d._id} className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low">
                        <td className="px-lg py-md font-medium">{d.name}</td>
                        <td className="px-lg py-md tabular-nums text-body-sm">{d.phone}</td>
                        <td className="px-lg py-md text-body-sm">
                          {d.vehicleName || '—'} {d.vehicleNumber ? <span className="font-mono">· {d.vehicleNumber}</span> : ''}
                        </td>
                        <td className="px-lg py-md font-mono text-mono-sm">{d.licenseNumber || '—'}</td>
                        <td className="px-lg py-md">
                          {d.active ? (
                            <Badge status={d.status} />
                          ) : (
                            <span className="inline-flex px-md py-xs rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface-variant dark:text-dark-on-surface-variant text-label-sm font-semibold">
                              Disabled
                            </span>
                          )}
                        </td>
                        <td className="px-lg py-md text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-xs">
                            <button className="px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant" type="button" onClick={() => setTrips(d)}>
                              Trips
                            </button>
                            <button className="px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant" type="button" onClick={() => setForm(d)}>
                              Edit
                            </button>
                            <button className="px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant" type="button" onClick={() => toggle(d)}>
                              {d.active ? 'Disable' : 'Enable'}
                            </button>
                            <button className="px-sm py-xs rounded-xs text-error text-label-sm hover:bg-error-container" type="button" onClick={() => remove(d)}>
                              Delete
                            </button>
                          </div>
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
    </div>
  );
}
