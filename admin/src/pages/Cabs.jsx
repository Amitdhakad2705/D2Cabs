import { useState } from 'react';
import { api } from '../api';
import { ErrorText, Field, Icon, Loading, Modal, inr, useFetch } from '../components/ui';
import imgHatchback from '../assets/cabs-9f113f76b3.jpg';
import imgSedan from '../assets/cabs-f8bc72ba09.jpg';
import imgSuv from '../assets/cabs-2facf06dee.jpg';
import imgLuxury from '../assets/cabs-193020c93a.jpg';

const STUDIO_PRESETS = [
  { label: 'WagonR', path: '/images/img_029.jpg' },
  { label: 'Swift Dzire', path: '/images/img_031.jpg' },
  { label: 'Honda Amaze', path: '/images/img_033.jpg' },
  { label: 'Hyundai Aura', path: '/images/img_035.jpg' },
  { label: 'Maruti Ertiga', path: '/images/img_037.jpg' },
  { label: 'Innova Crysta', path: '/images/img_039.jpg' },
];

const EMPTY = {
  key: '',
  name: '',
  category: '',
  image: '/images/img_031.jpg',
  bestFor: '',
  rating: '4.8',
  seats: 4,
  luggage: '2 Bags',
  fuel: 'Petrol',
  transmission: 'Manual',
  ac: true,
  active: true,
  sortOrder: 10,
  pricing: {
    local: { baseFare: 180, perKm: 14 },
    outstation: { minimumFare: 1400, perKm: 14, driverAllowance: 220 },
    airport: { baseFare: 220, perKm: 15 },
  },
};

function cabPhoto(c) {
  if (c?.image) return c.image;
  const cat = String(c?.category || '').toLowerCase();
  if (cat.includes('luxury')) return imgLuxury;
  if (cat.includes('suv') || cat.includes('mpv')) return imgSuv;
  if (cat.includes('sedan')) return imgSedan;
  return imgHatchback;
}

function CabForm({ cab, onClose, onSaved }) {
  const editing = Boolean(cab);
  const base = cab
    ? {
        ...EMPTY,
        ...JSON.parse(JSON.stringify(cab)),
        bestFor: cab.bestFor || '',
        rating: cab.rating || '4.8',
      }
    : JSON.parse(JSON.stringify(EMPTY));
  const [f, setF] = useState(base);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setNum = (k) => (e) => setF({ ...f, [k]: Number(e.target.value) });
  const setPrice = (group, k) => (e) =>
    setF({ ...f, pricing: { ...f.pricing, [group]: { ...f.pricing[group], [k]: Number(e.target.value) } } });

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErr('Image size must be under 2 MB.');
      return;
    }
    setErr('');
    setUploading(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      const res = await api.post('/admin/cabs/upload-image', { dataUrl });
      setF((prev) => ({ ...prev, image: res.url }));
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setUploading(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const body = {
      name: f.name,
      category: f.category,
      image: f.image || '',
      bestFor: f.bestFor || '',
      rating: String(f.rating || '4.8'),
      seats: f.seats,
      luggage: f.luggage,
      fuel: f.fuel,
      transmission: f.transmission,
      ac: f.ac,
      active: f.active,
      sortOrder: f.sortOrder,
      pricing: f.pricing,
    };
    try {
      if (editing) await api.put(`/admin/cabs/${cab._id}`, body);
      else await api.post('/admin/cabs', { ...body, key: f.key });
      onSaved();
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  const P = f.pricing;
  return (
    <Modal wide title={editing ? `Edit ${cab.name}` : 'Add cab category'} onClose={onClose}>
      <form className="flex flex-col gap-md" onSubmit={save}>
        <div className="p-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row gap-md items-center">
          <div className="w-36 h-24 rounded-sm bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-300/90 dark:to-slate-400/85 ring-1 ring-light-outline-variant dark:ring-dark-outline-variant p-2 flex items-center justify-center shrink-0 overflow-hidden">
            <img alt={f.name || 'Cab preview'} className="w-full h-full object-contain mix-blend-multiply" src={cabPhoto(f)} />
          </div>
          <div className="flex-1 w-full flex flex-col gap-sm">
            <div className="flex flex-wrap items-center gap-sm">
              <label className="inline-flex items-center gap-xs px-md py-xs rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-md font-semibold cursor-pointer">
                <Icon className="text-[17px]" name="upload" />
                <span>{uploading ? 'Uploading…' : 'Upload car photo'}</span>
                <input accept="image/png,image/jpeg,image/webp" className="hidden" disabled={uploading} type="file" onChange={handleFileUpload} />
              </label>
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                PNG / JPG / WebP (max 2 MB) or choose a preset:
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STUDIO_PRESETS.map((p) => {
                const picked = f.image === p.path;
                return (
                  <button
                    key={p.path}
                    className={`px-sm py-1 rounded-xs border text-label-sm transition-colors ${
                      picked
                        ? 'border-taxi-amber bg-taxi-amber-soft text-on-taxi-amber-soft font-semibold'
                        : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-taxi-amber'
                    }`}
                    type="button"
                    onClick={() => setF((prev) => ({ ...prev, image: p.path }))}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <Field label="Image URL or path">
              <input placeholder="/images/img_031.jpg or https://..." value={f.image} onChange={set('image')} />
            </Field>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Field hint="lowercase letters, numbers, hyphen e.g. dzire" label="Key (short id, cannot change later)">
            <input disabled={editing} required value={f.key} onChange={set('key')} />
          </Field>
          <Field label="Name"><input required value={f.name} onChange={set('name')} /></Field>
          <Field label="Category (Hatchback / Sedan / MPV / SUV)"><input required value={f.category} onChange={set('category')} /></Field>
          <Field label="Badge / Best For (shown on Customer card)"><input placeholder="e.g. Most Booked Sedan" value={f.bestFor} onChange={set('bestFor')} /></Field>
          <Field label="Display Rating (e.g. 4.8)"><input maxLength={10} placeholder="4.8" value={f.rating} onChange={set('rating')} /></Field>
          <Field label="Seats"><input max="20" min="1" required type="number" value={f.seats} onChange={setNum('seats')} /></Field>
          <Field label="Luggage"><input placeholder="2 Bags" value={f.luggage} onChange={set('luggage')} /></Field>
          <Field label="Fuel"><input placeholder="Petrol / CNG / Diesel" value={f.fuel} onChange={set('fuel')} /></Field>
          <Field label="Transmission">
            <select value={f.transmission} onChange={set('transmission')}>
              <option>Manual</option>
              <option>Automatic</option>
            </select>
          </Field>
          <Field label="Sort order"><input min="0" type="number" value={f.sortOrder} onChange={setNum('sortOrder')} /></Field>
        </div>

        <div className="flex flex-wrap gap-lg pt-xs">
          <label className="flex items-center gap-sm text-body-sm cursor-pointer">
            <input checked={f.ac} type="checkbox" onChange={(e) => setF({ ...f, ac: e.target.checked })} />
            <span>Air conditioned</span>
          </label>
          <label className="flex items-center gap-sm text-body-sm cursor-pointer">
            <input checked={f.active} type="checkbox" onChange={(e) => setF({ ...f, active: e.target.checked })} />
            <span>Available for booking on the website</span>
          </label>
        </div>

        <div className="pt-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
          <h4 className="text-title-md font-title mb-md">Pricing (₹)</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
            <fieldset className="border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-md flex flex-col gap-sm">
              <legend className="px-xs text-label-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Local</legend>
              <Field label="Base fare"><input min="0" type="number" value={P.local.baseFare} onChange={setPrice('local', 'baseFare')} /></Field>
              <Field label="Per km"><input min="0" step="0.5" type="number" value={P.local.perKm} onChange={setPrice('local', 'perKm')} /></Field>
            </fieldset>
            <fieldset className="border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-md flex flex-col gap-sm">
              <legend className="px-xs text-label-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Outstation</legend>
              <Field label="Minimum fare"><input min="0" type="number" value={P.outstation.minimumFare} onChange={setPrice('outstation', 'minimumFare')} /></Field>
              <Field label="Per km"><input min="0" step="0.5" type="number" value={P.outstation.perKm} onChange={setPrice('outstation', 'perKm')} /></Field>
              <Field label="Driver allowance"><input min="0" type="number" value={P.outstation.driverAllowance} onChange={setPrice('outstation', 'driverAllowance')} /></Field>
            </fieldset>
            <fieldset className="border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-md flex flex-col gap-sm">
              <legend className="px-xs text-label-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Airport</legend>
              <Field label="Base fare"><input min="0" type="number" value={P.airport.baseFare} onChange={setPrice('airport', 'baseFare')} /></Field>
              <Field label="Per km"><input min="0" step="0.5" type="number" value={P.airport.perKm} onChange={setPrice('airport', 'perKm')} /></Field>
            </fieldset>
          </div>
        </div>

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
            {busy ? 'Saving…' : 'Save cab'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Cabs() {
  const { data, error, loading, reload } = useFetch(() => api.get('/admin/cabs'));
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState('');

  async function toggle(c) {
    setMsg('');
    try {
      await api.patch(`/admin/cabs/${c._id}/active`, { active: !c.active });
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  }

  async function remove(c) {
    if (!window.confirm(`Delete ${c.name}? This cannot be undone.`)) return;
    setMsg('');
    try {
      await api.del(`/admin/cabs/${c._id}`);
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  }

  return (
    <div className="flex flex-col gap-xl">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Manage fleet photos, specs, order, availability, and fares — synced live with the Customer website.
        </p>
        <button
          className="inline-flex items-center gap-sm px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold"
          type="button"
          onClick={() => setForm('new')}
        >
          <Icon name="add" />
          <span>Add cab category</span>
        </button>
      </div>

      <ErrorText>{error || msg}</ErrorText>

      {loading && !data ? (
        <Loading />
      ) : (
        data && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-xl items-stretch">
            {data.cabs.map((c) => (
              <article
                key={c._id}
                className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="p-md bg-light-surface-variant/60 dark:bg-dark-surface-variant/70 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="relative h-44 rounded-sm bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-300/90 dark:to-slate-400/85 ring-1 ring-light-outline-variant dark:ring-dark-outline-variant p-3 flex items-center justify-center overflow-hidden">
                      <img alt={`${c.name} cab`} className="w-full h-full object-contain mix-blend-multiply" src={cabPhoto(c)} />
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-navy-sidebar/90 text-on-navy-sidebar text-label-sm uppercase tracking-wide">
                        {c.category}{c.fuel ? ` · ${c.fuel}` : ''}
                      </span>
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-success-container text-on-success-container text-label-sm tabular-nums font-semibold">
                        ★ {c.rating || '4.8'}
                      </span>
                    </div>
                  </div>
                  <div className="p-xl flex flex-col gap-md">
                    <div className="flex items-start justify-between gap-md">
                      <div>
                        <div className="flex flex-wrap items-center gap-sm">
                          <h2 className="text-title-lg font-title">{c.name}</h2>
                          {c.bestFor && (
                            <span className="px-2 py-0.5 rounded-full bg-taxi-amber-soft text-on-taxi-amber-soft text-label-sm font-medium">
                              {c.bestFor}
                            </span>
                          )}
                        </div>
                        <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-xs">
                          {c.seats} seats · {c.luggage || '—'} · {c.transmission} · {c.ac !== false ? 'AC' : 'Non-AC'} · Order #{c.sortOrder ?? 0} · <span className="font-mono">{c.key}</span>
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-xs cursor-pointer shrink-0">
                        <input checked={c.active} type="checkbox" onChange={() => toggle(c)} />
                        <span className={`text-label-sm font-semibold ${c.active ? 'text-success' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'}`}>
                          {c.active ? 'Active' : 'Disabled'}
                        </span>
                      </label>
                    </div>

                    <div className="grid grid-cols-3 gap-sm text-body-sm pt-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                      <div>
                        <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Local</div>
                        <div className="font-semibold tabular-nums mt-xs">{inr(c.pricing.local.baseFare)} base</div>
                        <div className="text-label-sm tabular-nums">₹{c.pricing.local.perKm}/km</div>
                      </div>
                      <div>
                        <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Outstation</div>
                        <div className="font-semibold tabular-nums mt-xs">{inr(c.pricing.outstation.minimumFare)} min</div>
                        <div className="text-label-sm tabular-nums">
                          ₹{c.pricing.outstation.perKm}/km · {inr(c.pricing.outstation.driverAllowance)} DA
                        </div>
                      </div>
                      <div>
                        <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Airport</div>
                        <div className="font-semibold tabular-nums mt-xs">{inr(c.pricing.airport.baseFare)} base</div>
                        <div className="text-label-sm tabular-nums">₹{c.pricing.airport.perKm}/km</div>
                      </div>
                    </div>
                  </div>
                </div>

                <footer className="px-xl py-md border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-end gap-sm">
                  <button
                    className="px-md py-xs rounded-sm border border-light-outline dark:border-dark-outline text-label-md hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant"
                    type="button"
                    onClick={() => setForm(c)}
                  >
                    Edit cab &amp; pricing
                  </button>
                  <button
                    className="px-md py-xs rounded-sm text-error text-label-md hover:bg-error-container"
                    type="button"
                    onClick={() => remove(c)}
                  >
                    Delete
                  </button>
                </footer>
              </article>
            ))}
          </section>
        )
      )}

      {form && (
        <CabForm
          cab={form === 'new' ? null : form}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
