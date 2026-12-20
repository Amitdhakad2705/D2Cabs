import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import Icon from './Icon';

function PasswordInput({ id, placeholder, value, onChange }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        placeholder={placeholder}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-h-[44px] pl-3.5 pr-10 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-taxi-amber focus:border-taxi-amber"
      />
      <button
        aria-label={visible ? 'Hide password' : 'Show password'}
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded flex items-center justify-center text-light-muted dark:text-dark-muted hover:text-light-on-surface dark:hover:text-dark-on-surface"
      >
        <Icon name={visible ? 'visibility_off' : 'visibility'} className="text-[19px]" />
      </button>
    </div>
  );
}

export default function AuthModal() {
  const { modalPanel, setModalPanel, authNotice, setAuthNotice, closeAuth, login, register } = useAuth();

  const [loginId, setLoginId] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);

  const [signupName, setSignupName] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPass, setSignupPass] = useState('');
  const [signupErr, setSignupErr] = useState('');
  const [signupBusy, setSignupBusy] = useState(false);

  const [forgotId, setForgotId] = useState('');
  const [otpStage, setOtpStage] = useState(false);
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [forgotErr, setForgotErr] = useState('');
  const [forgotHint, setForgotHint] = useState('');
  const [forgotBusy, setForgotBusy] = useState(false);

  useEffect(() => {
    if (!modalPanel) {
      setOtpStage(false);
      setForgotOtp('');
      setForgotNewPass('');
      setForgotErr('');
      setForgotHint('');
      return undefined;
    }
    const prevHtml = document.documentElement.style.overflow;
    const prevBody = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    function onKeyDown(e) {
      if (e.key === 'Escape') closeAuth();
    }
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.documentElement.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalPanel, closeAuth]);

  if (!modalPanel) return null;

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setLoginErr('');
    setAuthNotice('');
    if (!loginId.trim() || !loginPass) {
      setLoginErr('Please fill in all fields.');
      return;
    }
    setLoginBusy(true);
    try {
      await login(loginId.trim(), loginPass);
      setLoginPass('');
    } catch (err) {
      setLoginErr(err.message);
    } finally {
      setLoginBusy(false);
    }
  }

  async function handleSignupSubmit(e) {
    e.preventDefault();
    setSignupErr('');
    const name = signupName.trim();
    const phone = signupPhone.trim();
    const email = signupEmail.trim();
    if (!name || !email || !phone || !signupPass) {
      setSignupErr('Please fill name, email, mobile number and password.');
      return;
    }
    if (!/^\d{10}$/.test(phone)) {
      setSignupErr('Enter a valid 10-digit mobile number.');
      return;
    }
    if (signupPass.length < 8) {
      setSignupErr('Password must be at least 8 characters.');
      return;
    }
    setSignupBusy(true);
    try {
      await register({ name, phone, email, password: signupPass });
      setSignupPass('');
    } catch (err) {
      setSignupErr(err.message);
    } finally {
      setSignupBusy(false);
    }
  }

  async function handleResendOtp() {
    const identifier = forgotId.trim();
    if (!identifier || forgotBusy) return;
    setForgotErr('');
    setForgotBusy(true);
    try {
      const r = await api.post('/auth/forgot-password', { identifier });
      setForgotHint(r.message || 'If an account exists, a new 6-digit OTP has been sent.');
    } catch (err) {
      setForgotErr(err.message);
    } finally {
      setForgotBusy(false);
    }
  }

  async function handleForgotSubmit(e) {
    e.preventDefault();
    setForgotErr('');
    const identifier = forgotId.trim();
    if (!identifier) {
      setForgotErr('Please enter your mobile number or email.');
      return;
    }

    if (!otpStage) {
      setForgotBusy(true);
      try {
        const r = await api.post('/auth/forgot-password', { identifier });
        setOtpStage(true);
        setForgotHint(r.message || '');
      } catch (err) {
        setForgotErr(err.message);
      } finally {
        setForgotBusy(false);
      }
      return;
    }

    if (!/^\d{6}$/.test(forgotOtp.trim())) {
      setForgotErr('Enter the 6-digit OTP.');
      return;
    }
    if (forgotNewPass.length < 8) {
      setForgotErr('New password must be at least 8 characters.');
      return;
    }
    setForgotBusy(true);
    try {
      await api.post('/auth/reset-password', {
        identifier,
        otp: forgotOtp.trim(),
        newPassword: forgotNewPass,
      });
      setOtpStage(false);
      setForgotOtp('');
      setForgotNewPass('');
      setForgotHint('');
      setLoginErr('');
      setAuthNotice('Password changed. Please log in.');
      setModalPanel('login');
    } catch (err) {
      setForgotErr(err.message);
    } finally {
      setForgotBusy(false);
    }
  }

  const title =
    modalPanel === 'login' ? 'Login to D2Cabs' : modalPanel === 'signup' ? 'Create Account' : 'Reset Password';

  return (
    <div
      id="d2AuthOverlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuth();
      }}
      className="fixed inset-0 z-50 bg-navy-brand/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-pop w-full max-w-md rounded-t-2xl md:rounded-lg max-h-[88dvh] flex flex-col bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-light-border dark:border-dark-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-taxi-amber flex items-center justify-center p-1 overflow-hidden shrink-0">
              <img alt="D2Cabs logo" src="/images/d2cabs-logo.png" className="w-full h-full object-contain" />
            </div>
            <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              {title}
            </h3>
          </div>
          <button
            id="d2AuthClose"
            aria-label="Close"
            type="button"
            onClick={closeAuth}
            className="w-11 h-11 rounded flex items-center justify-center hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          {modalPanel === 'login' && (
            <form id="d2LoginPanel" onSubmit={handleLoginSubmit} className="space-y-4">
              <p className="text-body-sm text-light-muted dark:text-dark-muted">
                Login to book faster with D2Cabs
              </p>
              <div>
                <label htmlFor="loginIdentifier" className="block text-label-md text-light-on-surface dark:text-dark-on-surface mb-1.5">
                  Mobile Number or Email
                </label>
                <input
                  autoCapitalize="none"
                  id="loginIdentifier"
                  placeholder="Enter mobile number or email"
                  type="text"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-taxi-amber"
                />
              </div>
              <div>
                <label htmlFor="loginPassword" className="block text-label-md text-light-on-surface dark:text-dark-on-surface mb-1.5">
                  Password
                </label>
                <PasswordInput
                  id="loginPassword"
                  placeholder="Enter password"
                  value={loginPass}
                  onChange={setLoginPass}
                />
              </div>
              <div className="flex items-center justify-between text-body-sm">
                <button
                  type="button"
                  onClick={() => {
                    setAuthNotice('');
                    setModalPanel('forgot');
                  }}
                  className="text-info dark:text-taxi-amber hover:underline font-medium"
                >
                  Forgot password?
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthNotice('');
                    setModalPanel('signup');
                  }}
                  className="text-light-muted dark:text-dark-muted hover:text-light-on-surface dark:hover:text-dark-on-surface font-medium"
                >
                  Create account
                </button>
              </div>
              <button
                id="loginSubmitBtn"
                disabled={loginBusy}
                type="submit"
                className="w-full h-11 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg transition-colors disabled:opacity-60"
              >
                {loginBusy ? 'Logging in…' : 'Login'}
              </button>
              {(authNotice || loginErr) && (
                <div
                  id="loginError"
                  className={`p-3 rounded text-body-sm font-medium ${
                    authNotice
                      ? 'bg-success-soft text-on-success-soft'
                      : 'bg-error-soft text-on-error-soft'
                  }`}
                >
                  {authNotice || loginErr}
                </div>
              )}
            </form>
          )}

          {modalPanel === 'signup' && (
            <form id="d2SignupPanel" onSubmit={handleSignupSubmit} className="space-y-3.5">
              <p className="text-body-sm text-light-muted dark:text-dark-muted">
                Save your details, book rides in seconds
              </p>
              <div>
                <label htmlFor="signupName" className="block text-label-md text-light-on-surface dark:text-dark-on-surface mb-1">
                  Full Name
                </label>
                <input
                  id="signupName"
                  placeholder="Full Name"
                  type="text"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-taxi-amber"
                />
              </div>
              <div>
                <label htmlFor="signupPhone" className="block text-label-md text-light-on-surface dark:text-dark-on-surface mb-1">
                  10-Digit Mobile
                </label>
                <input
                  id="signupPhone"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  type="text"
                  value={signupPhone}
                  onChange={(e) => setSignupPhone(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-taxi-amber"
                />
              </div>
              <div>
                <label htmlFor="signupEmail" className="block text-label-md text-light-on-surface dark:text-dark-on-surface mb-1">
                  Email
                </label>
                <input
                  autoCapitalize="none"
                  id="signupEmail"
                  placeholder="Enter your email"
                  type="text"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-taxi-amber"
                />
              </div>
              <div>
                <label htmlFor="signupPassword" className="block text-label-md text-light-on-surface dark:text-dark-on-surface mb-1">
                  Password
                </label>
                <PasswordInput
                  id="signupPassword"
                  placeholder="Create password (min 8 characters)"
                  value={signupPass}
                  onChange={setSignupPass}
                />
              </div>
              <button
                id="signupSubmitBtn"
                disabled={signupBusy}
                type="submit"
                className="w-full h-11 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg transition-colors disabled:opacity-60"
              >
                {signupBusy ? 'Creating account…' : 'Sign Up'}
              </button>
              <div className="text-center text-body-sm">
                <button
                  type="button"
                  onClick={() => setModalPanel('login')}
                  className="text-info dark:text-taxi-amber hover:underline font-medium"
                >
                  Already have an account? Login
                </button>
              </div>
              {signupErr && (
                <div id="signupError" className="p-3 rounded bg-error-soft text-on-error-soft text-body-sm font-medium">
                  {signupErr}
                </div>
              )}
            </form>
          )}

          {modalPanel === 'forgot' && (
            <form id="d2ForgotPanel" onSubmit={handleForgotSubmit} className="space-y-4">
              <p id="forgotSub" className="text-body-sm text-light-muted dark:text-dark-muted">
                {otpStage
                  ? 'Enter the 6-digit OTP sent to your registered email'
                  : 'Enter your registered mobile number or email'}
              </p>
              <div>
                <label htmlFor="forgotPhone" className="block text-label-md text-light-on-surface dark:text-dark-on-surface mb-1.5">
                  Mobile Number or Email
                </label>
                <input
                  autoCapitalize="none"
                  disabled={otpStage}
                  id="forgotPhone"
                  placeholder="Mobile number or email"
                  type="text"
                  value={forgotId}
                  onChange={(e) => setForgotId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant text-[16px] sm:text-body-md text-light-on-surface dark:text-dark-on-surface disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-taxi-amber"
                />
              </div>
              {otpStage && (
                <>
                  <div id="forgotOtpGroup">
                    <label htmlFor="forgotOtp" className="block text-label-md text-light-on-surface dark:text-dark-on-surface mb-1.5">
                      6-Digit OTP
                    </label>
                    <input
                      id="forgotOtp"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Enter 6-digit OTP"
                      type="text"
                      value={forgotOtp}
                      onChange={(e) => setForgotOtp(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant font-mono text-[16px] sm:text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-taxi-amber"
                    />
                  </div>
                  <div>
                    <label htmlFor="forgotNewPassword" className="block text-label-md text-light-on-surface dark:text-dark-on-surface mb-1.5">
                      New Password
                    </label>
                    <PasswordInput
                      id="forgotNewPassword"
                      placeholder="New password (min 8 chars)"
                      value={forgotNewPass}
                      onChange={setForgotNewPass}
                    />
                  </div>
                </>
              )}
              <button
                id="forgotSubmitBtn"
                disabled={forgotBusy}
                type="submit"
                className="w-full h-11 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg transition-colors disabled:opacity-60"
              >
                {forgotBusy ? (otpStage ? 'Resetting…' : 'Sending…') : otpStage ? 'Reset Password' : 'Send OTP'}
              </button>
              <div className={otpStage ? 'flex items-center justify-between text-body-sm' : 'text-center text-body-sm'}>
                <button
                  type="button"
                  onClick={() => {
                    setOtpStage(false);
                    setForgotErr('');
                    setForgotHint('');
                    setModalPanel('login');
                  }}
                  className="text-info dark:text-taxi-amber hover:underline font-medium"
                >
                  Back to Login
                </button>
                {otpStage && (
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={handleResendOtp} className="text-info dark:text-taxi-amber hover:underline font-medium">
                      Resend OTP
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpStage(false);
                        setForgotOtp('');
                        setForgotErr('');
                        setForgotHint('');
                      }}
                      className="text-light-muted dark:text-dark-muted hover:underline"
                    >
                      Change ID
                    </button>
                  </div>
                )}
              </div>
              {forgotErr && (
                <div id="forgotError" className="p-3 rounded bg-error-soft text-on-error-soft text-body-sm font-medium">
                  {forgotErr}
                </div>
              )}
              {forgotHint && (
                <div id="forgotHint" className="p-3 rounded bg-info-soft text-on-info-soft text-body-sm font-medium">
                  {forgotHint}
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
