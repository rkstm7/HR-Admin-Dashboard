import { useState, useEffect, useCallback, useRef } from 'react';
import {
  FiSearch, FiDownload, FiChevronDown, FiChevronLeft, FiChevronRight,
  FiEye, FiCheck, FiX, FiUsers, FiCheckCircle, FiAlertTriangle,
} from 'react-icons/fi';
import { fetchResolvedRequests } from '../../api/gsheet';

// ── Design tokens ────────────────────────────────────────────────
const C = {
  red: '#d0112b', redL: '#fff0f1', redB: '#fecdd3',
  bg: '#f3f4f8', border: '#e5e7eb',
  dark: '#111827', grey: '#6b7280',
  green: '#059669', greenL: '#ecfdf5', greenB: '#a7f3d0',
  yellow: '#d97706', yellowL: '#fffbeb', yellowB: '#fde68a',
  blue: '#2563eb', blueL: '#eff6ff', blueB: '#bfdbfe',
  purple: '#7c3aed', purpleL: '#f5f3ff', purpleB: '#ddd6fe',
  orange: '#c2410c', orangeL: '#ffedd5', orangeB: '#fed7aa',
};

const PAGE_SIZE = 6;
const inp = {
  width: '100%', padding: '8px 12px', borderRadius: 8,
  border: `1px solid ${C.border}`, fontSize: 13, color: C.dark,
  outline: 'none', background: '#fff', boxSizing: 'border-box', fontFamily: 'inherit',
};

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

function Modal({ open, onClose, children, maxWidth = 480 }) {
  const ref = useRef();
  useEffect(() => {
    if (!open) return;
    const h = e => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(17,24,39,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div ref={ref} style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth, boxShadow: '0 20px 60px rgba(0,0,0,0.18)', maxHeight: '90vh', overflowY: 'auto' }}>
        {children}
      </div>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────────
function TypeBadge({ type }) {
  const isFE = type === 'FE';
  return <span style={{ padding: '2px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: isFE ? C.purpleL : C.blueL, color: isFE ? C.purple : C.blue, border: `1px solid ${isFE ? C.purpleB : C.blueB}` }}>{type}</span>;
}

// Resolution badge — green pill with checkmark icon
function ResolutionBadge({ label }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: C.greenL, color: C.green, border: `1px solid ${C.greenB}`, whiteSpace: 'nowrap' }}>
      <FiCheckCircle size={11} /> {label}
    </span>
  );
}

function Pagination({ page, total, perPage, onChange }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const start = (page - 1) * perPage + 1;
  const end   = Math.min(page * perPage, total);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: `1px solid ${C.border}`, fontSize: 13, color: C.grey }}>
      <span>Showing {total === 0 ? 0 : start}–{end} of {total}</span>
      <div style={{ display: 'flex', gap: 4 }}>
        <button onClick={() => onChange(page - 1)} disabled={page <= 1}
          style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${C.border}`, background: '#f9fafb', cursor: page <= 1 ? 'not-allowed' : 'pointer', color: page <= 1 ? '#d1d5db' : C.dark, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FiChevronLeft size={14} />
        </button>
        <span className="rr-pagination-pages" style={{ display: 'flex', gap: 4 }}>
          {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
            <button key={p} onClick={() => onChange(p)}
              style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${p === page ? C.red : C.border}`, background: p === page ? C.red : '#f9fafb', color: p === page ? '#fff' : C.dark, cursor: 'pointer', fontWeight: p === page ? 700 : 400, fontSize: 13 }}>
              {p}
            </button>
          ))}
        </span>
        <button onClick={() => onChange(page + 1)} disabled={page >= pages}
          style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${C.border}`, background: '#f9fafb', cursor: page >= pages ? 'not-allowed' : 'pointer', color: page >= pages ? '#d1d5db' : C.dark, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FiChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

function ViewModal({ open, onClose, record }) {
  if (!record) return null;
  const rows = [
    ['Request ID', record.requestId], ['Employee Name', record.employeeName],
    ['Type', record.type], ['Center', record.center],
    ['Attendance Date', record.attendanceDate], ['Issue', record.issue],
    ['Resolution', record.resolution], ['Resolved On', record.resolvedOn],
    ['Resolved By', record.resolvedBy || '—'], ['Remarks', record.remarks || '—'],
  ];
  return (
    <Modal open={open} onClose={onClose} maxWidth={460}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: C.dark }}>Resolved Request</h2>
            <span style={{ padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: C.greenL, color: C.green, border: `1px solid ${C.greenB}` }}>Resolved</span>
          </div>
          <p style={{ margin: '3px 0 0', fontSize: 12, color: C.grey }}>{record.requestId}</p>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: C.grey, lineHeight: 1 }}>&times;</button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: `1px solid #f3f4f6` }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.grey }}>{k}</span>
            <span style={{ fontSize: 13, color: C.dark, fontWeight: 500, textAlign: 'right', maxWidth: '60%' }}>
              {k === 'Type' ? <TypeBadge type={v} /> : k === 'Resolution' ? <ResolutionBadge label={v} /> : v}
            </span>
          </div>
        ))}
      </div>
    </Modal>
  );
}

// ── Main Page ────────────────────────────────────────────────────
export default function ResolvedRequests() {
  const [requests, setRequests] = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [activeTab, setActiveTab] = useState('all'); // all | fe | jl
  const [search,   setSearch]   = useState('');
  const [fCenter,  setFCenter]  = useState('');
  const [fIssue,   setFIssue]   = useState('');
  const [fDate,    setFDate]    = useState('');
  const [page,     setPage]     = useState(1);
  const [viewRec,  setViewRec]  = useState(null);
  const { toasts, push } = useToast();

  async function load() {
    setLoading(true); setError('');
    try {
      const data = await fetchResolvedRequests();
      setRequests(data);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  useEffect(() => { setPage(1); }, [search, fCenter, fIssue, fDate, activeTab]);

  const centers = [...new Set(requests.map(r => r.center).filter(Boolean))];
  const issues  = [...new Set(requests.map(r => r.issue).filter(Boolean))];

  const filtered = requests.filter(r => {
    const q = search.toLowerCase();
    if (activeTab === 'fe' && r.type !== 'FE') return false;
    if (activeTab === 'jl' && r.type !== 'JL') return false;
    if (fCenter && r.center !== fCenter) return false;
    if (fIssue  && r.issue  !== fIssue)  return false;
    if (q && !r.requestId?.toLowerCase().includes(q) && !r.employeeName?.toLowerCase().includes(q)) return false;
    return true;
  });

  const paged   = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const total   = requests.length;
  const feCount = requests.filter(r => r.type === 'FE').length;
  const jlCount = requests.filter(r => r.type === 'JL').length;

  function exportCSV() {
    if (!filtered.length) { push('No data to export.', 'error'); return; }
    const headers = ['requestId', 'employeeName', 'type', 'center', 'issue', 'resolution', 'resolvedOn', 'resolvedBy'];
    const csv = [headers.join(','), ...filtered.map(r => headers.map(h => `"${(r[h] || '').toString().replace(/"/g, '""')}"`).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `Resolved_Requests_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    push('CSV exported.');
  }

  const COLS = [
    { label: 'Request ID' }, { label: 'Employee Name' }, { label: 'Type' },
    { label: 'Center' }, { label: 'Issue' }, { label: 'Resolution' },
    { label: 'Resolved On', className: 'rr-col-resolved-on' },
    { label: 'Resolved By' }, { label: 'Action' },
  ];

  return (
    <div style={{ background: C.bg, minHeight: '100%' }}>
      <style>{`
        @keyframes spin{to{transform:rotate(360deg)}}
        .rr-col-resolved-on { display: table-cell; }
        @media (max-width: 639px) {
          .rr-col-resolved-on { display: none !important; }
          .rr-pagination-pages { display: none !important; }
        }
      `}</style>

      {/* ── Page header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: C.dark }}>Resolved Requests</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: C.grey }}>Review completed attendance complaints and resolution history.</p>
        </div>
        <button onClick={exportCSV}
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
          <FiDownload size={14} /> Export CSV
        </button>
      </div>

      {/* ── Stat cards (3 cards) ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px,1fr))', gap: 14, marginBottom: 20 }}>
        {[
          { icon: <FiCheckCircle size={20} color={C.purple} />, accent: C.purple, value: total,   label: 'Total resolved' },
          { icon: <FiUsers size={20} color={C.blue} />,         accent: C.blue,   value: feCount, label: 'FE resolved' },
          { icon: <FiUsers size={20} color={C.orange} />,       accent: C.orange, value: jlCount, label: 'JL resolved' },
        ].map(({ icon, accent, value, label }) => (
          <div key={label} style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: `${accent}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</div>
            <div>
              <div style={{ fontSize: 26, fontWeight: 800, color: C.dark, lineHeight: 1 }}>{value}</div>
              <div style={{ fontSize: 12, color: C.grey, marginTop: 2 }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Main card ── */}
      <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>

        {/* Card header + tabs */}
        <div style={{ padding: '18px 20px 0' }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700, color: C.dark }}>Resolution history</h2>
          <div style={{ display: 'flex', borderBottom: `1px solid ${C.border}`, gap: 2 }}>
            {[['all', 'All requests'], ['fe', 'FE requests'], ['jl', 'JL requests']].map(([key, label]) => (
              <button key={key} onClick={() => setActiveTab(key)}
                style={{ padding: '9px 20px', fontSize: 13.5, fontWeight: activeTab === key ? 700 : 500, color: activeTab === key ? C.red : C.grey, background: 'transparent', border: 'none', cursor: 'pointer', borderBottom: activeTab === key ? `2.5px solid ${C.red}` : '2.5px solid transparent', marginBottom: '-1px', transition: 'color 0.15s', whiteSpace: 'nowrap' }}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div style={{ padding: '14px 16px', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', borderBottom: `1px solid ${C.border}` }}>
          <div style={{ position: 'relative', flex: '1 1 100%', maxWidth: 280 }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiSearch size={14} /></span>
            <input style={{ ...inp, paddingLeft: 32 }} placeholder="Search request ID or employee name" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {[
            [fCenter, setFCenter, 'All centers', centers],
            [fIssue,  setFIssue,  'All issue types', issues],
          ].map(([val, fn, ph, opts]) => (
            <div key={ph} style={{ position: 'relative', flex: '0 1 160px' }}>
              <select value={val} onChange={e => fn(e.target.value)} style={{ ...inp, appearance: 'none', paddingRight: 30 }}>
                <option value="">{ph}</option>
                {opts.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
              <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
            </div>
          ))}
          <div style={{ position: 'relative', flex: '0 1 150px' }}>
            <select value={fDate} onChange={e => setFDate(e.target.value)} style={{ ...inp, appearance: 'none', paddingRight: 30 }}>
              <option value="">Last 7 days</option>
              <option value="today">Today</option>
              <option value="last_30">Last 30 days</option>
              <option value="all_time">All time</option>
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>
        </div>

        {loading && <div style={{ display: 'flex', justifyContent: 'center', padding: '64px 0' }}><div style={{ width: 36, height: 36, borderRadius: '50%', border: `4px solid ${C.border}`, borderTopColor: C.red, animation: 'spin 0.7s linear infinite' }} /></div>}
        {!loading && error && <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 18px', margin: 16, borderRadius: 10, background: '#fef2f2', border: `1px solid ${C.redB}`, color: C.red, fontSize: 13 }}><FiAlertTriangle size={15} /> {error}</div>}

        {!loading && !error && (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f9fafb', borderBottom: `1px solid ${C.border}` }}>
                    {COLS.map(h => <th key={h.label} className={h.className || ''} style={{ padding: '11px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>{h.label}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {paged.length === 0 ? (
                    <tr><td colSpan={COLS.length}>
                      <div style={{ padding: '56px 24px', textAlign: 'center' }}>
                        <div style={{ width: 48, height: 48, borderRadius: 12, background: C.greenL, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                          <FiCheckCircle size={22} color={C.green} />
                        </div>
                        <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: C.dark }}>No resolved requests yet</p>
                        <p style={{ margin: '4px 0 0', fontSize: 12, color: C.grey }}>
                          {search || fCenter || fIssue ? 'Try adjusting your filters.' : 'Resolved requests will appear here once tickets are closed.'}
                        </p>
                      </div>
                    </td></tr>
                  ) : paged.map((r, i) => (
                    <tr key={r.requestId + i}
                      style={{ borderBottom: `1px solid #f3f4f6`, transition: 'background 0.1s' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontSize: 12, color: C.dark, fontWeight: 600 }}>{r.requestId}</td>
                      <td style={{ padding: '10px 14px', fontWeight: 500, color: C.dark }}>{r.employeeName}</td>
                      <td style={{ padding: '10px 14px' }}><TypeBadge type={r.type} /></td>
                      <td style={{ padding: '10px 14px', color: C.grey }}>{r.center}</td>
                      <td style={{ padding: '10px 14px', color: C.grey }}>{r.issue}</td>
                      <td style={{ padding: '10px 14px' }}><ResolutionBadge label={r.resolution || 'Resolved'} /></td>
                      <td className="rr-col-resolved-on" style={{ padding: '10px 14px', color: C.grey, whiteSpace: 'nowrap' }}>{r.resolvedOn}</td>
                      <td style={{ padding: '10px 14px', color: C.grey }}>{r.resolvedBy}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <button onClick={() => setViewRec(r)}
                          style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: `1px solid ${C.border}`, background: '#f9fafb', cursor: 'pointer', fontSize: 12, color: C.grey, fontWeight: 500 }}>
                          <FiEye size={12} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} total={filtered.length} perPage={PAGE_SIZE} onChange={setPage} />
          </>
        )}
      </div>

      <ViewModal open={!!viewRec} onClose={() => setViewRec(null)} record={viewRec} />
      <Toasts toasts={toasts} />
    </div>
  );
}
