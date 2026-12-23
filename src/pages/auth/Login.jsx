import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import delhiveryLogo from '../../assets/delhivery-logo.jpg';

const SAVED_KEY = 'dlv_saved_credentials';

export default function Login() {
  const { login, loading, error } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Load saved credentials on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SAVED_KEY);
      if (saved) {
        const { email, password } = JSON.parse(saved);
        setForm({ email: email || '', password: password || '' });
        setRememberMe(true);
      }
    } catch { /* ignore parse errors */ }
  }, []);

  function handleChange(e) {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (rememberMe) {
        localStorage.setItem(SAVED_KEY, JSON.stringify({ email: form.email, password: form.password }));
      } else {
        localStorage.removeItem(SAVED_KEY);
      }
      await login(form.email, form.password);
      navigate(from, { replace: true });
    } catch { /* error handled in context */ }
  }

  return (
    <>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .dlv-bg {
          min-height: 100vh;
          background: #edf0f7;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        /* ───── Corner SVGs ───── */
        .dlv-corner {
          position: absolute;
          pointer-events: none;
        }
        .dlv-corner-tl { top: 0; left: 0; }
        .dlv-corner-br { bottom: 0; right: 0; }

        .dlv-card {
          position: relative;
          z-index: 10;
          background: #ffffff;
          border-radius: 24px;
          border-top: 4px solid #d0112b;
          box-shadow: 0 8px 48px rgba(0,0,0,0.11);
          width: 100%;
          max-width: 464px;
          padding: 48px 44px 44px;
          margin: 0 16px;
        }

        /* ───── Logo ───── */
        .dlv-logo-wrap {
          display: flex;
          justify-content: center;
          margin-bottom: 24px;
        }

        /* ───── Titles ───── */
        .dlv-title {
          text-align: center;
          font-size: 1.6rem;
          font-weight: 800;
          color: #111827;
          letter-spacing: -0.025em;
          margin-bottom: 28px;
        }

        /* ───── User pill ───── */
        .dlv-pill {
          display: flex;
          align-items: center;
          background: #f3f4f6;
          border: 1.5px solid #e5e7eb;
          border-radius: 14px;
          padding: 11px 15px;
          margin-bottom: 22px;
        }
        .dlv-avatar {
          width: 44px; height: 44px;
          border-radius: 10px;
          background: #fde8ec;
          color: #d0112b;
          font-weight: 700;
          font-size: 0.82rem;
          letter-spacing: 0.04em;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .dlv-vdiv {
          width: 1.5px;
          align-self: stretch;
          background: #d1d5db;
          margin: 2px 14px;
          border-radius: 2px;
        }
        .dlv-uname {
          font-size: 0.9rem;
          font-weight: 700;
          color: #111827;
          line-height: 1.35;
        }
        .dlv-urole {
          font-size: 0.77rem;
          color: #6b7280;
          margin-top: 1px;
        }

        /* ───── Form ───── */
        .dlv-group { margin-bottom: 20px; }
        .dlv-label {
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 0.88rem;
          font-weight: 600;
          color: #374151;
          margin-bottom: 8px;
        }
        .dlv-input {
          width: 100%;
          border: 1.5px solid #e5e7eb;
          border-radius: 10px;
          padding: 13px 16px;
          font-size: 0.9rem;
          color: #111827;
          background: #f9fafb;
          outline: none;
          transition: border-color 0.15s, background 0.15s;
          font-family: inherit;
        }
        .dlv-input::placeholder { color: #b0b7c3; }
        .dlv-input:focus { border-color: #d0112b; background: #fff; }

        .dlv-pw-wrap { position: relative; }
        .dlv-pw-toggle {
          position: absolute;
          right: 12px; top: 50%;
          transform: translateY(-50%);
          background: none; border: none;
          cursor: pointer; color: #9ca3af;
          display: flex; align-items: center;
          padding: 2px; border-radius: 4px;
        }
        .dlv-pw-toggle:hover { color: #374151; }

        /* ───── Remember me ───── */
        .dlv-remember {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 6px;
          cursor: pointer;
          user-select: none;
          width: fit-content;
        }
        .dlv-remember input[type="checkbox"] {
          appearance: none;
          -webkit-appearance: none;
          width: 18px; height: 18px;
          border: 1.8px solid #d1d5db;
          border-radius: 5px;
          background: #f9fafb;
          cursor: pointer;
          flex-shrink: 0;
          transition: border-color 0.15s, background 0.15s;
          position: relative;
        }
        .dlv-remember input[type="checkbox"]:checked {
          background: #d0112b;
          border-color: #d0112b;
        }
        .dlv-remember input[type="checkbox"]:checked::after {
          content: '';
          position: absolute;
          left: 4px; top: 1px;
          width: 6px; height: 10px;
          border: 2px solid #fff;
          border-top: none;
          border-left: none;
          transform: rotate(45deg);
        }
        .dlv-remember-text {
          font-size: 0.87rem;
          font-weight: 500;
          color: #374151;
        }

        /* ───── Error ───── */
        .dlv-error {
          background: #fff1f2;
          border: 1px solid #fca5a5;
          color: #dc2626;
          border-radius: 10px;
          padding: 10px 14px;
          font-size: 0.84rem;
          margin-bottom: 14px;
          line-height: 1.4;
        }

        /* ───── Button ───── */
        .dlv-btn {
          width: 100%;
          background: #d0112b;
          color: #fff;
          font-weight: 700;
          font-size: 1rem;
          border: none;
          border-radius: 50px;
          padding: 15px;
          cursor: pointer;
          margin-top: 12px;
          letter-spacing: 0.01em;
          font-family: inherit;
          transition: background 0.15s;
        }
        .dlv-btn:hover:not(:disabled) { background: #b00d24; }
        .dlv-btn:disabled { opacity: 0.6; cursor: not-allowed; }

        .dlv-spinner {
          display: inline-block;
          width: 15px; height: 15px;
          border: 2.5px solid rgba(255,255,255,0.35);
          border-top-color: #fff;
          border-radius: 50%;
          animation: dlv-spin 0.65s linear infinite;
          vertical-align: middle;
          margin-right: 8px;
        }
        @keyframes dlv-spin { to { transform: rotate(360deg); } }

        /* ───── Footer ───── */
        .dlv-footer {
          text-align: center;
          font-size: 0.74rem;
          color: #b0b7c3;
          margin-top: 20px;
        }
        .dlv-dot { margin: 0 5px; }
      `}</style>

      <div className="dlv-bg">

        {/* Top-left corner */}
        <div className="dlv-tl">
          <div className="dlv-tl-dark" />
          <div className="dlv-tl-red" />
        </div>

        {/* Bottom-right corner */}
        <div className="dlv-br">
          <div className="dlv-br-grey" />
          <div className="dlv-br-red" />
        </div>

        {/* Card */}
        <div className="dlv-card">

          {/* ── Delhivery logo ── */}
          <div className="dlv-logo-wrap">
            <img src={delhiveryLogo} alt="Delhivery" style={{ height: '48px', width: 'auto', objectFit: 'contain' }} />
          </div>

          <h1 className="dlv-title">HR Admin</h1>

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate>
            <div className="dlv-group">
              <label className="dlv-label"><EnvelopeIcon /> Email address</label>
              <input
                className="dlv-input"
                name="email" type="email" required
                autoComplete="email"
                value={form.email} onChange={handleChange}
                placeholder="rohit@example.com"
              />
            </div>

            <div className="dlv-group">
              <label className="dlv-label"><LockIcon /> Password</label>
              <div className="dlv-pw-wrap">
                <input
                  className="dlv-input"
                  style={{ paddingRight: 46 }}
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required autoComplete="current-password"
                  value={form.password} onChange={handleChange}
                  placeholder="••••••••"
                />
                <button
                  type="button" className="dlv-pw-toggle"
                  onClick={() => setShowPassword(v => !v)}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            {error && <div className="dlv-error">{error}</div>}

            {/* ── Remember me ── */}
            <label className="dlv-remember">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={e => setRememberMe(e.target.checked)}
              />
              <span className="dlv-remember-text">Save credentials</span>
            </label>

            <button type="submit" className="dlv-btn" disabled={loading}>
              {loading ? <><span className="dlv-spinner" />Signing in…</> : 'Sign in'}
            </button>
          </form>

        </div>
      </div>
    </>
  );
}

/* ── Icons ── */
function EnvelopeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2.5" />
      <path d="M2 7.5l10 6.5 10-6.5" />
    </svg>
  );
}
function LockIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2.5" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}
function EyeIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function EyeOffIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}
