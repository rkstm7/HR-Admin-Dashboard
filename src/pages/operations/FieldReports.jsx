import { useState, useMemo, useEffect } from 'react';
import PageHeader from '../../components/ui/PageHeader';
import { usePermission } from '../../hooks/usePermission';
import {
  fetchFieldReports,
  addFieldReport,
  updateFieldReport,
  deleteFieldReport,
} from '../../api/gsheet';

/* ─── Constants ─────────────────────────────────────────────── */
const STATUS_STYLES = {
  Submitted:  { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' },
  Reviewed:   { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  'Needs Action': { bg: '#fffbeb', color: '#d97706', border: '#fde68a' },
  Closed:     { bg: '#f9fafb', color: '#6b7280', border: '#e5e7eb' },
};

const TYPE_STYLES = {
  Incident:    { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
  Observation: { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' },
  Feedback:    { bg: '#f5f3ff', color: '#7c3aed', border: '#ddd6fe' },
  Audit:       { bg: '#fff7ed', color: '#c2410c', border: '#fed7aa' },
};

const STATUSES   = ['All', 'Submitted', 'Reviewed', 'Needs Action', 'Closed'];
const REP_TYPES  = ['All', 'Incident', 'Observation', 'Feedback', 'Audit'];
const PAGE_SIZE  = 8;

/* ─── Helpers ───────────────────────────────────────────────── */
function Pill({ label, map }) {
  const s = map[label];
  if (!s) return <span style={{ fontSize: 12, color: '#6b7280' }}>{label || '—'}</span>;
  return (
    <span style={{
      display: 'inline-block', padding: '2px 10px', borderRadius: 20,
      fontSize: 11.5, fontWeight: 600,
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
    }}>
      {label}
    </span>
  );
}

const Ico = ({ d, size = 16, sw = 1.8 }) => (
  <svg width={size} height={size} fill="none" viewBox="0 0 24 24"
    stroke="currentColor" strokeWidth={sw}>
    {(Array.isArray(d) ? d : [d]).map((p, i) => (
      <path key={i} strokeLinecap="round" strokeLinejoin="round" d={p} />
    ))}
  </svg>
);

const ICONS = {
  search:   'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
  plus:     'M12 4v16m8-8H4',
  download: 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4',
  edit:     'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  trash:    'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
  refresh:  'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
  chevL:    'M15 19l-7-7 7-7',
  chevR:    'M9 5l7 7-7 7',
  report:   'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  total:    'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
  flag:     'M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9',
  eye:      ['M15 12a3 3 0 11-6 0 3 3 0 016 0z', 'M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'],
  check:    'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  close:    'M6 18L18 6M6 6l12 12',
};

function SummaryCard({ iconD, iconBg, iconColor, count, label }) {
  return (
    <div style={{
      flex: '1 1 160px', background: '#fff',
      border: '1px solid #e5e7eb', borderRadius: 14,
      padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 16,
      boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
    }}>
      <div style={{
        width: 48, height: 48, borderRadius: 12,
        background: iconBg, color: iconColor,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <Ico d={iconD} size={22} />
      </div>
      <div>
        <p style={{ fontSize: 26, fontWeight: 700, color: '#111827', margin: 0, lineHeight: 1 }}>{count}</p>
        <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0', fontWeight: 500 }}>{label}</p>
      </div>
    </div>
  );
}

function IconBtn({ title, onClick, danger, children }) {
  const [hov, setHov] = useState(false);
  return (
    <button title={title} onClick={onClick}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 30, height: 30, borderRadius: 6, border: 'none', cursor: 'pointer',
        background: hov ? (danger ? '#fef2f2' : '#f3f4f6') : 'transparent',
        color:      hov ? (danger ? '#dc2626' : '#374151') : '#9ca3af',
        transition: 'all 0.15s',
      }}>
      {children}
    </button>
  );
}

/* ─── EMPTY STATE ────────────────────────────────────────────── */
function EmptyRow({ cols }) {
  return (
    <tr>
      <td colSpan={cols} style={{ textAlign: 'center', padding: '56px 24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 38 }}>📄</span>
          <p style={{ fontSize: 15, fontWeight: 600, color: '#374151', margin: 0 }}>No field reports found</p>
          <p style={{ fontSize: 13, color: '#9ca3af', margin: 0 }}>Adjust filters or submit a new report.</p>
        </div>
      </td>
    </tr>
  );
}

/* ─── MODAL ──────────────────────────────────────────────────── */
const EMPTY_FORM = {
  reportDate: '', center: '', reportType: 'Observation',
  title: '', description: '', reportedBy: '', status: 'Submitted',
};

function ReportModal({ onClose, onSave, initial }) {
  const editing = !!initial;
  const [form, setForm]     = useState(initial || EMPTY_FORM);
  const [errors, setErrors] = useState({});

  function set(k, v) { setForm(p => ({ ...p, [k]: v })); setErrors(p => ({ ...p, [k]: '' })); }

  function validate() {
    const e = {};
    if (!form.title.trim())       e.title      = 'Title is required.';
    if (!form.reportDate)         e.reportDate = 'Date is required.';
    if (!form.center.trim())      e.center     = 'Center is required.';
    if (!form.reportedBy.trim())  e.reportedBy = 'Reporter name is required.';
    return e;
  }

  function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onSave({ ...form, id: form.id || Date.now() });
  }

  const lbl = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 5 };
  const inp = {
    width: '100%', boxSizing: 'border-box', padding: '9px 12px',
    border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 13,
    color: '#111827', outline: 'none', fontFamily: 'inherit', background: '#fff',
  };
  const err = { fontSize: 11.5, color: '#dc2626', marginTop: 4 };

  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: 50,
        background: 'rgba(17,24,39,0.45)', backdropFilter: 'blur(2px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      }}>
      <div style={{
        background: '#fff', borderRadius: 16, width: '100%', maxWidth: 540,
        boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
        maxHeight: '90vh', overflowY: 'auto',
      }}>
        <style>{`@keyframes mIn{from{opacity:0;transform:translateY(-14px) scale(.97)}to{opacity:1;transform:none}}`}</style>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 24px 16px', borderBottom: '1px solid #f3f4f6',
        }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#111827' }}>
              {editing ? 'Edit Report' : 'Submit Field Report'}
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: '#6b7280' }}>
              {editing ? 'Update the report details below.' : 'Fill in the details to submit a new report.'}
            </p>
          </div>
          <button onClick={onClose} style={{
            width: 32, height: 32, borderRadius: 8, border: '1px solid #e5e7eb',
            background: '#f9fafb', cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center', color: '#6b7280',
          }}>
            <Ico d={ICONS.close} size={14} sw={2.5} />
          </button>
        </div>
        {/* Body */}
        <form onSubmit={handleSubmit} noValidate>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Title */}
            <div>
              <label style={lbl}>Title <span style={{ color: '#dc2626' }}>*</span></label>
              <input type="text" placeholder="Brief title for this report"
                value={form.title} onChange={e => set('title', e.target.value)}
                style={{ ...inp, borderColor: errors.title ? '#fca5a5' : '#e5e7eb' }} />
              {errors.title && <p style={err}>{errors.title}</p>}
            </div>
            {/* Date + Center */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={lbl}>Date <span style={{ color: '#dc2626' }}>*</span></label>
                <input type="date" value={form.reportDate}
                  onChange={e => set('reportDate', e.target.value)}
                  style={{ ...inp, borderColor: errors.reportDate ? '#fca5a5' : '#e5e7eb' }} />
                {errors.reportDate && <p style={err}>{errors.reportDate}</p>}
              </div>
              <div>
                <label style={lbl}>Center <span style={{ color: '#dc2626' }}>*</span></label>
                <input type="text" placeholder="e.g. Jodhpur Main"
                  value={form.center} onChange={e => set('center', e.target.value)}
                  style={{ ...inp, borderColor: errors.center ? '#fca5a5' : '#e5e7eb' }} />
                {errors.center && <p style={err}>{errors.center}</p>}
              </div>
            </div>
            {/* Type + Status */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={lbl}>Report Type</label>
                <div style={{ position: 'relative' }}>
                  <select value={form.reportType} onChange={e => set('reportType', e.target.value)}
                    style={{ ...inp, paddingRight: 32, appearance: 'none', cursor: 'pointer' }}>
                    {['Incident', 'Observation', 'Feedback', 'Audit'].map(t => <option key={t}>{t}</option>)}
                  </select>
                  <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
                    <Ico d="M19 9l-7 7-7-7" size={11} sw={2.5} />
                  </span>
                </div>
              </div>
              <div>
                <label style={lbl}>Status</label>
                <div style={{ position: 'relative' }}>
                  <select value={form.status} onChange={e => set('status', e.target.value)}
                    style={{ ...inp, paddingRight: 32, appearance: 'none', cursor: 'pointer' }}>
                    {['Submitted', 'Reviewed', 'Needs Action', 'Closed'].map(s => <option key={s}>{s}</option>)}
                  </select>
                  <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
                    <Ico d="M19 9l-7 7-7-7" size={11} sw={2.5} />
                  </span>
                </div>
              </div>
            </div>
            {/* Reported By */}
            <div>
              <label style={lbl}>Reported By <span style={{ color: '#dc2626' }}>*</span></label>
              <input type="text" placeholder="Name of field executive"
                value={form.reportedBy} onChange={e => set('reportedBy', e.target.value)}
                style={{ ...inp, borderColor: errors.reportedBy ? '#fca5a5' : '#e5e7eb' }} />
              {errors.reportedBy && <p style={err}>{errors.reportedBy}</p>}
            </div>
            {/* Description */}
            <div>
              <label style={lbl}>Description</label>
              <textarea rows={3} placeholder="Detailed description of the report…"
                value={form.description} onChange={e => set('description', e.target.value)}
                style={{ ...inp, resize: 'vertical', minHeight: 70 }} />
            </div>
          </div>
          {/* Footer */}
          <div style={{
            padding: '14px 24px 20px', borderTop: '1px solid #f3f4f6',
            display: 'flex', justifyContent: 'flex-end', gap: 10,
          }}>
            <button type="button" onClick={onClose}
              style={{
                padding: '9px 20px', borderRadius: 8, border: '1px solid #e5e7eb',
                background: '#fff', fontSize: 13, fontWeight: 600, color: '#374151',
                cursor: 'pointer', fontFamily: 'inherit',
              }}>Cancel</button>
            <button type="submit"
              style={{
                padding: '9px 24px', borderRadius: 8, border: 'none',
                background: '#d0112b', fontSize: 13, fontWeight: 600,
                color: '#fff', cursor: 'pointer', fontFamily: 'inherit',
                display: 'inline-flex', alignItems: 'center', gap: 6,
              }}>
              <Ico d={editing ? ICONS.edit : ICONS.plus} size={14} sw={2.5} />
              {editing ? 'Save Changes' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── DELETE CONFIRM ─────────────────────────────────────────── */
function DeleteConfirm({ report, onClose, onConfirm }) {
  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: 50,
        background: 'rgba(17,24,39,0.45)', backdropFilter: 'blur(2px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      }}>
      <div style={{
        background: '#fff', borderRadius: 16, width: '100%', maxWidth: 420,
        padding: '28px 28px 24px', boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
        textAlign: 'center',
      }}>
        <div style={{
          width: 52, height: 52, borderRadius: '50%', background: '#fef2f2',
          display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px',
        }}>
          <Ico d={ICONS.trash} size={24} sw={1.8} />
        </div>
        <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 700, color: '#111827' }}>Delete Report?</h3>
        <p style={{ margin: '0 0 24px', fontSize: 13, color: '#6b7280' }}>
          "<strong>{report.title}</strong>" will be permanently removed from the sheet.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button onClick={onClose}
            style={{ padding: '9px 22px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            Cancel
          </button>
          <button onClick={onConfirm}
            style={{ padding: '9px 22px', borderRadius: 8, border: 'none', background: '#dc2626', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── MAIN PAGE ──────────────────────────────────────────────── */
export default function FieldReports() {
  const { canEdit, canDelete } = usePermission();

  const [reports,  setReports]  = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [search,   setSearch]   = useState('');
  const [statusF,  setStatusF]  = useState('All');
  const [typeF,    setTypeF]    = useState('All');
  const [page,     setPage]     = useState(1);
  const [modal,    setModal]    = useState(null);   // null | 'add' | report-obj (edit)
  const [delItem,  setDelItem]  = useState(null);

  async function load() {
    setLoading(true); setError('');
    try {
      const data = await fetchFieldReports();
      setReports(Array.isArray(data) ? data : []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    let out = reports;
    if (statusF !== 'All')   out = out.filter(r => r.status === statusF);
    if (typeF !== 'All')     out = out.filter(r => r.reportType === typeF);
    if (search.trim()) {
      const q = search.toLowerCase();
      out = out.filter(r =>
        (r.title || '').toLowerCase().includes(q) ||
        (r.center || '').toLowerCase().includes(q) ||
        (r.reportedBy || '').toLowerCase().includes(q)
      );
    }
    return [...out].sort((a, b) => (b.reportDate || '').localeCompare(a.reportDate || ''));
  }, [reports, statusF, typeF, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function handleSave(form) {
    try {
      if (form.id && modal !== 'add') {
        await updateFieldReport(form);
      } else {
        await addFieldReport(form);
      }
      setModal(null);
      load();
    } catch (e) { setError(e.message); }
  }

  async function handleDelete() {
    try {
      await deleteFieldReport(delItem.id || delItem.reportId);
      setDelItem(null);
      load();
    } catch (e) { setError(e.message); }
  }

  function exportCSV() {
    if (!filtered.length) return;
    const header = ['Date', 'Title', 'Center', 'Type', 'Reported By', 'Status', 'Description'];
    const rows = filtered.map(r =>
      [r.reportDate, r.title, r.center, r.reportType, r.reportedBy, r.status, r.description]
        .map(v => `"${(v || '').replace(/"/g, '""')}"`).join(',')
    );
    const csv  = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: 'field-reports.csv' });
    a.click();
    URL.revokeObjectURL(url);
  }

  const total       = reports.length;
  const submitted   = reports.filter(r => r.status === 'Submitted').length;
  const needsAction = reports.filter(r => r.status === 'Needs Action').length;
  const closed      = reports.filter(r => r.status === 'Closed').length;

  const selStyle = {
    padding: '7px 32px 7px 12px', border: '1px solid #e5e7eb', borderRadius: 8,
    fontSize: 13, color: '#374151', background: '#fff', appearance: 'none',
    cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
  };

  return (
    <div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      <PageHeader title="Field Reports" subtitle="Submit and track field observations, incidents, and feedback.">
        <button onClick={exportCSV}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px',
            borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff',
            fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit',
          }}>
          <Ico d={ICONS.download} size={15} sw={2} /> Export CSV
        </button>
        {canEdit && (
          <button onClick={() => setModal('add')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px',
              borderRadius: 8, border: 'none', background: '#d0112b',
              fontSize: 13, fontWeight: 600, color: '#fff', cursor: 'pointer', fontFamily: 'inherit',
            }}>
            <Ico d={ICONS.plus} size={15} sw={2.5} /> New Report
          </button>
        )}
      </PageHeader>

      {/* Summary cards */}
      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', border: '4px solid #e5e7eb', borderTopColor: '#d0112b', animation: 'spin 0.7s linear infinite' }} />
        </div>
      )}
      {!loading && error && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', marginBottom: 20, borderRadius: 10, background: '#fef2f2', border: '1px solid #fecdd3', color: '#d0112b', fontSize: 13 }}>
          ⚠ {error}
        </div>
      )}

      {!loading && (
        <>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
            <SummaryCard iconD={ICONS.total}  iconBg="#ede9fe" iconColor="#7c3aed" count={total}       label="Total reports" />
            <SummaryCard iconD={ICONS.report} iconBg="#eff6ff" iconColor="#2563eb" count={submitted}   label="Submitted" />
            <SummaryCard iconD={ICONS.flag}   iconBg="#fffbeb" iconColor="#d97706" count={needsAction} label="Needs Action" />
            <SummaryCard iconD={ICONS.check}  iconBg="#f0fdf4" iconColor="#16a34a" count={closed}      label="Closed" />
          </div>

          {/* Table card */}
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
            {/* Toolbar */}
            <div style={{ padding: '14px 20px', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid #f3f4f6' }}>
              {/* Search */}
              <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 300 }}>
                <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', pointerEvents: 'none' }}>
                  <Ico d={ICONS.search} size={15} sw={2} />
                </span>
                <input type="text" placeholder="Search reports…" value={search}
                  onChange={e => { setSearch(e.target.value); setPage(1); }}
                  style={{
                    width: '100%', boxSizing: 'border-box', padding: '7px 12px 7px 34px',
                    border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 13,
                    color: '#374151', outline: 'none', fontFamily: 'inherit',
                  }} />
              </div>
              {/* Status filter */}
              <div style={{ position: 'relative' }}>
                <select value={statusF} onChange={e => { setStatusF(e.target.value); setPage(1); }} style={selStyle}>
                  {STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
                <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
                  <Ico d="M19 9l-7 7-7-7" size={11} sw={2.5} />
                </span>
              </div>
              {/* Type filter */}
              <div style={{ position: 'relative' }}>
                <select value={typeF} onChange={e => { setTypeF(e.target.value); setPage(1); }} style={selStyle}>
                  {REP_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
                <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
                  <Ico d="M19 9l-7 7-7-7" size={11} sw={2.5} />
                </span>
              </div>
              {/* Refresh */}
              <button onClick={load}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 14px', borderRadius: 8, border: '1px solid #e5e7eb', background: '#fff', fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit' }}>
                <Ico d={ICONS.refresh} size={14} sw={2} /> Refresh
              </button>
            </div>

            {/* Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                    {['Date', 'Title', 'Center', 'Type', 'Reported By', 'Status', 'Actions'].map(h => (
                      <th key={h} style={{
                        padding: '11px 16px', textAlign: 'left', fontSize: 11.5,
                        fontWeight: 700, color: '#6b7280', textTransform: 'uppercase',
                        letterSpacing: '0.04em', whiteSpace: 'nowrap',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? <EmptyRow cols={7} /> : paginated.map((r, i) => (
                    <tr key={r.id || i} style={{ borderBottom: '1px solid #f3f4f6' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '12px 16px', color: '#6b7280', whiteSpace: 'nowrap' }}>{r.reportDate || '—'}</td>
                      <td style={{ padding: '12px 16px', fontWeight: 600, color: '#111827', maxWidth: 220 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title || '—'}</div>
                        {r.description && (
                          <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {r.description}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#374151' }}>{r.center || '—'}</td>
                      <td style={{ padding: '12px 16px' }}><Pill label={r.reportType} map={TYPE_STYLES} /></td>
                      <td style={{ padding: '12px 16px', color: '#374151' }}>{r.reportedBy || '—'}</td>
                      <td style={{ padding: '12px 16px' }}><Pill label={r.status} map={STATUS_STYLES} /></td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', gap: 2 }}>
                          {canEdit && (
                            <IconBtn title="Edit" onClick={() => setModal(r)}>
                              <Ico d={ICONS.edit} size={15} sw={1.8} />
                            </IconBtn>
                          )}
                          {canDelete && (
                            <IconBtn title="Delete" onClick={() => setDelItem(r)} danger>
                              <Ico d={ICONS.trash} size={15} sw={1.8} />
                            </IconBtn>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{
                padding: '12px 20px', borderTop: '1px solid #f3f4f6',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}>
                <span style={{ fontSize: 13, color: '#6b7280' }}>
                  {filtered.length} report{filtered.length !== 1 ? 's' : ''}
                </span>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    style={{ width: 32, height: 32, borderRadius: 7, border: '1px solid #e5e7eb', background: '#fff', cursor: page === 1 ? 'default' : 'pointer', opacity: page === 1 ? 0.4 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Ico d={ICONS.chevL} size={14} sw={2.5} />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                    <button key={n} onClick={() => setPage(n)}
                      style={{
                        width: 32, height: 32, borderRadius: 7, border: 'none',
                        background: page === n ? '#d0112b' : 'transparent',
                        color: page === n ? '#fff' : '#374151',
                        fontWeight: page === n ? 700 : 400, fontSize: 13, cursor: 'pointer',
                      }}>{n}</button>
                  ))}
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                    style={{ width: 32, height: 32, borderRadius: 7, border: '1px solid #e5e7eb', background: '#fff', cursor: page === totalPages ? 'default' : 'pointer', opacity: page === totalPages ? 0.4 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Ico d={ICONS.chevR} size={14} sw={2.5} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Modals */}
      {modal && (
        <ReportModal
          onClose={() => setModal(null)}
          onSave={handleSave}
          initial={modal === 'add' ? null : modal}
        />
      )}
      {delItem && (
        <DeleteConfirm
          report={delItem}
          onClose={() => setDelItem(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
