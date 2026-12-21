import { useState } from 'react';
import { useAuth } from '../auth';
import { ErrorText, Icon } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(identifier.trim(), password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-light-background dark:bg-dark-background">
      <aside className="lg:col-span-5 bg-navy-sidebar text-on-navy-sidebar p-2xl lg:p-3xl flex flex-col justify-between gap-2xl min-h-[260px] lg:min-h-screen">
        <div className="flex items-center gap-md">
          <div className="w-11 h-11 rounded-sm bg-taxi-amber text-on-taxi-amber flex items-center justify-center p-1.5 overflow-hidden shrink-0">
            <img alt="D2Cabs logo" src="/images/d2cabs-logo.png" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="text-headline-md font-headline leading-none">D2Cabs</div>
            <div className="text-label-sm text-navy-sidebar-muted mt-xs">Indore Operations Console</div>
          </div>
        </div>

        <div className="flex flex-col gap-md max-w-md">
          <h2 className="text-display-md font-headline text-on-navy-sidebar">
            Dispatch every Indore ride with clarity.
          </h2>
          <p className="text-body-lg text-navy-sidebar-muted">
            Approve bookings, assign verified drivers, and track INR payments across local, airport, and outstation routes.
          </p>
        </div>

        <div className="text-label-sm text-navy-sidebar-muted">
          D2Cabs Fleet Operations · Indore
        </div>
      </aside>

      <main className="lg:col-span-7 flex items-center justify-center p-xl lg:p-2xl">
        <div className="w-full max-w-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-2xl shadow-sm flex flex-col gap-xl">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Admin sign in
            </h1>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-xs">
              Enter your operations email or mobile number to continue.
            </p>
          </div>

          <form className="flex flex-col gap-md" onSubmit={submit}>
            <label className="flex flex-col gap-xs">
              <span className="text-label-md font-medium">Email or mobile number</span>
              <input
                autoComplete="username"
                placeholder="admin@d2cabs.in or 10-digit phone"
                required
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-xs">
              <span className="text-label-md font-medium">Password</span>
              <div className="relative">
                <input
                  autoComplete="current-password"
                  className="pr-10"
                  placeholder="Enter password"
                  required
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                >
                  <Icon name={showPass ? 'visibility_off' : 'visibility'} />
                </button>
              </div>
            </label>

            <ErrorText>{error}</ErrorText>

            <button
              className="mt-sm w-full px-lg py-md rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold transition-colors duration-state-change disabled:opacity-50"
              disabled={busy}
              type="submit"
            >
              {busy ? 'Signing in…' : 'Sign in to Operations'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
