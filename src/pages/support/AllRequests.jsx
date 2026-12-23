import { useState, useEffect, useCallback, useRef } from 'react';
import {
  FiSearch, FiDownload, FiChevronDown, FiChevronLeft, FiChevronRight,
  FiEye, FiCheck, FiX, FiUsers, FiClock, FiRefreshCw, FiCheckCircle,
  FiLink, FiAlertTriangle, FiFilter,
} from 'react-icons/fi';
import {
  fetchSupportRequests,
  resolveSupportRequest,
} from '../../api/gsheet';

// ── Design tokens (matches rest of app) ─────────────────────────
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
        <div key={t.id} style={{
          display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px',
          borderRadius: 10, minWidth: 220, fontSize: 13, fontWeight: 500,
          boxShadow: '0 4px 16px rgba(0,0,0,0.10)',
          background: t.type === 'success' ? C.greenL : '#fef2f2',
          border: `1px solid ${t.type === 'success' ? C.greenB : C.redB}`,
          color: t.type === 'success' ? C.green : C.red,
        }}>
          {t.type === 'success' ? <FiCheck size={14} /> : <FiX size={14} />} {t.msg}
        </div>
      ))}
    </div>
  );
}

// ── Modal ────────────────────────────────────────────────────────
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

// ── Status badge ─────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    'Pending':     { bg: C.yellowL, color: C.yellow, border: C.yellowB },
    'In progress': { bg: C.blueL,   color: C.blue,   border: C.blueB },
    'Resolved':    { bg: C.greenL,  color: C.green,  border: C.greenB },
  };
  const s = map[status] || { bg: '#f3f4f6', color: C.grey, border: C.border };
  return (
    <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: s.bg, color: s.color, border: `1px solid ${s.border}`, whiteSpace: 'nowrap' }}>
      {status}
    </span>
  );
}

// ── Type badge (FE / JL) ─────────────────────────────────────────
function TypeBadge({ type }) {
  const isFE = type === 'FE';
  return (
    <span style={{ padding: '2px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: isFE ? C.purpleL : C.blueL, color: isFE ? C.purple : C.blue, border: `1px solid ${isFE ? C.purpleB : C.blueB}` }}>
      {type}
    </span>
  );
}

// ── Pagination ───────────────────────────────────────────────────
function Pagination({ page, total, perPage, onChange }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const start = (page - 1) * perPage + 1;
  const end   = Math.min(page * perPage, total);
  const pageNums = Array.from({ length: pages }, (_, i) => i + 1);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: `1px solid ${C.border}`, fontSize: 13, color: C.grey }}>
      <span>Showing {total === 0 ? 0 : start}–{end} of {total}</span>
      <div style={{ display: 'flex', gap: 4 }}>
        <button onClick={() => onChange(page - 1)} disabled={page <= 1}
          style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${C.border}`, background: '#f9fafb', cursor: page <= 1 ? 'not-allowed' : 'pointer', color: page <= 1 ? '#d1d5db' : C.dark, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FiChevronLeft size={14} />
        </button>
        <span className="ar-pagination-pages" style={{ display: 'flex', gap: 4 }}>
          {pageNums.map(p => (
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

// ── View Request Modal ───────────────────────────────────────────
function ViewModal({ open, onClose, record }) {
  if (!record) return null;
  const rows = [
    ['Request ID',      record.requestId],
    ['Employee Name',   record.employeeName],
    ['Employee ID',     record.employeeId],
    ['Type',            record.type],
    ['Center',          record.center],
    ['Attendance Date', record.attendanceDate],
    ['Issue',           record.issue],
    ['Status',          record.status],
    ['Submitted On',    record.submittedOn],
    ['Remarks',         record.remarks || '—'],
  ];
  return (
    <Modal open={open} onClose={onClose} maxWidth={460}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: C.dark }}>Request Details</h2>
          <p style={{ margin: '3px 0 0', fontSize: 12, color: C.grey }}>{record.requestId}</p>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: C.grey, lineHeight: 1 }}>&times;</button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: `1px solid #f3f4f6` }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.grey }}>{k}</span>
            <span style={{ fontSize: 13, color: C.dark, fontWeight: 500, textAlign: 'right', maxWidth: '60%' }}>
              {k === 'Status' ? <StatusBadge status={v} /> : k === 'Type' ? <TypeBadge type={v} /> : v}
            </span>
          </div>
        ))}
      </div>
    </Modal>
  );
}

// ── Resolve Modal ────────────────────────────────────────────────
function ResolveModal({ open, onClose, record, onResolve }) {
  const [remarks, setRemarks] = useState('');
  const [saving,  setSaving]  = useState(false);

  useEffect(() => { if (open) setRemarks(''); }, [open]);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try { await onResolve(record, remarks); onClose(); }
    finally { setSaving(false); }
  }

  if (!record) return null;
  return (
    <Modal open={open} onClose={onClose} maxWidth={420}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: C.dark }}>Resolve Request</h2>
          <p style={{ margin: '3px 0 0', fontSize: 12, color: C.grey }}>{record.requestId} · {record.employeeName}</p>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: C.grey, lineHeight: 1 }}>&times;</button>
      </div>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 6 }}>
            Resolution remarks <span style={{ color: C.red }}>*</span>
          </label>
          <textarea
            value={remarks}
            onChange={e => setRemarks(e.target.value)}
            placeholder="Describe how this was resolved…"
            rows={4}
            required
            style={{ ...inp, resize: 'vertical', minHeight: 90 }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 11px', borderRadius: 8, background: C.greenL, border: `1px solid ${C.greenB}`, fontSize: 12, color: C.green }}>
          <FiCheckCircle size={13} /> Marking as resolved will update the request status permanently.
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" onClick={onClose}
            style={{ flex: 1, padding: '10px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontWeight: 600, cursor: 'pointer', fontSize: 14 }}>
            Cancel
          </button>
          <button type="submit" disabled={saving}
            style={{ flex: 1, padding: '10px', borderRadius: 8, border: 'none', background: saving ? C.greenB : C.green, color: '#fff', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontSize: 14 }}>
            {saving ? 'Saving…' : 'Mark Resolved'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── Main Page ────────────────────────────────────────────────────
export default function AllRequests() {
  const [requests,   setRequests]   = useState([]);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');
  const [activeTab,  setActiveTab]  = useState('all');   // all | fe | jl
  const [search,     setSearch]     = useState('');
  const [fCenter,    setFCenter]    = useState('');
  const [fIssue,     setFIssue]     = useState('');
  const [fStatus,    setFStatus]    = useState('');
  const [fDate,      setFDate]      = useState('');
  const [page,       setPage]       = useState(1);
  const [viewRec,    setViewRec]    = useState(null);
  const [resolveRec, setResolveRec] = useState(null);
  const { toasts, push } = useToast();

  // ── Load ──
  async function load() {
    setLoading(true); setError('');
    try {
      const data = await fetchSupportRequests();
      setRequests(data);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  useEffect(() => { setPage(1); }, [search, fCenter, fIssue, fStatus, fDate, activeTab]);

  // ── Derived ──
  const centers = [...new Set(requests.map(r => r.center).filter(Boolean))];
  const issues  = [...new Set(requests.map(r => r.issue).filter(Boolean))];

  const filtered = requests.filter(r => {
    const q = search.toLowerCase();
    if (activeTab === 'fe' && r.type !== 'FE') return false;
    if (activeTab === 'jl' && r.type !== 'JL') return false;
    if (fCenter && r.center  !== fCenter)  return false;
    if (fIssue  && r.issue   !== fIssue)   return false;
    if (fStatus && r.status  !== fStatus)  return false;
    if (fDate   && r.attendanceDate !== fDate) return false;
    if (q && !r.requestId?.toLowerCase().includes(q) && !r.employeeName?.toLowerCase().includes(q)) return false;
    return true;
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Stats
  const total      = requests.length;
  const pending    = requests.filter(r => r.status === 'Pending').length;
  const inProgress = requests.filter(r => r.status === 'In progress').length;
  const resolved   = requests.filter(r => r.status === 'Resolved').length;

  // ── Handlers ──
  async function handleResolve(record, remarks) {
    await resolveSupportRequest(record.requestId, remarks);
    push(`Request ${record.requestId} marked as resolved.`);
    load();
  }

  function exportCSV() {
    if (!filtered.length) { push('No data to export.', 'error'); return; }
    const headers = ['requestId', 'employeeName', 'employeeId', 'type', 'center', 'attendanceDate', 'issue', 'status', 'submittedOn'];
    const csv = [
      headers.join(','),
      ...filtered.map(r => headers.map(h => `"${(r[h] || '').toString().replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `Support_Requests_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    push('CSV exported.');
  }

  const TABLE_COLS = [
    { label: 'Request ID' }, { label: 'Employee Name' }, { label: 'Type' },
    { label: 'Center' }, { label: 'Attendance Date', className: 'ar-col-submitted' },
    { label: 'Issue' }, { label: 'Status' }, { label: 'Actions' },
  ];

  return (
    <div style={{ background: C.bg, minHeight: '100%' }}>
      <style>{`
        @keyframes spin{to{transform:rotate(360deg)}}
        .ar-col-submitted { display: table-cell; }
        @media (max-width: 639px) {
          .ar-col-submitted { display: none !important; }
          .ar-pagination-pages { display: none !important; }
        }
      `}</style>

      {/* ── Page header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: C.dark }}>All Requests</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: C.grey }}>Review and resolve attendance complaints from FE and JL.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={exportCSV}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
            <FiDownload size={14} /> Export CSV
          </button>
          <button
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: 'none', background: C.red, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 6px rgba(208,17,43,0.22)' }}>
            <FiLink size={14} /> Public Links
          </button>
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px,1fr))', gap: 14, marginBottom: 20 }}>
        {[
          { icon: <FiUsers size={20} color={C.blue} />,        accent: C.blue,   value: total,      label: 'Total requests' },
          { icon: <FiClock size={20} color={C.yellow} />,      accent: C.yellow, value: pending,    label: 'Pending' },
          { icon: <FiRefreshCw size={20} color={C.blue} />,    accent: C.blue,   value: inProgress, label: 'In progress' },
          { icon: <FiCheckCircle size={20} color={C.green} />, accent: C.green,  value: resolved,   label: 'Resolved' },
        ].map(({ icon, accent, value, label }) => (
          <div key={label} style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: `${accent}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {icon}
            </div>
            <div>
              <div style={{ fontSize: 26, fontWeight: 800, color: C.dark, lineHeight: 1 }}>{value}</div>
              <div style={{ fontSize: 12, color: C.grey, marginTop: 2 }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Main card ── */}
      <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>

        {/* Card header */}
        <div style={{ padding: '18px 20px 0' }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700, color: C.dark }}>Attendance support requests</h2>

          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: `1px solid ${C.border}`, gap: 2 }}>
            {[['all', 'All requests'], ['fe', 'FE'], ['jl', 'JL']].map(([key, label]) => (
              <button key={key} onClick={() => setActiveTab(key)}
                style={{ padding: '9px 20px', fontSize: 13.5, fontWeight: activeTab === key ? 700 : 500, color: activeTab === key ? C.red : C.grey, background: 'transparent', border: 'none', cursor: 'pointer', borderBottom: activeTab === key ? `2.5px solid ${C.red}` : '2.5px solid transparent', marginBottom: '-1px', transition: 'color 0.15s' }}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div style={{ padding: '14px 16px', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', borderBottom: `1px solid ${C.border}` }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: '1 1 100%', maxWidth: 280 }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}>
              <FiSearch size={14} />
            </span>
            <input
              style={{ ...inp, paddingLeft: 32 }}
              placeholder="Search request ID or employee name"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* Center filter */}
          <div style={{ position: 'relative', flex: '0 1 160px' }}>
            <select value={fCenter} onChange={e => setFCenter(e.target.value)} style={{ ...inp, appearance: 'none', paddingRight: 30 }}>
              <option value="">All centers</option>
              {centers.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>

          {/* Issue filter */}
          <div style={{ position: 'relative', flex: '0 1 160px' }}>
            <select value={fIssue} onChange={e => setFIssue(e.target.value)} style={{ ...inp, appearance: 'none', paddingRight: 30 }}>
              <option value="">All issues</option>
              {issues.map(i => <option key={i} value={i}>{i}</option>)}
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>

          {/* Status filter */}
          <div style={{ position: 'relative', flex: '0 1 150px' }}>
            <select value={fStatus} onChange={e => setFStatus(e.target.value)} style={{ ...inp, appearance: 'none', paddingRight: 30 }}>
              <option value="">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="In progress">In progress</option>
              <option value="Resolved">Resolved</option>
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>

          {/* Date filter */}
          <div style={{ position: 'relative', flex: '0 1 160px' }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiFilter size={13} /></span>
            <select value={fDate} onChange={e => setFDate(e.target.value)} style={{ ...inp, appearance: 'none', paddingLeft: 30, paddingRight: 30 }}>
              <option value="">Last 7 days</option>
              <option value="today">Today</option>
              <option value="last_30">Last 30 days</option>
              <option value="all_time">All time</option>
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '64px 0' }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', border: `4px solid ${C.border}`, borderTopColor: C.red, animation: 'spin 0.7s linear infinite' }} />
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 18px', margin: 16, borderRadius: 10, background: '#fef2f2', border: `1px solid ${C.redB}`, color: C.red, fontSize: 13 }}>
            <FiAlertTriangle size={15} /> {error}
          </div>
        )}

        {/* Table */}
        {!loading && !error && (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f9fafb', borderBottom: `1px solid ${C.border}` }}>
                    {TABLE_COLS.map(h => (
                      <th key={h.label} className={h.className || ''} style={{ padding: '11px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                        {h.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paged.length === 0 ? (
                    <tr>
                      <td colSpan={TABLE_COLS.length}>
                        <div style={{ padding: '56px 24px', textAlign: 'center' }}>
                          <div style={{ width: 48, height: 48, borderRadius: 12, background: C.redL, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                            <FiUsers size={22} color={C.red} />
                          </div>
                          <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: C.dark }}>No requests found</p>
                          <p style={{ margin: '4px 0 0', fontSize: 12, color: C.grey }}>
                            {search || fCenter || fIssue || fStatus
                              ? 'Try adjusting your filters.'
                              : 'Support requests submitted by FE and JL will appear here.'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : paged.map((r, i) => (
                    <tr key={r.requestId + i}
                      style={{ borderBottom: `1px solid #f3f4f6`, transition: 'background 0.1s' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontSize: 12, color: C.dark, fontWeight: 600 }}>{r.requestId}</td>
                      <td style={{ padding: '10px 14px', fontWeight: 500, color: C.dark }}>{r.employeeName}</td>
                      <td style={{ padding: '10px 14px' }}><TypeBadge type={r.type} /></td>
                      <td style={{ padding: '10px 14px', color: C.grey }}>{r.center}</td>
                      <td className="ar-col-submitted" style={{ padding: '10px 14px', color: C.grey, whiteSpace: 'nowrap' }}>{r.attendanceDate}</td>
                      <td style={{ padding: '10px 14px', color: C.grey }}>{r.issue}</td>
                      <td style={{ padding: '10px 14px' }}><StatusBadge status={r.status} /></td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          {/* View */}
                          <button onClick={() => setViewRec(r)}
                            style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: `1px solid ${C.border}`, background: '#f9fafb', cursor: 'pointer', fontSize: 12, color: C.grey, fontWeight: 500 }}>
                            <FiEye size={12} /> View
                          </button>
                          {/* Resolve — only for non-resolved */}
                          {r.status !== 'Resolved' && (
                            <button onClick={() => setResolveRec(r)}
                              style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: `1px solid ${C.redB}`, background: C.redL, cursor: 'pointer', fontSize: 12, color: C.red, fontWeight: 600 }}>
                              Resolve
                            </button>
                          )}
                        </div>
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

      {/* ── Modals ── */}
      <ViewModal    open={!!viewRec}    onClose={() => setViewRec(null)}    record={viewRec} />
      <ResolveModal open={!!resolveRec} onClose={() => setResolveRec(null)} record={resolveRec} onResolve={handleResolve} />

      <Toasts toasts={toasts} />
    </div>
  );
}
