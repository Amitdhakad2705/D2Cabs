import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  ADDONS,
  ADDON_PRICES,
  CAB_CATALOG,
  POPULAR_ROUTES,
  estimateRouteQuick,
  normalizeBackendCabs,
  resolveLocationText,
} from '../data/cabs';
import {
  daysBetweenISO,
  formatDateDisplay,
  formatTime24,
  formatTimeDisplay,
  getDefaultStartDate,
  localDateISO,
} from '../utils/bookingDates';
import SiteLayout from '../components/SiteLayout';
import Icon from '../components/Icon';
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

const DRAFT_KEY = 'd2cabsBookingDraft';
const SEARCH_FORM_KEY = 'd2cabsSearchForm';
const ACTIVE_STEPS = new Set(['results', 'confirm', 'payment', 'pending', 'checkout', 'confirmation']);

function readInitialSearchForm() {
  try {
    const raw = sessionStorage.getItem(SEARCH_FORM_KEY);
    if (!raw) return null;
    const f = JSON.parse(raw);
    return f && typeof f === 'object' ? f : null;
  } catch {
    return null;
  }
}

function readInitialDraft(stepParam) {
  if (!stepParam || !ACTIVE_STEPS.has(stepParam)) return null;
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object' || !d.bookingInfo) return null;
    if (['pending', 'checkout', 'confirmation'].includes(stepParam) && !d.bookingInfo.bookingId) return null;
    if (!d.bookingInfo.from || !d.bookingInfo.to) return null;
    return { ...d, screen: stepParam };
  } catch {
    return null;
  }
}

export default function Home() {
  const { user, authReady, openAuth } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const stepParam = searchParams.get('step');
  const [initialDraft] = useState(() => readInitialDraft(stepParam));
  const [initialSearch] = useState(() => (initialDraft ? null : readInitialSearchForm()));

  const homeCardRef = useRef(null);
  const fromInputRef = useRef(null);
  const quoteSeqRef = useRef(0);
  const prevStepRef = useRef(initialDraft ? stepParam : null);

  const [screen, setScreen] = useState(initialDraft?.screen || 'home'); // home | results | confirm | payment | pending | checkout | confirmation
  const [wheelModal, setWheelModal] = useState(null); // null | 'startDate' | 'startTime' | 'endDate' | 'endTime'
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);

  const [cabPricingByKey, setCabPricingByKey] = useState(() =>
    Object.fromEntries(CAB_CATALOG.map((c) => [c.key, c.defaultPricing]))
  );
  const [liveCabs, setLiveCabs] = useState(null);

  const [serviceTab, setServiceTab] = useState(initialDraft?.serviceTab || initialSearch?.serviceTab || 'outstation');
  const [tripMode, setTripMode] = useState(initialDraft?.tripMode || initialSearch?.tripMode || 'oneway');
  const [fromLoc, setFromLoc] = useState(
    initialDraft?.fromLoc || initialSearch?.fromLoc || { label: '', lat: null, lon: null }
  );
  const [toLoc, setToLoc] = useState(
    initialDraft?.toLoc || initialSearch?.toLoc || { label: '', lat: null, lon: null }
  );
  const [startDate, setStartDate] = useState(() => {
    const src = initialDraft?.startDateISO || initialSearch?.startDateISO;
    const parsed = src ? new Date(src) : null;
    return parsed && !Number.isNaN(parsed.getTime()) && parsed > new Date() ? parsed : getDefaultStartDate();
  });
  const [endDate, setEndDate] = useState(() => {
    const src = initialDraft?.endDateISO || initialSearch?.endDateISO;
    const parsed = src ? new Date(src) : null;
    if (parsed && !Number.isNaN(parsed.getTime()) && parsed > new Date()) return parsed;
    const d = getDefaultStartDate();
    d.setHours(d.getHours() + 1);
    return d;
  });
  const [locError, setLocError] = useState('');
  const [dateError, setDateError] = useState('');
  const [quoteError, setQuoteError] = useState('');
  const [findingCabs, setFindingCabs] = useState(false);
  const [preferredCab, setPreferredCab] = useState(null);

  const [quoteData, setQuoteData] = useState(initialDraft?.quoteData || null);
  const [selectedCabKey, setSelectedCabKey] = useState(initialDraft?.selectedCabKey || 'wagonr');
  const [addons, setAddons] = useState(Array.isArray(initialDraft?.addons) ? initialDraft.addons : []);
  const [availableAddons, setAvailableAddons] = useState(ADDONS);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [advancePercent, setAdvancePercent] = useState(25);
  const [payPercent, setPayPercent] = useState(initialDraft?.payPercent || 25);
  const [customer, setCustomer] = useState(
    initialDraft?.customer || { name: '', phone: '', email: '', gender: 'male' }
  );
  const [customerNote, setCustomerNote] = useState(initialDraft?.customerNote || '');
  const [custError, setCustError] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);

  const [bookingInfo, setBookingInfo] = useState(
    initialDraft?.bookingInfo || {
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
    }
  );

  const goToScreen = useCallback(
    (nextScreen) => {
      setScreen(nextScreen);
      if (nextScreen === 'home') {
        setAppliedCoupon(null);
        try {
          sessionStorage.removeItem(DRAFT_KEY);
        } catch {
          // ignore storage error
        }
        setSearchParams({});
      } else {
        setSearchParams({ step: nextScreen });
      }
    },
    [setSearchParams]
  );

  useEffect(() => {
    if (stepParam && !initialDraft && screen === 'home') {
      setSearchParams({}, { replace: true });
    }
  }, [stepParam, initialDraft, screen, setSearchParams]);

  useEffect(() => {
    if (prevStepRef.current && !stepParam && screen !== 'home') {
      setScreen('home');
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
    } else if (stepParam && ACTIVE_STEPS.has(stepParam) && stepParam !== screen && prevStepRef.current !== stepParam) {
      setScreen(stepParam);
    }
    prevStepRef.current = stepParam;
  }, [stepParam, screen]);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        SEARCH_FORM_KEY,
        JSON.stringify({
          serviceTab,
          tripMode,
          fromLoc,
          toLoc,
          startDateISO: startDate.toISOString(),
          endDateISO: endDate.toISOString(),
        })
      );
    } catch {
      // ignore quota error
    }
  }, [serviceTab, tripMode, fromLoc, toLoc, startDate, endDate]);

  useEffect(() => {
    if (screen === 'home') return;
    try {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          screen,
          serviceTab,
          tripMode,
          fromLoc,
          toLoc,
          startDateISO: startDate.toISOString(),
          endDateISO: endDate.toISOString(),
          quoteData,
          selectedCabKey,
          addons,
          payPercent,
          customer,
          customerNote,
          bookingInfo,
        })
      );
    } catch {
      // ignore quota error
    }
  }, [
    screen,
    serviceTab,
    tripMode,
    fromLoc,
    toLoc,
    startDate,
    endDate,
    quoteData,
    selectedCabKey,
    addons,
    payPercent,
    customer,
    customerNote,
    bookingInfo,
  ]);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2600);
  }, []);

  useEffect(() => {
    api
      .get('/cabs')
      .then((r) => {
        if (!Array.isArray(r.cabs)) return;
        setLiveCabs(normalizeBackendCabs(r.cabs));
        setCabPricingByKey((prev) => {
          const next = { ...prev };
          r.cabs.forEach((c) => {
            if (c.key && c.pricing) next[c.key] = c.pricing;
          });
          return next;
        });
      })
      .catch(() => {});
    api
      .get('/config')
      .then((cfg) => {
        const adv = Number(cfg?.advancePercent);
        if (Number.isFinite(adv) && adv >= 10 && adv <= 100) {
          setAdvancePercent(adv);
          setPayPercent((prev) => (prev === 25 ? adv : prev));
        }
        if (Array.isArray(cfg?.addons)) {
          const fallbackDesc = Object.fromEntries(ADDONS.map((a) => [a.key, a.desc]));
          setAvailableAddons(
            cfg.addons
              .filter((a) => a.active !== false)
              .map((a) => ({
                key: a.key,
                title: a.label || a.title || a.key,
                desc: a.desc || fallbackDesc[a.key] || 'Optional ride add-on',
                price: Number(a.price) || 0,
              }))
          );
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    setCustomer((prev) => ({
      ...prev,
      name: prev.name || user.name || '',
      phone: prev.phone || user.phone || '',
      email: prev.email || user.email || '',
    }));
  }, [user]);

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

  useEffect(() => {
    if (location.hash === '#bookingForm' || location.hash === '#homeScreen') {
      setTimeout(() => {
        homeCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        fromInputRef.current?.focus({ preventScroll: true });
      }, 100);
    }
  }, [location.hash]);

  const payBookingParam = searchParams.get('pay');
  useEffect(() => {
    if (!payBookingParam) return;
    navigate(`/pay/${encodeURIComponent(payBookingParam)}`, { replace: true });
  }, [payBookingParam, navigate]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  const fareByCab = useMemo(() => {
    const map = {};
    (quoteData?.quotes || []).forEach((q) => {
      map[q.cabKey] = q;
    });
    return map;
  }, [quoteData]);

  const catalogCabs = liveCabs || CAB_CATALOG;

  const offeredCabs = useMemo(() => {
    if (!quoteData?.quotes?.length) return catalogCabs;
    const offeredKeys = new Set(quoteData.quotes.map((q) => q.cabKey));
    const filtered = catalogCabs.filter((c) => offeredKeys.has(c.key));
    return filtered.length ? filtered : catalogCabs;
  }, [quoteData, catalogCabs]);

  const selectedCab = useMemo(
    () => offeredCabs.find((c) => c.key === selectedCabKey) || offeredCabs[0] || catalogCabs[0],
    [offeredCabs, selectedCabKey, catalogCabs]
  );

  const selectedCabQuote = fareByCab[selectedCab?.key];

  const perKmRate = useMemo(() => {
    const cfg = cabPricingByKey[selectedCab?.key] || catalogCabs[0]?.defaultPricing || CAB_CATALOG[1].defaultPricing;
    return (cfg[serviceTab] || cfg.outstation)?.perKm || 14;
  }, [cabPricingByKey, selectedCab, serviceTab, catalogCabs]);

  const routeLine = `${bookingInfo.from || fromLoc.label} → ${bookingInfo.to || toLoc.label}`;
  const isRound = tripMode === 'round';
  const quickEstimate = useMemo(() => estimateRouteQuick(fromLoc, toLoc, isRound), [fromLoc, toLoc, isRound]);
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

    setQuoteError('');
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
      goToScreen('results');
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
      const preferredOffered =
        preferredCab && q.quotes?.some((item) => item.cabKey === preferredCab.key) ? preferredCab.key : null;
      const firstOffered = preferredOffered || q.quotes?.[0]?.cabKey || 'wagonr';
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
        bookingId: '',
        fromDashboardPay: false,
      }));
      goToScreen('results');
    } catch (err) {
      const msg = err.message || 'Could not calculate prices. Please try again.';
      setQuoteError(msg);
      showToast(msg);
    } finally {
      if (seq === quoteSeqRef.current) setFindingCabs(false);
    }
  }

  function syncCabToBooking(cabKey) {
    const cab = catalogCabs.find((c) => c.key === cabKey) || selectedCab;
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
    goToScreen('payment');
  }

  const addonPriceMap = useMemo(() => {
    const map = { ...ADDON_PRICES };
    availableAddons.forEach((a) => {
      map[a.key] = a.price;
    });
    return map;
  }, [availableAddons]);

  const addonAmount = useMemo(
    () => addons.reduce((sum, key) => sum + (addonPriceMap[key] || 0), 0),
    [addons, addonPriceMap]
  );

  const paymentBreakdown = useMemo(() => {
    const q = selectedCabQuote;
    const fare = q ? q.fare : selectedCab.defaultPrice * 0.7058;
    const driverAllowance = q ? q.driverAllowance : selectedCab.defaultPrice * 0.2466;
    const gst = q ? q.gst : selectedCab.defaultPrice * 0.0476;
    const finalAmount = q ? q.finalAmount : selectedCab.defaultPrice;
    const originalAmount = q ? q.originalAmount : selectedCab.defaultOrig;
    const couponDiscount = Math.min(
      Math.max(0, Number(appliedCoupon?.discountAmount || 0)),
      Math.max(0, Math.round(finalAmount) + addonAmount - 1)
    );
    return {
      fare,
      driverAllowance,
      gst,
      finalAmount,
      originalAmount,
      addonAmount,
      couponCode: appliedCoupon?.code || '',
      couponDiscount,
    };
  }, [selectedCabQuote, selectedCab, addonAmount, appliedCoupon]);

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
        couponCode: appliedCoupon?.code || undefined,
        payPercent,
        customerNote: customerNote.trim(),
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
      goToScreen('pending');
    } catch (err) {
      setCustError(`${err.message || 'Unable to send request.'} Please try again.`);
    } finally {
      setSubmittingBooking(false);
    }
  }

  function handleApplyPopularRoute(route, scrollUp = false) {
    setLocError('');
    setQuoteError('');
    setFromLoc({ ...route.from });
    setToLoc({ ...route.to });
    if (route.serviceTab) handleSelectServiceTab(route.serviceTab);
    if (scrollUp) {
      homeCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleScrollToBooking(tabKey, hint, cab) {
    if (tabKey) handleSelectServiceTab(tabKey);
    if (cab && cab.key) {
      setPreferredCab({ key: cab.key, name: cab.name || cab.homeName });
      setSelectedCabKey(cab.key);
    }
    homeCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => fromInputRef.current?.focus({ preventScroll: true }), 350);
    if (hint) showToast(hint);
  }

  if (payBookingParam) return null;

  return (
    <SiteLayout isNonHome={false} title="D2Cabs — Drive to Comfort">
      {screen === 'home' && (
        <>
          <section aria-label="Book your ride" className="relative bg-navy-brand text-on-navy-brand overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(245,158,11,0.16),transparent_55%)] pointer-events-none" />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-11 relative z-10 flex flex-col lg:flex-row items-center gap-8 lg:gap-10">
              <div className="w-full lg:w-[46%] space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-navy-hover border border-dark-border-strong text-taxi-amber text-label-sm tracking-wider uppercase">
                  <Icon name="verified" className="text-[15px]" />
                  <span>PREMIUM INDORE CAB SERVICE</span>
                </div>
                <h1 className="font-headline font-bold text-[34px] sm:text-[42px] leading-[1.12] tracking-tight">
                  Your journey.
                  <span className="text-taxi-amber block mt-1">Our responsibility.</span>
                </h1>
                <p className="text-body-lg text-navy-muted max-w-lg">
                  Clean AC cabs, verified chauffeurs, and transparent INR fares for Outstation, Local &amp; Airport trips across Indore &amp; MP.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {['Verified Drivers', 'No Hidden Charges', '24×7 Support'].map((badge) => (
                    <div
                      key={badge}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-navy-hover/80 border border-dark-border-strong text-body-sm font-medium text-on-navy-brand"
                    >
                      <Icon name="check_circle" className="text-[16px] text-taxi-amber" />
                      <span>{badge}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div ref={homeCardRef} id="homeScreen" className="w-full lg:w-[54%] max-w-[540px]">
                <div id="bookingForm" className="rounded-lg bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-border dark:border-dark-border shadow-xl p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <h2 className="font-headline text-headline-sm">Book Your Ride</h2>
                      <p className="text-body-sm text-light-muted dark:text-dark-muted">{SUBHEADINGS[serviceTab]}</p>
                    </div>
                    {preferredCab && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-taxi-amber-soft text-on-taxi-amber-soft text-label-sm">
                        <Icon name="directions_car" className="text-[14px]" />
                        <span>Preferred: {preferredCab.name}</span>
                        <button
                          aria-label="Clear preferred cab"
                          type="button"
                          onClick={() => setPreferredCab(null)}
                          className="ml-0.5 hover:opacity-75"
                        >
                          <Icon name="close" className="text-[14px]" />
                        </button>
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-md bg-light-surface-variant dark:bg-dark-surface-variant">
                    {[
                      { key: 'outstation', label: 'Outstation' },
                      { key: 'local', label: 'Local' },
                      { key: 'airport', label: 'Airport' },
                    ].map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => handleSelectServiceTab(t.key)}
                        className={`min-h-[44px] py-2.5 rounded text-label-lg transition-colors ${
                          serviceTab === t.key
                            ? 'bg-navy-brand text-on-navy-brand dark:bg-taxi-amber dark:text-on-taxi-amber shadow-sm'
                            : 'text-light-muted dark:text-dark-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {serviceTab === 'outstation' && (
                    <div id="tripToggle" className="flex items-center gap-2">
                      {[
                        { key: 'oneway', label: 'One Way' },
                        { key: 'round', label: 'Round Trip' },
                      ].map((m) => (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => handleSelectTripMode(m.key)}
                          className={`px-4 min-h-[40px] py-2 rounded-full text-label-md border transition-colors ${
                            tripMode === m.key
                              ? 'bg-taxi-amber-soft border-taxi-amber text-on-taxi-amber-soft'
                              : 'border-light-border dark:border-dark-border text-light-muted dark:text-dark-muted hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="space-y-3">
                    <div className="relative flex flex-col gap-2.5">
                      <LocationInput
                        id="fromInput"
                        inputRef={fromInputRef}
                        label="From"
                        placeholder={FROM_PLACEHOLDERS[serviceTab]}
                        value={fromLoc.label}
                        onChangeText={(txt) => {
                          setLocError('');
                          setQuoteError('');
                          setFromLoc({ label: txt, lat: null, lon: null });
                        }}
                        onSelectLocation={(label, lat, lon) => {
                          setLocError('');
                          setQuoteError('');
                          setFromLoc({ label, lat, lon });
                        }}
                        onToast={showToast}
                      />

                      <button
                        id="swapBtn"
                        type="button"
                        title="Swap locations"
                        aria-label="Swap pickup and drop locations"
                        onClick={handleSwapLocations}
                        className="absolute right-12 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border-strong dark:border-dark-border-strong shadow-sm flex items-center justify-center hover:bg-taxi-amber-soft hover:text-on-taxi-amber-soft transition-colors"
                      >
                        <Icon name="swap_vert" className="text-[19px]" />
                      </button>

                      <LocationInput
                        id="toInput"
                        label="To"
                        placeholder="Enter Drop Location"
                        value={toLoc.label}
                        onChangeText={(txt) => {
                          setLocError('');
                          setQuoteError('');
                          setToLoc({ label: txt, lat: null, lon: null });
                        }}
                        onSelectLocation={(label, lat, lon) => {
                          setLocError('');
                          setQuoteError('');
                          setToLoc({ label, lat, lon });
                        }}
                        onToast={showToast}
                      />
                    </div>

                    <div aria-label="Popular routes" className="flex flex-wrap items-center gap-1.5">
                      <span className="text-label-sm text-light-muted dark:text-dark-muted shrink-0">Popular:</span>
                      {POPULAR_ROUTES.map((route) => {
                        const isPicked = fromLoc.label === route.from.label && toLoc.label === route.to.label;
                        return (
                          <button
                            key={route.id}
                            type="button"
                            onClick={() => handleApplyPopularRoute(route)}
                            className={`inline-flex items-center px-2.5 min-h-[34px] py-1 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors ${
                              isPicked
                                ? 'bg-navy-brand text-on-navy-brand dark:bg-taxi-amber dark:text-on-taxi-amber'
                                : 'bg-light-surface-variant dark:bg-dark-surface-variant hover:bg-taxi-amber-soft hover:text-on-taxi-amber-soft'
                            }`}
                          >
                            {route.label}
                          </button>
                        );
                      })}
                    </div>

                    {locError && (
                      <div id="locError" className="p-3 rounded bg-error-soft text-on-error-soft text-body-sm font-medium">
                        {locError}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        id="dateBox"
                        type="button"
                        onClick={() => setWheelModal('startDate')}
                        className="text-left p-2.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant hover:border-taxi-amber transition-colors"
                      >
                        <div className="text-label-sm text-light-muted dark:text-dark-muted flex items-center gap-1">
                          <Icon name="calendar_today" className="text-[14px]" />
                          <span>Date</span>
                        </div>
                        <div id="dtDateDisplay" className="font-semibold text-body-md tabular-nums mt-0.5">
                          {formatDateDisplay(startDate)}
                        </div>
                      </button>

                      <button
                        id="timeBox"
                        type="button"
                        onClick={() => setWheelModal('startTime')}
                        className="text-left p-2.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant hover:border-taxi-amber transition-colors"
                      >
                        <div className="text-label-sm text-light-muted dark:text-dark-muted flex items-center gap-1">
                          <Icon name="schedule" className="text-[14px]" />
                          <span>Time</span>
                        </div>
                        <div id="dtTimeDisplay" className="font-semibold text-body-md tabular-nums mt-0.5">
                          {formatTimeDisplay(startDate)}
                        </div>
                      </button>
                    </div>

                    {isRound && (
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          id="tripEndField"
                          type="button"
                          onClick={() => setWheelModal('endDate')}
                          className="text-left p-2.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant hover:border-taxi-amber transition-colors"
                        >
                          <div className="text-label-sm text-light-muted dark:text-dark-muted flex items-center gap-1">
                            <Icon name="event_repeat" className="text-[14px]" />
                            <span>Return Date</span>
                          </div>
                          <div id="endDateDisplay" className="font-semibold text-body-md tabular-nums mt-0.5">
                            {formatDateDisplay(endDate)}
                          </div>
                        </button>

                        <button
                          id="tripEndTimeField"
                          type="button"
                          onClick={() => setWheelModal('endTime')}
                          className="text-left p-2.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant hover:border-taxi-amber transition-colors"
                        >
                          <div className="text-label-sm text-light-muted dark:text-dark-muted flex items-center gap-1">
                            <Icon name="schedule" className="text-[14px]" />
                            <span>Return Time</span>
                          </div>
                          <div id="endTimeDisplay" className="font-semibold text-body-md tabular-nums mt-0.5">
                            {formatTimeDisplay(endDate)}
                          </div>
                        </button>
                      </div>
                    )}

                    {dateError && (
                      <div id="dateError" className="p-3 rounded bg-error-soft text-on-error-soft text-body-sm font-medium">
                        {dateError}
                      </div>
                    )}

                    {quoteError && (
                      <div role="alert" className="p-3 rounded bg-error-soft text-on-error-soft text-body-sm flex items-center justify-between gap-2">
                        <span>{quoteError}</span>
                        <button
                          disabled={findingCabs}
                          type="button"
                          onClick={handleExploreCabs}
                          className="font-semibold underline shrink-0"
                        >
                          Retry
                        </button>
                      </div>
                    )}

                    {quickEstimate && !findingCabs && (
                      <div className="animate-fade-in-up px-3.5 py-2.5 rounded-md bg-taxi-amber-soft/60 dark:bg-dark-surface-variant border border-taxi-amber/40 flex flex-wrap items-center justify-between gap-2 text-body-sm">
                        <span className="inline-flex items-center gap-1.5 font-medium text-on-taxi-amber-soft dark:text-taxi-amber tabular-nums">
                          <Icon name="route" className="text-[16px]" />
                          <span>
                            {quickEstimate.km} km · {quickEstimate.timeText}
                          </span>
                        </span>
                        <span className="font-semibold text-on-taxi-amber-soft dark:text-dark-on-surface tabular-nums">
                          Est. from ₹{quickEstimate.estFrom.toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}

                    {findingCabs && (
                      <div className="p-3 rounded-md bg-light-surface-variant dark:bg-dark-surface-variant border border-light-border dark:border-dark-border space-y-2 animate-pulse">
                        <div className="h-3 w-2/3 rounded bg-light-border-strong dark:bg-dark-border-strong" />
                        <div className="h-3 w-1/2 rounded bg-light-border-strong dark:bg-dark-border-strong" />
                      </div>
                    )}

                    <button
                      id="exploreBtn"
                      disabled={findingCabs}
                      type="button"
                      onClick={handleExploreCabs}
                      className="w-full h-12 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-bold text-body-lg flex items-center justify-center gap-2 transition-all active:scale-[0.99] shadow-sm disabled:opacity-60"
                    >
                      <span>{findingCabs ? 'Calculating best fares…' : 'Explore Cabs'}</span>
                      <Icon name={findingCabs ? 'progress_activity' : 'arrow_forward'} className={`text-[20px] ${findingCabs ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <HomeSections
            cabs={catalogCabs}
            onChooseCab={(cab) =>
              handleScrollToBooking(
                null,
                cab?.homeName ? `${cab.homeName} selected — enter pickup & drop to check fare` : '',
                cab
              )
            }
            onChooseService={(svc) => handleScrollToBooking(svc, '')}
            onSelectRoute={(route) => handleApplyPopularRoute(route, true)}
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
          onBack={() => goToScreen('home')}
          onEditBooking={() => goToScreen('home')}
          onHighlightCab={setSelectedCabKey}
          onSelectCabForConfirm={(key) => {
            syncCabToBooking(key);
            goToScreen('confirm');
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
          onBack={() => goToScreen('results')}
          onContinue={handleContinueToPayment}
          onEditBooking={() => goToScreen('home')}
          onSwitchCab={syncCabToBooking}
        />
      )}

      {screen === 'payment' && (
        <PaymentDetailsScreen
          addons={addons}
          appliedCoupon={appliedCoupon}
          availableAddons={availableAddons}
          bookingInfo={bookingInfo}
          custError={custError}
          customer={customer}
          customerNote={customerNote}
          advancePercent={advancePercent}
          fareBreakdown={paymentBreakdown}
          payPercent={payPercent}
          perKmRate={perKmRate}
          routeLine={routeLine}
          setCustomer={setCustomer}
          setCustomerNote={setCustomerNote}
          submitting={submittingBooking}
          timeLine={timeLine}
          onBack={() => goToScreen('confirm')}
          onChangeCoupon={setAppliedCoupon}
          onChangePayPercent={setPayPercent}
          onEditBooking={() => goToScreen('home')}
          onSubmitBooking={handleSubmitBooking}
          onToggleAddon={(key) => {
            setAddons((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
            setAppliedCoupon(null);
          }}
        />
      )}

      {screen === 'pending' && (
        <PendingApprovalScreen bookingId={bookingInfo.bookingId} onResetHome={() => goToScreen('home')} />
      )}

      {screen === 'checkout' && (
        <CheckoutScreen
          bookingInfo={bookingInfo}
          onBack={() => {
            if (bookingInfo.fromDashboardPay) {
              navigate('/dashboard');
              return;
            }
            goToScreen('payment');
          }}
          onConfirmed={(confirmed) => {
            setBookingInfo(confirmed);
            goToScreen('confirmation');
          }}
        />
      )}

      {screen === 'confirmation' && (
        <ConfirmationScreen bookingInfo={bookingInfo} onBookAnother={() => goToScreen('home')} />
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

      {toastMsg && (
        <div
          id="toast"
          role="status"
          className="animate-fade-in-up fixed bottom-5 left-1/2 -translate-x-1/2 z-50 pl-4 pr-3 py-2.5 rounded-full bg-navy-brand text-on-navy-brand border border-dark-border-strong shadow-xl text-body-sm font-medium max-w-[90vw] flex items-center gap-2"
        >
          <Icon name="info" className="text-[17px] text-taxi-amber shrink-0" />
          <span>{toastMsg}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToastMsg('')}
            className="w-6 h-6 rounded-full hover:bg-navy-hover flex items-center justify-center text-navy-muted hover:text-on-navy-brand shrink-0"
          >
            <Icon name="close" className="text-[15px]" />
          </button>
        </div>
      )}
    </SiteLayout>
  );
}
