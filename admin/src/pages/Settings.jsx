import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import { ErrorText, Field, Loading, SuccessText, useFetch } from '../components/ui';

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
    if (data) setF({ ...data.settings.companyProfile, minAdvanceHours: data.settings.minAdvanceHours });
  }, [data]);

  async function save(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    setBusy(true);
    try {
      const { minAdvanceHours, ...companyProfile } = f;
      await api.put('/admin/settings', { companyProfile, minAdvanceHours: Number(minAdvanceHours) });
      setMsg('Settings saved.');
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start max-w-5xl">
      <div className="lg:col-span-7 flex flex-col gap-xl">
        <ErrorText>{error}</ErrorText>
        {f && (
          <form
            className="bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-xl shadow-sm flex flex-col gap-lg"
            onSubmit={save}
          >
            <h2 className="text-title-lg font-title">Company &amp; Booking Rules</h2>
            <div className="flex flex-col gap-md text-body-sm">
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
              <div className="max-w-xs">
                <Field hint="Customers cannot book a pickup sooner than this." label="Minimum advance booking (hours)">
                  <input
                    max="168"
                    min="0"
                    type="number"
                    value={f.minAdvanceHours}
                    onChange={(e) => setF({ ...f, minAdvanceHours: e.target.value })}
                  />
                </Field>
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
          <h3 className="text-title-md font-title">Payment &amp; notification settings</h3>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Razorpay keys, SMTP email, and the &ldquo;driver only after payment&rdquo; rule are set on the server in{' '}
            <code className="font-mono">backend/.env</code> (never in this panel, for security).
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
