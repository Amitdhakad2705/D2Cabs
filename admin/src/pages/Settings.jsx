import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import { ErrorText, Field, Icon, Loading, SuccessText, inr, useFetch } from '../components/ui';

const DEFAULT_RULES = {
  minAdvanceHours: 1,
  advancePercent: 25,
  gstPercent: 5,
  roundTripMinBillableKm: 250,
  roundTripDriverAllowancePerDay: 300,
  originalPriceMarkupPercent: 22,
};

export default function Settings() {
  const { user } = useAuth();
  const { data, error, loading } = useFetch(() => api.get('/admin/settings'));
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    if (data) {
      const s = data.settings;
      const pr = s.pricingRules || {};
      setF({
        ...s.companyProfile,
        minAdvanceHours: s.minAdvanceHours ?? DEFAULT_RULES.minAdvanceHours,
        advancePercent: s.advancePercent ?? DEFAULT_RULES.advancePercent,
        gstPercent: pr.gstPercent ?? DEFAULT_RULES.gstPercent,
        roundTripMinBillableKm: pr.roundTripMinBillableKm ?? DEFAULT_RULES.roundTripMinBillableKm,
        roundTripDriverAllowancePerDay:
          pr.roundTripDriverAllowancePerDay ?? DEFAULT_RULES.roundTripDriverAllowancePerDay,
        originalPriceMarkupPercent: pr.originalPriceMarkupPercent ?? DEFAULT_RULES.originalPriceMarkupPercent,
      });
    }
  }, [data]);

  async function save(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    setBusy(true);
    try {
      const companyProfile = {
        name: f.name,
        phone: f.phone,
        email: f.email,
        address: f.address,
      };
      await api.put('/admin/settings', {
        companyProfile,
        minAdvanceHours: Number(f.minAdvanceHours),
        advancePercent: Number(f.advancePercent),
        pricingRules: {
          gstPercent: Number(f.gstPercent),
          roundTripMinBillableKm: Number(f.roundTripMinBillableKm),
          roundTripDriverAllowancePerDay: Number(f.roundTripDriverAllowancePerDay),
          originalPriceMarkupPercent: Number(f.originalPriceMarkupPercent),
        },
      });
      setMsg('Company, booking, and fare settings saved.');
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  function resetDefaults() {
    setMsg('');
    setErr('');
    setF((prev) => ({ ...prev, ...DEFAULT_RULES }));
  }

  async function changePassword(e) {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    setPwBusy(true);
    try {
      await api.post('/admin/auth/change-password', { currentPassword: cur, newPassword: next });
      setCur('');
      setNext('');
      setPwMsg('Password changed. Other devices were logged out.');
    } catch (e2) {
      setPwErr(e2.message);
    } finally {
      setPwBusy(false);
    }
  }

  if (loading && !data) return <Loading />;

  const gstPct = Number(f?.gstPercent) || 0;
  const advPct = Number(f?.advancePercent) || 25;
  const markupPct = Number(f?.originalPriceMarkupPercent) || 0;
  const sampleBase = 1000;
  const sampleGst = Math.round((sampleBase * gstPct) / 100);
  const sampleFinal = sampleBase + sampleGst;
  const sampleOrig = Math.round(sampleFinal * (1 + markupPct / 100));
  const sampleOff = sampleOrig > 0 ? Math.round(((sampleOrig - sampleFinal) / sampleOrig) * 100) : 0;
  const sampleAdv = Math.round((sampleFinal * advPct) / 100);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start max-w-6xl">
      <div className="lg:col-span-7 flex flex-col gap-xl">
        <ErrorText>{error}</ErrorText>
        {f && (
          <form
            className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-xl"
            onSubmit={save}
          >
            <div>
              <h2 className="text-title-lg font-title">Company Profile</h2>
              <div className="flex flex-col gap-md text-body-sm mt-md">
                <Field label="Company name">
                  <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
                </Field>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                  <Field label="Phone">
                    <input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
                  </Field>
                  <Field label="Email">
                    <input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
                  </Field>
                </div>
                <Field label="Address">
                  <textarea rows={2} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
                </Field>
              </div>
            </div>

            <div className="pt-lg border-t border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex items-center justify-between gap-md mb-md">
                <div>
                  <h2 className="text-title-lg font-title">Fare, Tax &amp; Booking Rules</h2>
                  <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Applied live across fare quotes, customer checkout, and manual bookings.
                  </p>
                </div>
                <button
                  className="inline-flex items-center gap-xs px-md py-xs rounded-sm border border-light-outline dark:border-dark-outline text-label-sm hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant shrink-0"
                  type="button"
                  onClick={resetDefaults}
                >
                  <Icon name="restart_alt" className="text-[16px]" />
                  <span>Reset defaults</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-md text-body-sm">
                <Field hint="Outstation trips only (0–28%)." label="GST Rate (%)">
                  <input
                    max="28"
                    min="0"
                    step="0.5"
                    type="number"
                    value={f.gstPercent}
                    onChange={(e) => setF({ ...f, gstPercent: e.target.value })}
                  />
                </Field>
                <Field hint="Customers choose Advance or 100% Full (10–100%)." label="Advance Payment (%)">
                  <input
                    max="100"
                    min="10"
                    step="1"
                    type="number"
                    value={f.advancePercent}
                    onChange={(e) => setF({ ...f, advancePercent: e.target.value })}
                  />
                </Field>
                <Field hint="Minimum billable km floor on outstation round trips." label="Round-Trip Min Km">
                  <input
                    max="1000"
                    min="50"
                    step="10"
                    type="number"
                    value={f.roundTripMinBillableKm}
                    onChange={(e) => setF({ ...f, roundTripMinBillableKm: e.target.value })}
                  />
                </Field>
                <Field hint="Charged per inclusive day on round trips." label="Round-Trip Driver Allowance (₹/day)">
                  <input
                    max="5000"
                    min="0"
                    step="10"
                    type="number"
                    value={f.roundTripDriverAllowancePerDay}
                    onChange={(e) => setF({ ...f, roundTripDriverAllowancePerDay: e.target.value })}
                  />
                </Field>
                <Field hint="Strikethrough price markup shown as discount %." label="Display Markup (%)">
                  <input
                    max="100"
                    min="0"
                    step="1"
                    type="number"
                    value={f.originalPriceMarkupPercent}
                    onChange={(e) => setF({ ...f, originalPriceMarkupPercent: e.target.value })}
                  />
                </Field>
                <Field hint="Minimum notice before pickup (0–168 hrs)." label="Min Advance Notice (hours)">
                  <input
                    max="168"
                    min="0"
                    step="1"
                    type="number"
                    value={f.minAdvanceHours}
                    onChange={(e) => setF({ ...f, minAdvanceHours: e.target.value })}
                  />
                </Field>
              </div>

              <div className="mt-md p-md rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-sm">
                <div className="text-label-sm uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant mb-xs">
                  Live Outstation Preview (on ₹1,000 Base Fare)
                </div>
                <div className="flex flex-wrap items-center gap-x-lg gap-y-xs tabular-nums">
                  <span>
                    GST ({gstPct}%): <strong>{inr(sampleGst)}</strong>
                  </span>
                  <span>
                    Total: <strong>{inr(sampleFinal)}</strong>{' '}
                    <span className="line-through opacity-60">{inr(sampleOrig)}</span>{' '}
                    <span className="text-success font-semibold">({sampleOff}% OFF)</span>
                  </span>
                  <span>
                    Advance ({advPct}%): <strong className="text-taxi-amber-hover dark:text-taxi-amber">{inr(sampleAdv)}</strong>
                  </span>
                </div>
              </div>
            </div>

            <ErrorText>{err}</ErrorText>
            <SuccessText>{msg}</SuccessText>

            <div className="flex justify-end pt-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
              <button
                className="px-lg py-sm rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold disabled:opacity-50"
                disabled={busy}
                type="submit"
              >
                {busy ? 'Saving…' : 'Save settings'}
              </button>
            </div>
          </form>
        )}

        <section className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-sm">
          <h3 className="text-title-md font-title">Server Gateway &amp; Security Rules</h3>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Razorpay keys, SMTP email credentials, and the &ldquo;driver only after payment&rdquo; enforcement remain protected in{' '}
            <code className="font-mono">backend/.env</code> on the server.
          </p>
        </section>
      </div>

      <form
        className="lg:col-span-5 bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-lg"
        onSubmit={changePassword}
      >
        <div>
          <h2 className="text-title-lg font-title">Change password</h2>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-xs">
            {user?.name} · {user?.email}
          </p>
        </div>

        <div className="flex flex-col gap-md text-body-sm">
          <Field label="Current password">
            <input required type="password" value={cur} onChange={(e) => setCur(e.target.value)} />
          </Field>
          <Field label="New password (min 8 characters)">
            <input maxLength={72} minLength={8} required type="password" value={next} onChange={(e) => setNext(e.target.value)} />
          </Field>
        </div>

        <ErrorText>{pwErr}</ErrorText>
        <SuccessText>{pwMsg}</SuccessText>

        <div className="flex justify-end pt-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
          <button
            className="px-lg py-sm rounded-sm bg-light-primary dark:bg-dark-surface-container text-light-on-primary dark:text-dark-on-surface text-label-lg font-semibold disabled:opacity-50"
            disabled={pwBusy}
            type="submit"
          >
            {pwBusy ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </form>
    </div>
  );
}
