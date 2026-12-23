import { useState } from 'react';
import PageHeader from '../../components/ui/PageHeader';
import { useAuth } from '../../context/AuthContext';

/* ─── Icons ──────────────────────────────────────────────────────────────── */
function Ico({ d, size = 16, sw = 1.8, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth={sw}>
      {(Array.isArray(d) ? d : [d]).map((p, i) => (
        <path key={i} strokeLinecap="round" strokeLinejoin="round" d={p} />
      ))}
    </svg>
  );
}

const IC = {
  edit:    'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  id:      ['M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5', 'M10 6V4a1 1 0 011-1h2a1 1 0 011 1v2m-4 0h4'],
  loc:     ['M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z', 'M15 11a3 3 0 11-6 0 3 3 0 016 0z'],
  check:   'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  lock:    ['M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z'],
  mail:    ['M3 8l7.89 5.26a2 2 0 002.22 0L21 8', 'M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z'],
  phone:   'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z',
  user:    ['M16 7a4 4 0 11-8 0 4 4 0 018 0z', 'M12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z'],
  badge:   ['M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z'],
  build:   ['M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4'],
  close:   'M6 18L18 6M6 6l12 12',
  save:    'M5 13l4 4L19 7',
  eye:     ['M15 12a3 3 0 11-6 0 3 3 0 016 0z', 'M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'],
  eyeOff:  ['M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21'],
  info:    'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
};

/* ─── Info field ─────────────────────────────────────────────────────────── */
function InfoField({ label, value, icon }) {
  return (
    <div style={{
      border: '1px solid #e5e7eb', borderRadius: 10,
      padding: '13px 16px', background: '#fafafa',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
        {icon && <Ico d={icon} size={12} sw={2} color="#9ca3af" />}
        <span style={{ fontSize: 11.5, color: '#9ca3af', fontWeight: 500 }}>{label}</span>
      </div>
      <span style={{ fontSize: 14.5, fontWeight: 650, color: '#111827' }}>
        {value || <span style={{ color: '#d1d5db' }}>—</span>}
      </span>
    </div>
  );
}

/* ─── Meta row (left card) ───────────────────────────────────────────────── */
function MetaRow({ icon, iconBg, iconColor, label, value, suffix }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{
        width: 34, height: 34, borderRadius: 9,
        background: iconBg, flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Ico d={icon} size={15} sw={1.8} color={iconColor} />
      </div>
      <div>
        <p style={{ margin: 0, fontSize: 11, color: '#9ca3af', fontWeight: 500 }}>{label}</p>
        <p style={{ margin: '2px 0 0', fontSize: 13.5, fontWeight: 650, color: '#111827' }}>
          {value || <span style={{ color: '#d1d5db' }}>—</span>}
          {suffix}
        </p>
      </div>
    </div>
  );
}

/* ─── Edit Profile Modal ─────────────────────────────────────────────────── */
function EditModal({ profile, onClose, onSave }) {
  const [form, setForm] = useState({
    name:   profile.name   || '',
    email:  profile.email  || '',
    mobile: profile.mobile || '',
    center: profile.center || '',
  });
  const [errs, setErrs] = useState({});

  function set(k, v) { setForm(p => ({ ...p, [k]: v })); setErrs(p => ({ ...p, [k]: '' })); }

  function submit(e) {
    e.preventDefault();
    const e2 = {};
    if (!form.name.trim())  e2.name  = 'Full name is required.';
    if (!form.email.trim()) e2.email = 'Email is required.';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e2.email = 'Enter a valid email.';
    if (Object.keys(e2).length) { setErrs(e2); return; }
    onSave(form);
  }

  const iS = {
    width: '100%', boxSizing: 'border-box', padding: '9px 12px',
    border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 13.5,
    color: '#111827', outline: 'none', fontFamily: 'inherit', background: '#fff',
    transition: 'border-color 0.15s',
  };
  const lS = { fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 5, display: 'block' };
  const eS = { fontSize: 11.5, color: '#dc2626', marginTop: 3 };

  return (
    <div onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(17,24,39,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, backdropFilter: 'blur(3px)' }}>
      <div style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 500, boxShadow: '0 24px 64px rgba(0,0,0,0.18)', maxHeight: '90vh', overflowY: 'auto', animation: 'mIn .2s ease' }}>
        <style>{`@keyframes mIn{from{opacity:0;transform:translateY(-14px) scale(.97)}to{opacity:1;transform:none}}`}</style>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: '1px solid #f3f4f6' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#111827' }}>Edit Profile</h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: '#6b7280' }}>Update your personal information.</p>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #e5e7eb', background: '#f9fafb', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}>
            <Ico d={IC.close} size={14} sw={2.5} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={submit} noValidate>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={lS}>Full Name <span style={{ color: '#dc2626' }}>*</span></label>
              <input type="text" value={form.name} placeholder="e.g. Rohit Singh"
                onChange={e => set('name', e.target.value)}
                style={{ ...iS, borderColor: errs.name ? '#fca5a5' : '#e5e7eb' }}
                onFocus={e => e.target.style.borderColor = '#d0112b'}
                onBlur={e => e.target.style.borderColor = errs.name ? '#fca5a5' : '#e5e7eb'}
              />
              {errs.name && <p style={eS}>{errs.name}</p>}
            </div>
            <div>
              <label style={lS}>Email Address <span style={{ color: '#dc2626' }}>*</span></label>
              <input type="email" value={form.email} placeholder="e.g. rohit@example.com"
                onChange={e => set('email', e.target.value)}
                style={{ ...iS, borderColor: errs.email ? '#fca5a5' : '#e5e7eb' }}
                onFocus={e => e.target.style.borderColor = '#d0112b'}
                onBlur={e => e.target.style.borderColor = errs.email ? '#fca5a5' : '#e5e7eb'}
              />
              {errs.email && <p style={eS}>{errs.email}</p>}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={lS}>Mobile Number</label>
                <input type="tel" value={form.mobile} placeholder="+91 98XXX XXXXX"
                  onChange={e => set('mobile', e.target.value)}
                  style={iS}
                  onFocus={e => e.target.style.borderColor = '#d0112b'}
                  onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                />
              </div>
              <div>
                <label style={lS}>Main Center</label>
                <input type="text" value={form.center} placeholder="e.g. Jodhpur Main"
                  onChange={e => set('center', e.target.value)}
                  style={iS}
                  onFocus={e => e.target.style.borderColor = '#d0112b'}
                  onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                />
              </div>
            </div>
          </div>
          <div style={{ padding: '14px 24px 20px', borderTop: '1px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" onClick={onClose}
              style={{ padding: '9px 20px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit' }}
              onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
              onMouseLeave={e => e.currentTarget.style.background = '#fff'}
            >Cancel</button>
            <button type="submit"
              style={{ padding: '9px 22px', borderRadius: 8, border: 'none', background: '#d0112b', fontSize: 13, fontWeight: 600, color: '#fff', cursor: 'pointer', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onMouseEnter={e => e.currentTarget.style.background = '#b30f24'}
              onMouseLeave={e => e.currentTarget.style.background = '#d0112b'}
            >
              <Ico d={IC.save} size={14} sw={2.5} color="#fff" /> Save changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Update Password Modal ──────────────────────────────────────────────── */
function PasswordModal({ onClose }) {
  const [form, setForm]   = useState({ cur: '', next: '', confirm: '' });
  const [show, setShow]   = useState({ cur: false, next: false, confirm: false });
  const [errs, setErrs]   = useState({});
  const [done, setDone]   = useState(false);

  function set(k, v)   { setForm(p => ({ ...p, [k]: v })); setErrs(p => ({ ...p, [k]: '' })); }
  function eye(k)      { setShow(p => ({ ...p, [k]: !p[k] })); }

  function submit(e) {
    e.preventDefault();
    const e2 = {};
    if (!form.cur)             e2.cur     = 'Current password is required.';
    if (!form.next)            e2.next    = 'New password is required.';
    else if (form.next.length < 8) e2.next = 'Must be at least 8 characters.';
    if (form.next !== form.confirm) e2.confirm = 'Passwords do not match.';
    if (Object.keys(e2).length) { setErrs(e2); return; }
    setDone(true);
    setTimeout(onClose, 1600);
  }

  const strength = form.next.length === 0 ? 0 : form.next.length < 6 ? 1 : form.next.length < 10 ? 2 : 3;
  const strColor = ['#e5e7eb','#dc2626','#f59e0b','#16a34a'][strength];
  const strLabel = ['','Weak','Fair','Strong'][strength];

  const iS = { width: '100%', boxSizing: 'border-box', padding: '9px 40px 9px 12px', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 13.5, color: '#111827', outline: 'none', fontFamily: 'inherit', background: '#fff' };
  const lS = { fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 5, display: 'block' };
  const eS = { fontSize: 11.5, color: '#dc2626', marginTop: 3 };

  const PasswordField = ({ k, label, placeholder }) => (
    <div>
      <label style={lS}>{label} <span style={{ color: '#dc2626' }}>*</span></label>
      <div style={{ position: 'relative' }}>
        <input type={show[k] ? 'text' : 'password'} value={form[k]} placeholder={placeholder}
          onChange={e => set(k, e.target.value)}
          style={{ ...iS, borderColor: errs[k] ? '#fca5a5' : '#e5e7eb' }}
          onFocus={e => e.target.style.borderColor = '#d0112b'}
          onBlur={e => e.target.style.borderColor = errs[k] ? '#fca5a5' : '#e5e7eb'}
        />
        <button type="button" onClick={() => eye(k)}
          style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0 }}>
          <Ico d={show[k] ? IC.eyeOff : IC.eye} size={16} sw={1.8} />
        </button>
      </div>
      {errs[k] && <p style={eS}>{errs[k]}</p>}
    </div>
  );

  return (
    <div onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(17,24,39,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, backdropFilter: 'blur(3px)' }}>
      <div style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 440, boxShadow: '0 24px 64px rgba(0,0,0,0.18)', animation: 'mIn .2s ease' }}>
        <style>{`@keyframes mIn{from{opacity:0;transform:translateY(-14px) scale(.97)}to{opacity:1;transform:none}}`}</style>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: '1px solid #f3f4f6' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#111827' }}>Update Password</h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: '#6b7280' }}>Choose a strong new password.</p>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #e5e7eb', background: '#f9fafb', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}>
            <Ico d={IC.close} size={14} sw={2.5} />
          </button>
        </div>

        {done ? (
          <div style={{ padding: '44px 24px', textAlign: 'center' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <Ico d={IC.save} size={26} sw={2.5} color="#16a34a" />
            </div>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#111827' }}>Password updated!</p>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#6b7280' }}>Your account is now secured.</p>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <PasswordField k="cur"     label="Current Password"  placeholder="Enter current password" />
              <div>
                <PasswordField k="next" label="New Password" placeholder="At least 8 characters" />
                {form.next.length > 0 && (
                  <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ flex: 1, height: 4, borderRadius: 99, background: '#e5e7eb', overflow: 'hidden' }}>
                      <div style={{ width: `${(strength / 3) * 100}%`, height: '100%', background: strColor, borderRadius: 99, transition: 'width .3s, background .3s' }} />
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 600, color: strColor, minWidth: 32 }}>{strLabel}</span>
                  </div>
                )}
              </div>
              <PasswordField k="confirm" label="Confirm Password" placeholder="Re-enter new password" />
            </div>
            <div style={{ padding: '14px 24px 20px', borderTop: '1px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={onClose}
                style={{ padding: '9px 20px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit' }}
                onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                onMouseLeave={e => e.currentTarget.style.background = '#fff'}
              >Cancel</button>
              <button type="submit"
                style={{ padding: '9px 22px', borderRadius: 8, border: 'none', background: '#d0112b', fontSize: 13, fontWeight: 600, color: '#fff', cursor: 'pointer', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onMouseEnter={e => e.currentTarget.style.background = '#b30f24'}
                onMouseLeave={e => e.currentTarget.style.background = '#d0112b'}
              >
                <Ico d={IC.lock} size={14} sw={2} color="#fff" /> Update password
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN PAGE
═══════════════════════════════════════════════════════════════════════════ */
export default function AdminProfile() {
  const { user } = useAuth();

  const [profile, setProfile] = useState({
    name:   user?.name   || '',
    email:  user?.email  || '',
    mobile: user?.mobile || '',
    center: user?.center || '',
    role:   user?.role   || '',
    empId:  user?.empId  || '',
    status: user?.status || 'Active',
  });

  const [showEdit, setShowEdit]       = useState(false);
  const [showPwd,  setShowPwd]        = useState(false);
  const [saved,    setSaved]          = useState(false);

  const initials = (profile.name || 'U')
    .split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  const maskedMobile = profile.mobile
    ? profile.mobile.slice(0, 4) + '••••' + profile.mobile.slice(-3)
    : '—';

  const roleLabel = profile.role
    ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1).replace(/_/g, ' ')
    : '—';

  function handleSave(data) {
    setProfile(p => ({ ...p, ...data }));
    setShowEdit(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  /* ── Render ─────────────────────────────────────────────────────────── */
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Page header */}
      <PageHeader title="Admin Profile" subtitle="Manage your personal and account information.">
        <button onClick={() => setShowEdit(true)}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 7,
            padding: '9px 20px', borderRadius: 9, border: 'none',
            background: '#d0112b', fontSize: 13.5, fontWeight: 700,
            color: '#fff', cursor: 'pointer', fontFamily: 'inherit',
            boxShadow: '0 2px 10px rgba(208,17,43,0.28)',
            transition: 'all 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#b30f24'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(208,17,43,0.38)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = '#d0112b'; e.currentTarget.style.boxShadow = '0 2px 10px rgba(208,17,43,0.28)'; }}
        >
          <Ico d={IC.edit} size={15} sw={2} color="#fff" /> Edit profile
        </button>
      </PageHeader>

      {/* ── Two-column layout ── */}
      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>

        {/* ── LEFT: Avatar card ── */}
        <div style={{
          width: 230, flexShrink: 0,
          background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16,
          boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
          padding: '32px 20px 24px',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
        }}>
          {/* Avatar */}
          <div style={{
            width: 92, height: 92, borderRadius: '50%',
            background: 'linear-gradient(135deg,#d0112b 0%,#ff4d6d 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 32, fontWeight: 800, color: '#fff',
            boxShadow: '0 6px 20px rgba(208,17,43,0.32)',
            marginBottom: 16, letterSpacing: '-1px', flexShrink: 0,
          }}>
            {initials || <Ico d={IC.user} size={38} sw={1.5} color="#fff" />}
          </div>

          {/* Name */}
          <p style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#111827', textAlign: 'center' }}>
            {profile.name || <span style={{ color: '#d1d5db' }}>—</span>}
          </p>

          {/* Role badge */}
          <span style={{
            marginTop: 7, padding: '3px 14px', borderRadius: 20,
            background: '#fff0f1', color: '#d0112b',
            border: '1px solid #fecdd3', fontSize: 12.5, fontWeight: 600,
          }}>
            {roleLabel}
          </span>

          {/* Divider */}
          <div style={{ width: '100%', height: 1, background: '#f3f4f6', margin: '20px 0' }} />

          {/* Meta rows */}
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <MetaRow
              icon={IC.id} iconBg="#f3f4f6" iconColor="#6b7280"
              label="Employee ID"
              value={profile.empId}
            />
            <MetaRow
              icon={IC.loc} iconBg="#f3f4f6" iconColor="#6b7280"
              label="Main center"
              value={profile.center}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 34, height: 34, borderRadius: 9, background: '#f0fdf4', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Ico d={IC.check} size={16} sw={2} color="#16a34a" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: '#374151' }}>Status</span>
                <span style={{ padding: '3px 12px', borderRadius: 20, background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', fontSize: 12.5, fontWeight: 600 }}>
                  {profile.status || 'Active'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT: Info + Security ── */}
        <div style={{ flex: '1 1 400px', display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Personal Information */}
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid #f3f4f6' }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#111827' }}>Personal information</h2>
            </div>
            <div style={{ padding: '20px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 14 }}>
              <InfoField label="Full name"     value={profile.name}     icon={IC.user}  />
              <InfoField label="Email address" value={profile.email}    icon={IC.mail}  />
              <InfoField label="Employee ID"   value={profile.empId}    icon={IC.badge} />
              <InfoField label="Mobile number" value={maskedMobile}     icon={IC.phone} />
              <InfoField label="Main center"   value={profile.center}   icon={IC.build} />
              <InfoField label="Role"          value={roleLabel}        icon={IC.id}    />
            </div>
          </div>

          {/* Password & security */}
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid #f3f4f6' }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#111827' }}>Password &amp; security</h2>
            </div>
            <div style={{ padding: '20px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  {/* Lock icon */}
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: '#fff0f1', border: '1px solid #fecdd3', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Ico d={IC.lock} size={22} sw={1.8} color="#d0112b" />
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#111827' }}>Password</p>
                    <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#6b7280' }}>Update your account password.</p>
                  </div>
                </div>
                <button onClick={() => setShowPwd(true)}
                  style={{ padding: '9px 22px', borderRadius: 9, border: '2px solid #d0112b', background: '#fff', fontSize: 13, fontWeight: 700, color: '#d0112b', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s', whiteSpace: 'nowrap' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#fff0f1'}
                  onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                >
                  Update password
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Saved banner */}
      {saved && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 16px', borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', animation: 'mIn .2s ease' }}>
          <Ico d={IC.save} size={15} sw={2.5} color="#16a34a" />
          <span style={{ fontSize: 13, color: '#15803d', fontWeight: 500 }}>Changes are saved to your workspace account.</span>
        </div>
      )}

      {/* Info note */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 16px', borderRadius: 10, background: '#eff6ff', border: '1px solid #bfdbfe' }}>
        <Ico d={IC.info} size={15} sw={1.8} color="#2563eb" />
        <span style={{ fontSize: 13, color: '#1d4ed8', fontWeight: 500 }}>Changes are saved to your workspace account.</span>
      </div>

      {/* Modals */}
      {showEdit && <EditModal profile={profile} onClose={() => setShowEdit(false)} onSave={handleSave} />}
      {showPwd  && <PasswordModal onClose={() => setShowPwd(false)} />}
    </div>
  );
}
