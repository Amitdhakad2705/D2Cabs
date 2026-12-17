import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/dashboard.css';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CAB_CATALOG, searchLocations } from '../data/cabs';
import Navbar from '../components/Navbar';
import AuthModal from '../components/AuthModal';
import {
  BookingsIcon,
  GiftIcon,
  PinIcon,
  CardIcon,
  StarIcon,
  HelpIcon,
  SettingsIcon,
  LogoutIcon,
  CarIcon,
  PhoneIcon,
  LockIcon,
  BanIcon,
} from '../components/DashIcons';

const BOOKING_TABS = [
  { key: 'active', label: 'Active' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

const STEPS = ['Booking Requested', 'Admin Confirmed', 'Driver Assigned', 'Trip Started', 'Completed'];
const STEP_INDEX = {
  PENDING: 0,
  CONFIRMED: 1,
  DRIVER_ASSIGNED: 2,
  DRIVER_ON_THE_WAY: 2,
  TRIP_STARTED: 3,
  COMPLETED: 4,
};
const PAYABLE = ['CONFIRMED', 'DRIVER_ASSIGNED', 'DRIVER_ON_THE_WAY', 'TRIP_STARTED'];
const CANCELLABLE = ['PENDING', 'CONFIRMED', 'DRIVER_ASSIGNED'];

const inr = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const fmtTime = (hhmm) => {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
const tripLabel = (b) => `${b.serviceType[0].toUpperCase()}${b.serviceType.slice(1)} · ${b.tripType === 'round_trip' ? 'Round Trip' : 'One Way'}`;

const SHORT_STEPS = ['Requested', 'Confirmed', 'Driver', 'Started', 'Done'];

function findCabImage(cabObj) {
  if (!cabObj) return '';
  const name = String(cabObj.name || '').toLowerCase();
  const key = String(cabObj.key || '').toLowerCase();
  const match = CAB_CATALOG.find((c) => c.key === key || c.name.toLowerCase() === name || name.includes(c.shortName.toLowerCase()));
  return match?.circleImg || match?.homeImg || '';
}

function handoffBookingLocations(fromLoc, toLoc, navigate) {
  localStorage.setItem(
    'd2cabsPendingLocations',
    JSON.stringify({
      fromLabel: fromLoc.address || fromLoc.label || '',
      fromLat: fromLoc.latitude ?? fromLoc.lat ?? null,
      fromLon: fromLoc.longitude ?? fromLoc.lon ?? null,
      toLabel: toLoc.address || toLoc.label || '',
      toLat: toLoc.latitude ?? toLoc.lat ?? null,
      toLon: toLoc.longitude ?? toLoc.lon ?? null,
    })
  );
  navigate('/#homeScreen');
}

function ReceiptModal({ booking: b, onClose }) {
  useEffect(() => {
    if (!b) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [b, onClose]);

  if (!b) return null;
  const drv = b.driverSnapshot && b.driverSnapshot.name ? b.driverSnapshot : null;

  return (
    <div
      aria-modal="true"
      className="d2dash-receipt-overlay"
      role="dialog"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="d2dash-receipt-modal">
        <div className="d2dash-receipt-head">
          <div>
            <strong>D2Cabs Trip Receipt</strong>
            <span>Booking ID: {b.bookingId}</span>
          </div>
          <button aria-label="Close receipt" className="d2dash-receipt-close" type="button" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="d2dash-receipt-body">
          <div className="d2dash-receipt-row"><span>Journey</span><b>{tripLabel(b)}</b></div>
          <div className="d2dash-receipt-row"><span>Date &amp; Time</span><b>{fmtDate(b.journeyDate)}, {fmtTime(b.journeyTime)}</b></div>
          <div className="d2dash-receipt-row"><span>Pickup</span><b>{b.pickup.address}</b></div>
          <div className="d2dash-receipt-row"><span>Drop</span><b>{b.drop.address}</b></div>
          <div className="d2dash-receipt-row"><span>Cab</span><b>{b.cabId ? `${b.cabId.name} (${b.cabId.category})` : '—'}</b></div>
          {drv && <div className="d2dash-receipt-row"><span>Driver</span><b>{drv.name}{drv.vehicleNumber ? ` · ${drv.vehicleNumber}` : ''}</b></div>}

          <div className="d2dash-receipt-divider" />

          <div className="d2dash-receipt-row"><span>Trip Fare ({b.fare.distanceKm} km)</span><b>{inr(b.fare.baseFare)}</b></div>
          {b.fare.driverAllowance > 0 && <div className="d2dash-receipt-row"><span>Driver Allowance</span><b>{inr(b.fare.driverAllowance)}</b></div>}
          {b.fare.addonAmount > 0 && <div className="d2dash-receipt-row"><span>Add-ons</span><b>{inr(b.fare.addonAmount)}</b></div>}
          {b.fare.gst > 0 && <div className="d2dash-receipt-row"><span>GST</span><b>{inr(b.fare.gst)}</b></div>}
          <div className="d2dash-receipt-row"><span>Paid so far</span><b>{inr(b.paidAmount)}</b></div>
          <div className="d2dash-receipt-row"><span>Balance due</span><b>{inr(b.balanceDue)}</b></div>
          <div className="d2dash-receipt-row d2dash-receipt-total"><span>Total Fare</span><b>{inr(b.fare.finalAmount)}</b></div>
        </div>

        <div className="d2dash-receipt-actions">
          <button className="d2dash-update-btn" type="button" onClick={() => window.print()}>
            Print / Save PDF
          </button>
          <button className="cancel-btn" type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Booking card ---------------- */

function RatingForm({ bookingId, onDone }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit() {
    if (!rating) {
      setErr('Please choose 1 to 5 stars.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      await api.post(`/bookings/${bookingId}/feedback`, { rating, comment });
      onDone();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="d2dash-rate-box">
      <strong>Rate your trip</strong>
      <div className="d2dash-stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" className={n <= rating ? 'on' : ''} onClick={() => setRating(n)} aria-label={`${n} star`}>
            ★
          </button>
        ))}
      </div>
      <textarea placeholder="Tell us about your ride (optional)" maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
      {err && <p className="d2dash-form-error">{err}</p>}
      <button className="track-btn" type="button" disabled={busy} onClick={submit}>
        {busy ? 'Sending…' : 'Submit rating'}
      </button>
    </div>
  );
}

function BookingCard({ booking: b, group, rating, onChanged, onViewReceipt, onRebook }) {
  const [showFare, setShowFare] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const drv = b.driverSnapshot && b.driverSnapshot.name ? b.driverSnapshot : null;
  const cabImg = findCabImage(b.cabId);
  const step = STEP_INDEX[b.bookingStatus];
  const lastNote = (b.statusHistory || []).slice(-1)[0]?.note;
  const canPay = PAYABLE.includes(b.bookingStatus) && b.balanceDue > 0;
  const showReceipt = b.paidAmount > 0 || b.bookingStatus === 'COMPLETED';
  const payLabel = b.paidAmount > 0 ? `Pay balance ${inr(b.balanceDue)}` : `Pay ${inr((b.fare.finalAmount * b.payPercent) / 100)} now`;

  async function cancel() {
    if (!window.confirm('Cancel this booking?')) return;
    setBusy(true);
    setErr('');
    try {
      await api.post(`/bookings/${b.bookingId}/cancel`, {});
      onChanged();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="d2dash-booking-card">
      {b.bookingStatus === 'CANCELLED' && <span className="d2dash-booking-tag cancelled">Cancelled by {b.cancelledBy || 'you'}</span>}
      {b.bookingStatus === 'REJECTED' && <span className="d2dash-booking-tag cancelled">Not confirmed</span>}
      {b.bookingStatus === 'COMPLETED' && <span className="d2dash-booking-tag completed">Completed</span>}

      <div className="d2dash-booking-top">
        {cabImg ? (
          <div className="d2dash-cab-thumb">
            <img alt={b.cabId?.name || 'Cab'} src={cabImg} />
          </div>
        ) : (
          <div className="d2dash-avatar">{drv ? drv.name.trim().charAt(0).toUpperCase() : '?'}</div>
        )}
        <div className="d2dash-booking-driver">
          <strong>{b.cabId ? b.cabId.name : drv ? drv.name : 'Cab Booking'}</strong>
          <span>
            {drv ? `${drv.name} · ` : ''}ID: {b.bookingId}
          </span>
        </div>
        {rating && (
          <div className="d2dash-booking-rating">
            <StarIcon /> {rating.rating}
          </div>
        )}
      </div>

      <div className="d2dash-booking-route">
        <div className="pickup">{b.pickup.address}</div>
        <div className="drop">{b.drop.address}</div>
      </div>

      {step !== undefined && (
        <div aria-label="Booking progress" className="d2dash-stepper">
          {SHORT_STEPS.map((label, i) => (
            <div key={label} className={`d2dash-stepper-step${i < step ? ' done' : i === step ? ' active' : ''}`} title={STEPS[i]}>
              <span className="d2dash-stepper-dot">{i <= step ? '✓' : i + 1}</span>
              <span className="d2dash-stepper-label">
                {i === 2 && b.bookingStatus === 'DRIVER_ON_THE_WAY' ? 'On Way' : label}
              </span>
            </div>
          ))}
        </div>
      )}
      {b.bookingStatus === 'REJECTED' && lastNote && <p className="d2dash-note">Reason: {lastNote}</p>}

      <div className="d2dash-booking-info">
        <div className="d2dash-booking-info-row"><span>Date</span><b>{fmtDate(b.journeyDate)}</b></div>
        <div className="d2dash-booking-info-row"><span>Time</span><b>{fmtTime(b.journeyTime)}</b></div>
        <div className="d2dash-booking-info-row"><span>Car Type</span><b>{b.cabId ? `${b.cabId.name} (${b.cabId.category})` : '—'}</b></div>
        <div className="d2dash-booking-info-row"><span>Trip Type</span><b>{tripLabel(b)}</b></div>
        {drv && (
          <>
            <div className="d2dash-booking-info-row"><span>Driver Phone</span><b>{drv.phone}</b></div>
            <div className="d2dash-booking-info-row"><span>Vehicle</span><b>{drv.vehicleName || '—'}</b></div>
            <div className="d2dash-booking-info-row"><span>Number Plate</span><b>{drv.vehicleNumber || '—'}</b></div>
          </>
        )}
      </div>

      <button type="button" className="d2dash-booking-payment" onClick={() => setShowFare((v) => !v)}>
        <span>
          Payment{' '}
          <span className={b.paymentStatus === 'PAID' ? 'paid' : 'pending'}>
            ({b.paymentStatus === 'NOT_REQUESTED' ? 'Awaiting approval' : b.paymentStatus.replace('_', ' ').toLowerCase()})
          </span>
        </span>
        <b>
          {inr(b.fare.finalAmount)} <span className="d2dash-fare-caret">{showFare ? '▲' : '▼'}</span>
        </b>
      </button>

      {showFare && (
        <div className="d2dash-fare-detail">
          <div className="d2dash-fare-detail-row"><span>Trip Fare ({b.fare.distanceKm} km)</span><b>{inr(b.fare.baseFare)}</b></div>
          {b.fare.driverAllowance > 0 && <div className="d2dash-fare-detail-row"><span>Driver Allowance</span><b>{inr(b.fare.driverAllowance)}</b></div>}
          {b.fare.addonAmount > 0 && <div className="d2dash-fare-detail-row"><span>Add-ons</span><b>{inr(b.fare.addonAmount)}</b></div>}
          {b.fare.gst > 0 && <div className="d2dash-fare-detail-row"><span>GST</span><b>{inr(b.fare.gst)}</b></div>}
          <div className="d2dash-fare-detail-row"><span>Paid so far</span><b>{inr(b.paidAmount)}</b></div>
          <div className="d2dash-fare-detail-row"><span>Balance due</span><b>{inr(b.balanceDue)}</b></div>
          <div className="d2dash-fare-detail-row d2dash-fare-total"><span>Total</span><b>{inr(b.fare.finalAmount)}</b></div>
        </div>
      )}

      {err && <p className="d2dash-form-error">{err}</p>}

      {(group === 'active' || group === 'upcoming' || showReceipt || group === 'completed' || group === 'cancelled') && (
        <div className="d2dash-booking-actions">
          {group === 'active' && drv && (
            <a className="icon-btn call-btn" href={`tel:${drv.phone}`} aria-label="Call driver">
              <PhoneIcon /> Call driver
            </a>
          )}
          {group === 'upcoming' && CANCELLABLE.includes(b.bookingStatus) && (
            <button className="cancel-btn" type="button" disabled={busy} onClick={cancel}>
              {busy ? 'Cancelling…' : 'Cancel'}
            </button>
          )}
          {canPay && <Link className="track-btn" to={`/?pay=${b.bookingId}`}>{payLabel}</Link>}
          {showReceipt && (
            <button className="d2dash-receipt-btn" type="button" onClick={() => onViewReceipt(b)}>
              View Receipt
            </button>
          )}
          {(group === 'completed' || group === 'cancelled') && (
            <button className="d2dash-rebook-btn" type="button" onClick={() => onRebook(b)}>
              Book Again
            </button>
          )}
        </div>
      )}
      {group === 'completed' && !rating && <RatingForm bookingId={b.bookingId} onDone={onChanged} />}
    </div>
  );
}

/* ---------------- Location picker (reuses shared Photon search helper) ---------------- */

function LocationField({ kind, place, onChange, placeholder }) {
  const [query, setQuery] = useState(place.label || '');
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    setQuery(place.label || '');
  }, [place.label]);

  function handleInput(val) {
    setQuery(val);
    onChange({ label: val, lat: null, lon: null });
    clearTimeout(timerRef.current);
    if (val.trim().length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    timerRef.current = setTimeout(async () => {
      try {
        const results = await searchLocations(val.trim());
        setSuggestions(results);
        setOpen(results.length > 0);
      } catch (err) {
        setSuggestions([]);
        setOpen(false);
      }
    }, 350);
  }

  function pick(r) {
    setQuery(r.label);
    onChange({ label: r.label, lat: r.lat, lon: r.lon });
    setSuggestions([]);
    setOpen(false);
  }

  return (
    <div className={`d2dash-loc-field ${kind}`}>
      <div className="d2dash-loc-row">
        <div className="d2dash-loc-text">
          <label>{kind === 'pickup' ? 'From' : kind === 'drop' ? 'To' : 'Address'}</label>
          <input
            type="text"
            value={query}
            placeholder={placeholder || (kind === 'pickup' ? 'Enter Pickup Location' : 'Enter Drop Location')}
            onChange={(e) => handleInput(e.target.value)}
            onFocus={() => suggestions.length && setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
          />
        </div>
      </div>
      {open && (
        <div className="d2dash-loc-suggestions">
          {suggestions.map((r, i) => (
            <div key={i} onMouseDown={() => pick(r)}>{r.label}</div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- Data hook: all of the customer's bookings ---------------- */

function useMyBookings() {
  const [state, setState] = useState({ loading: true, error: '', groups: null, ratings: {} });
  const load = useCallback(async () => {
    try {
      const r = await api.get('/bookings/my');
      setState({ loading: false, error: '', groups: r.groups, ratings: r.ratings || {} });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e.message }));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

/* ---------------- Summary Stats & Bookings view ---------------- */

function DashboardStats({ groups, addressCount }) {
  const stats = useMemo(() => {
    const all = groups ? Object.values(groups).flat() : [];
    const upcomingCount = groups ? (groups.active?.length || 0) + (groups.upcoming?.length || 0) : 0;
    const totalPaid = all.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
    return [
      { label: 'Total Rides', value: String(all.length), sub: 'All time bookings' },
      { label: 'Active & Upcoming', value: String(upcomingCount), sub: 'Scheduled trips' },
      { label: 'Total Paid', value: inr(totalPaid), sub: 'Verified payments' },
      { label: 'Saved Places', value: String(addressCount), sub: 'Quick-fill addresses' },
    ];
  }, [groups, addressCount]);

  return (
    <div aria-label="Account summary" className="d2dash-stats">
      {stats.map((s) => (
        <div key={s.label} className="d2dash-stat-card">
          <span className="d2dash-stat-label">{s.label}</span>
          <strong className="d2dash-stat-value">{s.value}</strong>
          <small className="d2dash-stat-sub">{s.sub}</small>
        </div>
      ))}
    </div>
  );
}

function BookingsView({ firstName, addresses, data, onViewReceipt }) {
  const [tab, setTab] = useState('active');
  const [search, setSearch] = useState('');
  const pickedDefaultRef = useRef(false);
  const [pickup, setPickup] = useState({ label: '', lat: null, lon: null });
  const [drop, setDrop] = useState({ label: '', lat: null, lon: null });
  const navigate = useNavigate();

  useEffect(() => {
    if (pickedDefaultRef.current || !data.groups) return;
    pickedDefaultRef.current = true;
    if (data.groups.active.length === 0 && data.groups.upcoming.length > 0) {
      setTab('upcoming');
    }
  }, [data.groups]);

  const rawList = data.groups ? data.groups[tab] : [];
  const q = search.trim().toLowerCase();
  const list = q
    ? rawList.filter(
        (b) =>
          (b.bookingId || '').toLowerCase().includes(q) ||
          (b.pickup?.address || '').toLowerCase().includes(q) ||
          (b.drop?.address || '').toLowerCase().includes(q) ||
          (b.cabId?.name || '').toLowerCase().includes(q)
      )
    : rawList;

  const emptyText = q
    ? `No bookings match "${search.trim()}".`
    : {
        active: 'No active booking right now.',
        upcoming: 'No upcoming bookings.',
        completed: "You haven't completed a ride yet.",
        cancelled: 'No cancelled bookings.',
      }[tab];

  function handleBookRide() {
    handoffBookingLocations(pickup, drop, navigate);
  }

  return (
    <section className="d2dash-bookings-section">
      <div className="d2dash-card d2dash-hero-card">
        <h2 className="d2dash-hero-greet">Hi, {firstName}</h2>
        <p className="d2dash-sub">Where are you going today?</p>
        <div className="d2dash-hero-route">
          <LocationField kind="pickup" place={pickup} onChange={setPickup} />
          <LocationField kind="drop" place={drop} onChange={setDrop} />
        </div>
        {addresses.length > 0 && (
          <div className="d2dash-quick-chips">
            <span className="d2dash-chips-label">Quick pickup:</span>
            {addresses.map((a) => (
              <button
                key={a._id}
                className="d2dash-addr-chip"
                type="button"
                onClick={() => setPickup({ label: a.address, lat: a.latitude ?? null, lon: a.longitude ?? null })}
              >
                {a.label || 'Saved'}: {a.address.split(',')[0]}
              </button>
            ))}
          </div>
        )}
        <button className="d2dash-book-btn" type="button" onClick={handleBookRide}>
          Book a Ride
        </button>
      </div>

      <div className="d2dash-filter-bar">
        <div className="d2dash-tabs d2dash-tabs-4">
          {BOOKING_TABS.map((t) => (
            <button key={t.key} type="button" className={`d2dash-tab${tab === t.key ? ' active' : ''}`} onClick={() => setTab(t.key)}>
              {t.label}
              {data.groups && data.groups[t.key].length > 0 ? ` (${data.groups[t.key].length})` : ''}
            </button>
          ))}
        </div>
        <input
          aria-label="Search bookings"
          className="d2dash-search"
          placeholder="Search Booking ID, city or cab…"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {data.loading ? (
        <div className="d2dash-empty"><p>Loading your bookings…</p></div>
      ) : data.error ? (
        <div className="d2dash-empty">
          <p>{data.error}</p>
          <button className="d2dash-link-btn" type="button" onClick={data.reload}>Try again</button>
        </div>
      ) : list.length === 0 ? (
        <div className="d2dash-empty">
          <div className="d2dash-empty-icon">{tab === 'cancelled' ? <BanIcon /> : <CarIcon />}</div>
          <p>{emptyText}</p>
          {!q && (tab === 'active' || tab === 'upcoming') && (
            <Link className="d2dash-link-btn" to="/#homeScreen">Book a Ride</Link>
          )}
        </div>
      ) : (
        <div className="d2dash-booking-list">
          {list.map((b) => (
            <BookingCard
              key={b._id}
              booking={b}
              group={tab}
              rating={data.ratings[b._id]}
              onChanged={data.reload}
              onRebook={(item) => handoffBookingLocations(item.pickup, item.drop, navigate)}
              onViewReceipt={onViewReceipt}
            />
          ))}
        </div>
      )}
    </section>
  );
}

/* ---------------- Notifications ---------------- */

function NotificationsView({ onUnreadChange }) {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api
      .get('/notifications')
      .then((r) => {
        setItems(r.notifications);
        if (onUnreadChange) onUnreadChange(r.unread || 0);
      })
      .catch((e) => setErr(e.message));
  }, [onUnreadChange]);

  async function markAll() {
    await api.post('/notifications/read-all').catch(() => {});
    setItems((list) => (list || []).map((n) => ({ ...n, isRead: true })));
    if (onUnreadChange) onUnreadChange(0);
  }

  return (
    <section className="d2dash-card">
      <h3>Notifications</h3>
      <p className="d2dash-sub">Updates on your bookings and payments</p>
      {err && <p className="d2dash-form-error">{err}</p>}
      {items === null && !err && <div className="d2dash-empty"><p>Loading…</p></div>}
      {items && items.length === 0 && (
        <div className="d2dash-empty">
          <div className="d2dash-empty-icon"><GiftIcon /></div>
          <p>No notifications yet.</p>
        </div>
      )}
      {items && items.length > 0 && (
        <>
          <button className="d2dash-link-btn" type="button" onClick={markAll}>Mark all as read</button>
          <div className="d2dash-notif-list">
            {items.map((n) => (
              <div key={n._id} className={`d2dash-notif${n.isRead ? '' : ' unread'}`}>
                <strong>{n.title}</strong>
                <p>{n.message}</p>
                <small>{new Date(n.createdAt).toLocaleString('en-IN')}</small>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/* ---------------- Saved addresses ---------------- */

function AddressesView({ user, setUser }) {
  const [label, setLabel] = useState('Home');
  const [place, setPlace] = useState({ label: '', lat: null, lon: null });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function add() {
    if (!place.label.trim()) {
      setErr('Please search and choose an address.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const r = await api.post('/auth/addresses', {
        label,
        address: place.label.trim(),
        latitude: place.lat ?? undefined,
        longitude: place.lon ?? undefined,
      });
      setUser({ ...user, addresses: r.addresses });
      setPlace({ label: '', lat: null, lon: null });
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    try {
      const r = await api.del(`/auth/addresses/${id}`);
      setUser({ ...user, addresses: r.addresses });
    } catch (e) {
      setErr(e.message);
    }
  }

  const addresses = user.addresses || [];
  return (
    <section className="d2dash-card">
      <h3>Saved Addresses</h3>
      {addresses.length === 0 && <div className="d2dash-empty"><p>No saved addresses yet.</p></div>}
      {addresses.map((a) => (
        <div key={a._id} className="d2dash-address-row">
          <div>
            <strong>{a.label || 'Address'}</strong>
            <p>{a.address}</p>
          </div>
          <button type="button" className="cancel-btn" onClick={() => remove(a._id)}>Remove</button>
        </div>
      ))}
      <div className="d2dash-address-add">
        <select value={label} onChange={(e) => setLabel(e.target.value)}>
          <option>Home</option>
          <option>Office</option>
          <option>Other</option>
        </select>
        <LocationField key={addresses.length} kind="address" place={place} onChange={setPlace} placeholder="Search an address" />
        {err && <p className="d2dash-form-error">{err}</p>}
        <button className="d2dash-update-btn" type="button" disabled={busy} onClick={add}>{busy ? 'Saving…' : 'Save address'}</button>
      </div>
    </section>
  );
}

/* ---------------- Payment history ---------------- */

function PaymentsView({ data }) {
  const all = data.groups ? Object.values(data.groups).flat() : [];
  const rows = all.filter((b) => b.paidAmount > 0 || b.paymentStatus === 'PENDING' || b.paymentStatus === 'PARTIALLY_PAID');
  return (
    <section className="d2dash-card">
      <h3>Payment History</h3>
      {data.loading && <div className="d2dash-empty"><p>Loading…</p></div>}
      {!data.loading && rows.length === 0 && <div className="d2dash-empty"><p>No payments yet.</p></div>}
      {rows.map((b) => (
        <div key={b._id} className="d2dash-address-row">
          <div>
            <strong>{b.bookingId}</strong>
            <p>{b.pickup.address} → {b.drop.address}</p>
            <small>Paid {inr(b.paidAmount)} of {inr(b.fare.finalAmount)} · {b.paymentStatus.replace('_', ' ').toLowerCase()}</small>
          </div>
          {PAYABLE.includes(b.bookingStatus) && b.balanceDue > 0 && (
            <Link className="track-btn" to={`/?pay=${b.bookingId}`}>Pay {inr(b.balanceDue)}</Link>
          )}
        </div>
      ))}
    </section>
  );
}

/* ---------------- Reviews ---------------- */

function ReviewsView({ data }) {
  const all = data.groups ? data.groups.completed : [];
  const rated = all.filter((b) => data.ratings[b._id]);
  return (
    <section className="d2dash-card">
      <h3>Ratings &amp; Reviews</h3>
      {!data.loading && rated.length === 0 && <div className="d2dash-empty"><p>You haven't rated a ride yet. Rate a completed trip from My Bookings.</p></div>}
      {rated.map((b) => (
        <div key={b._id} className="d2dash-address-row">
          <div>
            <strong>{'★'.repeat(data.ratings[b._id].rating)}{'☆'.repeat(5 - data.ratings[b._id].rating)}</strong>
            <p>{b.pickup.address} → {b.drop.address}</p>
            {data.ratings[b._id].comment && <small>{data.ratings[b._id].comment}</small>}
          </div>
        </div>
      ))}
    </section>
  );
}

/* ---------------- Account settings ---------------- */

function AccountSettings({ user, onSave, onLogout }) {
  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  async function handleUpdate(e) {
    e.preventDefault();
    setErr('');
    try {
      const r = await api.put('/auth/profile', { name, email });
      onSave({ ...user, ...r.user });
      setMsg('Saved!');
      setTimeout(() => setMsg(''), 2000);
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handlePassword(e) {
    e.preventDefault();
    setPwErr('');
    setPwMsg('');
    try {
      await api.post('/auth/change-password', { currentPassword: cur, newPassword: next });
      setCur('');
      setNext('');
      setPwMsg('Password changed.');
    } catch (e2) {
      setPwErr(e2.message);
    }
  }

  return (
    <section className="d2dash-card">
      <h3>Account Settings</h3>
      <p className="d2dash-sub">Personal Info</p>
      <form className="d2dash-settings-card" onSubmit={handleUpdate}>
        <label className="d2dash-field"><span>Name</span><input type="text" value={name} onChange={(e) => setName(e.target.value)} required /></label>
        <label className="d2dash-field"><span>Email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label className="d2dash-field">
          <span>Phone Number</span>
          <input type="tel" value={user.phone || ''} disabled />
          <small>To change your mobile number, please contact D2Cabs support.</small>
        </label>
        {err && <p className="d2dash-form-error">{err}</p>}
        <div className="d2dash-settings-footer">
          {msg && <span className="d2dash-saved-msg">{msg}</span>}
          <button className="d2dash-update-btn" type="submit">Update</button>
        </div>
      </form>

      <p className="d2dash-sub" style={{ marginTop: 24 }}>Change Password</p>
      <form className="d2dash-settings-card" onSubmit={handlePassword}>
        <label className="d2dash-field"><span>Current password</span><input type="password" value={cur} onChange={(e) => setCur(e.target.value)} required /></label>
        <label className="d2dash-field"><span>New password (min 8 characters)</span><input type="password" minLength={8} maxLength={72} value={next} onChange={(e) => setNext(e.target.value)} required /></label>
        {pwErr && <p className="d2dash-form-error">{pwErr}</p>}
        <div className="d2dash-settings-footer">
          {pwMsg && <span className="d2dash-saved-msg">{pwMsg}</span>}
          <button className="d2dash-update-btn" type="submit">Change password</button>
        </div>
      </form>

      <div className="d2dash-logout-row">
        <button className="d2dash-logout-btn" type="button" onClick={onLogout}>
          <LogoutIcon /> Log Out
        </button>
      </div>
    </section>
  );
}

/* ---------------- Navigation bar across dashboard views ---------------- */

const DASH_VIEWS = [
  { key: 'bookings', label: 'My Bookings', Icon: BookingsIcon },
  { key: 'notifications', label: 'Notifications', Icon: GiftIcon },
  { key: 'addresses', label: 'Saved Addresses', Icon: PinIcon },
  { key: 'payments', label: 'Payment History', Icon: CardIcon },
  { key: 'reviews', label: 'Ratings & Reviews', Icon: StarIcon },
  { key: 'support', label: 'Help & Support', Icon: HelpIcon },
  { key: 'settings', label: 'Account Settings', Icon: SettingsIcon },
];

/* ---------------- Root ---------------- */

export default function Dashboard() {
  const { user, setUser, authReady, openAuth, logout } = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState('bookings');
  const [unread, setUnread] = useState(0);
  const [receiptBooking, setReceiptBooking] = useState(null);
  const bookings = useMyBookings();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  useEffect(() => {
    document.title = 'D2Cabs — Dashboard';
  }, []);

  useEffect(() => {
    if (!user) {
      setUnread(0);
      return;
    }
    api
      .get('/notifications')
      .then((n) => setUnread(n.unread || 0))
      .catch(() => {});
  }, [user]);

  const firstName = user?.name ? user.name.split(' ')[0] : 'there';
  const initial = (user?.name || 'A').trim().charAt(0).toUpperCase() || 'A';

  return (
    <div className="page-shell d2-subpage">
      <Navbar />
      <div className="d2dash">
        {!authReady ? (
          <main className="d2dash-main">
            <div className="d2dash-card d2dash-empty">
              <p>Loading your dashboard…</p>
            </div>
          </main>
        ) : !user ? (
          <main className="d2dash-main">
            <div className="d2dash-card d2dash-empty">
              <div className="d2dash-empty-icon"><LockIcon /></div>
              <p>You need to log in to see your dashboard.</p>
              <button className="d2dash-link-btn" type="button" onClick={() => openAuth('login')}>
                Login to Continue
              </button>
            </div>
          </main>
        ) : (
          <main className="d2dash-main d2dash-single-col">
            <div className="d2dash-view-nav" role="tablist" aria-label="Dashboard sections">
              {DASH_VIEWS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={view === item.key}
                  className={`d2dash-view-pill${view === item.key ? ' active' : ''}`}
                  onClick={() => setView(item.key)}
                >
                  <item.Icon />
                  <span>{item.label}</span>
                  {item.key === 'notifications' && unread > 0 && <span className="d2dash-menu-badge">{unread}</span>}
                </button>
              ))}
              <button
                type="button"
                className="d2dash-view-pill d2dash-logout-pill"
                onClick={handleLogout}
              >
                <LogoutIcon />
                <span>Log Out</span>
              </button>
            </div>

            <div className="d2dash-layout">
              <aside aria-label="Account navigation" className="d2dash-sidebar">
                <div className="d2dash-sidebar-profile">
                  <div className="d2dash-avatar">{initial}</div>
                  <div className="d2dash-sidebar-meta">
                    <strong>{user.name || 'D2Cabs Rider'}</strong>
                    <span>{user.phone ? `+91 ${user.phone}` : user.email}</span>
                  </div>
                </div>

                <nav className="d2dash-sidebar-nav">
                  {DASH_VIEWS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      className={`d2dash-sidebar-item${view === item.key ? ' active' : ''}`}
                      onClick={() => setView(item.key)}
                    >
                      <item.Icon />
                      <span>{item.label}</span>
                      {item.key === 'notifications' && unread > 0 && <span className="d2dash-menu-badge">{unread}</span>}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="d2dash-sidebar-item d2dash-sidebar-logout"
                    onClick={handleLogout}
                  >
                    <LogoutIcon />
                    <span>Log Out</span>
                  </button>
                </nav>
              </aside>

              <div className="d2dash-col-main">
                <DashboardStats addressCount={(user.addresses || []).length} groups={bookings.groups} />

                {view === 'bookings' && (
                  <BookingsView
                    addresses={user.addresses || []}
                    data={bookings}
                    firstName={firstName}
                    onViewReceipt={setReceiptBooking}
                  />
                )}
                {view === 'notifications' && <NotificationsView onUnreadChange={setUnread} />}
                {view === 'addresses' && <AddressesView user={user} setUser={setUser} />}
                {view === 'payments' && <PaymentsView data={bookings} />}
                {view === 'reviews' && <ReviewsView data={bookings} />}
                {view === 'settings' && <AccountSettings user={user} onSave={setUser} onLogout={handleLogout} />}
                {view === 'support' && (
                  <section className="d2dash-card">
                    <h3>Help &amp; Support</h3>
                    <a className="d2dash-row-btn" href="https://wa.me/918889633535" target="_blank" rel="noreferrer">
                      Chat on WhatsApp <span className="arrow">›</span>
                    </a>
                    <Link className="d2dash-row-btn" to="/faq">FAQs <span className="arrow">›</span></Link>
                    <Link className="d2dash-row-btn" to="/contact">Contact Us <span className="arrow">›</span></Link>
                  </section>
                )}
              </div>
            </div>
          </main>
        )}
      </div>
      <ReceiptModal booking={receiptBooking} onClose={() => setReceiptBooking(null)} />
      <AuthModal />
    </div>
  );
}
