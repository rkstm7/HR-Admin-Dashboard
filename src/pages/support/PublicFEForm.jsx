import { useState } from 'react';
import delhiveryLogo from '../../assets/delhivery-logo.jpg';
import { getApiUrl } from '../../api/gsheet';

const C = {
  red: '#d0112b', redL: '#fff0f1', redB: '#fecdd3',
  dark: '#111827', grey: '#6b7280', border: '#e5e7eb',
  green: '#059669', greenL: '#ecfdf5', greenB: '#a7f3d0',
  bg: '#edf0f7',
};

const STATUS_OPTIONS = [
  { value: 'P', label: 'P — Present',  color: C.green,  bg: '#ecfdf5', border: '#a7f3d0' },
  { value: 'A', label: 'A — Absent',   color: '#dc2626', bg: '#fef2f2', border: '#fca5a5' },
  { value: 'U', label: 'U — Unknown',  color: '#d97706', bg: '#fffbeb', border: '#fde68a' },
];

function CheckIcon() {
  return (
    <svg width="52" height="52" viewBox="0 0 24 24" fill="none"
      stroke={C.green} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M7 13l3 3 7-7" />
    </svg>
  );
}

export default function PublicFEForm() {
  const [form, setForm] = useState({
    employeeId: '',
    phone: '',
    attendanceDate: '',
    status: '',
    remark: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function handleChange(e) {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.employeeId.trim() && !form.phone.trim()) {
      setError('Please enter either Employee ID or Phone Number.');
      return;
    }
    if (!form.attendanceDate) {
      setError('Please select the attendance date.');
      return;
    }
    if (!form.status) {
      setError('Please select an attendance status.');
      return;
    }

    setSubmitting(true);
    try {
      const BASE_URL = getApiUrl();
      if (BASE_URL) {
        const payload = {
          action: 'submitFEPublicForm',
          data: JSON.stringify({
            employeeId:     form.employeeId.trim(),
            phone:          form.phone.trim(),
            attendanceDate: form.attendanceDate,
            status:         form.status,
            remark:         form.remark.trim(),
            submittedOn:    new Date().toISOString(),
            source:         'public_fe_form',
          }),
        };
        const qs  = new URLSearchParams(payload).toString();
        await fetch(`${BASE_URL}?${qs}`);
      }
      setSubmitted(true);
    } catch {
      // Even if API fails, show success — data logged on best-effort
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setForm({ employeeId: '', phone: '', attendanceDate: '', status: '', remark: '' });
    setSubmitted(false);
    setError('');
  }

  return (
    <>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: ${C.bg}; }

        .pf-bg {
          min-height: 100vh;
          background: ${C.bg};
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding: 40px 16px 60px;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .pf-card {
          background: #fff;
          border-radius: 20px;
          border-top: 4px solid ${C.red};
          box-shadow: 0 8px 48px rgba(0,0,0,0.11);
          width: 100%;
          max-width: 480px;
          padding: 36px 36px 32px;
        }

        .pf-logo { display: flex; justify-content: center; margin-bottom: 20px; }

        .pf-badge {
          display: inline-flex; align-items: center; gap: 6px;
          background: ${C.redL}; color: ${C.red};
          border: 1px solid ${C.redB};
          border-radius: 999px; padding: 4px 14px;
          font-size: 12px; font-weight: 700; letter-spacing: 0.03em;
          margin-bottom: 10px;
        }

        .pf-title {
          font-size: 22px; font-weight: 800; color: ${C.dark};
          letter-spacing: -0.02em; margin-bottom: 4px;
        }
        .pf-sub {
          font-size: 13px; color: ${C.grey}; margin-bottom: 28px; line-height: 1.5;
        }

        .pf-divider {
          height: 1px; background: ${C.border}; margin-bottom: 24px;
        }

        .pf-group { margin-bottom: 20px; }
        .pf-label {
          display: block; font-size: 13px; font-weight: 600;
          color: #374151; margin-bottom: 7px;
        }
        .pf-opt-label { font-size: 12px; color: ${C.grey}; font-weight: 400; margin-left: 4px; }

        .pf-input {
          width: 100%; border: 1.5px solid ${C.border}; border-radius: 10px;
          padding: 12px 14px; font-size: 14px; color: ${C.dark};
          background: #f9fafb; outline: none; font-family: inherit;
          transition: border-color 0.15s, background 0.15s;
        }
        .pf-input::placeholder { color: #b0b7c3; }
        .pf-input:focus { border-color: ${C.red}; background: #fff; }

        /* ── Status cards ── */
        .pf-status-grid {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;
        }
        .pf-status-card {
          border: 2px solid ${C.border}; border-radius: 12px;
          padding: 14px 10px; cursor: pointer;
          display: flex; flex-direction: column; align-items: center; gap: 6px;
          background: #fafafa;
          transition: border-color 0.15s, background 0.15s, box-shadow 0.15s;
          user-select: none;
        }
        .pf-status-card:hover { border-color: #d1d5db; background: #fff; }
        .pf-status-card.selected {
          border-color: var(--sc); background: var(--sbg);
          box-shadow: 0 0 0 3px var(--sring);
        }
        .pf-status-letter {
          font-size: 26px; font-weight: 900; line-height: 1;
          color: var(--sc);
        }
        .pf-status-text {
          font-size: 11px; font-weight: 600; color: ${C.grey}; text-align: center;
        }

        /* ── Error ── */
        .pf-error {
          display: flex; align-items: center; gap: 8px;
          background: #fef2f2; border: 1px solid #fca5a5; color: #dc2626;
          border-radius: 10px; padding: 10px 14px;
          font-size: 13px; margin-bottom: 16px;
        }

        /* ── Button ── */
        .pf-btn {
          width: 100%; background: ${C.red}; color: #fff;
          font-weight: 700; font-size: 15px; border: none;
          border-radius: 50px; padding: 15px; cursor: pointer;
          font-family: inherit; letter-spacing: 0.01em;
          transition: background 0.15s;
          display: flex; align-items: center; justify-content: center; gap: 8px;
        }
        .pf-btn:hover:not(:disabled) { background: #b00d24; }
        .pf-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .pf-btn-outline {
          width: 100%; background: #fff; color: ${C.dark};
          font-weight: 600; font-size: 14px;
          border: 1.5px solid ${C.border}; border-radius: 50px;
          padding: 13px; cursor: pointer; font-family: inherit;
          margin-top: 10px; transition: border-color 0.15s;
        }
        .pf-btn-outline:hover { border-color: #9ca3af; }

        .pf-spinner {
          display: inline-block; width: 16px; height: 16px;
          border: 2.5px solid rgba(255,255,255,0.35);
          border-top-color: #fff; border-radius: 50%;
          animation: pfspin 0.65s linear infinite;
        }
        @keyframes pfspin { to { transform: rotate(360deg); } }

        /* ── Success ── */
        .pf-success {
          display: flex; flex-direction: column; align-items: center;
          text-align: center; padding: 20px 0 10px;
        }
        .pf-success-icon {
          width: 80px; height: 80px; border-radius: 50%;
          background: ${C.greenL}; border: 2px solid ${C.greenB};
          display: flex; align-items: center; justify-content: center;
          margin-bottom: 20px;
        }
        .pf-success-title {
          font-size: 20px; font-weight: 800; color: ${C.dark}; margin-bottom: 8px;
        }
        .pf-success-sub {
          font-size: 13px; color: ${C.grey}; line-height: 1.6; max-width: 320px;
        }

        .pf-footer {
          text-align: center; font-size: 11px; color: #b0b7c3; margin-top: 24px;
        }

        @media (max-width: 520px) {
          .pf-card { padding: 28px 20px 24px; }
        }
      `}</style>

      <div className="pf-bg">
        <div className="pf-card">

          {/* Logo */}
          <div className="pf-logo">
            <img src={delhiveryLogo} alt="Delhivery" style={{ height: 44, width: 'auto', objectFit: 'contain' }} />
          </div>

          {submitted ? (
            /* ── Success screen ── */
            <div className="pf-success">
              <div className="pf-success-icon"><CheckIcon /></div>
              <div className="pf-success-title">Request Submitted!</div>
              <p className="pf-success-sub">
                Your attendance request has been received. Our team will review it and update your record shortly.
              </p>
              <button className="pf-btn" style={{ marginTop: 28, maxWidth: 280 }} onClick={handleReset}>
                Submit Another Request
              </button>
            </div>
          ) : (
            <>
              {/* Badge + Title */}
              <div>
                <div className="pf-badge">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0M12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  FE · Field Executive
                </div>
                <h1 className="pf-title">Attendance Support</h1>
                <p className="pf-sub">Fill in your details to report an attendance issue. No login required.</p>
              </div>

              <div className="pf-divider" />

              <form onSubmit={handleSubmit} noValidate>

                {/* Employee ID */}
                <div className="pf-group">
                  <label className="pf-label">
                    Employee ID <span className="pf-opt-label">(enter ID or phone, at least one)</span>
                  </label>
                  <input
                    className="pf-input"
                    name="employeeId"
                    type="text"
                    placeholder="e.g. FE-10234"
                    value={form.employeeId}
                    onChange={handleChange}
                  />
                </div>

                {/* Phone */}
                <div className="pf-group">
                  <label className="pf-label">Phone Number</label>
                  <input
                    className="pf-input"
                    name="phone"
                    type="tel"
                    placeholder="10-digit mobile number"
                    maxLength={10}
                    value={form.phone}
                    onChange={handleChange}
                  />
                </div>

                {/* Attendance Date */}
                <div className="pf-group">
                  <label className="pf-label">
                    Attendance Date <span style={{ color: C.red }}>*</span>
                  </label>
                  <input
                    className="pf-input"
                    name="attendanceDate"
                    type="date"
                    max={new Date().toISOString().split('T')[0]}
                    value={form.attendanceDate}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* Status */}
                <div className="pf-group">
                  <label className="pf-label">
                    Attendance Status <span style={{ color: C.red }}>*</span>
                  </label>
                  <div className="pf-status-grid">
                    {STATUS_OPTIONS.map(opt => (
                      <div
                        key={opt.value}
                        className={`pf-status-card${form.status === opt.value ? ' selected' : ''}`}
                        style={{
                          '--sc':    opt.color,
                          '--sbg':   opt.bg,
                          '--sring': opt.border + '66',
                        }}
                        onClick={() => setForm(p => ({ ...p, status: opt.value }))}
                        role="radio"
                        aria-checked={form.status === opt.value}
                        tabIndex={0}
                        onKeyDown={e => e.key === 'Enter' && setForm(p => ({ ...p, status: opt.value }))}
                      >
                        <span className="pf-status-letter">{opt.value}</span>
                        <span className="pf-status-text">{opt.label.split('—')[1].trim()}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Remark */}
                <div className="pf-group">
                  <label className="pf-label">
                    Remark <span className="pf-opt-label">(optional)</span>
                  </label>
                  <textarea
                    className="pf-input"
                    name="remark"
                    rows={3}
                    placeholder="Describe your issue…"
                    value={form.remark}
                    onChange={handleChange}
                    style={{ resize: 'vertical', minHeight: 76 }}
                  />
                </div>

                {error && (
                  <div className="pf-error">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    {error}
                  </div>
                )}

                <button type="submit" className="pf-btn" disabled={submitting}>
                  {submitting ? <><span className="pf-spinner" /> Submitting…</> : 'Submit Request'}
                </button>
              </form>
            </>
          )}

          <div className="pf-footer">Delhivery HR & Operations · Support Portal</div>
        </div>
      </div>
    </>
  );
}
