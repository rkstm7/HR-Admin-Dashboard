import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader';
import { useAuth } from '../../context/AuthContext';
import {
  fetchWorkspaceSettings,
  saveWorkspaceSettings,
  fetchAttendanceSettings,
  saveAttendanceSettings,
  fetchCenterDirectory,
  getApiUrl,
  setApiUrl,
} from '../../api/gsheet';

/* ═══════════════════════════════════════════════════════════════════════════
   SHARED PRIMITIVES
═══════════════════════════════════════════════════════════════════════════ */

function Ico({ d, size = 16, sw = 1.8, color = 'currentColor', fill = 'none' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={sw}>
      {(Array.isArray(d) ? d : [d]).map((p, i) => (
        <path key={i} strokeLinecap="round" strokeLinejoin="round" d={p} />
      ))}
    </svg>
  );
}

const IC = {
  save:       ['M5 13l4 4L19 7'],
  reset:      'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
  settings:   ['M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z', 'M15 12a3 3 0 11-6 0 3 3 0 016 0z'],
  gsheet:     'M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2',
  link:       'M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1',
  sync:       'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
  calendar:   'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  attendance: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  user:       ['M16 7a4 4 0 11-8 0 4 4 0 018 0z','M12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z'],
  users:      ['M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z'],
  bell:       ['M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9'],
  mail:       ['M3 8l7.89 5.26a2 2 0 002.22 0L21 8','M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z'],
  shield:     ['M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z'],
  lock:       ['M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z'],
  eye:        ['M15 12a3 3 0 11-6 0 3 3 0 016 0z','M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'],
  check:      'M5 13l4 4L19 7',
  chevR:      'M9 5l7 7-7 7',
  info:       'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  key:        'M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z',
  trash:      'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
  finger:     ['M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4'],
  building:   ['M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4'],
  edit:       'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  support:    'M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z',
  tasks:      'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
  billing:    'M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z',
  export:     'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4',
  moon:       'M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z',
  search:     'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
};

/* Toggle switch */
function Toggle({ on, onChange }) {
  return (
    <button onClick={() => onChange(!on)} type="button"
      style={{
        width: 42, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
        background: on ? '#d0112b' : '#d1d5db',
        position: 'relative', flexShrink: 0,
        transition: 'background 0.2s',
      }}>
      <span style={{
        position: 'absolute', top: 3,
        left: on ? 21 : 3,
        width: 18, height: 18, borderRadius: '50%',
        background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        transition: 'left 0.2s',
      }} />
    </button>
  );
}

/* Styled select */
function Sel({ value, onChange, options, width = 180 }) {
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <select value={value} onChange={e => onChange(e.target.value)}
        style={{
          width, padding: '7px 32px 7px 12px', border: '1px solid #e5e7eb',
          borderRadius: 8, fontSize: 13, color: '#111827', background: '#fff',
          appearance: 'none', cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
        }}>
        {options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
      </select>
      <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
        <Ico d='M19 9l-7 7-7-7' size={11} sw={2.5} />
      </span>
    </div>
  );
}

/* Row: label + control */
function Row({ label, hint, children, border = true }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: 16, padding: '11px 0',
      borderBottom: border ? '1px solid #f3f4f6' : 'none',
      flexWrap: 'wrap',
    }}>
      <div>
        <span style={{ fontSize: 13.5, color: '#374151', fontWeight: 500 }}>{label}</span>
        {hint && <p style={{ margin: '1px 0 0', fontSize: 11.5, color: '#9ca3af' }}>{hint}</p>}
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  );
}

/* Section card */
function Card({ children, style = {} }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14,
      boxShadow: '0 1px 3px rgba(0,0,0,0.05)', overflow: 'hidden', ...style,
    }}>
      {children}
    </div>
  );
}

/* Card header with icon */
function CardHead({ icon, iconBg, iconColor, title, sub }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '18px 20px 14px', borderBottom: '1px solid #f3f4f6' }}>
      <div style={{ width: 42, height: 42, borderRadius: 10, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Ico d={icon} size={20} sw={1.8} color={iconColor} />
      </div>
      <div>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#111827' }}>{title}</p>
        {sub && <p style={{ margin: '2px 0 0', fontSize: 12, color: '#6b7280' }}>{sub}</p>}
      </div>
    </div>
  );
}

/* Input field */
function Input({ value, onChange, placeholder, type = 'text', readOnly = false, width = '100%' }) {
  return (
    <input type={type} value={value} onChange={e => onChange && onChange(e.target.value)}
      placeholder={placeholder} readOnly={readOnly}
      style={{
        width, boxSizing: 'border-box', padding: '8px 12px',
        border: '1px solid #e5e7eb', borderRadius: 8,
        fontSize: 13, color: readOnly ? '#6b7280' : '#111827',
        background: readOnly ? '#f9fafb' : '#fff',
        outline: 'none', fontFamily: 'inherit',
      }}
      onFocus={e => { if (!readOnly) e.target.style.borderColor = '#d0112b'; }}
      onBlur={e => { e.target.style.borderColor = '#e5e7eb'; }}
    />
  );
}

/* Status pill */
function Pill({ label, color, bg, border }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20,
      background: bg, color: color,
      border: `1px solid ${border}`,
      fontSize: 12, fontWeight: 600,
    }}>{label}</span>
  );
}

/* Outline button */
function OBtn({ icon, label, onClick, red = false, disabled = false }) {
  return (
    <button onClick={onClick} disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '8px 16px', borderRadius: 8,
        border: `1px solid ${red ? '#d0112b' : '#e5e7eb'}`,
        background: disabled ? '#f9fafb' : '#fff',
        fontSize: 13, fontWeight: 600,
        color: disabled ? '#9ca3af' : red ? '#d0112b' : '#374151',
        cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
        transition: 'all 0.15s',
      }}
      onMouseEnter={e => { if (!disabled) e.currentTarget.style.background = red ? '#fff0f1' : '#f9fafb'; }}
      onMouseLeave={e => { if (!disabled) e.currentTarget.style.background = '#fff'; }}
    >
      {icon && <Ico d={icon} size={14} sw={2} />}{label}
    </button>
  );
}

/* Filled button */
function FBtn({ icon, label, onClick, color = '#d0112b', disabled = false }) {
  return (
    <button onClick={onClick} disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '8px 18px', borderRadius: 8, border: 'none',
        background: disabled ? '#d1d5db' : color,
        fontSize: 13, fontWeight: 700, color: '#fff',
        cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
        transition: 'filter 0.15s',
        boxShadow: disabled ? 'none' : `0 2px 8px ${color}44`,
      }}
      onMouseEnter={e => { if (!disabled) e.currentTarget.style.filter = 'brightness(0.9)'; }}
      onMouseLeave={e => { e.currentTarget.style.filter = 'none'; }}
    >
      {icon && <Ico d={icon} size={14} sw={2.2} color="#fff" />}{label}
    </button>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   TAB 1 — GENERAL
═══════════════════════════════════════════════════════════════════════════ */
function TabGeneral({ saved }) {
  const navigate = useNavigate();
  const [ws,       setWs]       = useState({ name: '', timezone: 'Asia/Kolkata (IST)', center: '', dateFormat: 'DD MMM YYYY', theme: 'Light' });
  const [att,      setAtt]      = useState({ rememberCenters: true, requireBothMarks: true, allowAdhoc: true });
  const [centers,  setCenters]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState('');   // 'ws' | 'att' | ''

  /* ── Load on mount ── */
  useEffect(() => {
    async function load() {
      try {
        const [wsData, attData, dirs] = await Promise.all([
          fetchWorkspaceSettings(),
          fetchAttendanceSettings(),
          fetchCenterDirectory(),
        ]);
        if (wsData && Object.keys(wsData).length) {
          setWs(p => ({
            ...p,
            name:       wsData.name       || p.name,
            timezone:   wsData.timezone   || p.timezone,
            center:     wsData.center     || p.center,
            dateFormat: wsData.dateFormat || p.dateFormat,
            theme:      wsData.theme      || p.theme,
          }));
        }
        if (attData && Object.keys(attData).length) {
          setAtt({
            rememberCenters:  attData.rememberCenters  !== false && attData.rememberCenters  !== 'false',
            requireBothMarks: attData.requireBothMarks !== false && attData.requireBothMarks !== 'false',
            allowAdhoc:       attData.allowAdhoc       !== false && attData.allowAdhoc       !== 'false',
          });
        }
        setCenters(dirs.map(d => d.name).filter(Boolean));
      } catch (e) {
        console.error('Settings load error:', e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSaveWs() {
    setSaving('ws');
    try { await saveWorkspaceSettings(ws); saved('Workspace settings saved.'); }
    catch (e) { saved('Save failed: ' + e.message, 'error'); }
    finally { setSaving(''); }
  }

  async function handleSaveAtt() {
    setSaving('att');
    try { await saveAttendanceSettings(att); saved('Attendance preferences saved.'); }
    catch (e) { saved('Save failed: ' + e.message, 'error'); }
    finally { setSaving(''); }
  }

  const centerOptions = [{ value: '', label: '— Select —' }, ...centers.map(c => ({ value: c, label: c }))];
  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
      <div style={{ width: 36, height: 36, borderRadius: '50%', border: '4px solid #e5e7eb', borderTopColor: '#d0112b', animation: 'spin 0.7s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(440px,1fr))', gap: 20 }}>

      {/* Workspace settings */}
      <Card>
        <CardHead icon={IC.settings} iconBg="#ede9fe" iconColor="#7c3aed"
          title="Workspace settings" sub="Basic workspace and display preferences." />
        <div style={{ padding: '4px 20px 16px' }}>
          <Row label="Workspace name">
            <Input value={ws.name} onChange={v => setWs(p => ({ ...p, name: v }))} placeholder="e.g. Delhivery HR & Operations" width={240} />
          </Row>
          <Row label="Time zone">
            <Sel value={ws.timezone} onChange={v => setWs(p => ({ ...p, timezone: v }))} width={220}
              options={['Asia/Kolkata (IST)', 'Asia/Mumbai', 'UTC', 'Asia/Dubai']} />
          </Row>
          <Row label="Default center">
            <Sel value={ws.center} onChange={v => setWs(p => ({ ...p, center: v }))} width={200}
              options={centerOptions.length > 1 ? centerOptions : [{ value: '', label: '— Select —' }, 'Jodhpur Main', 'Jaipur Hub', 'Pune Central']} />
          </Row>
          <Row label="Date format">
            <Sel value={ws.dateFormat} onChange={v => setWs(p => ({ ...p, dateFormat: v }))} width={160}
              options={['DD MMM YYYY', 'DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']} />
          </Row>
          <Row label="Theme" border={false}>
            <Sel value={ws.theme} onChange={v => setWs(p => ({ ...p, theme: v }))} width={120}
              options={['Light', 'Dark', 'System']} />
          </Row>
        </div>
        <div style={{ padding: '10px 20px 16px', borderTop: '1px solid #f3f4f6' }}>
          <FBtn icon={IC.save} label={saving === 'ws' ? 'Saving…' : 'Save settings'} onClick={handleSaveWs} disabled={saving === 'ws'} />
        </div>
      </Card>

      {/* Google Sheets integration */}
      <Card>
        <CardHead icon={IC.gsheet} iconBg="#dcfce7" iconColor="#16a34a"
          title="Google Sheets integration" sub="Configure Google Sheets as a data source for your workspace." />
        <div style={{ padding: '12px 20px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Row label="Status" border={false}>
            <Pill label="Demo mode" color="#d97706" bg="#fffbeb" border="#fde68a" />
          </Row>
          <Row label="Backend" border={false}>
            <span style={{ fontSize: 13, color: '#374151' }}>Google Apps Script</span>
          </Row>
          <Row label="Endpoint" border={false}>
            <Pill label="Not connected" color="#6b7280" bg="#f3f4f6" border="#e5e7eb" />
          </Row>
          <Row label="Last sync" border={false}>
            <span style={{ fontSize: 13, color: '#9ca3af' }}>Not synced</span>
          </Row>
          <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
            <OBtn icon={IC.link} label="Configure connection" />
            <OBtn icon={IC.sync} label="Test connection" disabled />
          </div>
        </div>
      </Card>

      {/* Attendance preferences */}
      <Card>
        <CardHead icon={IC.attendance} iconBg="#eff6ff" iconColor="#2563eb"
          title="Attendance preferences" sub="Set how attendance data is handled in your workspace." />
        <div style={{ padding: '4px 20px 16px' }}>
          <Row label="Remember selected centers" hint="Keep the last selected centers for future visits.">
            <Toggle on={att.rememberCenters} onChange={v => setAtt(p => ({ ...p, rememberCenters: v }))} />
          </Row>
          <Row label="Require both marks for Present" hint="Mark Present only when both IN and OUT marks are available.">
            <Toggle on={att.requireBothMarks} onChange={v => setAtt(p => ({ ...p, requireBothMarks: v }))} />
          </Row>
          <Row label="Allow Ad-hoc JL records" hint="Allow adding JL (journey leave) records for team members." border={false}>
            <Toggle on={att.allowAdhoc} onChange={v => setAtt(p => ({ ...p, allowAdhoc: v }))} />
          </Row>
        </div>
        <div style={{ padding: '10px 20px 16px', borderTop: '1px solid #f3f4f6' }}>
          <FBtn icon={IC.save} label={saving === 'att' ? 'Saving…' : 'Save preferences'} onClick={handleSaveAtt} disabled={saving === 'att'} />
        </div>
      </Card>

      {/* Account & notifications */}
      <Card>
        <CardHead icon={IC.user} iconBg="#f5f3ff" iconColor="#7c3aed"
          title="Account & notifications" sub="Manage your account and in-app notifications." />
        <div style={{ padding: '4px 20px 16px' }}>
          <Row label="Admin Profile" hint="Manage personal details." border>
            <button onClick={() => navigate('/settings')}
              style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #e5e7eb', background: '#f9fafb', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}>
              <Ico d={IC.chevR} size={14} sw={2.5} />
            </button>
          </Row>
          <Row label="Update Password" hint="Change account password." border>
            <button onClick={() => {}}
              style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #e5e7eb', background: '#f9fafb', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}>
              <Ico d={IC.chevR} size={14} sw={2.5} />
            </button>
          </Row>
          <Row label="Show in-app support notifications" hint="Receive product updates and support messages in the app." border={false}>
            <Toggle on={true} onChange={() => {}} />
          </Row>
        </div>
      </Card>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   TAB 2 — DATA INTEGRATION
═══════════════════════════════════════════════════════════════════════════ */
const SHEET_MODULES = [
  { module: 'JL Master',        sheet: 'JLMaster'          },
  { module: 'JL Attendance',    sheet: 'JLAttendance'      },
  { module: 'FE Master',        sheet: 'FEMaster'          },
  { module: 'FE Attendance',    sheet: 'FEAttendance'      },
  { module: 'Centers',          sheet: 'CenterDirectory'   },
  { module: 'Shift Timings',    sheet: 'ShiftTimings'      },
  { module: 'Contacts',         sheet: 'Contacts'          },
  { module: 'Vendor Bills',     sheet: 'VendorBills'       },
  { module: 'Other Expenses',   sheet: 'OtherExpenses'     },
  { module: 'Operations Tasks', sheet: 'OperationsTasks'   },
  { module: 'Support Requests', sheet: 'SupportRequests'   },
  { module: 'FE Support',       sheet: 'FESupportRequests' },
  { module: 'JL Support',       sheet: 'JLSupportRequests' },
  { module: 'Public Links',     sheet: 'PublicLinks'       },
  { module: 'Field Reports',    sheet: 'FieldReports'      },
  { module: 'Inventory',        sheet: 'Inventory'         },
];

// Read the current URL — localStorage first, then .env fallback
const ENV_URL = import.meta.env.VITE_GSHEET_API_KEY || '';

function TabDataIntegration({ saved }) {
  // Initialize from localStorage (user's last saved URL) → .env fallback
  const [scriptUrl,    setScriptUrl]    = useState(() => getApiUrl());
  const [connected,    setConnected]    = useState(false);
  const [testing,      setTesting]      = useState(false);
  const [connecting,   setConnecting]   = useState(false);
  const [testResult,   setTestResult]   = useState(null);
  const [testMsg,      setTestMsg]      = useState('');
  const [sheetCounts,  setSheetCounts]  = useState({});
  const [lastSync,     setLastSync]     = useState('—');
  const [autoSync,     setAutoSync]     = useState(false);
  const [manualSync,   setManualSync]   = useState(true);
  const [syncInterval, setSyncInterval] = useState('15 minutes');

  // On mount — silently test whatever URL is currently stored
  useEffect(() => {
    const url = getApiUrl();
    if (url && url.includes('script.google.com')) {
      silentTest(url);
    }
  }, []); // eslint-disable-line

  async function silentTest(url) {
    try {
      const res  = await fetch(`${url}?action=getUsers`);
      const text = await res.text();
      const data = JSON.parse(text);
      if (Array.isArray(data) || (data && !data.error)) {
        setConnected(true);
        setTestResult('ok');
        setLastSync(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
        await loadCounts(url);
      }
    } catch (e) { /* silent — user will see "Not connected" */ }
  }

  async function loadCounts(url) {
    const actions = [
      { key: 'JLMaster',          action: 'getJLMaster'          },
      { key: 'JLAttendance',      action: 'getJLAttendance'      },
      { key: 'FEMaster',          action: 'getFEMaster'          },
      { key: 'FEAttendance',      action: 'getFEAttendance'      },
      { key: 'CenterDirectory',   action: 'getCenterDirectory'   },
      { key: 'VendorBills',       action: 'getVendorBills'       },
      { key: 'OtherExpenses',     action: 'getOtherExpenses'     },
      { key: 'OperationsTasks',   action: 'getOperationsTasks'   },
      { key: 'SupportRequests',   action: 'getSupportRequests'   },
      { key: 'FieldReports',      action: 'getFieldReports'      },
      { key: 'Inventory',         action: 'getInventory'         },
    ];
    const counts = {};
    await Promise.allSettled(actions.map(async ({ key, action }) => {
      try {
        const res  = await fetch(`${url}?action=${action}`);
        const data = JSON.parse(await res.text());
        counts[key] = Array.isArray(data) ? data.length : '—';
      } catch { counts[key] = '—'; }
    }));
    setSheetCounts(counts);
  }

  async function handleTest() {
    if (!scriptUrl.trim()) return;
    setTesting(true); setTestResult(null); setTestMsg('');
    try {
      const url  = scriptUrl.trim();
      const res  = await fetch(`${url}?action=getUsers`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const data = JSON.parse(text);
      if (data && data.error) throw new Error(data.error);
      setTestResult('ok');
      setTestMsg('Connection successful! Google Sheet is reachable.');
      setConnected(true);
      setLastSync(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
      await loadCounts(url);
    } catch (e) {
      setTestResult('fail');
      setTestMsg('Connection failed: ' + e.message);
      setConnected(false);
    } finally {
      setTesting(false);
    }
  }

  async function handleConnect() {
    if (!scriptUrl.trim()) return;
    setConnecting(true); setTestResult(null); setTestMsg('');
    try {
      const url  = scriptUrl.trim();
      // 1. Validate URL
      if (!url.includes('script.google.com')) {
        throw new Error('URL must be a Google Apps Script web app URL.');
      }
      // 2. Test the connection
      const res  = await fetch(`${url}?action=getUsers`);
      if (!res.ok) throw new Error(`HTTP ${res.status} — check deployment settings.`);
      const text = await res.text();
      const data = JSON.parse(text);
      if (data && data.error) throw new Error(data.error);
      // 3. Save URL to localStorage — all API calls across the app will now use this
      setApiUrl(url);
      // 4. Save to workspace settings in GSheet itself
      await fetch(`${url}?action=saveWorkspaceSettings&data=${encodeURIComponent(JSON.stringify({ scriptUrl: url }))}`);
      // 4. Update in-memory env reference so all API calls use this URL
      setConnected(true);
      setTestResult('ok');
      setTestMsg('Connected! All pages will now fetch live data from your Google Sheet.');
      setLastSync(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
      await loadCounts(url);
      saved('Google Sheet connected successfully!');
    } catch (e) {
      setTestResult('fail');
      setTestMsg(e.message);
      setConnected(false);
      saved('Connection failed: ' + e.message, 'error');
    } finally {
      setConnecting(false);
    }
  }

  const isValidUrl = scriptUrl.trim().includes('script.google.com');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* ── Connection card ── */}
      <Card>
        {/* Header */}
        <div style={{ padding: '18px 20px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 48, height: 48, borderRadius: 10, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Ico d={IC.gsheet} size={22} sw={1.8} color="#16a34a" />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#111827' }}>Google Sheets database</p>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#6b7280' }}>
                {connected ? 'Live data is flowing from your Google Sheet.' : 'Enter your Apps Script URL to connect.'}
              </p>
            </div>
          </div>
          {/* Status pill */}
          <Pill
            label={connected ? '● Connected' : '● Not connected'}
            color={connected ? '#16a34a' : '#dc2626'}
            bg={connected ? '#f0fdf4' : '#fef2f2'}
            border={connected ? '#bbf7d0' : '#fecaca'}
          />
        </div>

        {/* URL input */}
        <div style={{ padding: '0 20px 18px' }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', display: 'block', marginBottom: 6 }}>
            Apps Script Web App URL <span style={{ color: '#dc2626' }}>*</span>
          </label>
          <Input
            value={scriptUrl}
            onChange={v => { setScriptUrl(v); setTestResult(null); setTestMsg(''); setConnected(false); }}
            placeholder="https://script.google.com/macros/s/AKfycb.../exec"
            width="100%"
          />
          {/* Show where the current URL comes from */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
            <p style={{ margin: 0, fontSize: 11.5, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Ico d={IC.info} size={12} sw={1.8} color="#9ca3af" />
              Deploy as: <strong>Web app</strong> → Execute as: <strong>Me</strong> → Access: <strong>Anyone</strong>
            </p>
            {(() => {
              const lsUrl  = (() => { try { return localStorage.getItem('gsheet_api_url'); } catch { return null; } })();
              const envUrl = import.meta.env.VITE_GSHEET_API_KEY || '';
              if (lsUrl && lsUrl === scriptUrl) {
                return <span style={{ fontSize: 11, color: '#16a34a', fontWeight: 600, background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '2px 8px', borderRadius: 20 }}>✓ Saved in browser</span>;
              } else if (envUrl && envUrl === scriptUrl) {
                return <span style={{ fontSize: 11, color: '#d97706', fontWeight: 600, background: '#fffbeb', border: '1px solid #fde68a', padding: '2px 8px', borderRadius: 20 }}>From .env (not saved)</span>;
              }
              return null;
            })()}
          </div>
        </div>

        {/* Test / connection result banner */}
        {testResult && (
          <div style={{
            margin: '0 20px 14px', padding: '10px 14px', borderRadius: 8,
            background: testResult === 'ok' ? '#f0fdf4' : '#fef2f2',
            border: `1px solid ${testResult === 'ok' ? '#bbf7d0' : '#fecaca'}`,
            color: testResult === 'ok' ? '#16a34a' : '#dc2626',
            fontSize: 13, fontWeight: 500,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <Ico d={testResult === 'ok' ? IC.check : IC.info} size={14} sw={2} color="currentColor" />
            {testMsg}
          </div>
        )}

        {/* Buttons */}
        <div style={{ padding: '10px 20px 18px', borderTop: '1px solid #f3f4f6', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <OBtn
            icon={testing ? IC.sync : IC.sync}
            label={testing ? 'Testing…' : 'Test connection'}
            onClick={handleTest}
            disabled={!isValidUrl || testing || connecting}
          />
          <FBtn
            icon={IC.link}
            label={connecting ? 'Connecting…' : connected ? '✓ Connected' : 'Connect'}
            onClick={handleConnect}
            disabled={!isValidUrl || connecting || testing}
            color={connected ? '#16a34a' : '#d0112b'}
          />
        </div>
      </Card>

      {/* ── Stats row ── */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {[
          { icon: IC.gsheet,   iconBg: '#eff6ff', iconColor: '#2563eb', label: 'Mapped sheets', value: SHEET_MODULES.length },
          { icon: IC.sync,     iconBg: '#f5f3ff', iconColor: '#7c3aed', label: 'Status',         value: connected ? 'Live' : 'Offline' },
          { icon: IC.calendar, iconBg: '#fff7ed', iconColor: '#d97706', label: 'Last sync',       value: lastSync },
        ].map(s => (
          <div key={s.label} style={{ flex: '1 1 180px', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: s.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Ico d={s.icon} size={18} sw={1.8} color={s.iconColor} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 11.5, color: '#9ca3af', fontWeight: 500 }}>{s.label}</p>
              <p style={{ margin: '2px 0 0', fontSize: 20, fontWeight: 800, color: s.label === 'Status' ? (connected ? '#16a34a' : '#dc2626') : '#111827' }}>{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Sheet mapping + sync prefs ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 20, alignItems: 'start' }}>
        <Card>
          <div style={{ padding: '16px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#111827' }}>Sheet mapping</p>
            <OBtn icon={IC.sync} label="Refresh counts" onClick={() => connected && loadCounts(scriptUrl)} disabled={!connected} />
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 500 }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                  {['Module', 'Sheet name', 'Records', 'Status'].map(h => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11.5, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SHEET_MODULES.map((m, i) => {
                  const count  = sheetCounts[m.sheet];
                  const isLive = connected && count !== undefined;
                  return (
                    <tr key={m.sheet} style={{ borderBottom: i < SHEET_MODULES.length - 1 ? '1px solid #f3f4f6' : 'none' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '10px 14px', fontSize: 13, fontWeight: 500, color: '#111827' }}>{m.module}</td>
                      <td style={{ padding: '10px 14px', fontSize: 12, color: '#6b7280', fontFamily: 'monospace' }}>{m.sheet}</td>
                      <td style={{ padding: '10px 14px', fontSize: 13, color: '#374151', fontWeight: isLive ? 700 : 400 }}>
                        {isLive ? count : '—'}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <Pill
                          label={isLive ? '● Live' : '● Offline'}
                          color={isLive ? '#16a34a' : '#9ca3af'}
                          bg={isLive ? '#f0fdf4' : '#f3f4f6'}
                          border={isLive ? '#bbf7d0' : '#e5e7eb'}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div style={{ padding: '10px 16px', borderTop: '1px solid #f3f4f6' }}>
            <span style={{ fontSize: 11.5, color: connected ? '#16a34a' : '#9ca3af', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Ico d={IC.info} size={13} sw={1.8} color={connected ? '#16a34a' : '#9ca3af'} />
              {connected ? 'Live data from Google Sheets' : 'Connect a spreadsheet to enable live data'}
            </span>
          </div>
        </Card>

        {/* Sync preferences */}
        <Card>
          <div style={{ padding: '16px 20px 12px', borderBottom: '1px solid #f3f4f6' }}>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#111827' }}>Sync preferences</p>
          </div>
          <div style={{ padding: '4px 20px 16px' }}>
            <Row label="Auto sync" hint="Sync data at a fixed interval.">
              <Toggle on={autoSync} onChange={setAutoSync} />
            </Row>
            <Row label="Manual sync" hint="Allow manual sync via Sync now button.">
              <Toggle on={manualSync} onChange={setManualSync} />
            </Row>
            <Row label="Sync interval" border={false}>
              <Sel value={syncInterval} onChange={setSyncInterval} width={150}
                options={['5 minutes', '15 minutes', '30 minutes', '1 hour', '6 hours']} />
            </Row>
          </div>
          <div style={{ padding: '10px 20px 16px', borderTop: '1px solid #f3f4f6' }}>
            <FBtn icon={IC.save} label="Save preferences" onClick={() => saved && saved('Sync preferences saved.')} />
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   TAB 3 — ATTENDANCE RULES
═══════════════════════════════════════════════════════════════════════════ */
function TabAttendanceRules() {
  const [jl, setJl] = useState({ requireBoth: true, preventDup: true, validateId: true });
  const [fe, setFe] = useState({ separate: true, validateId: true, filterFM: true, preventDup: true });
  const [center, setCenter] = useState({ multiCenter: true, rememberCenter: true, centerShift: true });
  const [adhoc, setAdhoc] = useState({ allow: true, autoId: true, prefix: 'ADHOC-JL' });
  const [attDate, setAttDate] = useState('Current date (IST)');
  const [verPolicy, setVerPolicy] = useState('Configurable');

  const STATUS_MATRIX = [
    { manual: 'Present', bio: 'Present', result: 'Present', color: '#16a34a', bg: '#f0fdf4' },
    { manual: 'Present', bio: 'Not marked', result: 'Mismatch', color: '#d97706', bg: '#fffbeb' },
    { manual: 'Not marked', bio: 'Present', result: 'Mismatch', color: '#d97706', bg: '#fffbeb' },
    { manual: 'Not marked', bio: 'Not marked', result: 'Pending', color: '#6b7280', bg: '#f3f4f6' },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(440px,1fr))', gap: 20 }}>

      {/* JL attendance rules */}
      <Card>
        <CardHead icon={IC.users} iconBg="#f5f3ff" iconColor="#7c3aed"
          title="JL attendance rules" sub="Jumbo Loaders" />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0 }}>
          {/* Toggles */}
          <div style={{ padding: '4px 20px 16px', borderRight: '1px solid #f3f4f6' }}>
            <Row label="Require manual and biometric records">
              <Toggle on={jl.requireBoth} onChange={v => setJl(p => ({ ...p, requireBoth: v }))} />
            </Row>
            <Row label="Prevent duplicate attendance">
              <Toggle on={jl.preventDup} onChange={v => setJl(p => ({ ...p, preventDup: v }))} />
            </Row>
            <Row label="Validate employee ID from master sheet" border={false}>
              <Toggle on={jl.validateId} onChange={v => setJl(p => ({ ...p, validateId: v }))} />
            </Row>
          </div>
          {/* Status matrix */}
          <div style={{ padding: '12px 16px 16px' }}>
            <p style={{ margin: '0 0 10px', fontSize: 12, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status matrix</p>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr>
                  {['Manual', 'Biometric', 'Final status'].map(h => (
                    <th key={h} style={{ padding: '5px 6px', textAlign: 'left', color: '#6b7280', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {STATUS_MATRIX.map((r, i) => (
                  <tr key={i}>
                    <td style={{ padding: '5px 6px', color: '#374151' }}>{r.manual}</td>
                    <td style={{ padding: '5px 6px', color: '#374151' }}>{r.bio}</td>
                    <td style={{ padding: '5px 6px' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 20, background: r.bg, color: r.color, fontWeight: 600, fontSize: 11.5 }}>● {r.result}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {/* Counts */}
        <div style={{ display: 'flex', borderTop: '1px solid #f3f4f6' }}>
          {[
            { icon: IC.attendance, iconBg: '#eff6ff', iconColor: '#2563eb', label: 'Manual records', value: 0 },
            { icon: IC.finger,     iconBg: '#f5f3ff', iconColor: '#7c3aed', label: 'Biometric records', value: 0 },
          ].map((s, i) => (
            <div key={s.label} style={{ flex: 1, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12, borderRight: i === 0 ? '1px solid #f3f4f6' : 'none' }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: s.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Ico d={s.icon} size={16} sw={1.8} color={s.iconColor} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 11, color: '#9ca3af' }}>{s.label}</p>
                <p style={{ margin: '1px 0 0', fontSize: 22, fontWeight: 800, color: '#111827' }}>{s.value}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* FE attendance rules */}
      <Card>
        <CardHead icon={IC.user} iconBg="#eff6ff" iconColor="#2563eb"
          title="FE attendance rules" sub="" />
        <div style={{ padding: '4px 20px 16px' }}>
          <Row label="Maintain separate FE attendance records">
            <Toggle on={fe.separate} onChange={v => setFe(p => ({ ...p, separate: v }))} />
          </Row>
          <Row label="Validate employee ID">
            <Toggle on={fe.validateId} onChange={v => setFe(p => ({ ...p, validateId: v }))} />
          </Row>
          <Row label="Filter by FM / LM department">
            <Toggle on={fe.filterFM} onChange={v => setFe(p => ({ ...p, filterFM: v }))} />
          </Row>
          <Row label="Prevent duplicate attendance">
            <Toggle on={fe.preventDup} onChange={v => setFe(p => ({ ...p, preventDup: v }))} />
          </Row>
          <Row label="Verification policy" border={false}>
            <Sel value={verPolicy} onChange={setVerPolicy} width={160}
              options={['Configurable', 'Strict', 'Lenient']} />
          </Row>
        </div>
      </Card>

      {/* Center & shift preferences */}
      <Card>
        <CardHead icon={IC.building} iconBg="#fff7ed" iconColor="#d97706"
          title="Center & shift preferences" sub="" />
        <div style={{ padding: '4px 20px 16px' }}>
          <Row label="Allow multiple centers">
            <Toggle on={center.multiCenter} onChange={v => setCenter(p => ({ ...p, multiCenter: v }))} />
          </Row>
          <Row label="Remember selected centers">
            <Toggle on={center.rememberCenter} onChange={v => setCenter(p => ({ ...p, rememberCenter: v }))} />
          </Row>
          <Row label="Use center-wise shift timings">
            <Toggle on={center.centerShift} onChange={v => setCenter(p => ({ ...p, centerShift: v }))} />
          </Row>
          <Row label="Attendance date" border={false}>
            <Sel value={attDate} onChange={setAttDate} width={180}
              options={['Current date (IST)', 'Custom date', 'Server date']} />
          </Row>
        </div>
      </Card>

      {/* Extra / Ad-hoc JL */}
      <Card>
        <CardHead icon={IC.users} iconBg="#f0fdf4" iconColor="#16a34a"
          title="Extra / Ad-hoc JL manpower" sub="" />
        <div style={{ padding: '4px 20px 16px' }}>
          <Row label="Allow temporary manpower">
            <Toggle on={adhoc.allow} onChange={v => setAdhoc(p => ({ ...p, allow: v }))} />
          </Row>
          <Row label="Auto-generate ad-hoc ID">
            <Toggle on={adhoc.autoId} onChange={v => setAdhoc(p => ({ ...p, autoId: v }))} />
          </Row>
          <Row label="ID prefix">
            <Input value={adhoc.prefix} onChange={v => setAdhoc(p => ({ ...p, prefix: v }))} width={160} />
          </Row>
          <Row label="Sample ID" border={false}>
            <Input value={adhoc.prefix ? `${adhoc.prefix}-20261223-001` : ''} readOnly width={200} />
          </Row>
        </div>
        <div style={{ padding: '10px 16px', borderTop: '1px solid #f3f4f6' }}>
          <span style={{ fontSize: 11.5, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Ico d={IC.info} size={13} sw={1.8} color="#9ca3af" />
            Keep temporary records separate until employee ID is assigned.
          </span>
        </div>
      </Card>

      {/* Footer note */}
      <div style={{ gridColumn: '1/-1', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 10, background: '#eff6ff', border: '1px solid #bfdbfe' }}>
        <Ico d={IC.info} size={14} sw={1.8} color="#2563eb" />
        <span style={{ fontSize: 12.5, color: '#1d4ed8' }}>
          Attendance is counted once per employee per date, center and shift. Manual and biometric counts are recorded separately.
        </span>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   TAB 4 — NOTIFICATIONS
═══════════════════════════════════════════════════════════════════════════ */
const NOTIF_GROUPS = [
  {
    label: 'Attendance', icon: IC.attendance, iconBg: '#eff6ff', iconColor: '#2563eb',
    items: ['Missing manual or biometric record', 'Pending FE / JL attendance', 'Ad-hoc JL added'],
  },
  {
    label: 'Support', icon: IC.support, iconBg: '#fff7ed', iconColor: '#d97706',
    items: ['New FE / JL support request', 'Request resolved'],
  },
  {
    label: 'Task Tracker', icon: IC.tasks, iconBg: '#f5f3ff', iconColor: '#7c3aed',
    items: ['Task due or overdue', 'Recurring task reminder'],
  },
  {
    label: 'Billing', icon: IC.billing, iconBg: '#f0fdf4', iconColor: '#16a34a',
    items: ['Vendor bill due', 'Defcom bill / expense update'],
  },
  {
    label: 'Integration', icon: IC.sync, iconBg: '#ede9fe', iconColor: '#6d28d9',
    items: ['Google Sheets sync failure'],
  },
];

function TabNotifications() {
  const initState = () => {
    const s = {};
    NOTIF_GROUPS.forEach(g => g.items.forEach(item => {
      s[`${g.label}__${item}__inapp`] = true;
      s[`${g.label}__${item}__email`] = false;
    }));
    return s;
  };
  const [prefs, setPrefs] = useState(initState);
  function toggle(key) { setPrefs(p => ({ ...p, [key]: !p[key] })); }

  const [delivery, setDelivery]    = useState({ inapp: true, email: false });
  const [schedule, setSchedule]    = useState({ freq: 'Daily summary at 09:00 AM', tz: 'Asia/Kolkata', dailySummary: true, notifyBefore: '1 hour' });
  const [quietHours, setQuietHours] = useState({ on: false, start: '10:00 PM', end: '07:00 AM' });

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20, alignItems: 'start' }}>

      {/* Left: Notification preferences */}
      <Card>
        <CardHead icon={IC.bell} iconBg="#eff6ff" iconColor="#2563eb"
          title="Notification preferences" sub="" />
        <div style={{ padding: '0 20px' }}>
          {/* Header row */}
          <div style={{ display: 'flex', alignItems: 'center', padding: '10px 0', borderBottom: '2px solid #e5e7eb' }}>
            <span style={{ flex: 1, fontSize: 12, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Alert type</span>
            <span style={{ width: 80, textAlign: 'center', fontSize: 12, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>In-app</span>
            <span style={{ width: 80, textAlign: 'center', fontSize: 12, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Email</span>
          </div>

          {NOTIF_GROUPS.map(g => (
            <div key={g.label}>
              {/* Group header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0 6px' }}>
                <div style={{ width: 28, height: 28, borderRadius: 7, background: g.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Ico d={g.icon} size={14} sw={1.8} color={g.iconColor} />
                </div>
                <span style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>{g.label}</span>
              </div>
              {/* Items */}
              {g.items.map(item => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', padding: '8px 0 8px 38px', borderBottom: '1px solid #f3f4f6' }}>
                  <span style={{ flex: 1, fontSize: 13, color: '#374151' }}>{item}</span>
                  <div style={{ width: 80, display: 'flex', justifyContent: 'center' }}>
                    <Toggle on={prefs[`${g.label}__${item}__inapp`]} onChange={() => toggle(`${g.label}__${item}__inapp`)} />
                  </div>
                  <div style={{ width: 80, display: 'flex', justifyContent: 'center' }}>
                    <Toggle on={prefs[`${g.label}__${item}__email`]} onChange={() => toggle(`${g.label}__${item}__email`)} />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div style={{ padding: '10px 16px', borderTop: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Ico d={IC.info} size={13} sw={1.8} color="#9ca3af" />
          <span style={{ fontSize: 11.5, color: '#9ca3af' }}>Email delivery requires a configured service. Demo preferences shown.</span>
        </div>
      </Card>

      {/* Right column */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Delivery channels */}
        <Card>
          <CardHead icon={IC.mail} iconBg="#f0fdf4" iconColor="#16a34a"
            title="Delivery channels" sub="" />
          <div style={{ padding: '4px 20px 16px' }}>
            <Row label="In-app notifications">
              <Pill label="✓ Enabled" color="#16a34a" bg="#f0fdf4" border="#bbf7d0" />
            </Row>
            <Row label="Email notifications" border={false}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 12.5, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#9ca3af', display: 'inline-block' }} />
                  Not configured
                </span>
                <OBtn label="Configure email" onClick={() => {}} />
              </div>
            </Row>
          </div>
        </Card>

        {/* Reminder schedule */}
        <Card>
          <CardHead icon={IC.calendar} iconBg="#eff6ff" iconColor="#2563eb"
            title="Reminder schedule" sub="" />
          <div style={{ padding: '4px 20px 16px' }}>
            <Row label="Summary frequency">
              <Sel value={schedule.freq} onChange={v => setSchedule(p => ({ ...p, freq: v }))} width={210}
                options={['Daily summary at 09:00 AM', 'Daily summary at 06:00 PM', 'Weekly on Monday', 'Disabled']} />
            </Row>
            <Row label="Time zone">
              <Sel value={schedule.tz} onChange={v => setSchedule(p => ({ ...p, tz: v }))} width={160}
                options={['Asia/Kolkata', 'Asia/Mumbai', 'UTC']} />
            </Row>
            <Row label="Send daily summary">
              <Toggle on={schedule.dailySummary} onChange={v => setSchedule(p => ({ ...p, dailySummary: v }))} />
            </Row>
            <Row label="Notify before task due" border={false}>
              <Sel value={schedule.notifyBefore} onChange={v => setSchedule(p => ({ ...p, notifyBefore: v }))} width={120}
                options={['30 minutes', '1 hour', '2 hours', '1 day']} />
            </Row>
          </div>
        </Card>

        {/* Quiet hours */}
        <Card>
          <div style={{ padding: '14px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f3f4f6' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 9, background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Ico d={IC.moon} size={16} sw={1.8} color="#7c3aed" />
              </div>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Quiet hours</span>
            </div>
            <Toggle on={quietHours.on} onChange={v => setQuietHours(p => ({ ...p, on: v }))} />
          </div>
          <div style={{ padding: '4px 20px 16px' }}>
            <Row label="Start time">
              <Sel value={quietHours.start} onChange={v => setQuietHours(p => ({ ...p, start: v }))} width={130}
                options={['08:00 PM', '09:00 PM', '10:00 PM', '11:00 PM']} />
            </Row>
            <Row label="End time" border={false}>
              <Sel value={quietHours.end} onChange={v => setQuietHours(p => ({ ...p, end: v }))} width={130}
                options={['05:00 AM', '06:00 AM', '07:00 AM', '08:00 AM']} />
            </Row>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   TAB 5 — SECURITY & AUDIT
═══════════════════════════════════════════════════════════════════════════ */
const AUDIT_COLS = ['Date & time', 'User', 'Module', 'Action', 'Details', 'Result'];
const ACTION_STYLES = {
  Update: { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' },
  Create: { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  Sync:   { bg: '#f5f3ff', color: '#7c3aed', border: '#ddd6fe' },
  Login:  { bg: '#fff7ed', color: '#d97706', border: '#fde68a' },
  Delete: { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
};
const MODULE_ICONS = {
  'JL Attendance': IC.attendance,
  'Centers':       IC.building,
  'Task Tracker':  IC.tasks,
  'System':        IC.settings,
  'Authentication': IC.lock,
  'FE Attendance': IC.attendance,
  'Billing':       IC.billing,
};

function TabSecurityAudit() {
  const [security, setSecurity] = useState({ strongPwd: true, loginLockout: true });
  const [session, setSession]   = useState({ timeout: '30 minutes', rbac: true, publicForms: 'Submit only', restrictDb: true });
  const [auditLogs] = useState([]);
  const [search, setSearch]      = useState('');
  const [moduleF, setModuleF]    = useState('All modules');
  const [actionF, setActionF]    = useState('All actions');
  const [page, setPage]          = useState(1);
  const PAGE_SIZE = 5;

  const filtered = auditLogs.filter(l => {
    if (moduleF !== 'All modules' && l.module !== moduleF) return false;
    if (actionF !== 'All actions' && l.action !== actionF) return false;
    if (search.trim() && !l.details?.toLowerCase().includes(search.toLowerCase()) && !l.user?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Top two-col */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(420px,1fr))', gap: 20 }}>

        {/* Account security */}
        <Card>
          <CardHead icon={IC.shield} iconBg="#f5f3ff" iconColor="#7c3aed"
            title="Account security" sub="" />
          <div style={{ padding: '4px 20px 16px' }}>
            <Row label="Change password">
              <OBtn icon={IC.key} label="Change password" onClick={() => {}} />
            </Row>
            <Row label="Two-step verification">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 12.5, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#9ca3af', display: 'inline-block' }} />
                  Not configured
                </span>
                <OBtn label="Set up" onClick={() => {}} />
              </div>
            </Row>
            <Row label="Require strong passwords">
              <Toggle on={security.strongPwd} onChange={v => setSecurity(p => ({ ...p, strongPwd: v }))} />
            </Row>
            <Row label="Failed login lockout" border={false}>
              <Toggle on={security.loginLockout} onChange={v => setSecurity(p => ({ ...p, loginLockout: v }))} />
            </Row>
          </div>
        </Card>

        {/* Session & access policy */}
        <Card>
          <CardHead icon={IC.lock} iconBg="#fff7ed" iconColor="#d97706"
            title="Session & access policy" sub="" />
          <div style={{ padding: '4px 20px 16px' }}>
            <Row label="Session timeout">
              <Sel value={session.timeout} onChange={v => setSession(p => ({ ...p, timeout: v }))} width={160}
                options={['15 minutes', '30 minutes', '1 hour', '4 hours', 'Never']} />
            </Row>
            <Row label="Role-based access">
              <Pill label="✓ Enabled" color="#16a34a" bg="#f0fdf4" border="#bbf7d0" />
            </Row>
            <Row label="Public support forms">
              <Sel value={session.publicForms} onChange={v => setSession(p => ({ ...p, publicForms: v }))} width={150}
                options={['Submit only', 'View & submit', 'Disabled']} />
            </Row>
            <Row label="Restrict database access">
              <Toggle on={session.restrictDb} onChange={v => setSession(p => ({ ...p, restrictDb: v }))} />
            </Row>
            <Row label="Manage active sessions" border={false}>
              <button style={{ fontSize: 13, fontWeight: 600, color: '#2563eb', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, padding: 0 }}>
                Manage active sessions <Ico d={IC.chevR} size={12} sw={2.5} color="#2563eb" />
              </button>
            </Row>
          </div>
        </Card>
      </div>

      {/* Audit log */}
      <Card>
        <div style={{ padding: '16px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 9, background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Ico d={IC.shield} size={18} sw={1.8} color="#7c3aed" />
            </div>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#111827' }}>Audit log</span>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <OBtn icon={IC.export} label="Export CSV" onClick={() => {}} />
          </div>
        </div>

        {/* Toolbar */}
        <div style={{ padding: '10px 20px 12px', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid #f3f4f6' }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 280 }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', pointerEvents: 'none' }}>
              <Ico d={IC.search} size={15} sw={2} />
            </span>
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search activity"
              style={{ width: '100%', boxSizing: 'border-box', padding: '7px 12px 7px 32px', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 13, color: '#374151', outline: 'none', fontFamily: 'inherit' }}
              onFocus={e => e.target.style.borderColor = '#d0112b'}
              onBlur={e => e.target.style.borderColor = '#e5e7eb'}
            />
          </div>
          <Sel value={moduleF} onChange={v => { setModuleF(v); setPage(1); }} width={160}
            options={['All modules', 'JL Attendance', 'FE Attendance', 'Centers', 'Task Tracker', 'System', 'Authentication', 'Billing']} />
          <Sel value={actionF} onChange={v => { setActionF(v); setPage(1); }} width={140}
            options={['All actions', 'Create', 'Update', 'Delete', 'Sync', 'Login']} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff', color: '#374151', fontSize: 13 }}>
            <Ico d={IC.calendar} size={14} sw={1.8} color="#9ca3af" />
            <span style={{ color: '#9ca3af' }}>Date</span>
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700 }}>
            <thead>
              <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                {AUDIT_COLS.map(c => (
                  <th key={c} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11.5, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '48px 24px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Ico d={IC.shield} size={22} sw={1.6} color="#c4b5fd" />
                      </div>
                      <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#374151' }}>No audit events</p>
                      <p style={{ margin: 0, fontSize: 12.5, color: '#9ca3af' }}>Activity will appear here as users interact with the system.</p>
                    </div>
                  </td>
                </tr>
              ) : paged.map((log, i) => {
                const ast = ACTION_STYLES[log.action] || { bg: '#f3f4f6', color: '#6b7280', border: '#e5e7eb' };
                const modIcon = MODULE_ICONS[log.module] || IC.settings;
                return (
                  <tr key={i} style={{ borderBottom: i < paged.length - 1 ? '1px solid #f3f4f6' : 'none' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '11px 14px', fontSize: 12.5, color: '#374151', whiteSpace: 'nowrap' }}>{log.datetime}</td>
                    <td style={{ padding: '11px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 26, height: 26, borderRadius: '50%', background: '#d0112b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800, color: '#fff', flexShrink: 0 }}>
                          {log.user?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>{log.user}</span>
                      </div>
                    </td>
                    <td style={{ padding: '11px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Ico d={modIcon} size={14} sw={1.8} color="#6b7280" />
                        <span style={{ fontSize: 13, color: '#374151' }}>{log.module}</span>
                      </div>
                    </td>
                    <td style={{ padding: '11px 14px' }}>
                      <span style={{ padding: '2px 10px', borderRadius: 20, background: ast.bg, color: ast.color, border: `1px solid ${ast.border}`, fontSize: 12, fontWeight: 600 }}>{log.action}</span>
                    </td>
                    <td style={{ padding: '11px 14px', fontSize: 13, color: '#374151', maxWidth: 240 }}>{log.details}</td>
                    <td style={{ padding: '11px 14px' }}>
                      {log.result === 'Success'
                        ? <span style={{ color: '#16a34a', fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}><Ico d={IC.check} size={13} sw={2.5} color="#16a34a" /> Success</span>
                        : <span style={{ color: '#d97706', fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>⚠ Warning</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{ padding: '12px 20px', borderTop: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: 13, color: '#6b7280' }}>
            {filtered.length === 0 ? 'No events' : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, filtered.length)} of ${filtered.length} demo events`}
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', fontSize: 13, color: page === 1 ? '#d1d5db' : '#374151', cursor: page === 1 ? 'default' : 'pointer', fontFamily: 'inherit' }}>
              ‹ Previous
            </button>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', fontSize: 13, color: page === totalPages ? '#d1d5db' : '#374151', cursor: page === totalPages ? 'default' : 'pointer', fontFamily: 'inherit' }}>
              Next ›
            </button>
          </div>
        </div>

        {/* Footer note */}
        <div style={{ padding: '10px 16px', borderTop: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Ico d={IC.info} size={13} sw={1.8} color="#9ca3af" />
          <span style={{ fontSize: 11.5, color: '#9ca3af' }}>Security enforcement and audit persistence require server-side integration. Demo settings shown.</span>
        </div>
      </Card>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN PAGE
═══════════════════════════════════════════════════════════════════════════ */
const TABS = [
  { key: 'general',     label: 'General' },
  { key: 'data',        label: 'Data Integration' },
  { key: 'attendance',  label: 'Attendance Rules' },
  { key: 'notif',       label: 'Notifications' },
  { key: 'security',    label: 'Security & Audit' },
];

export default function Settings() {
  const [activeTab,  setActiveTab]  = useState('general');
  const [toast,      setToast]      = useState(null); // { msg, type }

  function pushToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  const tabMeta = {
    general:    { title: 'Settings',          subtitle: 'Configure your workspace, data source and attendance preferences.' },
    data:       { title: 'Data Integration',  subtitle: 'Manage your Google Sheets database and synchronization.' },
    attendance: { title: 'Attendance Rules',  subtitle: 'Configure attendance validation, center selection and exception handling.' },
    notif:      { title: 'Notifications',     subtitle: 'Choose which operational alerts you receive and how they are delivered.' },
    security:   { title: 'Security & Audit',  subtitle: 'Manage account protection, session policies and activity history.' },
  };

  const { title, subtitle } = tabMeta[activeTab];

  return (
    <div>
      {/* Page header */}
      <PageHeader title={title} subtitle={subtitle}>
        {activeTab !== 'data' && (
          <OBtn icon={IC.reset} label="Reset defaults" onClick={() => {}} />
        )}
        <FBtn
          icon={activeTab === 'data' ? IC.sync : IC.save}
          label={activeTab === 'data' ? 'Sync now' : 'Save changes'}
          onClick={() => pushToast('Settings saved.')}
        />
      </PageHeader>

      {/* Tabs */}
      <div style={{
        display: 'flex', gap: 0, borderBottom: '1px solid #e5e7eb',
        marginBottom: 24, overflowX: 'auto',
        background: '#fff', borderRadius: '12px 12px 0 0',
        padding: '0 4px',
        border: '1px solid #e5e7eb', borderBottomLeftRadius: 0, borderBottomRightRadius: 0,
      }}>
        {TABS.map(t => {
          const active = activeTab === t.key;
          return (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              style={{
                padding: '14px 20px', border: 'none', background: 'transparent',
                fontSize: 13.5, fontWeight: active ? 700 : 500,
                color: active ? '#d0112b' : '#6b7280',
                borderBottom: active ? '2.5px solid #d0112b' : '2.5px solid transparent',
                cursor: 'pointer', whiteSpace: 'nowrap',
                transition: 'color 0.15s', fontFamily: 'inherit',
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.color = '#374151'; }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.color = '#6b7280'; }}
            >{t.label}</button>
          );
        })}
      </div>

      {/* Toast banner */}
      {toast && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 16px', borderRadius: 10, marginBottom: 20,
          animation: 'fadeIn 0.2s ease',
          background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2',
          border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
          color: toast.type === 'success' ? '#15803d' : '#dc2626',
        }}>
          <Ico d={IC.check} size={15} sw={2.5} color="currentColor" />
          <span style={{ fontSize: 13, fontWeight: 500 }}>{toast.msg}</span>
        </div>
      )}

      {/* Tab content */}
      {activeTab === 'general'    && <TabGeneral    saved={pushToast} />}
      {activeTab === 'data'       && <TabDataIntegration saved={pushToast} />}
      {activeTab === 'attendance' && <TabAttendanceRules />}
      {activeTab === 'notif'      && <TabNotifications />}
      {activeTab === 'security'   && <TabSecurityAudit />}

      <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}
