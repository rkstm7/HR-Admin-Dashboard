import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchCenterDirectory,
  fetchOperationsTasks,
  fetchSupportRequests,
  fetchFEMaster,
  fetchJLMaster,
  fetchFEAttendance,
  fetchJLAttendance,
  fetchVendorBills,
  fetchOtherExpenses,
} from '../../api/gsheet';

/* ═══════════════════════════════════════════════════════════════════════════
   ICONS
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
  users:    ['M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z'],
  check:    'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  warn:     'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
  building: ['M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4'],
  support:  'M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z',
  cal:      'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  plus:     'M12 4v16m8-8H4',
  chevD:    'M19 9l-7 7-7-7',
  chevR:    'M9 5l7 7-7 7',
  extLink:  ['M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14'],
  tasks:    'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
  billing:  'M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z',
  finger:   ['M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4'],
  info:     'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  attend:   'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
};

/* ═══════════════════════════════════════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════════════════════════════════════ */
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function todayLabel() {
  return new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

/* ═══════════════════════════════════════════════════════════════════════════
   STAT CARD
═══════════════════════════════════════════════════════════════════════════ */
function StatCard({ iconD, iconBg, iconColor, label, value }) {
  return (
    <div style={{
      flex: '1 1 160px', background: '#fff',
      border: '1px solid #e5e7eb', borderRadius: 14,
      padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 14,
      boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
    }}>
      <div style={{ width: 46, height: 46, borderRadius: 12, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Ico d={iconD} size={21} sw={1.8} color={iconColor} />
      </div>
      <div>
        <p style={{ margin: 0, fontSize: 28, fontWeight: 800, color: '#111827', lineHeight: 1 }}>{value}</p>
        <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>{label}</p>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   GROUPED BAR CHART — FE (red) + JL (gray)
═══════════════════════════════════════════════════════════════════════════ */
function BarChart({ data }) {
  if (!data.length) return (
    <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ fontSize: 13, color: '#d1d5db' }}>No attendance data</p>
    </div>
  );

  const maxVal = Math.max(...data.flatMap(d => [d.fe, d.jl]), 1);
  const H = 180, padB = 24, padT = 16, padL = 28, padR = 8;
  const chartH = H - padB - padT;
  const W = 480;
  const chartW = W - padL - padR;
  const slotW  = chartW / data.length;
  const bW     = Math.min(14, slotW / 3);
  const yLines = [0, 5, 10, 15, 20];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {/* Y grid */}
      {yLines.map(v => {
        const y = padT + chartH - (v / maxVal) * chartH;
        return (
          <g key={v}>
            <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#f3f4f6" strokeWidth={1} />
            <text x={padL - 4} y={y + 4} textAnchor="end" fontSize={8} fill="#9ca3af">{v}</text>
          </g>
        );
      })}

      {data.map((d, i) => {
        const cx   = padL + i * slotW + slotW / 2;
        const feH  = (d.fe / maxVal) * chartH;
        const jlH  = (d.jl / maxVal) * chartH;
        const feY  = padT + chartH - feH;
        const jlY  = padT + chartH - jlH;
        const feX  = cx - bW - 1;
        const jlX  = cx + 1;

        return (
          <g key={d.label}>
            {/* FE bar */}
            <rect x={feX} y={feY} width={bW} height={feH} fill="#d0112b" rx={3} />
            {d.fe > 0 && <text x={feX + bW / 2} y={feY - 3} textAnchor="middle" fontSize={8} fontWeight="700" fill="#d0112b">{d.fe}</text>}
            {/* JL bar */}
            <rect x={jlX} y={jlY} width={bW} height={jlH} fill="#9ca3af" rx={3} />
            {d.jl > 0 && <text x={jlX + bW / 2} y={jlY - 3} textAnchor="middle" fontSize={8} fontWeight="700" fill="#6b7280">{d.jl}</text>}
            {/* X label */}
            <text x={cx} y={H - 6} textAnchor="middle" fontSize={8.5} fill="#9ca3af">{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   DONUT CHART
═══════════════════════════════════════════════════════════════════════════ */
function DonutChart({ present, absent, mismatch, total }) {
  const cx = 80, cy = 80, R = 64, r = 42;
  if (!total) return (
    <div style={{ width: 160, height: 160, borderRadius: '50%', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ fontSize: 11, color: '#d1d5db' }}>No data</span>
    </div>
  );

  const segments = [
    { val: present,  color: '#16a34a' },
    { val: absent,   color: '#f87171' },
    { val: mismatch, color: '#fbbf24' },
  ];

  function slice(start, end) {
    const toRad = deg => ((deg - 90) * Math.PI) / 180;
    const x1 = cx + R * Math.cos(toRad(start));
    const y1 = cy + R * Math.sin(toRad(start));
    const x2 = cx + R * Math.cos(toRad(end));
    const y2 = cy + R * Math.sin(toRad(end));
    const ix1 = cx + r * Math.cos(toRad(end));
    const iy1 = cy + r * Math.sin(toRad(end));
    const ix2 = cx + r * Math.cos(toRad(start));
    const iy2 = cy + r * Math.sin(toRad(start));
    const lg  = end - start > 180 ? 1 : 0;
    return `M${x1} ${y1} A${R} ${R} 0 ${lg} 1 ${x2} ${y2} L${ix1} ${iy1} A${r} ${r} 0 ${lg} 0 ${ix2} ${iy2}Z`;
  }

  let angle = 0;
  const paths = segments.map(s => {
    const sweep = (s.val / total) * 360;
    const path = s.val > 0 ? { d: slice(angle, angle + sweep - 0.5), color: s.color } : null;
    angle += sweep;
    return path;
  }).filter(Boolean);

  return (
    <svg viewBox="0 0 160 160" style={{ width: 160, height: 160, flexShrink: 0 }}>
      {paths.map((p, i) => <path key={i} d={p.d} fill={p.color} />)}
      <circle cx={cx} cy={cy} r={r - 2} fill="#fff" />
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize={22} fontWeight="800" fill="#111827">{total}</text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize={9.5} fill="#6b7280">Workforce</text>
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   STATUS PILL
═══════════════════════════════════════════════════════════════════════════ */
function Pill({ label }) {
  const map = {
    'Pending':      { bg: '#fff7ed', color: '#d97706', border: '#fde68a' },
    'In process':   { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' },
    'Complete':     { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  };
  const s = map[label] || { bg: '#f3f4f6', color: '#6b7280', border: '#e5e7eb' };
  return (
    <span style={{ padding: '2px 10px', borderRadius: 20, fontSize: 11.5, fontWeight: 600, background: s.bg, color: s.color, border: `1px solid ${s.border}`, whiteSpace: 'nowrap' }}>
      {label}
    </span>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   CARD WRAPPER
═══════════════════════════════════════════════════════════════════════════ */
function Card({ children, style = {} }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, boxShadow: '0 1px 3px rgba(0,0,0,0.05)', overflow: 'hidden', ...style }}>
      {children}
    </div>
  );
}

/* Card header with "View all" link */
function CardHead({ icon, iconBg, iconColor, title, viewLink, children }) {
  return (
    <div style={{ padding: '16px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: 9, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Ico d={icon} size={17} sw={1.8} color={iconColor} />
        </div>
        <span style={{ fontSize: 15, fontWeight: 700, color: '#111827' }}>{title}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {children}
        {viewLink && (
          <Link to={viewLink} style={{ fontSize: 12.5, color: '#2563eb', fontWeight: 600, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
            View all <Ico d={IC.extLink} size={12} sw={2} color="#2563eb" />
          </Link>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN DASHBOARD
═══════════════════════════════════════════════════════════════════════════ */
export default function AdminDashboard({ user }) {
  const name = user?.name?.split(' ')[0] || 'Admin';

  /* ── Filter state ── */
  const [center, setCenter] = useState('All centers');
  const [date,   setDate]   = useState(todayLabel());

  /* ── Raw data (unfiltered) ── */
  const [loading,    setLoading]    = useState(true);
  const [rawFE,      setRawFE]      = useState([]);
  const [rawJL,      setRawJL]      = useState([]);
  const [rawFEAtt,   setRawFEAtt]   = useState([]);
  const [rawJLAtt,   setRawJLAtt]   = useState([]);
  const [taskRows,   setTaskRows]   = useState([]);
  const [rawBillV,   setRawBillV]   = useState([]);
  const [rawBillO,   setRawBillO]   = useState([]);
  const [centerList, setCenterList] = useState([]);
  const [openSupport,setOpenSupport]= useState(0);

  /* ── Load all raw data once on mount ── */
  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD for attendance fetch
        const [feMaster, jlMaster, feAtt, jlAtt, dirs, tasks, support, vendorBills, otherExp] =
          await Promise.all([
            fetchFEMaster(),
            fetchJLMaster(),
            fetchFEAttendance(today),
            fetchJLAttendance(today),
            fetchCenterDirectory(),
            fetchOperationsTasks(),
            fetchSupportRequests(),
            fetchVendorBills(),
            fetchOtherExpenses(),
          ]);

        setRawFE(feMaster);
        setRawJL(jlMaster);
        setRawFEAtt(feAtt);
        setRawJLAtt(jlAtt);
        setTaskRows(tasks.map(t => ({ title: t.title || '', status: t.status || 'Pending' })));
        setRawBillV(vendorBills);
        setRawBillO(otherExp);
        setOpenSupport(support.filter(r => r.status !== 'Resolved').length);
        setCenterList(['All centers', ...dirs.map(d => d.centerId).filter(Boolean)]);

      } catch (e) {
        console.error('Dashboard load error:', e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []); // eslint-disable-line

  /* ── Compute all metrics from raw data filtered by center ── */
  const stats = useMemo(() => {
    const isAll = !center || center === 'All centers';

    const fe  = isAll ? rawFE  : rawFE.filter(r => r.center === center);
    const jl  = isAll ? rawJL  : rawJL.filter(r => r.center === center);
    const fea = isAll ? rawFEAtt : rawFEAtt.filter(r => r.center === center);
    const jla = isAll ? rawJLAtt : rawJLAtt.filter(r => r.center === center);

    const totalFE = fe.filter(r => r.status === 'Active').length;
    const totalJL = jl.filter(r => r.status === 'Active').length;
    const total   = totalFE + totalJL;

    // Present = marked biometric OR manual true in today's attendance
    const presentFE = fea.filter(r => r.biometric === 'true' || r.manual === 'true').length;
    const presentJL = jla.filter(r => r.biometric === 'true' || r.manual === 'true').length;
    const present   = presentFE + presentJL;

    // Mismatch = marked but neither biometric nor manual confirmed
    const mismatchFE = fea.filter(r => r.biometric !== 'true' && r.manual !== 'true').length;
    const mismatchJL = jla.filter(r => r.biometric !== 'true' && r.manual !== 'true').length;
    const mismatch   = mismatchFE + mismatchJL;

    const manualCount    = [...fea, ...jla].filter(r => r.manual    === 'true').length;
    const biometricCount = [...fea, ...jla].filter(r => r.biometric === 'true').length;

    // Active centers in selection
    const activeCenters = isAll
      ? new Set([...rawFE, ...rawJL].filter(r => r.status === 'Active').map(r => r.center)).size
      : 1;

    // Center-wise manpower table
    const centerMap = {};
    [...fe, ...jl].filter(r => r.status === 'Active').forEach(r => {
      if (!r.center) return;
      if (!centerMap[r.center]) centerMap[r.center] = { fe: 0, jl: 0 };
    });
    fe.filter(r => r.status === 'Active').forEach(r => {
      if (!r.center) return;
      if (!centerMap[r.center]) centerMap[r.center] = { fe: 0, jl: 0 };
      centerMap[r.center].fe++;
    });
    jl.filter(r => r.status === 'Active').forEach(r => {
      if (!r.center) return;
      if (!centerMap[r.center]) centerMap[r.center] = { fe: 0, jl: 0 };
      centerMap[r.center].jl++;
    });
    const centerRows = Object.entries(centerMap).map(([name, v]) => ({
      name,
      fe:    v.fe,
      jl:    v.jl,
      total: v.fe + v.jl,
    }));

    // Last 7 days chart — group attendance by date
    const allAtt = [...rawFEAtt, ...rawJLAtt];
    const filteredAtt = isAll ? allAtt : allAtt.filter(r => r.center === center);
    const dateMap = {};
    filteredAtt.forEach(r => {
      const d = r.date ? r.date.slice(0, 10) : '';
      if (!d) return;
      if (!dateMap[d]) dateMap[d] = { fe: 0, jl: 0 };
    });
    rawFEAtt.filter(r => isAll || r.center === center).forEach(r => {
      const d = r.date ? r.date.slice(0, 10) : '';
      if (!d) return;
      if (!dateMap[d]) dateMap[d] = { fe: 0, jl: 0 };
      if (r.biometric === 'true' || r.manual === 'true') dateMap[d].fe++;
    });
    rawJLAtt.filter(r => isAll || r.center === center).forEach(r => {
      const d = r.date ? r.date.slice(0, 10) : '';
      if (!d) return;
      if (!dateMap[d]) dateMap[d] = { fe: 0, jl: 0 };
      if (r.biometric === 'true' || r.manual === 'true') dateMap[d].jl++;
    });
    const chartData = Object.entries(dateMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([d, v]) => ({
        label: d.slice(5), // MM-DD
        fe: v.fe,
        jl: v.jl,
      }));

    // Billing — filter by center if bills have a center field
    const vendorTotal = rawBillV
      .filter(r => isAll || r.center === center)
      .reduce((s, r) => s + Number(r.amount || r.total || 0), 0);
    const otherTotal = rawBillO
      .filter(r => isAll || r.center === center)
      .reduce((s, r) => s + Number(r.amount || r.total || 0), 0);

    return {
      total, present, mismatch, activeCenters,
      manual: manualCount, biometric: biometricCount,
      centerRows, chartData,
      billing: { defcom: 0, vendor: vendorTotal, other: otherTotal },
    };
  }, [center, rawFE, rawJL, rawFEAtt, rawJLAtt, rawBillV, rawBillO]);

  const manpower   = { ...stats, centers: stats.activeCenters, support: openSupport };
  const centerRows = stats.centerRows;
  const chartData  = stats.chartData;
  const billing    = stats.billing;

  const billingTotal = billing.defcom + billing.vendor + billing.other;
  const absent = Math.max(0, manpower.total - manpower.present - manpower.mismatch);

  const fmt = n => '₹' + n.toLocaleString('en-IN');

  /* ── Render ── */
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{`
        @media (max-width: 639px) {
          .dash-controls { flex-direction: column; align-items: stretch !important; }
          .dash-controls select, .dash-controls a { width: 100%; box-sizing: border-box; justify-content: center; }
          .dash-row2 { grid-template-columns: 1fr !important; }
          .dash-row3 { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 1023px) and (min-width: 640px) {
          .dash-row3 { grid-template-columns: 1fr 1fr !important; }
        }
      `}</style>

      {/* ── Page header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: '#111827' }}>
            {greeting()}, {name}
          </h1>
          <p style={{ margin: '3px 0 0', fontSize: 13.5, color: '#6b7280' }}>HR & Operations overview</p>
        </div>

        {/* Controls */}
        <div className="dash-controls" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Center select — dynamic from GSheet */}
          <div style={{ position: 'relative' }}>
            <select value={center} onChange={e => setCenter(e.target.value)}
              style={{ padding: '8px 32px 8px 12px', border: '1px solid #e5e7eb', borderRadius: 9, fontSize: 13, color: '#111827', background: '#fff', appearance: 'none', cursor: 'pointer', outline: 'none', fontFamily: 'inherit' }}>
              {(centerList.length ? centerList : ['All centers']).map(c => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
              <Ico d={IC.chevD} size={11} sw={2.5} />
            </span>
          </div>

          {/* Date pill */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 14px', border: '1px solid #e5e7eb', borderRadius: 9, background: '#fff', fontSize: 13, color: '#374151', cursor: 'default' }}>
            <Ico d={IC.cal} size={15} sw={1.8} color="#9ca3af" />
            <span>{date}</span>
            <Ico d={IC.chevD} size={11} sw={2.5} color="#9ca3af" />
          </div>

          {/* Mark attendance */}
          <Link to="/attendance/jl"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 9, background: '#d0112b', fontSize: 13, fontWeight: 700, color: '#fff', textDecoration: 'none', boxShadow: '0 2px 8px rgba(208,17,43,0.28)', transition: 'all 0.15s' }}
            onMouseEnter={e => e.currentTarget.style.background = '#b30f24'}
            onMouseLeave={e => e.currentTarget.style.background = '#d0112b'}
          >
            <Ico d={IC.plus} size={14} sw={2.5} color="#fff" /> Mark attendance
          </Link>
        </div>
      </div>

      {/* ── 5 Stat cards ── */}
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
        <StatCard iconD={IC.users}    iconBg="#ede9fe" iconColor="#7c3aed" label="Total manpower"       value={manpower.total}    />
        <StatCard iconD={IC.check}    iconBg="#f0fdf4" iconColor="#16a34a" label="Present today"        value={manpower.present}  />
        <StatCard iconD={IC.warn}     iconBg="#fff7ed" iconColor="#d97706" label="Pending / mismatch"   value={manpower.mismatch} />
        <StatCard iconD={IC.building} iconBg="#eff6ff" iconColor="#2563eb" label="Active centers"       value={manpower.centers}  />
        <StatCard iconD={IC.support}  iconBg="#f5f3ff" iconColor="#7c3aed" label="Open support requests" value={manpower.support} />
      </div>

      {/* ── Row 2: Attendance chart + Today's breakdown ── */}
      <div className="dash-row2" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))', gap: 16 }}>

        {/* Attendance overview */}
        <Card>
          <CardHead icon={IC.attend} iconBg="#eff6ff" iconColor="#2563eb" title="Attendance overview" viewLink="/attendance/fe">
            {/* Legend */}
            <div style={{ display: 'flex', gap: 10 }}>
              {[{ label: 'FE', color: '#d0112b' }, { label: 'JL', color: '#9ca3af' }].map(l => (
                <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: l.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 11.5, color: '#6b7280', fontWeight: 500 }}>{l.label}</span>
                </div>
              ))}
            </div>
          </CardHead>
          <div style={{ padding: '0 16px 16px' }}>
            <BarChart data={chartData} />
          </div>
        </Card>

        {/* Today's attendance breakdown */}
        <Card>
          <CardHead icon={IC.users} iconBg="#f5f3ff" iconColor="#7c3aed" title="Today's attendance breakdown" viewLink="/attendance/fe" />
          <div style={{ padding: '4px 20px 20px', display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
            {/* Donut */}
            <DonutChart present={manpower.present} absent={absent} mismatch={manpower.mismatch} total={manpower.total} />

            {/* Legend */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, minWidth: 140 }}>
              {[
                { label: 'Present',          color: '#16a34a', bg: '#f0fdf4', val: manpower.present },
                { label: 'Absent',           color: '#f87171', bg: '#fef2f2', val: absent },
                { label: 'Pending / mismatch', color: '#fbbf24', bg: '#fffbeb', val: manpower.mismatch },
              ].map(r => (
                <div key={r.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 11, height: 11, borderRadius: 3, background: r.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 13, color: '#374151' }}>{r.label}</span>
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>{r.val}</span>
                </div>
              ))}

              {/* Divider */}
              <div style={{ height: 1, background: '#f3f4f6', margin: '4px 0' }} />

              {/* Manual / Biometric */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[
                  { icon: IC.attend, iconBg: '#eff6ff', iconColor: '#2563eb', label: 'Manual verification',    val: manpower.manual },
                  { icon: IC.finger, iconBg: '#f5f3ff', iconColor: '#7c3aed', label: 'Biometric verification', val: manpower.biometric },
                ].map(s => (
                  <div key={s.label} style={{ background: '#f9fafb', borderRadius: 10, padding: '10px 12px' }}>
                    <div style={{ width: 28, height: 28, borderRadius: 7, background: s.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                      <Ico d={s.icon} size={14} sw={1.8} color={s.iconColor} />
                    </div>
                    <p style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#111827' }}>{s.val}</p>
                    <p style={{ margin: '2px 0 0', fontSize: 10.5, color: '#9ca3af' }}>{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* ── Row 3: Center table + Task tracker + Billing ── */}
      <div className="dash-row3" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 16 }}>

        {/* Center-wise manpower */}
        <Card>
          <CardHead icon={IC.building} iconBg="#eff6ff" iconColor="#2563eb" title="Center-wise manpower" viewLink="/center-management/centers" />
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 260 }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                  {['Center', 'FE', 'JL', 'Total'].map(h => (
                    <th key={h} style={{ padding: '9px 14px', textAlign: 'left', fontSize: 11.5, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {centerRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: '32px 14px', textAlign: 'center', fontSize: 13, color: '#d1d5db' }}>No center data</td>
                  </tr>
                ) : centerRows.map((row, i) => (
                  <tr key={row.name}
                    style={{ borderBottom: i < centerRows.length - 1 ? '1px solid #f3f4f6' : 'none' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '10px 14px', fontSize: 13, fontWeight: 600, color: '#111827' }}>{row.name}</td>
                    <td style={{ padding: '10px 14px', fontSize: 13, color: '#374151' }}>{row.fe}</td>
                    <td style={{ padding: '10px 14px', fontSize: 13, color: '#374151' }}>{row.jl}</td>
                    <td style={{ padding: '10px 14px', fontSize: 13, fontWeight: 700, color: '#111827' }}>{row.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Task tracker */}
        <Card>
          <CardHead icon={IC.tasks} iconBg="#f5f3ff" iconColor="#7c3aed" title="Task tracker" viewLink="/operations">
            {/* Counts */}
            {taskRows.length > 0 && (
              <div style={{ display: 'flex', gap: 8 }}>
                {[
                  { label: 'Pending',    color: '#d97706', bg: '#fff7ed', val: taskRows.filter(t => t.status === 'Pending').length },
                  { label: 'In process', color: '#2563eb', bg: '#eff6ff', val: taskRows.filter(t => t.status === 'In process').length },
                  { label: 'Complete',   color: '#16a34a', bg: '#f0fdf4', val: taskRows.filter(t => t.status === 'Complete').length },
                ].map(s => (
                  <div key={s.label} style={{ textAlign: 'center', padding: '4px 10px', borderRadius: 8, background: s.bg }}>
                    <p style={{ margin: 0, fontSize: 15, fontWeight: 800, color: s.color }}>{s.val}</p>
                    <p style={{ margin: '1px 0 0', fontSize: 10, color: s.color, fontWeight: 500 }}>{s.label}</p>
                  </div>
                ))}
              </div>
            )}
          </CardHead>

          {/* Summary badges (always visible) */}
          <div style={{ padding: '0 20px 10px', display: 'flex', gap: 10 }}>
            {[
              { label: 'Pending',    color: '#d97706', bg: '#fff7ed', border: '#fde68a', val: taskRows.filter(t => t.status === 'Pending').length },
              { label: 'In process', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', val: taskRows.filter(t => t.status === 'In process').length },
              { label: 'Complete',   color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', val: taskRows.filter(t => t.status === 'Complete').length },
            ].map(s => (
              <div key={s.label} style={{ flex: 1, textAlign: 'center', padding: '8px 6px', borderRadius: 10, background: s.bg, border: `1px solid ${s.border}` }}>
                <p style={{ margin: 0, fontSize: 20, fontWeight: 800, color: s.color }}>{s.val}</p>
                <p style={{ margin: '2px 0 0', fontSize: 11, color: s.color, fontWeight: 600 }}>{s.label}</p>
              </div>
            ))}
          </div>

          {/* Task list */}
          <div style={{ borderTop: '1px solid #f3f4f6' }}>
            {taskRows.length === 0 ? (
              <div style={{ padding: '28px 20px', textAlign: 'center' }}>
                <p style={{ margin: 0, fontSize: 13, color: '#d1d5db' }}>No tasks</p>
              </div>
            ) : taskRows.slice(0, 4).map((t, i) => (
              <div key={i}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 20px', borderBottom: i < Math.min(taskRows.length, 4) - 1 ? '1px solid #f3f4f6' : 'none' }}
                onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <div style={{ width: 26, height: 26, borderRadius: 7, background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Ico d={IC.tasks} size={13} sw={1.8} color="#6b7280" />
                  </div>
                  <span style={{ fontSize: 13, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</span>
                </div>
                <Pill label={t.status} />
              </div>
            ))}
          </div>
        </Card>

        {/* Billing & expenses */}
        <Card>
          <CardHead icon={IC.billing} iconBg="#f0fdf4" iconColor="#16a34a" title="Billing & expenses" viewLink="/billing/vendor-bill">
            {/* Month selector */}
            <div style={{ position: 'relative' }}>
              <select style={{ padding: '5px 24px 5px 10px', border: '1px solid #e5e7eb', borderRadius: 7, fontSize: 12, color: '#374151', background: '#fff', appearance: 'none', outline: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
                {['Dec 2026', 'Nov 2026', 'Oct 2026'].map(m => <option key={m}>{m}</option>)}
              </select>
              <span style={{ position: 'absolute', right: 7, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
                <Ico d={IC.chevD} size={10} sw={2.5} />
              </span>
            </div>
          </CardHead>

          {/* Table */}
          <div style={{ padding: '0 0 4px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                  {['Item', 'Amount'].map(h => (
                    <th key={h} style={{ padding: '9px 20px', textAlign: h === 'Amount' ? 'right' : 'left', fontSize: 11.5, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { label: 'Defcom bills',  val: billing.defcom },
                  { label: 'Vendor bills',  val: billing.vendor },
                  { label: 'Other expenses', val: billing.other },
                ].map((row, i) => (
                  <tr key={row.label} style={{ borderBottom: '1px solid #f3f4f6' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '10px 20px', fontSize: 13, color: '#374151' }}>{row.label}</td>
                    <td style={{ padding: '10px 20px', fontSize: 13, color: '#111827', textAlign: 'right', fontWeight: 500 }}>{fmt(row.val)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Total row */}
          <div style={{ padding: '10px 20px 14px', borderTop: '2px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>Total</span>
            <span style={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>{fmt(billingTotal)}</span>
          </div>

          {/* View billing link */}
          <div style={{ padding: '0 20px 14px' }}>
            <Link to="/billing/vendor-bill"
              style={{ fontSize: 12.5, color: '#2563eb', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              View billing <Ico d={IC.extLink} size={12} sw={2} color="#2563eb" />
            </Link>
          </div>
        </Card>
      </div>

      {/* ── Footer note ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 10, background: '#fff', border: '1px solid #e5e7eb' }}>
        <Ico d={IC.info} size={14} sw={1.8} color={loading ? '#d97706' : '#16a34a'} />
        <span style={{ fontSize: 12, color: loading ? '#d97706' : '#16a34a', fontWeight: 500 }}>
          {loading ? 'Loading data from Google Sheets…' : 'Live data from Google Sheets · Refreshes on date change'}
        </span>
      </div>
    </div>
  );
}
