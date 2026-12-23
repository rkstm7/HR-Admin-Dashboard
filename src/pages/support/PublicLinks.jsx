import { useState, useCallback, useEffect } from 'react';
import {
  FiCopy, FiCheck, FiX, FiExternalLink, FiChevronDown,
  FiInfo, FiLink,
} from 'react-icons/fi';
import {
  fetchPublicLinks,
  savePublicLink,
  togglePublicLink,
  fetchGlobalFormAccess,
  setGlobalFormAccess,
  fetchCenterDirectory,
} from '../../api/gsheet';

// ── Design tokens ────────────────────────────────────────────────
const C = {
  red: '#d0112b', redL: '#fff0f1', redB: '#fecdd3',
  bg: '#f3f4f8', border: '#e5e7eb',
  dark: '#111827', grey: '#6b7280',
  green: '#059669', greenL: '#ecfdf5', greenB: '#a7f3d0',
  blue: '#2563eb', blueL: '#eff6ff', blueB: '#bfdbfe',
  purple: '#7c3aed', purpleL: '#f5f3ff', purpleB: '#ddd6fe',
};

const inp = {
  width: '100%', padding: '8px 12px', borderRadius: 8,
  border: `1px solid ${C.border}`, fontSize: 13, color: C.dark,
  outline: 'none', background: '#fff', boxSizing: 'border-box', fontFamily: 'inherit',
};

// ── Toast ────────────────────────────────────────────────────────
function useToast() {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((msg, type = 'success') => {
    const id = Date.now();
    setToasts(p => [...p, { id, msg, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 3200);
  }, []);
  return { toasts, push };
}
function Toasts({ toasts }) {
  return (
    <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {toasts.map(t => (
        <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 10, minWidth: 220, fontSize: 13, fontWeight: 500, boxShadow: '0 4px 16px rgba(0,0,0,0.10)', background: t.type === 'success' ? C.greenL : '#fef2f2', border: `1px solid ${t.type === 'success' ? C.greenB : C.redB}`, color: t.type === 'success' ? C.green : C.red }}>
          {t.type === 'success' ? <FiCheck size={14} /> : <FiX size={14} />} {t.msg}
        </div>
      ))}
    </div>
  );
}

// ── Toggle switch ────────────────────────────────────────────────
function Toggle({ on, onChange }) {
  return (
    <button
      onClick={() => onChange(!on)}
      style={{
        width: 44, height: 24, borderRadius: 999, border: 'none', cursor: 'pointer',
        background: on ? C.red : '#d1d5db',
        position: 'relative', transition: 'background 0.2s', flexShrink: 0,
        padding: 0,
      }}
    >
      <span style={{
        position: 'absolute', top: 3, left: on ? 23 : 3,
        width: 18, height: 18, borderRadius: '50%', background: '#fff',
        boxShadow: '0 1px 3px rgba(0,0,0,0.2)', transition: 'left 0.2s',
        display: 'block',
      }} />
    </button>
  );
}

// ── Type badge ───────────────────────────────────────────────────
function TypeBadge({ type }) {
  const isFE = type === 'FE';
  return (
    <span style={{ padding: '2px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: isFE ? C.purpleL : C.blueL, color: isFE ? C.purple : C.blue, border: `1px solid ${isFE ? C.purpleB : C.blueB}` }}>
      {type}
    </span>
  );
}

// ── Status badge ─────────────────────────────────────────────────
function StatusBadge({ enabled }) {
  return (
    <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: enabled ? C.greenL : '#f3f4f6', color: enabled ? C.green : C.grey, border: `1px solid ${enabled ? C.greenB : C.border}`, whiteSpace: 'nowrap' }}>
      {enabled ? 'Enabled' : 'Disabled'}
    </span>
  );
}

// ── FE person SVG icon ───────────────────────────────────────────
function FEIcon({ color }) {
  return (
    <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

// ── JL helmet SVG icon ───────────────────────────────────────────
function JLIcon({ color }) {
  return (
    <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2a7 7 0 017 7v3H5V9a7 7 0 017-7z" />
      <path d="M5 12h14M8 19h8M12 12v7" />
    </svg>
  );
}

// ── Main Page ────────────────────────────────────────────────────
export default function PublicLinks() {
  const { toasts, push } = useToast();

  const [feEnabled,      setFeEnabled]      = useState(true);
  const [jlEnabled,      setJlEnabled]      = useState(true);
  const [workerType,     setWorkerType]      = useState('FE');
  const [selectedCenter, setSelectedCenter] = useState('');
  const [centerLinks,    setCenterLinks]    = useState([]);
  const [centers,        setCenters]        = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [saving,         setSaving]         = useState('');   // 'fe' | 'jl' | ''

  const BASE = window.location.origin;
  const FE_URL = `${BASE}/support/fe-support`;
  const JL_URL = `${BASE}/support/jl-support`;

  // ── Load everything on mount ───────────────────────────────
  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        const [links, access, dirs] = await Promise.all([
          fetchPublicLinks(),
          fetchGlobalFormAccess(),
          fetchCenterDirectory(),
        ]);
        setCenterLinks(links);
        setFeEnabled(access.fe);
        setJlEnabled(access.jl);
        setCenters(dirs.map(d => d.name).filter(Boolean));
      } catch (e) {
        push('Failed to load page data.', 'error');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []); // eslint-disable-line

  async function reloadLinks() {
    const links = await fetchPublicLinks();
    setCenterLinks(links);
  }

  function copyText(text) {
    navigator.clipboard.writeText(text).then(() => push('Link copied to clipboard!'));
  }

  function openUrl(url) {
    window.open(url, '_blank');
  }

  async function handleFeToggle(val) {
    setFeEnabled(val);
    setSaving('fe');
    try {
      await setGlobalFormAccess('fe', val);
      push(`FE form access ${val ? 'enabled' : 'disabled'}.`);
    } catch (e) {
      push(e.message, 'error');
      setFeEnabled(!val); // revert
    } finally { setSaving(''); }
  }

  async function handleJlToggle(val) {
    setJlEnabled(val);
    setSaving('jl');
    try {
      await setGlobalFormAccess('jl', val);
      push(`JL form access ${val ? 'enabled' : 'disabled'}.`);
    } catch (e) {
      push(e.message, 'error');
      setJlEnabled(!val);
    } finally { setSaving(''); }
  }

  async function handleGenerateLink() {
    if (!selectedCenter) { push('Please select a center first.', 'error'); return; }
    try {
      await savePublicLink({ type: workerType, center: selectedCenter });
      push(`Link generated for ${workerType} · ${selectedCenter}`);
      reloadLinks();
    } catch (e) { push(e.message, 'error'); }
  }

  async function handleToggleCenterLink(link) {
    try {
      await togglePublicLink(link.id, !link.enabled);
      push(`Link ${!link.enabled ? 'enabled' : 'disabled'}.`);
      reloadLinks();
    } catch (e) { push(e.message, 'error'); }
  }

  const TABLE_COLS = ['Type', 'Center', 'Public form link', 'Status', 'Actions'];

  return (
    <div style={{ background: C.bg, minHeight: '100%' }}>
      <style>{`
        @media (max-width: 639px) {
          .pl-top-grid { grid-template-columns: 1fr !important; }
          .pl-pagination-pages { display: none !important; }
        }
      `}</style>

      {/* ── Page header ── */}
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: C.dark }}>Public Links</h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: C.grey }}>Share attendance support forms with FE and JL workers.</p>
      </div>

      {/* ── Top 2-column cards ── */}
      <div className="pl-top-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>

        {/* FE Card */}
        <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, padding: 22, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: C.blueL, border: `1px solid ${C.blueB}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <FEIcon color={C.blue} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: C.dark }}>FE Attendance Support</div>
              <div style={{ fontSize: 12, color: C.grey, marginTop: 2 }}>Public complaint form · No login required</div>
            </div>
          </div>

          {/* URL field */}
          <div style={{ position: 'relative', marginBottom: 12 }}>
            <input
              readOnly
              value={FE_URL}
              style={{ ...inp, background: '#f9fafb', color: C.grey, paddingRight: 12, cursor: 'default' }}
            />
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
            <button
              onClick={() => copyText(FE_URL)}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '9px 0', borderRadius: 8, border: 'none', background: C.red, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 6px rgba(208,17,43,0.18)' }}>
              <FiCopy size={14} /> Copy link
            </button>
            <button
              onClick={() => openUrl(FE_URL)}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '9px 0', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
              <FiExternalLink size={14} /> Open form
            </button>
          </div>

          {/* Form access toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: C.dark }}>Form access</span>
            <Toggle on={feEnabled} onChange={handleFeToggle} />
            <span style={{ fontSize: 13, fontWeight: 600, color: feEnabled ? C.green : C.grey }}>
              {saving === 'fe' ? 'Saving…' : feEnabled ? 'Enabled' : 'Disabled'}
            </span>
          </div>
        </div>

        {/* JL Card */}
        <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, padding: 22, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: C.purpleL, border: `1px solid ${C.purpleB}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <JLIcon color={C.purple} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: C.dark }}>JL Attendance Support</div>
              <div style={{ fontSize: 12, color: C.grey, marginTop: 2 }}>Public complaint form · No login required</div>
            </div>
          </div>

          {/* URL field */}
          <div style={{ position: 'relative', marginBottom: 12 }}>
            <input
              readOnly
              value={JL_URL}
              style={{ ...inp, background: '#f9fafb', color: C.grey, paddingRight: 12, cursor: 'default' }}
            />
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
            <button
              onClick={() => copyText(JL_URL)}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '9px 0', borderRadius: 8, border: 'none', background: C.red, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 6px rgba(208,17,43,0.18)' }}>
              <FiCopy size={14} /> Copy link
            </button>
            <button
              onClick={() => openUrl(JL_URL)}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '9px 0', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
              <FiExternalLink size={14} /> Open form
            </button>
          </div>

          {/* Form access toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: C.dark }}>Form access</span>
            <Toggle on={jlEnabled} onChange={handleJlToggle} />
            <span style={{ fontSize: 13, fontWeight: 600, color: jlEnabled ? C.green : C.grey }}>
              {saving === 'jl' ? 'Saving…' : jlEnabled ? 'Enabled' : 'Disabled'}
            </span>
          </div>
        </div>
      </div>

      {/* ── Center-specific links ── */}
      <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>

        {/* Section header + controls */}
        <div style={{ padding: '20px 20px 16px', borderBottom: `1px solid ${C.border}` }}>
          <h2 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 700, color: C.dark }}>Center-specific links</h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {/* Worker type label + dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: C.dark, whiteSpace: 'nowrap' }}>Worker type</span>
              <div style={{ position: 'relative' }}>
                <select
                  value={workerType}
                  onChange={e => setWorkerType(e.target.value)}
                  style={{ ...inp, width: 100, appearance: 'none', paddingRight: 28 }}
                >
                  <option value="FE">FE</option>
                  <option value="JL">JL</option>
                </select>
                <span style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
              </div>
            </div>

            {/* Center label + dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: C.dark, whiteSpace: 'nowrap' }}>Center</span>
              <div style={{ position: 'relative' }}>
                <select
                  value={selectedCenter}
                  onChange={e => setSelectedCenter(e.target.value)}
                  style={{ ...inp, width: 180, appearance: 'none', paddingRight: 28 }}
                >
                  <option value="">Select center</option>
                  {centers.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <span style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
              </div>
            </div>

            {/* Generate button */}
            <button
              onClick={handleGenerateLink}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 8, border: 'none', background: C.red, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 6px rgba(208,17,43,0.20)', whiteSpace: 'nowrap' }}>
              <FiLink size={14} /> Generate link
            </button>
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f9fafb', borderBottom: `1px solid ${C.border}` }}>
                {TABLE_COLS.map(h => (
                  <th key={h} style={{ padding: '11px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {centerLinks.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLS.length}>
                    <div style={{ padding: '48px 24px', textAlign: 'center' }}>
                      <div style={{ width: 44, height: 44, borderRadius: 10, background: C.redL, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                        <FiLink size={20} color={C.red} />
                      </div>
                      <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: C.dark }}>No center-specific links yet</p>
                      <p style={{ margin: '4px 0 0', fontSize: 12, color: C.grey }}>Select a worker type and center above, then click Generate link.</p>
                    </div>
                  </td>
                </tr>
              ) : centerLinks.map((link, i) => (
                <tr key={i}
                  style={{ borderBottom: `1px solid #f3f4f6`, transition: 'background 0.1s' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '10px 16px' }}><TypeBadge type={link.type} /></td>
                  <td style={{ padding: '10px 16px', fontWeight: 500, color: C.dark }}>{link.center}</td>
                  <td style={{ padding: '10px 16px', maxWidth: 320 }}>
                    <input
                      readOnly
                      value={link.url}
                      style={{ ...inp, background: '#f9fafb', color: C.grey, fontSize: 12, fontFamily: 'monospace', cursor: 'default', padding: '6px 10px' }}
                    />
                  </td>
                  <td style={{ padding: '10px 16px' }}>
                    <StatusBadge enabled={link.enabled} />
                  </td>
                  <td style={{ padding: '10px 16px' }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        onClick={() => copyText(link.url)}
                        disabled={!link.enabled}
                        style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, border: `1px solid ${C.border}`, background: link.enabled ? '#f9fafb' : '#f3f4f6', cursor: link.enabled ? 'pointer' : 'not-allowed', fontSize: 12, color: link.enabled ? C.grey : '#d1d5db', fontWeight: 500 }}>
                        <FiCopy size={12} /> Copy
                      </button>
                      <button
                        onClick={() => link.enabled && openUrl(link.url)}
                        disabled={!link.enabled}
                        style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, border: `1px solid ${C.border}`, background: link.enabled ? '#f9fafb' : '#f3f4f6', cursor: link.enabled ? 'pointer' : 'not-allowed', fontSize: 12, color: link.enabled ? C.grey : '#d1d5db', fontWeight: 500 }}>
                        <FiExternalLink size={12} /> Open
                      </button>
                      <button
                        onClick={() => handleToggleCenterLink(link)}
                        style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, border: `1px solid ${link.enabled ? C.redB : C.greenB}`, background: link.enabled ? C.redL : C.greenL, cursor: 'pointer', fontSize: 12, color: link.enabled ? C.red : C.green, fontWeight: 600 }}>
                        {link.enabled ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer info bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', borderTop: `1px solid ${C.border}`, background: C.blueL, fontSize: 12, color: C.blue }}>
          <FiInfo size={14} style={{ flexShrink: 0 }} />
          <span>Public forms submit complaints only. Attendance is corrected by authorized admins.</span>
        </div>
      </div>

      <Toasts toasts={toasts} />
    </div>
  );
}
