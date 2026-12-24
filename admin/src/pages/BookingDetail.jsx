import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import {
  Badge,
  ErrorText,
  Field,
  Icon,
  Loading,
  Modal,
  fmtDate,
  fmtDateTime,
  inr,
  label,
  telUrl,
  useFetch,
  whatsappUrl,
} from '../components/ui';

const TIMELINE_STEPS = [
  ['PENDING', 'Pending'],
  ['CONFIRMED', 'Confirmed'],
  ['DRIVER_ASSIGNED', 'Driver assigned'],
  ['DRIVER_ON_THE_WAY', 'Driver on the way'],
  ['TRIP_STARTED', 'Trip started'],
  ['COMPLETED', 'Completed'],
];

function ReasonModal({ title, action, onSubmit, onClose }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function go() {
    if (!text.trim()) return setErr('Please write a reason.');
    setBusy(true);
    try {
      await onSubmit(text.trim());
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal title={title} onClose={onClose}>
      <Field label="Reason (the customer will see this)">
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} />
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
          type="button"
          onClick={go}
        >
          {busy ? 'Please wait…' : action}
        </button>
      </div>
    </Modal>
  );
}

function DriverModal({ booking, onDone, onClose }) {
  const { data } = useFetch(() => api.get('/admin/drivers?active=true&limit=100'));
  const [manual, setManual] = useState(false);
  const [f, setF] = useState({
    driverId: '',
    driverName: '',
    driverPhone: '',
    vehicleName: '',
    vehicleNumber: '',
    vehicleType: booking.cabId?.category || '',
    specialInstructions: '',
    force: false,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const drivers = [...(data?.drivers || [])].sort((a, b) => {
    const rank = (d) => {
      const availScore = d.status === 'AVAILABLE' ? 0 : d.status === 'OFF_DUTY' ? 1 : 2;
      const cabMatch = booking.cabId?._id && String(d.cabId?._id) === String(booking.cabId._id) ? 0 : 1;
      return availScore * 10 + cabMatch;
    };
    return rank(a) - rank(b);
  });
  const selectedDriver = drivers.find((x) => x._id === f.driverId);

  function pickDriver(e) {
    const d = drivers.find((x) => x._id === e.target.value);
    setF({
      ...f,
      driverId: e.target.value,
      vehicleName: d?.vehicleName || '',
      vehicleNumber: d?.vehicleNumber || '',
      vehicleType: d?.cabId?.name || booking.cabId?.category || '',
    });
  }

  async function go() {
    setBusy(true);
    setErr('');
    try {
      const body = manual ? { driverName: f.driverName, driverPhone: f.driverPhone } : { driverId: f.driverId };
      await api.post(`/admin/bookings/${booking._id}/assign-driver`, {
        ...body,
        vehicleName: f.vehicleName,
        vehicleNumber: f.vehicleNumber,
        vehicleType: f.vehicleType,
        specialInstructions: f.specialInstructions,
        force: f.force,
      });
      onDone();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  return (
    <Modal title="Assign driver" onClose={onClose}>
      <label className="flex items-center gap-sm text-body-sm cursor-pointer">
        <input checked={manual} type="checkbox" onChange={(e) => setManual(e.target.checked)} />
        <span>Enter driver details manually (not a saved driver)</span>
      </label>

      {manual ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Field label="Driver name"><input value={f.driverName} onChange={set('driverName')} /></Field>
          <Field label="Driver mobile number"><input maxLength={10} value={f.driverPhone} onChange={set('driverPhone')} /></Field>
        </div>
      ) : (
        <Field
          hint={
            selectedDriver && selectedDriver.status !== 'AVAILABLE'
              ? `Note: ${selectedDriver.name} is currently marked ${label(selectedDriver.status)}.`
              : 'Available & matching-cab drivers appear first.'
          }
          label="Saved driver"
        >
          <select value={f.driverId} onChange={pickDriver}>
            <option value="">Choose a driver…</option>
            {drivers.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name} · {label(d.status)}
                {d.cabId?.name ? ` · ${d.cabId.name}` : ''}
                {d.vehicleNumber ? ` (${d.vehicleNumber})` : ''}
              </option>
            ))}
          </select>
        </Field>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
        <Field label="Car name"><input value={f.vehicleName} onChange={set('vehicleName')} /></Field>
        <Field label="Car number"><input value={f.vehicleNumber} onChange={set('vehicleNumber')} /></Field>
      </div>
      <Field label="Car type"><input value={f.vehicleType} onChange={set('vehicleType')} /></Field>
      <Field label="Special instructions"><textarea rows={2} value={f.specialInstructions} onChange={set('specialInstructions')} /></Field>
      <label className="flex items-center gap-sm text-body-sm cursor-pointer">
        <input checked={f.force} type="checkbox" onChange={set('force')} />
        <span>Assign even if the driver has an overlapping trip</span>
      </label>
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
          className="px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold disabled:opacity-50"
          disabled={busy || (!manual && !f.driverId)}
          type="button"
          onClick={go}
        >
          {busy ? 'Assigning…' : 'Assign driver'}
        </button>
      </div>
    </Modal>
  );
}

function CashModal({ booking, onDone, onClose }) {
  const due = booking.fare.finalAmount - booking.paidAmount;
  const [amount, setAmount] = useState(String(due));
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function go() {
    setBusy(true);
    setErr('');
    try {
      await api.post(`/admin/bookings/${booking._id}/record-cash`, { amount: Number(amount), note });
      onDone();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }
  return (
    <Modal title="Record cash / bank payment" onClose={onClose}>
      <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Balance due: <strong className="text-light-on-surface dark:text-dark-on-surface">{inr(due)}</strong>
      </p>
      <Field label="Amount received (₹)"><input max={due} min="1" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      <Field label="Note (optional)"><input placeholder="e.g. paid to driver in cash" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <ErrorText>{err}</ErrorText>
      <div className="flex justify-end gap-sm pt-sm">
        <button className="px-lg py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-lg" type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          className="px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold disabled:opacity-50"
          disabled={busy}
          type="button"
          onClick={go}
        >
          {busy ? 'Saving…' : 'Save payment'}
        </button>
      </div>
    </Modal>
  );
}

function EditBookingModal({ booking, onDone, onClose }) {
  const cabs = useFetch(() => api.get('/admin/cabs'));
  const [f, setF] = useState({
    pickupAddress: booking.pickup?.address || '',
    dropAddress: booking.drop?.address || '',
    journeyDate: booking.journeyDate ? String(booking.journeyDate).slice(0, 10) : '',
    journeyTime: booking.journeyTime || '09:00',
    returnDate: booking.returnDate ? String(booking.returnDate).slice(0, 10) : '',
    returnTime: booking.returnTime || '18:00',
    cabId: booking.cabId?._id || '',
    manualAdjustment: String(booking.fare?.manualAdjustment || 0),
    adjustmentNote: booking.fare?.adjustmentNote || '',
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const payload = {
        pickupAddress: f.pickupAddress.trim(),
        dropAddress: f.dropAddress.trim(),
        journeyDate: f.journeyDate,
        journeyTime: f.journeyTime,
        cabId: f.cabId || undefined,
        manualAdjustment: Number(f.manualAdjustment) || 0,
        adjustmentNote: f.adjustmentNote.trim(),
      };
      if (booking.tripType === 'round_trip') {
        payload.returnDate = f.returnDate;
        payload.returnTime = f.returnTime;
      }
      await api.patch(`/admin/bookings/${booking._id}`, payload);
      onDone();
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  return (
    <Modal title={`Edit / Reschedule ${booking.bookingId}`} onClose={onClose}>
      <form className="flex flex-col gap-md" onSubmit={save}>
        <Field label="Pickup address">
          <input required value={f.pickupAddress} onChange={(e) => setF({ ...f, pickupAddress: e.target.value })} />
        </Field>
        <Field label="Drop address">
          <input required value={f.dropAddress} onChange={(e) => setF({ ...f, dropAddress: e.target.value })} />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Field label="Journey date">
            <input required type="date" value={f.journeyDate} onChange={(e) => setF({ ...f, journeyDate: e.target.value })} />
          </Field>
          <Field label="Pickup time">
            <input required type="time" value={f.journeyTime} onChange={(e) => setF({ ...f, journeyTime: e.target.value })} />
          </Field>
        </div>
        {booking.tripType === 'round_trip' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <Field label="Return date">
              <input required type="date" value={f.returnDate} onChange={(e) => setF({ ...f, returnDate: e.target.value })} />
            </Field>
            <Field label="Return time">
              <input required type="time" value={f.returnTime} onChange={(e) => setF({ ...f, returnTime: e.target.value })} />
            </Field>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Field label="Cab category">
            <select value={f.cabId} onChange={(e) => setF({ ...f, cabId: e.target.value })}>
              {(cabs.data?.cabs || []).map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.category})
                </option>
              ))}
            </select>
          </Field>
          <Field hint="Use + for extra toll/waiting, - for discount" label="Fare adjustment (₹)">
            <input
              max="50000"
              min="-50000"
              type="number"
              value={f.manualAdjustment}
              onChange={(e) => setF({ ...f, manualAdjustment: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Adjustment reason (optional)">
          <input
            placeholder="e.g. Toll/parking extra or goodwill discount"
            value={f.adjustmentNote}
            onChange={(e) => setF({ ...f, adjustmentNote: e.target.value })}
          />
        </Field>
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
            {busy ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function RefundModal({ payment, onDone, onClose }) {
  const max = payment.amount - (payment.refund?.amount || 0);
  const [amount, setAmount] = useState(String(max));
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function go() {
    setBusy(true);
    setErr('');
    try {
      await api.post(`/admin/payments/${payment._id}/refund`, { amount: Number(amount), reason });
      onDone();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }
  const isManual = !payment.razorpayPaymentId || payment.razorpayPaymentId.startsWith('pay_demo_');
  return (
    <Modal title="Refund payment" onClose={onClose}>
      <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {isManual
          ? `Records a manual/demo refund in D2Cabs and updates booking balance. Maximum: ${inr(max)}`
          : `Refund goes back to the customer's original payment method through Razorpay. Maximum: ${inr(max)}`}
      </p>
      <Field label="Refund amount (₹)"><input max={max} min="1" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      <Field label="Reason"><input value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
      <ErrorText>{err}</ErrorText>
      <div className="flex justify-end gap-sm pt-sm">
        <button className="px-lg py-sm rounded-sm border border-light-outline dark:border-dark-outline text-label-lg" type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          className="px-lg py-sm rounded-sm bg-error text-on-error text-label-lg font-semibold disabled:opacity-50"
          disabled={busy}
          type="button"
          onClick={go}
        >
          {busy ? 'Refunding…' : 'Refund'}
        </button>
      </div>
    </Modal>
  );
}

export default function BookingDetail() {
  const { id } = useParams();
  const { data, error, loading, reload } = useFetch(() => api.get(`/admin/bookings/${id}`), [id]);
  const [modal, setModal] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  useEffect(() => {
    if (data) setNote(data.booking.adminNote || '');
  }, [data]);

  if (loading && !data) return <Loading />;
  if (error) return <ErrorText>{error}</ErrorText>;

  const { booking: b, payments, feedback } = data;
  const st = b.bookingStatus;
  const due = b.fare.finalAmount - b.paidAmount;
  const historyMap = Object.fromEntries((b.statusHistory || []).map((h) => [h.status, h.at]));
  const currentIdx = TIMELINE_STEPS.findIndex(([k]) => k === st);

  async function run(fn) {
    setBusy(true);
    setMsg('');
    try {
      await fn();
      setModal(null);
      window.dispatchEvent(new Event('admin-bookings-changed'));
      reload();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  const post = (path, body = {}) => run(() => api.post(`/admin/bookings/${b._id}/${path}`, body));
  const setStatus = (status, noteText = '') => post('status', { status, note: noteText });

  const custPhoneHref = telUrl(b.customerDetails.phone);
  const waMessage = b.driverSnapshot?.name
    ? `Hello ${b.customerDetails.name}, your D2Cabs ride (${b.bookingId}) on ${fmtDate(b.journeyDate)} at ${b.journeyTime} (${b.pickup.address} -> ${b.drop.address}) has driver assigned:\nDriver: ${b.driverSnapshot.name} (${b.driverSnapshot.phone})\nCab: ${b.driverSnapshot.vehicleName || b.cabId?.name || 'Cab'} (${b.driverSnapshot.vehicleNumber || '—'})`
    : st === 'CONFIRMED' && due > 0
      ? `Hello ${b.customerDetails.name}, your D2Cabs booking ${b.bookingId} (${b.pickup.address} -> ${b.drop.address}, ${fmtDate(b.journeyDate)} ${b.journeyTime}) is confirmed! Total: ${inr(b.fare.finalAmount)}, Balance due: ${inr(due)}. Please complete payment from My Bookings.`
      : `Hello ${b.customerDetails.name}, update for your D2Cabs booking ${b.bookingId} (${b.pickup.address} -> ${b.drop.address}, ${fmtDate(b.journeyDate)} ${b.journeyTime}) — Status: ${label(st)}.`;
  const custWaHref = whatsappUrl(b.customerDetails.phone, waMessage);

  return (
    <div className="flex flex-col gap-xl">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-wrap items-center gap-md">
          <Link
            className="no-print inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-light-outline-variant dark:border-dark-outline-variant text-label-md hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant"
            to="/bookings"
          >
            <Icon name="arrow_back" />
            <span>Bookings</span>
          </Link>
          <h2 className="font-headline text-headline-md font-mono">{b.bookingId}</h2>
          <Badge status={st} />
          <Badge status={b.paymentStatus} />
        </div>

        <div className="no-print flex flex-wrap items-center gap-sm">
          {custPhoneHref && (
            <a
              className="inline-flex items-center gap-xs px-md py-xs rounded-sm border border-light-outline dark:border-dark-outline text-label-md hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant"
              href={custPhoneHref}
            >
              <Icon name="call" className="text-[17px]" />
              <span>Call Customer</span>
            </a>
          )}
          {custWaHref && (
            <a
              className="inline-flex items-center gap-xs px-md py-xs rounded-sm bg-success-container text-on-success-container text-label-md font-semibold hover:opacity-90"
              href={custWaHref}
              rel="noreferrer"
              target="_blank"
            >
              <Icon name="chat" className="text-[17px]" />
              <span>{b.driverSnapshot?.name ? 'WhatsApp Driver Details' : 'WhatsApp Customer'}</span>
            </a>
          )}
          <button
            className="inline-flex items-center gap-xs px-md py-xs rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-md font-semibold"
            type="button"
            onClick={() => window.print()}
          >
            <Icon name="print" className="text-[17px]" />
            <span>Print Invoice</span>
          </button>
        </div>
      </div>

      <ErrorText>{msg}</ErrorText>

      <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm">
        <div className="flex items-center justify-between mb-lg">
          <h3 className="text-title-md font-title">Trip status timeline</h3>
          {(st === 'CANCELLED' || st === 'REJECTED') && <Badge status={st} />}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-sm">
          {TIMELINE_STEPS.map(([stepKey, stepLabel], idx) => {
            const reached = Boolean(historyMap[stepKey]) || (currentIdx >= 0 && idx <= currentIdx);
            const active = st === stepKey;
            const barCls = active && st !== 'COMPLETED'
              ? 'bg-taxi-amber'
              : reached
                ? 'bg-success'
                : 'bg-light-surface-container-high dark:bg-dark-surface-container-high';
            return (
              <div key={stepKey} className="flex flex-col gap-xs">
                <div className={`h-2 rounded-full ${barCls}`} />
                <span className={`text-label-sm ${reached ? 'font-semibold' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'}`}>
                  {stepLabel}
                </span>
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {historyMap[stepKey] ? fmtDateTime(historyMap[stepKey]) : '—'}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-start">
        <div className="xl:col-span-8 flex flex-col gap-xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-xl items-stretch">
            <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-md">
              <h3 className="text-title-md font-title">Trip details</h3>
              <div className="flex flex-col gap-sm text-body-sm">
                <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Pickup</span><span className="font-medium text-right">{b.pickup.address}</span></div>
                <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Drop</span><span className="font-medium text-right">{b.drop.address}</span></div>
                <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Date &amp; time</span><span className="font-medium tabular-nums text-right">{fmtDate(b.journeyDate)} at {b.journeyTime}</span></div>
                {b.returnDate && (
                  <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Return</span><span className="font-medium tabular-nums text-right">{fmtDate(b.returnDate)} {b.returnTime}</span></div>
                )}
                <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Trip type</span><span className="font-medium text-right">{label(b.serviceType)} · {b.tripType === 'round_trip' ? 'Round trip' : 'One way'} · {b.fare.distanceKm} km</span></div>
                <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Cab</span><span className="font-medium text-right">{b.cabId?.name} ({b.cabId?.category}){b.addons.length > 0 ? ` · ${b.addons.join(', ')}` : ''}</span></div>
              </div>
            </article>

            <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-md">
              <h3 className="text-title-md font-title">Customer</h3>
              <div className="flex flex-col gap-sm text-body-sm">
                <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Name</span><span className="font-medium">{b.customerId?.name || b.customerDetails.name}</span></div>
                <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Phone</span><span className="font-medium tabular-nums">{b.customerDetails.phone}</span></div>
                <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Email</span><span className="font-medium truncate">{b.customerDetails.email}</span></div>
                {b.customerId && (
                  <div className="flex justify-between gap-md">
                    <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Account</span>
                    <Link className="text-info dark:text-taxi-amber hover:underline font-medium" to="/customers">
                      Customer account{b.customerId.isActive === false ? ' (blocked)' : ''}
                    </Link>
                  </div>
                )}
                {b.customerNote && (
                  <div className="pt-xs text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Note: {b.customerNote}
                  </div>
                )}
              </div>
            </article>
          </div>

          <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-md">
            <h3 className="text-title-md font-title">Fare breakdown</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-md text-body-sm">
              <div className="p-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Trip fare</div>
                <div className="text-title-md font-semibold tabular-nums mt-xs">{inr(b.fare.baseFare)}</div>
              </div>
              <div className="p-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Driver allowance</div>
                <div className="text-title-md font-semibold tabular-nums mt-xs">{inr(b.fare.driverAllowance)}</div>
              </div>
              <div className="p-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Add-ons</div>
                <div className="text-title-md font-semibold tabular-nums mt-xs">{inr(b.fare.addonAmount)}</div>
              </div>
              <div className="p-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">GST</div>
                <div className="text-title-md font-semibold tabular-nums mt-xs">{inr(b.fare.gst)}</div>
              </div>
              <div className="p-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Advance choice</div>
                <div className="text-title-md font-semibold tabular-nums mt-xs">{b.payPercent}%</div>
              </div>
              {b.fare.couponDiscount > 0 && (
                <div className="p-md rounded-sm bg-success-container/60 text-on-success-container">
                  <div className="text-label-sm">Promo ({b.fare.couponCode})</div>
                  <div className="text-title-md font-semibold tabular-nums mt-xs">-{inr(b.fare.couponDiscount)}</div>
                </div>
              )}
              {b.fare.manualAdjustment !== 0 && b.fare.manualAdjustment !== undefined && (
                <div className="p-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low">
                  <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Adjustment{b.fare.adjustmentNote ? ` (${b.fare.adjustmentNote})` : ''}
                  </div>
                  <div className="text-title-md font-semibold tabular-nums mt-xs">
                    {b.fare.manualAdjustment > 0 ? `+${inr(b.fare.manualAdjustment)}` : `-${inr(Math.abs(b.fare.manualAdjustment))}`}
                  </div>
                </div>
              )}
              <div className="p-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Total</div>
                <div className="text-title-md font-bold tabular-nums mt-xs">{inr(b.fare.finalAmount)}</div>
              </div>
              <div className="p-md rounded-sm bg-success-container text-on-success-container">
                <div className="text-label-sm">Paid</div>
                <div className="text-title-md font-bold tabular-nums mt-xs">{inr(b.paidAmount)}</div>
              </div>
              <div className="p-md rounded-sm bg-warning-container text-on-warning-container">
                <div className="text-label-sm">Balance</div>
                <div className="text-title-md font-bold tabular-nums mt-xs">{inr(due)}</div>
              </div>
            </div>
          </article>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-xl items-stretch">
            <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-md">
              <h3 className="text-title-md font-title">Assigned driver</h3>
              {b.driverSnapshot?.name ? (
                <div className="flex flex-col gap-sm text-body-sm">
                  <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Driver name</span><span className="font-medium">{b.driverSnapshot.name}</span></div>
                  <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Mobile</span><span className="font-medium tabular-nums">{b.driverSnapshot.phone}</span></div>
                  <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Car name</span><span className="font-medium">{b.driverSnapshot.vehicleName || '—'}</span></div>
                  <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Car number</span><span className="font-mono font-semibold">{b.driverSnapshot.vehicleNumber || '—'}</span></div>
                  {b.driverSnapshot.vehicleType && (
                    <div className="flex justify-between gap-md"><span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Car type</span><span className="font-medium">{b.driverSnapshot.vehicleType}</span></div>
                  )}
                  {b.driverSnapshot.specialInstructions && (
                    <p className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pt-xs">
                      Instructions: {b.driverSnapshot.specialInstructions}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">No driver assigned yet.</p>
              )}
            </article>

            <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-md">
              <h3 className="text-title-md font-title">Payments</h3>
              {payments.length === 0 ? (
                <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">No payments yet.</p>
              ) : (
                <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-body-sm">
                  {payments.map((p) => (
                    <div key={p._id} className="py-sm flex items-center justify-between gap-md">
                      <div>
                        <div className="font-medium">{p.method || 'Payment'}{p.note ? ` · ${p.note}` : ''}</div>
                        <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {fmtDateTime(p.paidAt || p.createdAt)}
                        </div>
                        {p.razorpayPaymentId && <div className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{p.razorpayPaymentId}</div>}
                      </div>
                      <div className="text-right flex flex-col items-end gap-xs">
                        <div className="font-semibold tabular-nums">{inr(p.amount)}</div>
                        <Badge status={p.status} />
                        {p.refund?.amount > 0 && <small className="text-label-sm">refunded {inr(p.refund.amount)}</small>}
                        {p.status === 'PAID' && (
                          <button
                            className="px-sm py-xs rounded-xs border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant"
                            type="button"
                            onClick={() => setModal({ refund: p })}
                          >
                            Refund
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-xl items-stretch">
            <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-md">
              <h3 className="text-title-md font-title">Status history</h3>
              <ul className="flex flex-col gap-sm text-body-sm">
                {b.statusHistory.map((h, i) => (
                  <li key={i} className="border-l-2 border-light-outline-variant dark:border-dark-outline-variant pl-md">
                    <div className="font-semibold">{label(h.status)}</div>
                    <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {fmtDateTime(h.at)}
                    </div>
                    {h.note && <div className="text-body-sm mt-xs">{h.note}</div>}
                  </li>
                ))}
              </ul>
            </article>

            <article className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-md">
              <h3 className="text-title-md font-title">Admin note (private)</h3>
              <textarea rows={3} value={note} onChange={(e) => { setNote(e.target.value); setNoteSaved(false); }} />
              <div className="flex items-center justify-between gap-sm">
                <span className="text-label-sm text-success">{noteSaved ? 'Note saved.' : ''}</span>
                <button
                  className="px-md py-xs rounded-sm border border-light-outline dark:border-dark-outline text-label-md hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant disabled:opacity-50"
                  disabled={busy}
                  type="button"
                  onClick={() =>
                    run(async () => {
                      await api.patch(`/admin/bookings/${b._id}/note`, { adminNote: note });
                      setNoteSaved(true);
                    })
                  }
                >
                  Save note
                </button>
              </div>
              {feedback && (
                <div className="pt-md border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <div className="text-label-md font-semibold mb-xs">Customer rating</div>
                  <div className="flex items-center gap-xs text-taxi-amber">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Icon key={n} fill={n <= feedback.rating} name="star" />
                    ))}
                    <span className="text-label-md text-light-on-surface dark:text-dark-on-surface ml-xs tabular-nums">
                      {feedback.rating} / 5
                    </span>
                  </div>
                  {feedback.comment && <p className="text-body-sm mt-xs">{feedback.comment}</p>}
                </div>
              )}
            </article>
          </div>
        </div>

        <aside className="no-print xl:col-span-4 bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-md xl:sticky xl:top-24">
          <h3 className="text-title-md font-title">Operations actions</h3>
          <div className="flex flex-col gap-sm">
            {st === 'PENDING' && (
              <>
                <button
                  className="w-full px-lg py-sm rounded-sm bg-success text-on-success text-label-lg font-semibold hover:opacity-90 disabled:opacity-50"
                  disabled={busy}
                  type="button"
                  onClick={() => post('approve', {})}
                >
                  Accept &amp; ask for payment
                </button>
                <button
                  className="w-full px-lg py-sm rounded-sm bg-error-container text-on-error-container text-label-lg font-semibold disabled:opacity-50"
                  disabled={busy}
                  type="button"
                  onClick={() => setModal('reject')}
                >
                  Reject
                </button>
              </>
            )}

            {(st === 'CONFIRMED' || st === 'DRIVER_ASSIGNED') && (
              <button
                className="w-full px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold disabled:opacity-50"
                disabled={busy}
                type="button"
                onClick={() => setModal('driver')}
              >
                {st === 'CONFIRMED' ? 'Assign driver' : 'Change driver'}
              </button>
            )}

            {st === 'DRIVER_ASSIGNED' && (
              <button
                className="w-full px-lg py-sm rounded-sm border border-light-outline dark:border-dark-outline hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant text-label-lg disabled:opacity-50"
                disabled={busy}
                type="button"
                onClick={() => setStatus('DRIVER_ON_THE_WAY')}
              >
                Driver on the way
              </button>
            )}

            {(st === 'DRIVER_ASSIGNED' || st === 'DRIVER_ON_THE_WAY') && (
              <button
                className="w-full px-lg py-sm rounded-sm border border-light-outline dark:border-dark-outline hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant text-label-lg disabled:opacity-50"
                disabled={busy}
                type="button"
                onClick={() => setStatus('TRIP_STARTED')}
              >
                Start trip
              </button>
            )}

            {st === 'TRIP_STARTED' && (
              <button
                className="w-full px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold disabled:opacity-50"
                disabled={busy}
                type="button"
                onClick={() => setStatus('COMPLETED')}
              >
                Complete trip
              </button>
            )}

            {!['PENDING', 'REJECTED', 'CANCELLED'].includes(st) && due > 0 && (
              <>
                <button
                  className="w-full px-lg py-sm rounded-sm bg-light-primary dark:bg-dark-surface-container text-light-on-primary dark:text-dark-on-surface text-label-lg font-semibold disabled:opacity-50"
                  disabled={busy}
                  type="button"
                  onClick={() => setModal('cash')}
                >
                  Record cash payment
                </button>
                <button
                  className="w-full px-lg py-sm rounded-sm border border-taxi-amber text-on-taxi-amber-soft dark:text-taxi-amber text-label-lg font-semibold hover:bg-taxi-amber-soft/30 disabled:opacity-50"
                  disabled={busy}
                  type="button"
                  onClick={() => post('remind-payment', {})}
                >
                  Send payment reminder
                </button>
              </>
            )}

            {!['COMPLETED', 'REJECTED', 'CANCELLED'].includes(st) && (
              <button
                className="w-full px-lg py-sm rounded-sm border border-light-outline dark:border-dark-outline hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant text-label-lg disabled:opacity-50"
                disabled={busy}
                type="button"
                onClick={() => setModal('edit')}
              >
                Edit / Reschedule booking
              </button>
            )}

            {['CONFIRMED', 'DRIVER_ASSIGNED', 'DRIVER_ON_THE_WAY'].includes(st) && (
              <button
                className="w-full px-lg py-sm rounded-sm border border-error text-error text-label-lg hover:bg-error-container disabled:opacity-50"
                disabled={busy}
                type="button"
                onClick={() => setModal('cancel')}
              >
                Cancel booking
              </button>
            )}

            {['COMPLETED', 'REJECTED', 'CANCELLED'].includes(st) && due <= 0 && (
              <span className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No further actions.
              </span>
            )}
          </div>

          {st === 'CANCELLED' && b.paidAmount > 0 && (
            <ErrorText>Customer paid {inr(b.paidAmount)} — refund it from the Payments section.</ErrorText>
          )}
        </aside>
      </div>

      {modal === 'reject' && (
        <ReasonModal
          action="Reject booking"
          title="Reject booking"
          onClose={() => setModal(null)}
          onSubmit={(reason) =>
            api.post(`/admin/bookings/${b._id}/reject`, { reason }).then(() => {
              setModal(null);
              reload();
            })
          }
        />
      )}
      {modal === 'cancel' && (
        <ReasonModal
          action="Cancel booking"
          title="Cancel booking"
          onClose={() => setModal(null)}
          onSubmit={(note2) =>
            api.post(`/admin/bookings/${b._id}/status`, { status: 'CANCELLED', note: note2 }).then(() => {
              setModal(null);
              reload();
            })
          }
        />
      )}
      {modal === 'driver' && (
        <DriverModal
          booking={b}
          onClose={() => setModal(null)}
          onDone={() => {
            setModal(null);
            reload();
          }}
        />
      )}
      {modal === 'cash' && (
        <CashModal
          booking={b}
          onClose={() => setModal(null)}
          onDone={() => {
            setModal(null);
            reload();
          }}
        />
      )}
      {modal === 'edit' && (
        <EditBookingModal
          booking={b}
          onClose={() => setModal(null)}
          onDone={() => {
            setModal(null);
            reload();
          }}
        />
      )}
      {modal && modal.refund && (
        <RefundModal
          payment={modal.refund}
          onClose={() => setModal(null)}
          onDone={() => {
            setModal(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
