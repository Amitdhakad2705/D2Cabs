import { useEffect, useState } from 'react';
import { api, qs } from '../api';
import { ErrorText, Field, Icon, Modal, inr, istDateISO, label } from './ui';

function estimateManualFare(cab, { serviceType, tripType, distanceKm, days, pricingRules }) {
  if (!cab?.pricing || !Number.isFinite(distanceKm) || distanceKm <= 0) return null;
  const p = cab.pricing;
  const gstRate = Number.isFinite(pricingRules?.gstPercent) ? pricingRules.gstPercent / 100 : 0.05;
  const minKm = Number.isFinite(pricingRules?.roundTripMinBillableKm) ? pricingRules.roundTripMinBillableKm : 250;
  const allowancePerDay = Number.isFinite(pricingRules?.roundTripDriverAllowancePerDay)
    ? pricingRules.roundTripDriverAllowancePerDay
    : 300;

  let base = 0;
  let driverAllowance = 0;
  if (serviceType === 'local') {
    base = p.local.baseFare + distanceKm * p.local.perKm;
  } else if (serviceType === 'airport') {
    base = p.airport.baseFare + distanceKm * p.airport.perKm;
  } else if (tripType === 'round_trip') {
    const billableKm = Math.max(distanceKm * 2, minKm);
    base = billableKm * p.outstation.perKm;
    driverAllowance = allowancePerDay * Math.max(1, days || 1);
  } else {
    base = Math.max(p.outstation.minimumFare, distanceKm * p.outstation.perKm);
    driverAllowance = p.outstation.driverAllowance;
  }
  const gst = serviceType === 'outstation' ? base * gstRate : 0;
  return {
    fare: Math.round(base),
    driverAllowance: Math.round(driverAllowance),
    gst: Math.round(gst),
    finalAmount: Math.round(base + driverAllowance + gst),
  };
}

function LocationField({ label: fieldLabel, value, onChangeText, onSelectPlace, placeholder }) {
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState([]);

  useEffect(() => {
    const q = value.trim();
    if (!open || q.length < 2) {
      setResults([]);
      return undefined;
    }
    const t = setTimeout(async () => {
      try {
        const res = await api.get(`/locations/search${qs({ q })}`);
        setResults(res.results || []);
      } catch {
        setResults([]);
      }
    }, 260);
    return () => clearTimeout(t);
  }, [value, open]);

  return (
    <div className="relative">
      <Field label={fieldLabel}>
        <input
          placeholder={placeholder}
          required
          type="text"
          value={value}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          onChange={(e) => {
            onChangeText(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
        />
      </Field>
      {open && results.length > 0 && (
        <ul className="absolute z-30 left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-sm shadow-lg divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-body-sm">
          {results.map((r) => (
            <li key={`${r.label}-${r.lat}-${r.lon}`}>
              <button
                className="w-full text-left px-md py-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant flex items-start gap-xs"
                type="button"
                onMouseDown={() => {
                  onSelectPlace(r);
                  setOpen(false);
                }}
              >
                <Icon className="text-[16px] text-taxi-amber mt-0.5 shrink-0" name="location_on" />
                <span className="truncate">{r.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ManualBookingModal({ onClose, onCreated }) {
  const [cabs, setCabs] = useState([]);
  const [config, setConfig] = useState(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  const [pickup, setPickup] = useState({ address: '', latitude: null, longitude: null });
  const [drop, setDrop] = useState({ address: '', latitude: null, longitude: null });
  const [serviceType, setServiceType] = useState('outstation');
  const [tripType, setTripType] = useState('one_way');
  const [distanceKm, setDistanceKm] = useState('');
  const [journeyDate, setJourneyDate] = useState(istDateISO(0));
  const [journeyTime, setJourneyTime] = useState('10:00');
  const [returnDate, setReturnDate] = useState(istDateISO(1));
  const [returnTime, setReturnTime] = useState('18:00');

  const [cabId, setCabId] = useState('');
  const [addons, setAddons] = useState([]);
  const [customFare, setCustomFare] = useState('');
  const [paidNow, setPaidNow] = useState('');
  const [initialStatus, setInitialStatus] = useState('CONFIRMED');
  const [adminNote, setAdminNote] = useState('');

  const [quoteMap, setQuoteMap] = useState({});
  const [quoting, setQuoting] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/admin/cabs'), api.get('/config')])
      .then(([cabRes, cfgRes]) => {
        const activeCabs = (cabRes.cabs || []).filter((c) => c.active);
        setCabs(activeCabs);
        if (activeCabs.length && !cabId) setCabId(activeCabs[0]._id);
        setConfig(cfgRes);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const hasBothCoords =
      Number.isFinite(pickup.latitude) &&
      Number.isFinite(pickup.longitude) &&
      Number.isFinite(drop.latitude) &&
      Number.isFinite(drop.longitude);
    if (!hasBothCoords) return;

    let active = true;
    setQuoting(true);
    api
      .post('/fare/quote', {
        pickup: { latitude: pickup.latitude, longitude: pickup.longitude },
        drop: { latitude: drop.latitude, longitude: drop.longitude },
        tripType: serviceType === 'outstation' ? tripType : 'one_way',
        journeyDate,
        returnDate: tripType === 'round_trip' ? returnDate : undefined,
      })
      .then((res) => {
        if (!active) return;
        setServiceType(res.serviceType);
        setTripType(res.tripType);
        setDistanceKm(String(res.distanceKm));
        const map = {};
        for (const q of res.quotes || []) map[q.cabId] = q;
        setQuoteMap(map);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setQuoting(false);
      });
    return () => {
      active = false;
    };
  }, [pickup.latitude, pickup.longitude, drop.latitude, drop.longitude, tripType, serviceType, journeyDate, returnDate]);

  const selectedCab = cabs.find((c) => c._id === cabId);
  const parsedDist = Number(distanceKm);
  const days =
    tripType === 'round_trip' && journeyDate && returnDate
      ? Math.max(1, Math.round((new Date(returnDate) - new Date(journeyDate)) / 86400000) + 1)
      : 1;

  const autoQuote =
    (quoteMap[cabId] && Number(quoteMap[cabId].billableKm) > 0 && Number(distanceKm) > 0 ? quoteMap[cabId] : null) ||
    estimateManualFare(selectedCab, {
      serviceType,
      tripType: serviceType === 'outstation' ? tripType : 'one_way',
      distanceKm: parsedDist,
      days,
      pricingRules: config?.pricingRules,
    });

  const addonTotal = (config?.addons || [])
    .filter((a) => addons.includes(a.key))
    .reduce((sum, a) => sum + a.price, 0);
  const calculatedTotal = autoQuote ? autoQuote.finalAmount + addonTotal : null;
  const effectiveFinal = customFare !== '' && Number(customFare) > 0 ? Math.round(Number(customFare)) : calculatedTotal;

  async function submit(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const res = await api.post('/admin/bookings', {
        cabId,
        customerDetails: { name: name.trim(), phone: phone.trim(), email: email.trim() },
        pickup,
        drop,
        serviceType,
        tripType: serviceType === 'outstation' ? tripType : 'one_way',
        distanceKm: distanceKm !== '' ? Number(distanceKm) : undefined,
        journeyDate,
        journeyTime,
        returnDate: serviceType === 'outstation' && tripType === 'round_trip' ? returnDate : undefined,
        returnTime: serviceType === 'outstation' && tripType === 'round_trip' ? returnTime : undefined,
        addons,
        customFare: customFare !== '' ? Number(customFare) : undefined,
        paidNow: paidNow !== '' ? Number(paidNow) : 0,
        initialStatus,
        adminNote: adminNote.trim(),
      });
      window.dispatchEvent(new Event('admin-bookings-changed'));
      onCreated(res.booking);
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  return (
    <Modal wide title="New Manual Booking (Phone / Walk-in)" onClose={onClose}>
      <form className="flex flex-col gap-lg" onSubmit={submit}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
          <Field label="Customer Name *">
            <input placeholder="e.g. Rajesh Verma" required value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="10-Digit Mobile *">
            <input
              maxLength={10}
              placeholder="9826012345"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            />
          </Field>
          <Field label="Email (optional)">
            <input placeholder="customer@example.com" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <LocationField
            label="Pickup Address *"
            placeholder="Search city or landmark (e.g. Vijay Nagar, Indore)"
            value={pickup.address}
            onChangeText={(address) => setPickup({ address, latitude: null, longitude: null })}
            onSelectPlace={(p) => setPickup({ address: p.label, latitude: p.lat, longitude: p.lon })}
          />
          <LocationField
            label="Drop Address *"
            placeholder="Search destination (e.g. Ujjain, MP)"
            value={drop.address}
            onChangeText={(address) => setDrop({ address, latitude: null, longitude: null })}
            onSelectPlace={(p) => setDrop({ address: p.label, latitude: p.lat, longitude: p.lon })}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-md">
          <Field label="Service Type">
            <select
              value={serviceType}
              onChange={(e) => {
                const v = e.target.value;
                setServiceType(v);
                if (v !== 'outstation') setTripType('one_way');
              }}
            >
              <option value="outstation">Outstation</option>
              <option value="local">Local</option>
              <option value="airport">Airport</option>
            </select>
          </Field>
          <Field label="Trip Type">
            <select
              disabled={serviceType !== 'outstation'}
              value={serviceType === 'outstation' ? tripType : 'one_way'}
              onChange={(e) => setTripType(e.target.value)}
            >
              <option value="one_way">One way</option>
              <option value="round_trip">Round trip</option>
            </select>
          </Field>
          <Field hint={quoting ? 'Calculating route…' : 'Auto-filled or manual km'} label="Distance (km) *">
            <input
              min="1"
              placeholder="e.g. 55"
              required
              step="0.1"
              type="number"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
            />
          </Field>
          <Field label="Cab *">
            <select required value={cabId} onChange={(e) => setCabId(e.target.value)}>
              {cabs.map((c) => {
                const q = quoteMap[c._id];
                return (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.category}){q ? ` — ${inr(q.finalAmount)}` : ''}
                  </option>
                );
              })}
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-md">
          <Field label="Pickup Date *">
            <input required type="date" value={journeyDate} onChange={(e) => setJourneyDate(e.target.value)} />
          </Field>
          <Field label="Pickup Time *">
            <input required type="time" value={journeyTime} onChange={(e) => setJourneyTime(e.target.value)} />
          </Field>
          {serviceType === 'outstation' && tripType === 'round_trip' && (
            <>
              <Field label="Return Date *">
                <input min={journeyDate} required type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
              </Field>
              <Field label="Return Time *">
                <input required type="time" value={returnTime} onChange={(e) => setReturnTime(e.target.value)} />
              </Field>
            </>
          )}
        </div>

        {config?.addons?.length > 0 && (
          <div className="flex flex-wrap items-center gap-md text-body-sm">
            <span className="text-label-md font-medium">Add-ons:</span>
            {config.addons.map((a) => {
              const checked = addons.includes(a.key);
              return (
                <label key={a.key} className="inline-flex items-center gap-xs cursor-pointer select-none">
                  <input
                    checked={checked}
                    type="checkbox"
                    onChange={() => setAddons((prev) => (checked ? prev.filter((k) => k !== a.key) : [...prev, a.key]))}
                  />
                  <span>
                    {a.label} (+{inr(a.price)})
                  </span>
                </label>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
          <Field hint="Leave blank to use auto-calculated fare." label="Custom Final Fare ₹ (optional)">
            <input
              min="1"
              placeholder={calculatedTotal ? `Auto: ₹${calculatedTotal}` : 'Auto-calculated'}
              type="number"
              value={customFare}
              onChange={(e) => setCustomFare(e.target.value)}
            />
          </Field>
          <Field hint="Cash/UPI collected right now (optional)." label="Paid Upfront ₹">
            <input
              max={effectiveFinal || undefined}
              min="0"
              placeholder="0"
              type="number"
              value={paidNow}
              onChange={(e) => setPaidNow(e.target.value)}
            />
          </Field>
          <Field label="Initial Booking Status">
            <select value={initialStatus} onChange={(e) => setInitialStatus(e.target.value)}>
              <option value="CONFIRMED">Confirmed (ready for payment/driver)</option>
              <option value="PENDING">Pending approval</option>
            </select>
          </Field>
        </div>

        <Field label="Internal Note (optional)">
          <input
            placeholder="e.g. Walk-in customer / Airport flight 6E-2041"
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
          />
        </Field>

        {autoQuote && (
          <div className="p-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-md text-body-sm tabular-nums">
            <div>
              Estimated ({label(serviceType)}): Base <strong>{inr(autoQuote.fare)}</strong>
              {autoQuote.driverAllowance > 0 && (
                <>
                  {' '}
                  + Allowance <strong>{inr(autoQuote.driverAllowance)}</strong>
                </>
              )}
              {autoQuote.gst > 0 && (
                <>
                  {' '}
                  + GST <strong>{inr(autoQuote.gst)}</strong>
                </>
              )}
              {addonTotal > 0 && (
                <>
                  {' '}
                  + Add-ons <strong>{inr(addonTotal)}</strong>
                </>
              )}
            </div>
            <div className="text-title-md font-title font-bold text-taxi-amber-hover dark:text-taxi-amber">
              Final Fare: {inr(effectiveFinal)}
            </div>
          </div>
        )}

        <ErrorText>{err}</ErrorText>

        <div className="flex justify-end gap-sm pt-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
          <button
            className="px-lg py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-lg"
            type="button"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold disabled:opacity-50"
            disabled={busy}
            type="submit"
          >
            {busy ? 'Creating…' : 'Create Booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
