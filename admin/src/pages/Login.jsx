import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import { ErrorText, Icon, SuccessText } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'forgot'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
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

  async function sendOtp(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMsg('');
    try {
      const r = await api.post('/admin/auth/forgot-password', { identifier: identifier.trim() });
      setOtpSent(true);
      setMsg(r.message || 'OTP sent to registered admin email.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function resetPw(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMsg('');
    try {
      const r = await api.post('/admin/auth/reset-password', {
        identifier: identifier.trim(),
        otp: otp.trim(),
        newPassword,
      });
      setMsg(r.message || 'Password updated! Sign in with your new password.');
      setMode('login');
      setOtpSent(false);
      setOtp('');
      setNewPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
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
              {mode === 'forgot' ? 'Reset admin password' : 'Admin sign in'}
            </h1>
            <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-xs">
              {mode === 'forgot'
                ? 'Receive a 6-digit OTP on your registered operations email.'
                : 'Enter your operations email or mobile number to continue.'}
            </p>
          </div>

          {mode === 'login' ? (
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
                <div className="flex items-center justify-between">
                  <span className="text-label-md font-medium">Password</span>
                  <button
                    className="text-label-sm font-semibold text-taxi-amber hover:underline"
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                      setMsg('');
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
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
              <SuccessText>{msg}</SuccessText>

              <button
                className="mt-sm w-full px-lg py-md rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold transition-colors duration-state-change disabled:opacity-50"
                disabled={busy}
                type="submit"
              >
                {busy ? 'Signing in…' : 'Sign in to Operations'}
              </button>
            </form>
          ) : (
            <form className="flex flex-col gap-md" onSubmit={otpSent ? resetPw : sendOtp}>
              <label className="flex flex-col gap-xs">
                <span className="text-label-md font-medium">Admin email or mobile</span>
                <input
                  placeholder="admin@d2cabs.in"
                  required
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
              </label>
              {otpSent && (
                <>
                  <label className="flex flex-col gap-xs">
                    <span className="text-label-md font-medium">6-digit OTP</span>
                    <input
                      maxLength={6}
                      placeholder="123456"
                      required
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                    />
                  </label>
                  <label className="flex flex-col gap-xs">
                    <span className="text-label-md font-medium">New password (min 8 chars)</span>
                    <input
                      maxLength={72}
                      minLength={8}
                      required
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </label>
                </>
              )}
              <ErrorText>{error}</ErrorText>
              <SuccessText>{msg}</SuccessText>
              <button
                className="mt-sm w-full px-lg py-md rounded-sm bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber text-label-lg font-semibold disabled:opacity-50"
                disabled={busy}
                type="submit"
              >
                {busy ? 'Please wait…' : otpSent ? 'Reset password' : 'Send OTP'}
              </button>
              <button
                className="text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline"
                type="button"
                onClick={() => {
                  setMode('login');
                  setOtpSent(false);
                  setError('');
                  setMsg('');
                }}
              >
                Back to sign in
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
