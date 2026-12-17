import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { ADDON_PRICES, CAB_CATALOG, resolveLocationText } from '../data/cabs';
import {
  daysBetweenISO,
  formatDateDisplay,
  formatTime24,
  formatTimeDisplay,
  getDefaultStartDate,
  localDateISO,
} from '../utils/bookingDates';
import '../styles/home.css';
import SiteLayout from '../components/SiteLayout';
import LocationInput from '../components/booking/LocationInput';
import DateTimeWheelModal from '../components/booking/DateTimeWheelModal';
import CabResultsScreen from '../components/booking/CabResultsScreen';
import TripConfirmScreen from '../components/booking/TripConfirmScreen';
import PaymentDetailsScreen from '../components/booking/PaymentDetailsScreen';
import { PendingApprovalScreen, ConfirmationScreen } from '../components/booking/BookingStatusScreens';
import CheckoutScreen from '../components/booking/CheckoutScreen';
import HomeSections from '../components/HomeSections';

const SUBHEADINGS = {
  outstation: "Indore's Trusted Outstation Cabs",
  local: 'Hourly Local Rental Cabs',
  airport: 'On-Time Airport Transfers',
};

const FROM_PLACEHOLDERS = {
  outstation: 'Enter Pickup Location',
  local: 'Enter Pickup Location',
  airport: 'Enter Airport / Pickup',
};

export default function Home() {
  const { user, authReady, openAuth } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const homeCardRef = useRef(null);
  const fromInputRef = useRef(null);
  const quoteSeqRef = useRef(0);
  const payRestoredRef = useRef('');

  // Screen & modal state
  const [screen, setScreen] = useState('home'); // home | results | confirm | payment | pending | checkout | confirmation
  const [wheelModal, setWheelModal] = useState(null); // null | 'start' | 'endDate' | 'endTime'
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);

  // Live cab pricing from GET /api/cabs
  const [cabPricingByKey, setCabPricingByKey] = useState(() =>
    Object.fromEntries(CAB_CATALOG.map((c) => [c.key, c.defaultPricing]))
  );

  // Search form state
  const [serviceTab, setServiceTab] = useState('outstation'); // outstation | local | airport
  const [tripMode, setTripMode] = useState('oneway'); // oneway | round
  const [fromLoc, setFromLoc] = useState({ label: '', lat: null, lon: null });
  const [toLoc, setToLoc] = useState({ label: '', lat: null, lon: null });
  const [startDate, setStartDate] = useState(() => getDefaultStartDate());
  const [endDate, setEndDate] = useState(() => {
    const d = getDefaultStartDate();
    d.setHours(d.getHours() + 1);
    return d;
  });
  const [locError, setLocError] = useState('');
  const [dateError, setDateError] = useState('');
  const [findingCabs, setFindingCabs] = useState(false);

  // Quote & Booking state
  const [quoteData, setQuoteData] = useState(null);
  const [selectedCabKey, setSelectedCabKey] = useState('wagonr');
  const [addons, setAddons] = useState([]);
  const [payPercent, setPayPercent] = useState(25);
  const [customer, setCustomer] = useState({ name: '', phone: '', email: '', gender: 'male' });
  const [custError, setCustError] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);

  const [bookingInfo, setBookingInfo] = useState({
    tripType: 'ONE WAY',
    serviceType: 'OUTSTATION',
    from: '',
    to: '',
    fromLat: null,
    fromLon: null,
    toLat: null,
    toLon: null,
    dateISO: '',
    timeStr: '',
    returnDateISO: null,
    returnTimeStr: null,
    distanceKm: null,
    travelTimeText: null,
    quoteDays: 1,
    cabKey: 'wagonr',
    cabName: '',
    cabType: '',
    fare: 0,
    driverAllowance: 0,
    gst: 0,
    originalPrice: 0,
    discountAmount: 0,
    discountPercent: 0,
    offerPrice: 0,
    addonAmount: 0,
    addons: [],
    paidPercent: 25,
    finalAmount: 0,
    bookingId: '',
    fromDashboardPay: false,
  });

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2600);
  }, []);

  // Load live cab pricing
  useEffect(() => {
    api
      .get('/cabs')
      .then((r) => {
        if (!Array.isArray(r.cabs)) return;
        setCabPricingByKey((prev) => {
          const next = { ...prev };
          r.cabs.forEach((c) => {
            if (c.key && c.pricing) next[c.key] = c.pricing;
          });
          return next;
        });
      })
      .catch(() => {});
  }, []);

  // Pre-fill customer details when user logs in
  useEffect(() => {
    if (!user) return;
    setCustomer((prev) => ({
      ...prev,
      name: prev.name || user.name || '',
      phone: prev.phone || user.phone || '',
      email: prev.email || user.email || '',
    }));
  }, [user]);

  // Apply pending pickup/drop from Dashboard "Book a Ride"
  useEffect(() => {
    try {
      const raw = localStorage.getItem('d2cabsPendingLocations');
      if (!raw) return;
      const pending = JSON.parse(raw);
      if (pending.fromLabel) {
        setFromLoc({
          label: pending.fromLabel,
          lat: Number.isFinite(Number(pending.fromLat)) ? Number(pending.fromLat) : null,
          lon: Number.isFinite(Number(pending.fromLon)) ? Number(pending.fromLon) : null,
        });
      }
      if (pending.toLabel) {
        setToLoc({
          label: pending.toLabel,
          lat: Number.isFinite(Number(pending.toLat)) ? Number(pending.toLat) : null,
          lon: Number.isFinite(Number(pending.toLon)) ? Number(pending.toLon) : null,
        });
      }
      localStorage.removeItem('d2cabsPendingLocations');
    } catch {
      // ignore invalid storage
    }
  }, []);

  // Scroll to #bookingForm if linked from Services page
  useEffect(() => {
    if (location.hash === '#bookingForm') {
      setTimeout(() => {
        homeCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        fromInputRef.current?.focus({ preventScroll: true });
      }, 100);
    }
  }, [location.hash]);

  // Support /?pay=<bookingId> flow from Dashboard
  const payBookingParam = searchParams.get('pay');
  useEffect(() => {
    if (!payBookingParam || !authReady) return;
    if (!user) {
      showToast('Please log in to pay for your booking.');
      openAuth('login');
      return;
    }
    if (payRestoredRef.current === payBookingParam) return;
    payRestoredRef.current = payBookingParam;

    api
      .get(`/bookings/${encodeURIComponent(payBookingParam)}`)
      .then(({ booking: b }) => {
        if (!['CONFIRMED', 'DRIVER_ASSIGNED', 'DRIVER_ON_THE_WAY', 'TRIP_STARTED'].includes(b.bookingStatus)) {
          showToast('This booking is not ready for payment yet.');
          return;
        }
        if (b.balanceDue <= 0) {
          showToast('This booking is already fully paid.');
          return;
        }
        const pct = b.paidAmount > 0 ? 100 : b.payPercent;
        const payNow = pct === 100 ? b.balanceDue : Math.round((b.fare.finalAmount * pct) / 100);
        const addonAmt = b.fare.addonAmount || 0;
        setBookingInfo((prev) => ({
          ...prev,
          bookingId: b.bookingId,
          fromDashboardPay: true,
          serviceType: String(b.serviceType || 'outstation').toUpperCase(),
          from: b.pickup.address,
          to: b.drop.address,
          tripType: b.tripType === 'round_trip' ? 'ROUND TRIP' : 'ONE WAY',
          dateISO: String(b.journeyDate).slice(0, 10),
          timeStr: b.journeyTime,
          cabName: b.cabId?.name || 'Cab',
          cabType: b.cabId?.category || 'Cab',
          distanceKm: b.fare.distanceKm,
          travelTimeText: '—',
          fare: b.fare.baseFare,
          driverAllowance: b.fare.driverAllowance,
          gst: b.fare.gst,
          discountAmount: b.fare.discountAmount,
          discountPercent: b.fare.originalAmount > 0 ? Math.round((b.fare.discountAmount / b.fare.originalAmount) * 100) : 0,
          originalPrice: b.fare.originalAmount - addonAmt,
          offerPrice: b.fare.finalAmount - addonAmt,
          addonAmount: addonAmt,
          addons: b.addons || [],
          paidPercent: pct,
          finalAmount: payNow,
          customerName: b.customerDetails.name,
          customerPhone: b.customerDetails.phone,
          customerEmail: b.customerDetails.email,
        }));
        setScreen('checkout');
      })
      .catch((err) => {
        showToast(err.message || 'Unable to open this booking.');
      });
  }, [payBookingParam, authReady, user, openAuth, showToast]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  useEffect(() => {
    if ((location.hash === '#bookingForm' || location.hash === '#homeScreen') && homeCardRef.current) {
      homeCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  const fareByCab = useMemo(() => {
    const map = {};
    (quoteData?.quotes || []).forEach((q) => {
      map[q.cabKey] = q;
    });
    return map;
  }, [quoteData]);

  const offeredCabs = useMemo(() => {
    if (!quoteData?.quotes?.length) return CAB_CATALOG;
    const offeredKeys = new Set(quoteData.quotes.map((q) => q.cabKey));
    const filtered = CAB_CATALOG.filter((c) => offeredKeys.has(c.key));
    return filtered.length ? filtered : CAB_CATALOG;
  }, [quoteData]);

  const selectedCab = useMemo(
    () => offeredCabs.find((c) => c.key === selectedCabKey) || offeredCabs[0] || CAB_CATALOG[0],
    [offeredCabs, selectedCabKey]
  );

  const selectedCabQuote = fareByCab[selectedCab?.key];

  const perKmRate = useMemo(() => {
    const cfg = cabPricingByKey[selectedCab?.key] || CAB_CATALOG[1].defaultPricing;
    return (cfg[serviceTab] || cfg.outstation)?.perKm || 14;
  }, [cabPricingByKey, selectedCab, serviceTab]);

  const routeLine = `${bookingInfo.from || fromLoc.label} → ${bookingInfo.to || toLoc.label}`;
  const isRound = tripMode === 'round';
  const baseTimeLine = isRound
    ? `Round Trip · ${formatDateDisplay(startDate)}, ${formatTimeDisplay(startDate)} → ${formatDateDisplay(endDate)}, ${formatTimeDisplay(endDate)}`
    : `One Way · ${formatDateDisplay(startDate)}, ${formatTimeDisplay(startDate)}`;
  const timeLine =
    bookingInfo.distanceKm != null && bookingInfo.travelTimeText
      ? `${baseTimeLine} · ${bookingInfo.distanceKm.toFixed(1)} km · ${bookingInfo.travelTimeText}`
      : baseTimeLine;

  function handleSelectServiceTab(key) {
    setServiceTab(key);
    if (key !== 'outstation') {
      setTripMode('oneway');
    }
  }

  function handleSelectTripMode(mode) {
    setTripMode(mode);
    if (mode === 'round' && endDate <= startDate) {
      const nextEnd = new Date(startDate);
      nextEnd.setHours(nextEnd.getHours() + 1);
      setEndDate(nextEnd);
    }
  }

  function handleSwapLocations() {
    setFromLoc(toLoc);
    setToLoc(fromLoc);
  }

  async function handleExploreCabs() {
    const from = fromLoc.label.trim();
    const to = toLoc.label.trim();

    let valid = true;
    if (!from || !to) {
      setLocError('Please enter both pickup and drop locations.');
      valid = false;
    } else {
      setLocError('');
    }

    if (startDate < new Date()) {
      setDateError("Trip start can't be in the past.");
      valid = false;
    } else {
      setDateError('');
    }
    if (!valid) return;

    if (isRound && endDate <= startDate) {
      setDateError('Trip end date and time must be after trip start.');
      return;
    }

    setFindingCabs(true);
    const seq = ++quoteSeqRef.current;

    let resolvedFrom = fromLoc;
    let resolvedTo = toLoc;
    if (!Number.isFinite(resolvedFrom.lat) || !Number.isFinite(resolvedFrom.lon)) {
      const hit = await resolveLocationText(from);
      if (seq !== quoteSeqRef.current) return;
      if (hit) {
        resolvedFrom = hit;
        setFromLoc(hit);
      }
    }
    if (!Number.isFinite(resolvedTo.lat) || !Number.isFinite(resolvedTo.lon)) {
      const hit = await resolveLocationText(to);
      if (seq !== quoteSeqRef.current) return;
      if (hit) {
        resolvedTo = hit;
        setToLoc(hit);
      }
    }

    if (
      !Number.isFinite(resolvedFrom.lat) ||
      !Number.isFinite(resolvedFrom.lon) ||
      !Number.isFinite(resolvedTo.lat) ||
      !Number.isFinite(resolvedTo.lon)
    ) {
      setFindingCabs(false);
      setLocError('Please select pickup and drop locations from the suggestions.');
      return;
    }

    const finalFrom = resolvedFrom.label.trim();
    const finalTo = resolvedTo.label.trim();
    const startISO = localDateISO(startDate);
    const startTimeStr = formatTime24(startDate);
    const returnDateISO = isRound ? localDateISO(endDate) : null;
    const returnTimeStr = isRound ? formatTime24(endDate) : null;
    const quoteDaysNow = isRound ? daysBetweenISO(startISO, returnDateISO) : 1;
    const tripTypeUpper = isRound ? 'ROUND TRIP' : 'ONE WAY';

    const sameTrip =
      quoteData &&
      bookingInfo.from === finalFrom &&
      bookingInfo.to === finalTo &&
      bookingInfo.fromLat === resolvedFrom.lat &&
      bookingInfo.fromLon === resolvedFrom.lon &&
      bookingInfo.toLat === resolvedTo.lat &&
      bookingInfo.toLon === resolvedTo.lon &&
      bookingInfo.tripType === tripTypeUpper &&
      bookingInfo.distanceKm != null &&
      bookingInfo.quoteDays === quoteDaysNow;

    if (sameTrip) {
      setFindingCabs(false);
      setBookingInfo((prev) => ({ ...prev, dateISO: startISO, timeStr: startTimeStr }));
      setScreen('results');
      return;
    }

    try {
      const q = await api.post('/fare/quote', {
        tripType: isRound ? 'round_trip' : 'one_way',
        pickup: { latitude: resolvedFrom.lat, longitude: resolvedFrom.lon },
        drop: { latitude: resolvedTo.lat, longitude: resolvedTo.lon },
        journeyDate: startISO,
        returnDate: isRound ? returnDateISO : undefined,
      });
      if (seq !== quoteSeqRef.current) return;

      const totalMinutes = Math.round(q.durationMin);
      const travelTimeText = `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`;

      setQuoteData(q);
      const firstOffered = q.quotes?.[0]?.cabKey || 'wagonr';
      setSelectedCabKey(firstOffered);
      setBookingInfo((prev) => ({
        ...prev,
        tripType: tripTypeUpper,
        serviceType: String(q.serviceType || 'outstation').toUpperCase(),
        from: finalFrom,
        to: finalTo,
        fromLat: resolvedFrom.lat,
        fromLon: resolvedFrom.lon,
        toLat: resolvedTo.lat,
        toLon: resolvedTo.lon,
        dateISO: startISO,
        timeStr: startTimeStr,
        returnDateISO,
        returnTimeStr,
        distanceKm: q.distanceKm,
        travelTimeText,
        quoteDays: q.days,
        fromDashboardPay: false,
      }));
      setScreen('results');
    } catch (err) {
      showToast(err.message || 'Could not calculate prices. Please try again.');
    } finally {
      if (seq === quoteSeqRef.current) setFindingCabs(false);
    }
  }

  function syncCabToBooking(cabKey) {
    const cab = CAB_CATALOG.find((c) => c.key === cabKey) || selectedCab;
    const q = fareByCab[cab.key];
    setSelectedCabKey(cab.key);
    setBookingInfo((prev) => ({
      ...prev,
      cabKey: cab.key,
      cabName: cab.name,
      cabType: cab.category,
      fare: q ? q.fare : cab.defaultPrice * 0.7058,
      driverAllowance: q ? q.driverAllowance : cab.defaultPrice * 0.2466,
      gst: q ? q.gst : cab.defaultPrice * 0.0476,
      originalPrice: q ? q.originalAmount : cab.defaultOrig,
      discountAmount: q ? q.discountAmount : cab.defaultOrig - cab.defaultPrice,
      discountPercent: q ? q.discountPercent : 18,
      offerPrice: q ? q.finalAmount : cab.defaultPrice,
    }));
  }

  function handleContinueToPayment() {
    syncCabToBooking(selectedCab.key);
    setAddons([]);
    setCustError('');
    setScreen('payment');
  }

  const addonAmount = useMemo(
    () => addons.reduce((sum, key) => sum + (ADDON_PRICES[key] || 0), 0),
    [addons]
  );

  const paymentBreakdown = useMemo(() => {
    const q = selectedCabQuote;
    const fare = q ? q.fare : selectedCab.defaultPrice * 0.7058;
    const driverAllowance = q ? q.driverAllowance : selectedCab.defaultPrice * 0.2466;
    const gst = q ? q.gst : selectedCab.defaultPrice * 0.0476;
    const finalAmount = q ? q.finalAmount : selectedCab.defaultPrice;
    const originalAmount = q ? q.originalAmount : selectedCab.defaultOrig;
    return { fare, driverAllowance, gst, finalAmount, originalAmount, addonAmount };
  }, [selectedCabQuote, selectedCab, addonAmount]);

  async function handleSubmitBooking() {
    if (!user) {
      setCustError('Please log in or sign up to request your booking.');
      openAuth('login');
      return;
    }

    const name = customer.name.trim();
    const phone = customer.phone.trim();
    const email = customer.email.trim();
    if (!name || !/^\d{10}$/.test(phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setCustError('Please enter your name, a valid 10-digit mobile number and a valid email address.');
      return;
    }
    setCustError('');

    const pickupLat = Number(bookingInfo.fromLat);
    const pickupLon = Number(bookingInfo.fromLon);
    const dropLat = Number(bookingInfo.toLat);
    const dropLon = Number(bookingInfo.toLon);
    const coordsValid =
      Number.isFinite(pickupLat) &&
      Number.isFinite(pickupLon) &&
      Number.isFinite(dropLat) &&
      Number.isFinite(dropLon) &&
      !(pickupLat === 0 && pickupLon === 0) &&
      !(dropLat === 0 && dropLon === 0);

    if (!coordsValid) {
      setCustError('Please re-select your pickup and drop locations from the suggestions before booking.');
      return;
    }

    setSubmittingBooking(true);
    const isRoundTrip = bookingInfo.tripType === 'ROUND TRIP';
    try {
      const result = await api.post('/bookings', {
        cabKey: selectedCab.key,
        tripType: isRoundTrip ? 'round_trip' : 'one_way',
        pickup: { address: bookingInfo.from, latitude: pickupLat, longitude: pickupLon },
        drop: { address: bookingInfo.to, latitude: dropLat, longitude: dropLon },
        journeyDate: bookingInfo.dateISO,
        journeyTime: bookingInfo.timeStr,
        returnDate: isRoundTrip ? bookingInfo.returnDateISO : undefined,
        returnTime: isRoundTrip ? bookingInfo.returnTimeStr : undefined,
        addons,
        payPercent,
        customerDetails: { name, phone, email, gender: customer.gender || '' },
      });

      setBookingInfo((prev) => ({
        ...prev,
        bookingId: result.booking.bookingId,
        addons,
        addonAmount,
        paidPercent: payPercent,
        customerName: name,
        customerPhone: phone,
        customerEmail: email,
      }));
      setScreen('pending');
    } catch (err) {
      setCustError(`${err.message || 'Unable to send request.'} Please try again.`);
    } finally {
      setSubmittingBooking(false);
    }
  }

  function handleScrollToBooking(tabKey, hint) {
    if (tabKey) handleSelectServiceTab(tabKey);
    homeCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => fromInputRef.current?.focus({ preventScroll: true }), 350);
    if (hint) showToast(hint);
  }

  return (
    <SiteLayout isNonHome={screen !== 'home'} title="D2Cabs — Drive to Comfort">
      {screen === 'home' && (
        <>
          <section aria-label="Book your ride" className="d2-booking-stage">
            <div className="integrated-hero">
              <div className="hero-inner">
                <div className="eyebrow">PREMIUM INDORE CAB SERVICE</div>
                <h2>Your journey.<br /><span>Our responsibility.</span></h2>
                <a
                  aria-label="Book a ride"
                  className="hero-book-btn"
                  href="#homeScreen"
                  onClick={(e) => {
                    e.preventDefault();
                    handleScrollToBooking(null, '');
                  }}
                >
                  Book a ride
                </a>
              </div>
            </div>

            <div ref={homeCardRef} className="card" id="homeScreen">
              <div className="card-title">Book Your Ride</div>

              <div className="tabs">
                {[
                  { key: 'outstation', label: 'Outstation' },
                  { key: 'local', label: 'Local' },
                  { key: 'airport', label: 'Airport' },
                ].map((t) => (
                  <button
                    key={t.key}
                    className={`tab${serviceTab === t.key ? ' active' : ''}`}
                    type="button"
                    onClick={() => handleSelectServiceTab(t.key)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="subheading" id="subheading">
                {SUBHEADINGS[serviceTab]}
              </div>

              <div className="body-content">
                {serviceTab === 'outstation' && (
                  <div className="trip-toggle" id="tripToggle">
                    <button
                      className={tripMode === 'oneway' ? 'active' : ''}
                      type="button"
                      onClick={() => handleSelectTripMode('oneway')}
                    >
                      <span className="label">One Way</span>
                    </button>
                    <button
                      className={tripMode === 'round' ? 'active' : ''}
                      type="button"
                      onClick={() => handleSelectTripMode('round')}
                    >
                      <span className="label">Round Trip</span>
                    </button>
                  </div>
                )}

                <div className="d2-form-grid">
                  <div className="d2-form-col-loc">
                    <div className="field-group">
                      <LocationInput
                        id="fromInput"
                        inputRef={fromInputRef}
                        label="From"
                        placeholder={FROM_PLACEHOLDERS[serviceTab]}
                        value={fromLoc.label}
                        onChangeText={(txt) => {
                          setLocError('');
                          setFromLoc({ label: txt, lat: null, lon: null });
                        }}
                        onSelectLocation={(label, lat, lon) => {
                          setLocError('');
                          setFromLoc({ label, lat, lon });
                        }}
                        onToast={showToast}
                      />
                      <LocationInput
                        id="toInput"
                        label="To"
                        placeholder="Enter Drop Location"
                        value={toLoc.label}
                        onChangeText={(txt) => {
                          setLocError('');
                          setToLoc({ label: txt, lat: null, lon: null });
                        }}
                        onSelectLocation={(label, lat, lon) => {
                          setLocError('');
                          setToLoc({ label, lat, lon });
                        }}
                        onToast={showToast}
                      />
                      <div className="swap-btn" id="swapBtn" title="Swap locations" onClick={handleSwapLocations}>
                        ⇅
                      </div>
                    </div>

                    {locError && <div className="error show" id="locError">{locError}</div>}
                  </div>

                  <div className="d2-form-col-dates">
                    <div className="date-fields-row" id="dateFieldsRow">
                      <div className="field datetime-field" id="dateBox" onClick={() => setWheelModal('startDate')}>
                        <svg className="dt-icon" fill="none" height="22" viewBox="0 0 24 24" width="22">
                          <rect height="17" rx="3" stroke="currentColor" strokeWidth="1.9" width="18" x="3" y="4.5" />
                          <path d="M8 2.5V6.5M16 2.5V6.5M3 10H21" stroke="currentColor" strokeLinecap="round" strokeWidth="1.9" />
                        </svg>
                        <div className="dt-content">
                          <label>Date</label>
                          <div className="dt-value" id="dtDateDisplay">{formatDateDisplay(startDate)}</div>
                        </div>
                      </div>

                      <div className="field datetime-field" id="timeBox" onClick={() => setWheelModal('startTime')}>
                        <svg className="dt-icon" fill="none" height="22" viewBox="0 0 24 24" width="22">
                          <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.9" />
                          <path d="M12 7V12L15.2 14.2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" />
                        </svg>
                        <div className="dt-content">
                          <label>Time</label>
                          <div className="dt-value" id="dtTimeDisplay">{formatTimeDisplay(startDate)}</div>
                        </div>
                      </div>
                    </div>

                    {isRound && (
                      <div className="date-fields-row" id="tripEndRow">
                        <div className="field datetime-field" id="tripEndField" onClick={() => setWheelModal('endDate')}>
                          <svg className="dt-icon" fill="none" height="22" viewBox="0 0 24 24" width="22">
                            <rect height="17" rx="3" stroke="currentColor" strokeWidth="1.9" width="18" x="3" y="4.5" />
                            <path d="M8 2.5V6.5M16 2.5V6.5M3 10H21" stroke="currentColor" strokeLinecap="round" strokeWidth="1.9" />
                          </svg>
                          <div className="dt-content">
                            <label>Trip End</label>
                            <div className="dt-value" id="endDateDisplay">{formatDateDisplay(endDate)}</div>
                          </div>
                        </div>

                        <div className="field datetime-field" id="tripEndTimeField" onClick={() => setWheelModal('endTime')}>
                          <svg className="dt-icon" fill="none" height="22" viewBox="0 0 24 24" width="22">
                            <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.9" />
                            <path d="M12 7V12L15.2 14.2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" />
                          </svg>
                          <div className="dt-content">
                            <label>Return Time</label>
                            <div className="dt-value" id="endTimeDisplay">{formatTimeDisplay(endDate)}</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {dateError && <div className="error show" id="dateError">{dateError}</div>}
                  </div>
                </div>

                <button
                  className="explore-btn"
                  disabled={findingCabs}
                  id="exploreBtn"
                  type="button"
                  onClick={handleExploreCabs}
                >
                  <span>{findingCabs ? 'Finding cabs…' : 'Explore Cabs'}</span>
                  <span aria-hidden="true" className="cta-arrow">→</span>
                </button>
              </div>
            </div>
          </section>

          <HomeSections
            onChooseCab={(cabName) =>
              handleScrollToBooking(null, cabName ? `Enter pickup & drop to check ${cabName} fare` : '')
            }
            onChooseService={(svc) => handleScrollToBooking(svc, '')}
          />
        </>
      )}

      {screen === 'results' && (
        <CabResultsScreen
          cabs={offeredCabs}
          fareByCab={fareByCab}
          routeLine={routeLine}
          selectedCabKey={selectedCab.key}
          timeLine={timeLine}
          onBack={() => setScreen('home')}
          onEditBooking={() => setScreen('home')}
          onHighlightCab={setSelectedCabKey}
          onSelectCabForConfirm={(key) => {
            syncCabToBooking(key);
            setScreen('confirm');
          }}
        />
      )}

      {screen === 'confirm' && (
        <TripConfirmScreen
          cabs={offeredCabs}
          fareQuote={selectedCabQuote}
          perKmRate={perKmRate}
          routeLine={routeLine}
          selectedCab={selectedCab}
          timeLine={timeLine}
          onBack={() => setScreen('results')}
          onContinue={handleContinueToPayment}
          onEditBooking={() => setScreen('home')}
          onSwitchCab={syncCabToBooking}
        />
      )}

      {screen === 'payment' && (
        <PaymentDetailsScreen
          addons={addons}
          bookingInfo={bookingInfo}
          custError={custError}
          customer={customer}
          fareBreakdown={paymentBreakdown}
          payPercent={payPercent}
          perKmRate={perKmRate}
          routeLine={routeLine}
          setCustomer={setCustomer}
          submitting={submittingBooking}
          timeLine={timeLine}
          onBack={() => setScreen('confirm')}
          onChangePayPercent={setPayPercent}
          onEditBooking={() => setScreen('home')}
          onSubmitBooking={handleSubmitBooking}
          onToggleAddon={(key) =>
            setAddons((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
          }
        />
      )}

      {screen === 'pending' && (
        <PendingApprovalScreen bookingId={bookingInfo.bookingId} onResetHome={() => setScreen('home')} />
      )}

      {screen === 'checkout' && (
        <CheckoutScreen
          bookingInfo={bookingInfo}
          onBack={() => {
            if (bookingInfo.fromDashboardPay) {
              navigate('/dashboard');
              return;
            }
            setScreen('payment');
          }}
          onConfirmed={(confirmed) => {
            setBookingInfo(confirmed);
            setScreen('confirmation');
          }}
        />
      )}

      {screen === 'confirmation' && (
        <ConfirmationScreen bookingInfo={bookingInfo} onBookAnother={() => setScreen('home')} />
      )}

      <DateTimeWheelModal
        minDate={startDate}
        mode={wheelModal}
        value={wheelModal === 'startDate' || wheelModal === 'startTime' ? startDate : endDate}
        onClose={() => setWheelModal(null)}
        onConfirm={(pickedDate) => {
          if (wheelModal === 'startDate' || wheelModal === 'startTime') {
            setStartDate(pickedDate);
            setDateError('');
            if (endDate <= pickedDate) {
              const nextEnd = new Date(pickedDate);
              nextEnd.setHours(nextEnd.getHours() + 1);
              setEndDate(nextEnd);
            }
          } else {
            setEndDate(pickedDate);
            setDateError('');
          }
          setWheelModal(null);
        }}
      />

      <div className={`toast${toastMsg ? ' show' : ''}`} id="toast">
        {toastMsg}
      </div>
    </SiteLayout>
  );
}
