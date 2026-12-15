import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

function PasswordInput({ id, placeholder, value, onChange }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="d2-field">
      <div className="d2-field-row">
        <input
          id={id}
          placeholder={placeholder}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="d2-pass-toggle"
          type="button"
          onClick={() => setVisible((v) => !v)}
        >
          <svg className="d2-eye-icon" viewBox="0 0 24 24">
            {visible ? (
              <>
                <path d="M2 2l20 20" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10.5 8 10.5 8a18.5 18.5 0 0 1-2.16 3.19m-3.35 2.98A9.12 9.12 0 0 1 12 20c-7 0-10.5-8-10.5-8a18.5 18.5 0 0 1 4.22-5.94" />
              </>
            ) : (
              <>
                <path d="M1.5 12S5 5 12 5s10.5 7 10.5 7-3.5 7-10.5 7S1.5 12 1.5 12Z" />
                <circle cx="12" cy="12" r="3" />
              </>
            )}
          </svg>
        </button>
      </div>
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
    if (!modalPanel) return undefined;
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

  return (
    <div
      className="d2-auth-overlay open"
      id="d2AuthOverlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuth();
      }}
    >
      <div className="d2-auth-card" role="dialog" aria-modal="true">
        <button aria-label="Close" className="d2-auth-close" id="d2AuthClose" type="button" onClick={closeAuth}>
          <svg viewBox="0 0 24 24">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        {modalPanel === 'login' && (
          <form className="d2-auth-panel" id="d2LoginPanel" onSubmit={handleLoginSubmit}>
            <h3 className="d2-auth-title">Welcome Back</h3>
            <p className="d2-auth-sub">Login to book faster with D2Cabs</p>
            <div className="d2-field">
              <div className="d2-field-row">
                <input
                  autoCapitalize="none"
                  id="loginIdentifier"
                  placeholder="Enter mobile number or email"
                  type="text"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                />
              </div>
            </div>
            <PasswordInput
              id="loginPassword"
              placeholder="Enter password"
              value={loginPass}
              onChange={setLoginPass}
            />
            <button className="d2-auth-submit" disabled={loginBusy} id="loginSubmitBtn" type="submit">
              {loginBusy ? 'Logging in…' : 'Login'}
            </button>
            <div className="d2-auth-links">
              <a onClick={() => { setAuthNotice(''); setModalPanel('forgot'); }}>Forgot password?</a>
              <a onClick={() => { setAuthNotice(''); setModalPanel('signup'); }}>Create account</a>
            </div>
            {(authNotice || loginErr) && (
              <p className="d2-auth-error" id="loginError" style={authNotice ? { color: '#0a8a3f' } : undefined}>
                {authNotice || loginErr}
              </p>
            )}
          </form>
        )}

        {modalPanel === 'signup' && (
          <form className="d2-auth-panel" id="d2SignupPanel" onSubmit={handleSignupSubmit}>
            <h3 className="d2-auth-title">Create Account</h3>
            <p className="d2-auth-sub">Save your details, book rides in seconds</p>
            <div className="d2-field">
              <div className="d2-field-row">
                <input
                  id="signupName"
                  placeholder="Full Name"
                  type="text"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                />
              </div>
            </div>
            <div className="d2-field">
              <div className="d2-field-row">
                <input
                  id="signupPhone"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  type="text"
                  value={signupPhone}
                  onChange={(e) => setSignupPhone(e.target.value)}
                />
              </div>
            </div>
            <div className="d2-field">
              <div className="d2-field-row">
                <input
                  autoCapitalize="none"
                  id="signupEmail"
                  placeholder="Enter your email"
                  type="text"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                />
              </div>
            </div>
            <PasswordInput
              id="signupPassword"
              placeholder="Create password (min 8 characters)"
              value={signupPass}
              onChange={setSignupPass}
            />
            <button className="d2-auth-submit" disabled={signupBusy} id="signupSubmitBtn" type="submit">
              {signupBusy ? 'Creating account…' : 'Sign Up'}
            </button>
            <div className="d2-auth-links">
              <a onClick={() => setModalPanel('login')}>Already have an account? Login</a>
            </div>
            {signupErr && <p className="d2-auth-error" id="signupError">{signupErr}</p>}
          </form>
        )}

        {modalPanel === 'forgot' && (
          <form className="d2-auth-panel" id="d2ForgotPanel" onSubmit={handleForgotSubmit}>
            <h3 className="d2-auth-title">Reset Password</h3>
            <p className="d2-auth-sub" id="forgotSub">
              {otpStage
                ? 'Enter the 6-digit OTP sent to your registered email'
                : 'Enter your registered mobile number or email'}
            </p>
            <div className="d2-field">
              <div className="d2-field-row">
                <input
                  autoCapitalize="none"
                  id="forgotPhone"
                  placeholder="Mobile number or email"
                  type="text"
                  value={forgotId}
                  onChange={(e) => setForgotId(e.target.value)}
                />
              </div>
            </div>
            {otpStage && (
              <>
                <div className="d2-field" id="forgotOtpGroup">
                  <div className="d2-field-row">
                    <input
                      id="forgotOtp"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Enter 6-digit OTP"
                      type="text"
                      value={forgotOtp}
                      onChange={(e) => setForgotOtp(e.target.value)}
                    />
                  </div>
                </div>
                <PasswordInput
                  id="forgotNewPassword"
                  placeholder="New password"
                  value={forgotNewPass}
                  onChange={setForgotNewPass}
                />
              </>
            )}
            <button className="d2-auth-submit" disabled={forgotBusy} id="forgotSubmitBtn" type="submit">
              {forgotBusy ? (otpStage ? 'Resetting…' : 'Sending…') : otpStage ? 'Reset Password' : 'Send OTP'}
            </button>
            <div className="d2-auth-links">
              <a onClick={() => setModalPanel('login')}>Back to login</a>
              <span />
            </div>
            {forgotErr && <p className="d2-auth-error" id="forgotError">{forgotErr}</p>}
            {forgotHint && <p className="d2-auth-hint" id="forgotHint">{forgotHint}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
