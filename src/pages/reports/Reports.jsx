import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FiDownload, FiRefreshCw, FiSearch, FiCalendar,
  FiUsers, FiCheckCircle, FiXCircle, FiAlertTriangle,
  FiTrendingUp, FiBarChart2, FiFileText, FiDollarSign,
  FiTool, FiActivity, FiInfo,
} from 'react-icons/fi';
import {
  fetchCenterDirectory,
  fetchFEAttendance,
  fetchJLAttendance,
  fetchFEMaster,
  fetchJLMaster,
  fetchShiftTimings,
} from '../../api/gsheet';

// ── Design tokens ──────────────────────────────────────────────
const C = {
  red: '#d0112b', redL: '#fff0f1', redB: '#fecdd3',
  bg: '#f3f4f8', card: '#ffffff', border: '#e5e7eb',
  dark: '#111827', grey: '#6b7280',
  green: '#059669', greenL: '#ecfdf5', greenB: '#a7f3d0',
  yellow: '#d97706', yellowL: '#fffbeb', yellowB: '#fde68a',
  blue: '#2563eb', blueL: '#eff6ff', blueB: '#bfdbfe',
  purple: '#7c3aed', purpleL: '#f5f3ff', purpleB: '#ddd6fe',
  orange: '#c2410c', orangeL: '#fff7ed', orangeB: '#fed7aa',
};

const TABS = [
  { key: 'attendance',  label: 'Attendance' },
  { key: 'manpower',    label: 'Manpower' },
  { key: 'billing',     label: 'Billing & Expenses' },
  { key: 'tasks',       label: 'Tasks' },
  { key: 'support',     label: 'Support' },
];

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function nDaysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ── Helpers ─────────────────────────────────────────────────────
function unique(arr) { return [...new Set(arr.filter(Boolean))]; }

function computeStatus(manual, biometric) {
  const m = manual === 'true' || manual === true;
  const b = biometric === 'true' || biometric === true;
  if (m && b) return 'Present';
  if (m) return 'Manual only';
  if (b) return 'Biometric only';
  return 'Absent';
}

// ── Tiny SVG line chart (no dep) ────────────────────────────────
function SparkLine({ data, color, fillColor, width = 480, height = 100 }) {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data, 1);
  const min = 0;
  const range = max - min || 1;
  const pad = { t: 8, b: 8, l: 4, r: 4 };
  const W = width - pad.l - pad.r;
  const H = height - pad.t - pad.b;
  const pts = data.map((v, i) => {
    const x = pad.l + (i / (data.length - 1)) * W;
    const y = pad.t + H - ((v - min) / range) * H;
    return `${x},${y}`;
  });
  const area = `M${pts[0]} ` + pts.slice(1).map(p => `L${p}`).join(' ') +
    ` L${pad.l + W},${pad.t + H} L${pad.l},${pad.t + H} Z`;
  const line = `M${pts[0]} ` + pts.slice(1).map(p => `L${p}`).join(' ');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height }} preserveAspectRatio="none">
      <path d={area} fill={fillColor} opacity="0.18" />
      <path d={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((pt, i) => {
        const [x, y] = pt.split(',').map(Number);
        return <circle key={i} cx={x} cy={y} r="3.5" fill={color} stroke="#fff" strokeWidth="1.5" />;
      })}
    </svg>
  );
}

// ── Stat card ───────────────────────────────────────────────────
function StatCard({ icon, value, label, accent, sub }) {
  return (
    <div style={{
      background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12,
      padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 16,
      boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
    }}>
      <div style={{
        width: 46, height: 46, borderRadius: 10, background: `${accent}18`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 28, fontWeight: 800, color: C.dark, lineHeight: 1 }}>{value ?? '—'}</div>
        <div style={{ fontSize: 12, color: C.grey, marginTop: 3 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: accent, marginTop: 2, fontWeight: 500 }}>{sub}</div>}
      </div>
    </div>
  );
}

// ── Progress bar ─────────────────────────────────────────────────
function ProgressBar({ label, value, max, color }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
      <span style={{ fontSize: 13, color: C.dark, width: 130, flexShrink: 0 }}>{label}</span>
      <div style={{ flex: 1, height: 8, background: '#f3f4f8', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 0.5s ease' }} />
      </div>
      <span style={{ fontSize: 13, color: C.dark, fontWeight: 600, width: 36, textAlign: 'right' }}>{value}</span>
    </div>
  );
}

// ── Filter bar ──────────────────────────────────────────────────
const inp = {
  padding: '7px 12px', borderRadius: 8, border: `1px solid ${C.border}`,
  fontSize: 13, color: C.dark, outline: 'none', background: '#fff',
  boxSizing: 'border-box', fontFamily: 'inherit',
};

function FilterBar({ filters, onChange, centers, shifts, categoryOpts, reportTypes }) {
  return (
    <div style={{
      background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12,
      padding: '14px 18px', marginBottom: 20,
      display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap',
    }}>
      {/* Report type */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <label style={{ fontSize: 11, fontWeight: 600, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Report type</label>
        <div style={{ position: 'relative' }}>
          <select style={{ ...inp, paddingRight: 28, appearance: 'none', minWidth: 170 }}
            value={filters.reportType} onChange={e => onChange('reportType', e.target.value)}>
            {reportTypes.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
          <span style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey, fontSize: 10 }}>▼</span>
        </div>
      </div>
      {/* Date from */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <label style={{ fontSize: 11, fontWeight: 600, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date range</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', fontSize: 13 }}>
          <FiCalendar size={13} color={C.grey} />
          <input type="date" style={{ border: 'none', background: 'transparent', fontSize: 13, color: C.dark, outline: 'none', fontFamily: 'inherit' }}
            value={filters.dateFrom} onChange={e => onChange('dateFrom', e.target.value)} />
          <span style={{ color: C.grey }}>–</span>
          <input type="date" style={{ border: 'none', background: 'transparent', fontSize: 13, color: C.dark, outline: 'none', fontFamily: 'inherit' }}
            value={filters.dateTo} onChange={e => onChange('dateTo', e.target.value)} />
        </div>
      </div>
      {/* Center */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <label style={{ fontSize: 11, fontWeight: 600, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Centers</label>
        <div style={{ position: 'relative' }}>
          <select style={{ ...inp, paddingRight: 28, appearance: 'none', minWidth: 140 }}
            value={filters.center} onChange={e => onChange('center', e.target.value)}>
            <option value="">All centers</option>
            {centers.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <span style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey, fontSize: 10 }}>▼</span>
        </div>
      </div>
      {/* Category */}
      {categoryOpts && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Category</label>
          <div style={{ position: 'relative' }}>
            <select style={{ ...inp, paddingRight: 28, appearance: 'none', minWidth: 140 }}
              value={filters.category} onChange={e => onChange('category', e.target.value)}>
              {categoryOpts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <span style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey, fontSize: 10 }}>▼</span>
          </div>
        </div>
      )}
      {/* Shift */}
      {shifts && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Shift</label>
          <div style={{ position: 'relative' }}>
            <select style={{ ...inp, paddingRight: 28, appearance: 'none', minWidth: 120 }}
              value={filters.shift} onChange={e => onChange('shift', e.target.value)}>
              <option value="">All shifts</option>
              {shifts.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <span style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey, fontSize: 10 }}>▼</span>
          </div>
        </div>
      )}
      {/* Generate */}
      <button onClick={() => onChange('__generate')}
        style={{
          display: 'flex', alignItems: 'center', gap: 7, padding: '8px 20px',
          borderRadius: 8, border: 'none', background: C.red, color: '#fff',
          fontWeight: 700, fontSize: 13, cursor: 'pointer',
          boxShadow: '0 2px 6px rgba(208,17,43,0.22)', alignSelf: 'flex-end',
        }}>
        <FiActivity size={14} /> Generate report
      </button>
      {/* Reset */}
      <button onClick={() => onChange('__reset')}
        style={{
          padding: '8px 14px', borderRadius: 8, border: `1px solid ${C.border}`,
          background: '#fff', color: C.grey, fontWeight: 600, fontSize: 13,
          cursor: 'pointer', alignSelf: 'flex-end',
        }}>
        Reset
      </button>
    </div>
  );
}

// ── Empty state ─────────────────────────────────────────────────
function EmptyState({ msg = 'No data available. Generate a report to see results.' }) {
  return (
    <div style={{ padding: '56px 0', textAlign: 'center', color: C.grey }}>
      <FiBarChart2 size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
      <p style={{ margin: 0, fontSize: 14 }}>{msg}</p>
    </div>
  );
}

// ── Loading spinner ──────────────────────────────────────────────
function Spinner() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '56px 0' }}>
      <div style={{ width: 36, height: 36, borderRadius: '50%', border: `4px solid ${C.border}`, borderTopColor: C.red, animation: 'rep-spin 0.7s linear infinite' }} />
    </div>
  );
}

// ── Center-wise table ────────────────────────────────────────────
function CenterTable({ rows, columns, searchable = true }) {
  const [q, setQ] = useState('');
  const filtered = q ? rows.filter(r => Object.values(r).join(' ').toLowerCase().includes(q.toLowerCase())) : rows;
  return (
    <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', marginTop: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderBottom: `1px solid ${C.border}` }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: C.dark }}>Center-wise summary</div>
        {searchable && (
          <div style={{ position: 'relative' }}>
            <FiSearch size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: C.grey }} />
            <input style={{ ...inp, paddingLeft: 32, width: 200 }} placeholder="Search by center..."
              value={q} onChange={e => setQ(e.target.value)} />
          </div>
        )}
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#f9fafb', borderBottom: `1px solid ${C.border}` }}>
              {columns.map(col => (
                <th key={col.key} style={{ padding: '10px 14px', textAlign: col.align || 'left', fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={columns.length} style={{ padding: 32, textAlign: 'center', color: C.grey }}>No records found.</td></tr>
            ) : filtered.map((row, i) => (
              <tr key={i} style={{ borderBottom: `1px solid #f3f4f6`, background: row._isTotal ? '#f9fafb' : 'transparent' }}
                onMouseEnter={e => { if (!row._isTotal) e.currentTarget.style.background = '#fafafa'; }}
                onMouseLeave={e => { if (!row._isTotal) e.currentTarget.style.background = 'transparent'; }}>
                {columns.map(col => (
                  <td key={col.key} style={{ padding: '10px 14px', color: row._isTotal ? C.dark : (col.dimmed ? C.grey : C.dark), fontWeight: row._isTotal ? 700 : (col.bold ? 600 : 400), textAlign: col.align || 'left', whiteSpace: 'nowrap' }}>
                    {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// TAB: ATTENDANCE
// ═══════════════════════════════════════════════════════════════
function AttendanceTab({ centers, shifts, onExport }) {
  const DEFAULT_FILTERS = { reportType: 'attendance_summary', dateFrom: nDaysAgo(22), dateTo: todayStr(), center: '', category: '', shift: '' };
  const [filters,   setFilters]   = useState(DEFAULT_FILTERS);
  const [data,      setData]      = useState(null);  // null = not generated yet
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');
  const [generated, setGenerated] = useState(false);

  const REPORT_TYPES = [
    { value: 'attendance_summary', label: 'Attendance summary' },
    { value: 'daily_detail',       label: 'Daily detail' },
    { value: 'mismatch_report',    label: 'Mismatch report' },
  ];
  const CATEGORIES = [
    { value: '',   label: 'All (FE & JL)' },
    { value: 'fe', label: 'FE only' },
    { value: 'jl', label: 'JL only' },
  ];

  function handleFilter(key, val) {
    if (key === '__reset') { setFilters(DEFAULT_FILTERS); setData(null); setGenerated(false); return; }
    if (key === '__generate') { generate(); return; }
    setFilters(p => ({ ...p, [key]: val }));
  }

  async function generate() {
    setLoading(true); setError(''); setGenerated(true);
    try {
      const dateFrom = filters.dateFrom;
      const dateTo   = filters.dateTo;
      // Fetch both FE and JL attendance for the range
      const [feRaw, jlRaw] = await Promise.all([
        (filters.category !== 'jl') ? fetchFEAttendance(dateFrom) : Promise.resolve([]),
        (filters.category !== 'fe') ? fetchJLAttendance(dateFrom) : Promise.resolve([]),
      ]);
      const all = [
        ...feRaw.map(r => ({ ...r, _type: 'FE' })),
        ...jlRaw.map(r => ({ ...r, _type: 'JL' })),
      ].filter(r => !filters.center || r.center === filters.center)
       .filter(r => !filters.shift  || r.shift  === filters.shift);

      const total      = all.length;
      const manual     = all.filter(r => r.manual === 'true').length;
      const biometric  = all.filter(r => r.biometric === 'true').length;
      const both       = all.filter(r => r.manual === 'true' && r.biometric === 'true').length;
      const absent     = all.filter(r => computeStatus(r.manual, r.biometric) === 'Absent').length;
      const mismatch   = all.filter(r => {
        const s = computeStatus(r.manual, r.biometric);
        return s === 'Manual only' || s === 'Biometric only';
      }).length;

      // Center-wise breakdown
      const centerMap = {};
      all.forEach(r => {
        if (!centerMap[r.center]) centerMap[r.center] = { center: r.center, fe: 0, jl: 0, manual: 0, biometric: 0, present: 0, absent: 0, mismatch: 0 };
        const c = centerMap[r.center];
        if (r._type === 'FE') c.fe++; else c.jl++;
        if (r.manual === 'true') c.manual++;
        if (r.biometric === 'true') c.biometric++;
        const st = computeStatus(r.manual, r.biometric);
        if (st === 'Present') c.present++;
        else if (st === 'Absent') c.absent++;
        else c.mismatch++;
      });
      const centerRows = Object.values(centerMap).map(c => ({
        ...c,
        expected: c.fe + c.jl,
        pct: c.fe + c.jl > 0 ? ((c.present / (c.fe + c.jl)) * 100).toFixed(1) + '%' : '0%',
      }));

      // Add total row
      if (centerRows.length > 0) {
        const tot = centerRows.reduce((acc, r) => ({
          center: 'Total', fe: acc.fe + r.fe, jl: acc.jl + r.jl,
          expected: acc.expected + r.expected, manual: acc.manual + r.manual,
          biometric: acc.biometric + r.biometric, present: acc.present + r.present,
          absent: acc.absent + r.absent, mismatch: acc.mismatch + r.mismatch,
        }), { center: '', fe: 0, jl: 0, expected: 0, manual: 0, biometric: 0, present: 0, absent: 0, mismatch: 0 });
        tot.pct = tot.expected > 0 ? ((tot.present / tot.expected) * 100).toFixed(1) + '%' : '0%';
        tot._isTotal = true;
        centerRows.push(tot);
      }

      // Trend (group by date, count present)
      const trendMap = {};
      all.forEach(r => {
        const d = r.date || dateFrom;
        if (!trendMap[d]) trendMap[d] = { present: 0, exceptions: 0 };
        if (computeStatus(r.manual, r.biometric) === 'Present') trendMap[d].present++;
        else trendMap[d].exceptions++;
      });
      const trendDates   = Object.keys(trendMap).sort();
      const trendPresent = trendDates.map(d => trendMap[d].present);
      const trendExcept  = trendDates.map(d => trendMap[d].exceptions);

      setData({ total, manual, biometric, both, absent, mismatch, centerRows, trendDates, trendPresent, trendExcept, raw: all });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function doExport() {
    if (!data?.raw?.length) return;
    const headers = ['Date', 'Employee ID', 'Name', 'Center', 'Shift', 'Type', 'Manual', 'Biometric', 'Status'];
    const rows = data.raw.map(r => [
      r.date, r.employeeId, r.name, r.center, r.shift, r._type,
      r.manual, r.biometric, computeStatus(r.manual, r.biometric),
    ]);
    onExport('Attendance', headers, rows);
  }

  const ATT_COLS = [
    { key: 'center',    label: 'Center' },
    { key: 'fe',        label: 'FE',       align: 'right' },
    { key: 'jl',        label: 'JL',       align: 'right' },
    { key: 'expected',  label: 'Expected', align: 'right' },
    { key: 'manual',    label: 'Manual',   align: 'right' },
    { key: 'biometric', label: 'Biometric',align: 'right' },
    { key: 'present',   label: 'Present',  align: 'right', bold: true },
    { key: 'absent',    label: 'Absent',   align: 'right' },
    { key: 'mismatch',  label: 'Pending / mismatch', align: 'right' },
    { key: 'pct',       label: 'Attendance %', align: 'right', render: (v) => <span style={{ fontWeight: 600, color: parseFloat(v) >= 80 ? C.green : C.red }}>{v}</span> },
  ];

  return (
    <div>
      <FilterBar filters={filters} onChange={handleFilter} centers={centers} shifts={shifts}
        reportTypes={REPORT_TYPES} categoryOpts={CATEGORIES} />

      {!generated && !loading && <EmptyState msg="Set filters and click Generate report to view attendance analytics." />}
      {loading && <Spinner />}
      {error && !loading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', borderRadius: 10, background: C.redL, border: `1px solid ${C.redB}`, color: C.red, fontSize: 13, marginBottom: 16 }}>
          <FiAlertTriangle size={14} /> {error}
        </div>
      )}

      {data && !loading && (
        <>
          {/* Stat cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 14, marginBottom: 20 }}>
            <StatCard icon={<FiUsers size={22} color={C.blue} />}      value={data.total}     label="Attendance records" accent={C.blue} />
            <StatCard icon={<FiCheckCircle size={22} color={C.green} />} value={data.both}    label="Present" accent={C.green} />
            <StatCard icon={<FiXCircle size={22} color={C.red} />}     value={data.absent}    label="Absent" accent={C.red} />
            <StatCard icon={<FiAlertTriangle size={22} color={C.yellow} />} value={data.mismatch} label="Pending / mismatch" accent={C.yellow} />
          </div>

          {/* Trend + Verification */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 16, marginBottom: 4 }}>
            {/* Trend chart */}
            <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, padding: '18px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FiTrendingUp size={18} color={C.blue} />
                  <span style={{ fontWeight: 700, fontSize: 15, color: C.dark }}>Attendance trend</span>
                </div>
                <div style={{ display: 'flex', gap: 16, fontSize: 12 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><span style={{ width: 12, height: 3, background: C.green, display: 'inline-block', borderRadius: 2 }} /> Present</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><span style={{ width: 12, height: 3, background: C.red, display: 'inline-block', borderRadius: 2 }} /> Exceptions</span>
                </div>
              </div>
              {data.trendPresent.length < 2 ? (
                <div style={{ padding: '24px 0', textAlign: 'center', color: C.grey, fontSize: 13 }}>Not enough data points for trend.</div>
              ) : (
                <div style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 20 }}>
                    <SparkLine data={data.trendPresent} color={C.green} fillColor={C.green} height={120} />
                  </div>
                  <div style={{ position: 'relative', pointerEvents: 'none' }}>
                    <SparkLine data={data.trendExcept} color={C.red} fillColor={C.red} height={120} />
                  </div>
                  {/* X-axis labels */}
                  {data.trendDates.length > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: C.grey, marginTop: 4 }}>
                      {[0, Math.floor(data.trendDates.length / 2), data.trendDates.length - 1].map(i => (
                        <span key={i}>{data.trendDates[i] ? fmtDate(data.trendDates[i]).replace(/\d{4}/, '').trim() : ''}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Verification summary */}
            <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, padding: '18px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
                <FiUsers size={16} color={C.blue} />
                <span style={{ fontWeight: 700, fontSize: 15, color: C.dark }}>Verification summary</span>
              </div>
              <ProgressBar label="Manual marked"    value={data.manual}     max={data.total} color={C.red} />
              <ProgressBar label="Biometric marked" value={data.biometric}  max={data.total} color={C.red} />
              <ProgressBar label="Both verified"    value={data.both}       max={data.total} color={C.red} />
            </div>
          </div>

          {/* Center-wise table */}
          <CenterTable rows={data.centerRows} columns={ATT_COLS} />

          {/* Export row */}
          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={doExport} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
              <FiDownload size={13} /> Export this report
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// TAB: MANPOWER
// ═══════════════════════════════════════════════════════════════
function ManpowerTab({ centers, shifts, onExport }) {
  const DEFAULT_FILTERS = { reportType: 'headcount', dateFrom: nDaysAgo(30), dateTo: todayStr(), center: '', category: '', shift: '' };
  const [filters,   setFilters]   = useState(DEFAULT_FILTERS);
  const [data,      setData]      = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');
  const [generated, setGenerated] = useState(false);

  const REPORT_TYPES = [
    { value: 'headcount',   label: 'Headcount summary' },
    { value: 'active_emp',  label: 'Active employees' },
    { value: 'inactive',    label: 'Inactive / churned' },
  ];
  const CATEGORIES = [
    { value: '',   label: 'All (FE & JL)' },
    { value: 'fe', label: 'FE only' },
    { value: 'jl', label: 'JL only' },
  ];

  function handleFilter(key, val) {
    if (key === '__reset') { setFilters(DEFAULT_FILTERS); setData(null); setGenerated(false); return; }
    if (key === '__generate') { generate(); return; }
    setFilters(p => ({ ...p, [key]: val }));
  }

  async function generate() {
    setLoading(true); setError(''); setGenerated(true);
    try {
      const [feRaw, jlRaw] = await Promise.all([
        filters.category !== 'jl' ? fetchFEMaster() : Promise.resolve([]),
        filters.category !== 'fe' ? fetchJLMaster() : Promise.resolve([]),
      ]);
      const fe  = feRaw.filter(r => !filters.center || r.center === filters.center)
                       .filter(r => !filters.shift  || r.shift  === filters.shift);
      const jl  = jlRaw.filter(r => !filters.center || r.center === filters.center)
                       .filter(r => !filters.shift  || r.shift  === filters.shift);
      const all = [...fe.map(r => ({ ...r, _type: 'FE' })), ...jl.map(r => ({ ...r, _type: 'JL' }))];

      const total    = all.length;
      const active   = all.filter(r => r.status === 'Active').length;
      const inactive = all.filter(r => r.status !== 'Active').length;
      const feCount  = fe.length;
      const jlCount  = jl.length;

      // Center-wise
      const centerMap = {};
      all.forEach(r => {
        if (!centerMap[r.center]) centerMap[r.center] = { center: r.center, fe: 0, jl: 0, active: 0, inactive: 0 };
        const c = centerMap[r.center];
        if (r._type === 'FE') c.fe++; else c.jl++;
        if (r.status === 'Active') c.active++; else c.inactive++;
      });
      const centerRows = Object.values(centerMap).map(c => ({
        ...c, total: c.fe + c.jl,
        activePct: (c.fe + c.jl) > 0 ? ((c.active / (c.fe + c.jl)) * 100).toFixed(1) + '%' : '0%',
      }));
      if (centerRows.length > 0) {
        const tot = centerRows.reduce((acc, r) => ({
          center: 'Total', fe: acc.fe + r.fe, jl: acc.jl + r.jl, active: acc.active + r.active, inactive: acc.inactive + r.inactive, total: acc.total + r.total,
        }), { center: '', fe: 0, jl: 0, active: 0, inactive: 0, total: 0 });
        tot.activePct = tot.total > 0 ? ((tot.active / tot.total) * 100).toFixed(1) + '%' : '0%';
        tot._isTotal = true;
        centerRows.push(tot);
      }

      // Owner breakdown
      const ownerMap = {};
      all.forEach(r => {
        const o = r.manpowerOwner || 'Unknown';
        ownerMap[o] = (ownerMap[o] || 0) + 1;
      });

      setData({ total, active, inactive, feCount, jlCount, centerRows, ownerMap, raw: all });
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  function doExport() {
    if (!data?.raw?.length) return;
    const headers = ['Employee ID', 'Name', 'Type', 'Center', 'Shift', 'Manpower Owner', 'Status'];
    const rows = data.raw.map(r => [r.employeeId, r.name, r._type, r.center, r.shift, r.manpowerOwner, r.status]);
    onExport('Manpower', headers, rows);
  }

  const MP_COLS = [
    { key: 'center',    label: 'Center' },
    { key: 'fe',        label: 'FE',      align: 'right' },
    { key: 'jl',        label: 'JL',      align: 'right' },
    { key: 'total',     label: 'Total',   align: 'right', bold: true },
    { key: 'active',    label: 'Active',  align: 'right', render: v => <span style={{ color: C.green, fontWeight: 600 }}>{v}</span> },
    { key: 'inactive',  label: 'Inactive',align: 'right', render: v => <span style={{ color: C.red }}>{v}</span> },
    { key: 'activePct', label: 'Active %',align: 'right', render: v => <span style={{ fontWeight: 600, color: parseFloat(v) >= 80 ? C.green : C.yellow }}>{v}</span> },
  ];

  return (
    <div>
      <FilterBar filters={filters} onChange={handleFilter} centers={centers} shifts={shifts}
        reportTypes={REPORT_TYPES} categoryOpts={CATEGORIES} />

      {!generated && !loading && <EmptyState msg="Set filters and click Generate report to view manpower analytics." />}
      {loading && <Spinner />}
      {error && !loading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', borderRadius: 10, background: C.redL, border: `1px solid ${C.redB}`, color: C.red, fontSize: 13 }}>
          <FiAlertTriangle size={14} /> {error}
        </div>
      )}

      {data && !loading && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))', gap: 14, marginBottom: 20 }}>
            <StatCard icon={<FiUsers size={22} color={C.blue} />}       value={data.total}    label="Total headcount"   accent={C.blue} />
            <StatCard icon={<FiCheckCircle size={22} color={C.green} />} value={data.active}  label="Active employees"  accent={C.green} />
            <StatCard icon={<FiXCircle size={22} color={C.red} />}      value={data.inactive} label="Inactive employees" accent={C.red} />
            <StatCard icon={<FiUsers size={22} color={C.purple} />}     value={data.feCount}  label="Field Executives"  accent={C.purple} sub={`${data.jlCount} JL`} />
          </div>

          {/* Manpower owner breakdown */}
          {Object.keys(data.ownerMap).length > 0 && (
            <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, padding: '18px 20px', marginBottom: 4 }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: C.dark, marginBottom: 16 }}>Manpower owner breakdown</div>
              {Object.entries(data.ownerMap).sort((a, b) => b[1] - a[1]).map(([owner, count]) => (
                <ProgressBar key={owner} label={owner} value={count} max={data.total} color={C.blue} />
              ))}
            </div>
          )}

          <CenterTable rows={data.centerRows} columns={MP_COLS} />
          <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={doExport} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
              <FiDownload size={13} /> Export this report
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// TAB: BILLING & EXPENSES  (structure-only — no billing API yet)
// ═══════════════════════════════════════════════════════════════
function BillingTab({ centers, onExport }) {
  const DEFAULT_FILTERS = { reportType: 'billing_summary', dateFrom: nDaysAgo(30), dateTo: todayStr(), center: '', category: '', shift: '' };
  const [filters,   setFilters]   = useState(DEFAULT_FILTERS);
  const [generated, setGenerated] = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [data,      setData]      = useState(null);
  const [error,     setError]     = useState('');

  const REPORT_TYPES = [
    { value: 'billing_summary', label: 'Billing summary' },
    { value: 'vendor_bills',    label: 'Vendor bills' },
    { value: 'other_expenses',  label: 'Other expenses' },
  ];
  const CATEGORIES = [
    { value: '',        label: 'All categories' },
    { value: 'vendor',  label: 'Vendor bills' },
    { value: 'expense', label: 'Other expenses' },
  ];

  function handleFilter(key, val) {
    if (key === '__reset') { setFilters(DEFAULT_FILTERS); setData(null); setGenerated(false); return; }
    if (key === '__generate') { generate(); return; }
    setFilters(p => ({ ...p, [key]: val }));
  }

  async function generate() {
    setLoading(true); setError(''); setGenerated(true);
    try {
      // Billing API not yet wired — show empty state gracefully
      setData({ empty: true });
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div>
      <FilterBar filters={filters} onChange={handleFilter} centers={centers} shifts={null}
        reportTypes={REPORT_TYPES} categoryOpts={CATEGORIES} />

      {!generated && !loading && <EmptyState msg="Set filters and click Generate report to view billing analytics." />}
      {loading && <Spinner />}
      {error && !loading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', borderRadius: 10, background: C.redL, border: `1px solid ${C.redB}`, color: C.red, fontSize: 13 }}>
          <FiAlertTriangle size={14} /> {error}
        </div>
      )}
      {data && !loading && (
        <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, padding: '36px 24px', textAlign: 'center', color: C.grey }}>
          <FiDollarSign size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
          <p style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 600, color: C.dark }}>Billing data not connected</p>
          <p style={{ margin: 0, fontSize: 13 }}>Connect the billing Google Sheet to generate expense reports.</p>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// TAB: TASKS
// ═══════════════════════════════════════════════════════════════
function TasksTab({ centers, onExport }) {
  const DEFAULT_FILTERS = { reportType: 'tasks_summary', dateFrom: nDaysAgo(30), dateTo: todayStr(), center: '', category: '', shift: '' };
  const [filters,   setFilters]   = useState(DEFAULT_FILTERS);
  const [generated, setGenerated] = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [data,      setData]      = useState(null);
  const [error,     setError]     = useState('');

  const REPORT_TYPES = [
    { value: 'tasks_summary',  label: 'Tasks summary' },
    { value: 'overdue',        label: 'Overdue tasks' },
    { value: 'completed',      label: 'Completed tasks' },
  ];
  const CATEGORIES = [
    { value: '',           label: 'All categories' },
    { value: 'Daily',      label: 'Daily' },
    { value: 'Weekly',     label: 'Weekly' },
    { value: 'Monthly',    label: 'Monthly' },
    { value: 'Temporary',  label: 'Temporary' },
  ];

  function handleFilter(key, val) {
    if (key === '__reset') { setFilters(DEFAULT_FILTERS); setData(null); setGenerated(false); return; }
    if (key === '__generate') { generate(); return; }
    setFilters(p => ({ ...p, [key]: val }));
  }

  async function generate() {
    setLoading(true); setError(''); setGenerated(true);
    try {
      setData({ empty: true });
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div>
      <FilterBar filters={filters} onChange={handleFilter} centers={centers} shifts={null}
        reportTypes={REPORT_TYPES} categoryOpts={CATEGORIES} />

      {!generated && !loading && <EmptyState msg="Set filters and click Generate report to view tasks analytics." />}
      {loading && <Spinner />}
      {error && !loading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', borderRadius: 10, background: C.redL, border: `1px solid ${C.redB}`, color: C.red, fontSize: 13 }}>
          <FiAlertTriangle size={14} /> {error}
        </div>
      )}
      {data && !loading && (
        <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, padding: '36px 24px', textAlign: 'center', color: C.grey }}>
          <FiTool size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
          <p style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 600, color: C.dark }}>Tasks data not connected</p>
          <p style={{ margin: 0, fontSize: 13 }}>Connect the task tracker Google Sheet to generate task reports.</p>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// TAB: SUPPORT
// ═══════════════════════════════════════════════════════════════
function SupportTab({ centers, onExport }) {
  const DEFAULT_FILTERS = { reportType: 'support_summary', dateFrom: nDaysAgo(30), dateTo: todayStr(), center: '', category: '', shift: '' };
  const [filters,   setFilters]   = useState(DEFAULT_FILTERS);
  const [generated, setGenerated] = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [data,      setData]      = useState(null);
  const [error,     setError]     = useState('');

  const REPORT_TYPES = [
    { value: 'support_summary', label: 'Support summary' },
    { value: 'open_tickets',    label: 'Open tickets' },
    { value: 'resolved',        label: 'Resolved tickets' },
  ];
  const CATEGORIES = [
    { value: '',   label: 'All (FE & JL)' },
    { value: 'fe', label: 'FE support' },
    { value: 'jl', label: 'JL support' },
  ];

  function handleFilter(key, val) {
    if (key === '__reset') { setFilters(DEFAULT_FILTERS); setData(null); setGenerated(false); return; }
    if (key === '__generate') { generate(); return; }
    setFilters(p => ({ ...p, [key]: val }));
  }

  async function generate() {
    setLoading(true); setError(''); setGenerated(true);
    try {
      setData({ empty: true });
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div>
      <FilterBar filters={filters} onChange={handleFilter} centers={centers} shifts={null}
        reportTypes={REPORT_TYPES} categoryOpts={CATEGORIES} />

      {!generated && !loading && <EmptyState msg="Set filters and click Generate report to view support analytics." />}
      {loading && <Spinner />}
      {error && !loading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', borderRadius: 10, background: C.redL, border: `1px solid ${C.redB}`, color: C.red, fontSize: 13 }}>
          <FiAlertTriangle size={14} /> {error}
        </div>
      )}
      {data && !loading && (
        <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, padding: '36px 24px', textAlign: 'center', color: C.grey }}>
          <FiFileText size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
          <p style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 600, color: C.dark }}>Support data not connected</p>
          <p style={{ margin: 0, fontSize: 13 }}>Connect the support Google Sheet to generate helpdesk reports.</p>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════
export default function Reports() {
  const [activeTab, setActiveTab]   = useState('attendance');
  const [centers,   setCenters]     = useState([]);
  const [shifts,    setShifts]      = useState([]);
  const [metaLoading, setMetaLoading] = useState(true);

  useEffect(() => {
    setMetaLoading(true);
    Promise.all([fetchCenterDirectory(), fetchShiftTimings()])
      .then(([cArr, sArr]) => {
        setCenters(unique(cArr.map(c => c.name)));
        setShifts(unique(sArr.map(s => s.shift)));
      })
      .catch(() => {})
      .finally(() => setMetaLoading(false));
  }, []);

  // ── CSV / Excel export ──────────────────────────────────────
  function exportCSV(tabName, headers, rows) {
    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `${tabName}_Report_${todayStr()}.csv`;
    a.click();
  }

  function exportExcel(tabName, headers, rows) {
    // Simple TSV in .xls format (opens in Excel)
    const tsv = [headers.join('\t'), ...rows.map(r => r.join('\t'))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([tsv], { type: 'application/vnd.ms-excel' }));
    a.download = `${tabName}_Report_${todayStr()}.xls`;
    a.click();
  }

  const tabProps = { centers, shifts, onExport: exportCSV };

  return (
    <div style={{ background: C.bg, minHeight: '100%' }}>
      <style>{`@keyframes rep-spin { to { transform: rotate(360deg); } }`}</style>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: C.dark }}>Reports &amp; Analytics</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: C.grey }}>Generate and export operational reports across centers.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => exportCSV('Report', ['No data'], [[]])}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
            <FiDownload size={14} /> Export CSV
          </button>
          <button
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: 'none', background: C.red, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 6px rgba(208,17,43,0.22)' }}>
            <FiDownload size={14} /> Export Excel
          </button>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
        {/* Tab switcher */}
        <div style={{ display: 'flex', borderBottom: `1px solid ${C.border}`, overflowX: 'auto' }}>
          {TABS.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '13px 24px', fontSize: 14, fontWeight: activeTab === tab.key ? 700 : 500,
                color: activeTab === tab.key ? C.red : C.grey,
                background: 'transparent', border: 'none', cursor: 'pointer',
                borderBottom: activeTab === tab.key ? `2.5px solid ${C.red}` : '2.5px solid transparent',
                marginBottom: '-1px', transition: 'color 0.15s', whiteSpace: 'nowrap',
              }}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div style={{ padding: '20px 20px 24px' }}>
          {metaLoading ? (
            <Spinner />
          ) : (
            <>
              {activeTab === 'attendance' && <AttendanceTab {...tabProps} />}
              {activeTab === 'manpower'   && <ManpowerTab   {...tabProps} />}
              {activeTab === 'billing'    && <BillingTab    centers={centers} onExport={exportCSV} />}
              {activeTab === 'tasks'      && <TasksTab      centers={centers} onExport={exportCSV} />}
              {activeTab === 'support'    && <SupportTab    centers={centers} onExport={exportCSV} />}
            </>
          )}
        </div>
      </div>

      {/* ── Footer note ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 14, fontSize: 12, color: C.grey }}>
        <FiInfo size={12} />
        <span>Data sourced from Google Sheets. Reports reflect live sheet data at time of generation.</span>
      </div>
    </div>
  );
}
