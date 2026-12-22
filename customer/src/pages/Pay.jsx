import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { mapBookingToCheckoutInfo } from '../utils/bookingDates';
import SiteLayout from '../components/SiteLayout';
import CheckoutScreen from '../components/booking/CheckoutScreen';
import { ConfirmationScreen } from '../components/booking/BookingStatusScreens';
import Icon from '../components/Icon';

const PAYABLE_BOOKING_STATUSES = ['CONFIRMED', 'DRIVER_ASSIGNED', 'DRIVER_ON_THE_WAY', 'TRIP_STARTED'];
const confirmedKey = (id) => `d2cabsConfirmedPay:${id || ''}`;

export default function Pay() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { user, authReady, openAuth } = useAuth();

  const [bookingInfo, setBookingInfo] = useState(null);
  const [confirmedInfo, setConfirmedInfo] = useState(() => {
    try {
      const raw = sessionStorage.getItem(confirmedKey(bookingId));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const ageMs = Date.now() - Number(parsed?.confirmedAt || 0);
      if (!parsed?.isFullyPaid && ageMs > 15000) {
        sessionStorage.removeItem(confirmedKey(bookingId));
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setLoading(false);
      return;
    }
    if (confirmedInfo) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setErrorMsg('');

    api
      .get(`/bookings/${encodeURIComponent(bookingId || '')}`)
      .then(({ booking: b }) => {
        if (!active) return;
        if (!PAYABLE_BOOKING_STATUSES.includes(b.bookingStatus)) {
          setErrorMsg('This booking is not ready for payment yet. Please wait for dispatch approval.');
          setLoading(false);
          return;
        }
        if (b.balanceDue <= 0) {
          setErrorMsg('This booking is already fully paid.');
          setLoading(false);
          return;
        }
        setBookingInfo(mapBookingToCheckoutInfo(b));
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err.message || 'Unable to load this booking for payment.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bookingId, authReady, user, confirmedInfo]);

  return (
    <SiteLayout title={`D2Cabs — Payment${bookingId ? ` (${bookingId})` : ''}`}>
      {!authReady || loading ? (
        <main className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 py-10">
          <div className="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border p-8 space-y-4 animate-pulse shadow-sm">
            <div className="h-4 w-44 rounded bg-light-surface-variant dark:bg-dark-surface-variant" />
            <div className="h-7 w-64 rounded bg-light-surface-variant dark:bg-dark-surface-variant" />
            <div className="h-24 w-full rounded bg-light-surface-variant dark:bg-dark-surface-variant" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-20 rounded bg-light-surface-variant dark:bg-dark-surface-variant" />
              <div className="h-20 rounded bg-light-surface-variant dark:bg-dark-surface-variant" />
            </div>
            <div className="h-12 w-full rounded bg-light-surface-variant dark:bg-dark-surface-variant" />
          </div>
        </main>
      ) : !user ? (
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="w-full max-w-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-8 text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 rounded-full bg-taxi-amber-soft text-on-taxi-amber-soft mx-auto flex items-center justify-center">
              <Icon name="lock" className="text-[28px]" />
            </div>
            <h1 className="font-headline text-headline-md">Login to Pay</h1>
            <p className="text-body-md text-light-muted dark:text-dark-muted">
              Please log in to complete payment for booking <span className="font-mono font-semibold">{bookingId}</span>.
            </p>
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="w-full h-11 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg transition-colors"
            >
              Login to Continue
            </button>
          </div>
        </main>
      ) : errorMsg ? (
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="w-full max-w-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-lg p-8 text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 rounded-full bg-warning-soft text-on-warning-soft mx-auto flex items-center justify-center">
              <Icon name="info" className="text-[28px]" />
            </div>
            <h1 className="font-headline text-headline-md">Payment Unavailable</h1>
            <p className="text-body-md text-light-muted dark:text-dark-muted">{errorMsg}</p>
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg transition-colors"
            >
              <Icon name="arrow_back" className="text-[18px]" />
              <span>Back to My Bookings</span>
            </Link>
          </div>
        </main>
      ) : confirmedInfo ? (
        <ConfirmationScreen bookingInfo={confirmedInfo} onBookAnother={() => navigate('/')} />
      ) : (
        <CheckoutScreen
          bookingInfo={bookingInfo}
          onBack={() => navigate('/dashboard')}
          onConfirmed={(confirmed) => {
            const payload = { ...confirmed, confirmedAt: Date.now() };
            try {
              sessionStorage.setItem(confirmedKey(bookingId), JSON.stringify(payload));
            } catch {
              // ignore quota error
            }
            setConfirmedInfo(payload);
          }}
        />
      )}
    </SiteLayout>
  );
}
