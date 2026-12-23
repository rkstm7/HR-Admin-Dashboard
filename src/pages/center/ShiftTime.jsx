import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FiPlus, FiSearch, FiChevronDown, FiChevronLeft, FiChevronRight,
  FiEdit2, FiTrash2, FiEye, FiX, FiCheck, FiAlertTriangle, FiClock,
  FiDownload,
} from 'react-icons/fi';
import {
  fetchShiftTimings, fetchCenterDirectory,
  saveShiftTiming, updateShiftTiming, deleteShiftTiming,
} from '../../api/gsheet';

// ── Design tokens ──────────────────────────────────────────────
const C = {
  red: '#d0112b', redL: '#fff0f1', redB: '#fecdd3',
  bg: '#f3f4f8', border: '#e5e7eb',
  dark: '#111827', grey: '#6b7280',
  green: '#059669', greenL: '#ecfdf5', greenB: '#a7f3d0',
  blue: '#2563eb', blueL: '#eff6ff', blueB: '#bfdbfe',
  yellow: '#d97706', yellowL: '#fffbeb', yellowB: '#fde68a',
  purple: '#7c3aed', purpleL: '#f5f3ff', purpleB: '#ddd6fe',
  orange: '#c2410c', orangeL: '#ffedd5', orangeB: '#fed7aa',
};

const PAGE_SIZE = 10;

// Time options every 15 min
const TIME_OPTIONS = (() => {
  const opts = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      const hh   = String(h).padStart(2, '0');
      const mm   = String(m).padStart(2, '0');
      const ampm = h < 12 ? 'AM' : 'PM';
      const h12  = h === 0 ? 12 : h > 12 ? h - 12 : h;
      opts.push({
        value: `${hh}:${mm}`,
        label: `${String(h12).padStart(2, '0')}:${mm} ${ampm}`,
      });
    }
  }
  return opts;
})();

function fmt(val) {
  if (!val) return '—';
  const found = TIME_OPTIONS.find(o => o.value === val);
  if (found) return found.label;
  const [h, m] = val.split(':').map(Number);
  if (isNaN(h)) return val;
  const ampm = h < 12 ? 'AM' : 'PM';
  const h12  = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
}

function isNextDay(start, end) {
  if (!start || !end) return false;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  return eh * 60 + em <= sh * 60 + sm;
}

function unique(arr) { return [...new Set(arr.filter(Boolean))]; }

const inp = {
  width: '100%', padding: '8px 12px', borderRadius: 8,
  border: `1px solid ${C.border}`, fontSize: 13, color: C.dark,
  outline: 'none', background: '#fff', boxSizing: 'border-box', fontFamily: 'inherit',
};

// ── Toast ──────────────────────────────────────────────────────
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

// ── Modal shell ────────────────────────────────────────────────
function Modal({ open, onClose, children, maxWidth = 460 }) {
  const ref = useRef();
  useEffect(() => {
    if (!open) return;
    const h = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div ref={ref} onClick={e => { if (e.target === ref.current) onClose(); }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.48)', zIndex: 50,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: 28, width: '100%',
        maxWidth, boxShadow: '0 20px 60px rgba(0,0,0,0.15)', maxHeight: '90vh', overflowY: 'auto' }}>
        {children}
      </div>
    </div>
  );
}

// ── Shift Form Modal (Add / Edit) ──────────────────────────────
const EMPTY = { center: '', shiftInTime: '', shiftOutTime: '', status: 'Active' };

function ShiftFormModal({ open, onClose, initial, onSave, centerNames }) {
  const [form,   setForm]   = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [err,    setErr]    = useState('');
  const isEdit = !!initial;

  useEffect(() => {
    if (open) { setForm(initial ?? EMPTY); setErr(''); }
  }, [open, initial]);

  const s = (k, v) => setForm(p => ({ ...p, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    if (!form.center)        { setErr('Center is required.'); return; }
    if (!form.shiftInTime)   { setErr('Shift In Time is required.'); return; }
    if (!form.shiftOutTime)  { setErr('Shift Out Time is required.'); return; }
    setSaving(true); setErr('');
    try { await onSave(form); onClose(); }
    catch (ex) { setErr(ex.message); }
    finally { setSaving(false); }
  }

  const nextDay = isNextDay(form.shiftInTime, form.shiftOutTime);

  return (
    <Modal open={open} onClose={onClose} maxWidth={440}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 9, background: C.blueL,
            display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FiClock size={18} color={C.blue} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.dark }}>
              {isEdit ? 'Edit shift timing' : 'Add shift timing'}
            </div>
            <div style={{ fontSize: 12, color: C.grey, marginTop: 1 }}>
              {isEdit ? 'Update this shift record.' : 'A center can have multiple shifts.'}
            </div>
          </div>
        </div>
        <button onClick={onClose}
          style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: C.grey }}>
          &times;
        </button>
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Center */}
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 6 }}>
            Select Center <span style={{ color: C.red }}>*</span>
          </label>
          <div style={{ position: 'relative' }}>
            <select style={{ ...inp, appearance: 'none', paddingRight: 32 }}
              value={form.center} onChange={e => s('center', e.target.value)}
              disabled={isEdit}>
              <option value="">Choose a center</option>
              {centerNames.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
              pointerEvents: 'none', color: C.grey }}>
              <FiChevronDown size={13} />
            </span>
          </div>
          {isEdit && (
            <p style={{ margin: '4px 0 0', fontSize: 11, color: C.grey }}>Center cannot be changed after creation.</p>
          )}
        </div>

        {/* Shift In Time */}
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 6 }}>
            Shift In Time <span style={{ color: C.red }}>*</span>
          </label>
          <div style={{ position: 'relative' }}>
            <select style={{ ...inp, appearance: 'none', paddingRight: 32 }}
              value={form.shiftInTime} onChange={e => s('shiftInTime', e.target.value)}>
              <option value="">Select time</option>
              {TIME_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
              pointerEvents: 'none', color: C.grey }}>
              <FiChevronDown size={13} />
            </span>
          </div>
        </div>

        {/* Shift Out Time */}
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 6 }}>
            Shift Out Time <span style={{ color: C.red }}>*</span>
          </label>
          <div style={{ position: 'relative' }}>
            <select style={{ ...inp, appearance: 'none', paddingRight: 32 }}
              value={form.shiftOutTime} onChange={e => s('shiftOutTime', e.target.value)}>
              <option value="">Select time</option>
              {TIME_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
              pointerEvents: 'none', color: C.grey }}>
              <FiChevronDown size={13} />
            </span>
          </div>
          {/* Overnight indicator */}
          {form.shiftInTime && form.shiftOutTime && nextDay && (
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 5,
              fontSize: 12, color: C.blue }}>
              <span style={{ background: C.blueL, border: `1px solid ${C.blueB}`, borderRadius: 4,
                padding: '1px 7px', fontSize: 11, fontWeight: 700 }}>+1 day</span>
              Overnight shift — ends next day
            </div>
          )}
        </div>

        {/* Duration preview */}
        {form.shiftInTime && form.shiftOutTime && (
          <div style={{ background: '#f8fafc', border: `1px solid ${C.border}`, borderRadius: 9,
            padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: 12, color: C.grey }}>Shift duration</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.dark }}>
              {fmt(form.shiftInTime)}
              <span style={{ margin: '0 8px', color: C.grey, fontWeight: 400 }}>&rarr;</span>
              {fmt(form.shiftOutTime)}
              {nextDay && (
                <span style={{ marginLeft: 5, fontSize: 10, fontWeight: 700, background: C.blueL,
                  color: C.blue, padding: '1px 5px', borderRadius: 3, border: `1px solid ${C.blueB}` }}>+1</span>
              )}
            </div>
          </div>
        )}

        {/* Status */}
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 6 }}>
            Status <span style={{ color: C.red }}>*</span>
          </label>
          <div style={{ position: 'relative' }}>
            <select style={{ ...inp, appearance: 'none', paddingRight: 32 }}
              value={form.status} onChange={e => s('status', e.target.value)}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
              pointerEvents: 'none', color: C.grey }}>
              <FiChevronDown size={13} />
            </span>
          </div>
        </div>

        {err && (
          <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fef2f2',
            border: `1px solid ${C.redB}`, color: C.red, fontSize: 13 }}>
            {err}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, marginTop: 2 }}>
          <button type="button" onClick={onClose}
            style={{ flex: 1, padding: '10px', borderRadius: 8, border: `1px solid ${C.border}`,
              background: '#fff', color: C.dark, fontWeight: 600, cursor: 'pointer', fontSize: 14 }}>
            Cancel
          </button>
          <button type="submit" disabled={saving}
            style={{ flex: 1, padding: '10px', borderRadius: 8, border: 'none',
              background: saving ? '#fca5a5' : C.red, color: '#fff', fontWeight: 700,
              cursor: saving ? 'not-allowed' : 'pointer', fontSize: 14 }}>
            {saving ? 'Saving\u2026' : isEdit ? 'Save changes' : 'Add shift'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── View Modal ─────────────────────────────────────────────────
function ViewModal({ open, onClose, record, sn }) {
  if (!record) return null;
  const nd = isNextDay(record.shiftInTime, record.shiftOutTime);
  const rows = [
    ['S.No.',          sn],
    ['Center',         record.center],
    ['Shift In Time',  fmt(record.shiftInTime)],
    ['Shift Out Time', fmt(record.shiftOutTime) + (nd ? '  (+1 day)' : '')],
    ['Status',         record.status],
  ];
  return (
    <Modal open={open} onClose={onClose} maxWidth={400}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 9, background: C.blueL,
            display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FiClock size={18} color={C.blue} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.dark }}>Shift details</div>
            <div style={{ fontSize: 12, color: C.grey }}>{record.center}</div>
          </div>
        </div>
        <button onClick={onClose}
          style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: C.grey }}>
          &times;
        </button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {rows.map(([label, value]) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '10px 0', borderBottom: `1px solid ${C.border}` }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.grey }}>{label}</span>
            {label === 'Status' ? (
              <span style={{ padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                background: value === 'Active' ? C.greenL : '#f3f4f6',
                color: value === 'Active' ? C.green : C.grey,
                border: `1px solid ${value === 'Active' ? C.greenB : C.border}` }}>
                {value}
              </span>
            ) : (
              <span style={{ fontSize: 13, fontWeight: 500, color: C.dark }}>{value || '\u2014'}</span>
            )}
          </div>
        ))}
      </div>
      <button onClick={onClose}
        style={{ width: '100%', marginTop: 20, padding: '10px', borderRadius: 8,
          border: `1px solid ${C.border}`, background: '#fff', color: C.dark,
          fontWeight: 600, cursor: 'pointer', fontSize: 14 }}>
        Close
      </button>
    </Modal>
  );
}

// ── Delete Modal ───────────────────────────────────────────────
function DeleteModal({ open, onClose, record, onConfirm }) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { if (open) setErr(''); }, [open]);
  async function handle() {
    setLoading(true); setErr('');
    try { await onConfirm(); onClose(); }
    catch (ex) { setErr(ex.message); }
    finally { setLoading(false); }
  }
  return (
    <Modal open={open} onClose={onClose} maxWidth={380}>
      <div style={{ textAlign: 'center', padding: '8px 0' }}>
        <div style={{ width: 48, height: 48, borderRadius: '50%', background: C.redL,
          display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
          <FiTrash2 size={22} color={C.red} />
        </div>
        <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700, color: C.dark }}>Delete shift</h3>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: C.grey }}>
          Delete shift for <strong style={{ color: C.dark }}>{record?.center}</strong>
          {' '}({fmt(record?.shiftInTime)} &rarr; {fmt(record?.shiftOutTime)})? This cannot be undone.
        </p>
        {err && (
          <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fef2f2',
            border: `1px solid ${C.redB}`, color: C.red, fontSize: 13, marginBottom: 14 }}>
            {err}
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button onClick={onClose}
            style={{ padding: '8px 24px', borderRadius: 8, border: `1px solid ${C.border}`,
              background: '#f9fafb', fontWeight: 600, cursor: 'pointer', fontSize: 13 }}>
            Cancel
          </button>
          <button onClick={handle} disabled={loading}
            style={{ padding: '8px 24px', borderRadius: 8, border: 'none',
              background: loading ? '#fca5a5' : C.red, color: '#fff', fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer', fontSize: 13 }}>
            {loading ? 'Deleting\u2026' : 'Delete'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ── Pagination ─────────────────────────────────────────────────
function Pagination({ page, total, perPage, onChange }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const start = (page - 1) * perPage + 1;
  const end   = Math.min(page * perPage, total);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '12px 18px', borderTop: `1px solid ${C.border}`, fontSize: 13, color: C.grey }}>
      <span>Showing {total === 0 ? 0 : start}&ndash;{end} of {total} shifts</span>
      <div style={{ display: 'flex', gap: 4 }}>
        <button onClick={() => onChange(page - 1)} disabled={page <= 1}
          style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${C.border}`,
            background: '#f9fafb', cursor: page <= 1 ? 'not-allowed' : 'pointer',
            color: page <= 1 ? '#d1d5db' : C.dark, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FiChevronLeft size={14} />
        </button>
        {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
          <button key={p} onClick={() => onChange(p)}
            style={{ width: 30, height: 30, borderRadius: 6,
              border: `1px solid ${p === page ? C.red : C.border}`,
              background: p === page ? C.red : '#f9fafb',
              color: p === page ? '#fff' : C.dark,
              cursor: 'pointer', fontWeight: p === page ? 700 : 400, fontSize: 13 }}>
            {p}
          </button>
        ))}
        <button onClick={() => onChange(page + 1)} disabled={page >= pages}
          style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${C.border}`,
            background: '#f9fafb', cursor: page >= pages ? 'not-allowed' : 'pointer',
            color: page >= pages ? '#d1d5db' : C.dark, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FiChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

// ── Status badge ───────────────────────────────────────────────
function StatusBadge({ status }) {
  const active = status === 'Active';
  return (
    <span style={{ padding: '3px 11px', borderRadius: 999, fontSize: 11, fontWeight: 600,
      background: active ? C.greenL : '#f3f4f6',
      color: active ? C.green : C.grey,
      border: `1px solid ${active ? C.greenB : C.border}` }}>
      {status}
    </span>
  );
}

// ── Main Page ──────────────────────────────────────────────────
export default function ShiftTime() {
  const [shifts,  setShifts]  = useState([]);
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  // Filters
  const [search,  setSearch]  = useState('');
  const [fCenter, setFCenter] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [page,    setPage]    = useState(1);

  // Modals
  const [addOpen,  setAddOpen]  = useState(false);
  const [editRec,  setEditRec]  = useState(null);
  const [viewRec,  setViewRec]  = useState(null);
  const [viewSn,   setViewSn]   = useState(1);
  const [delRec,   setDelRec]   = useState(null);

  const { toasts, push } = useToast();

  // ── Load ──
  async function load() {
    setLoading(true); setError('');
    try {
      const [s, c] = await Promise.all([fetchShiftTimings(), fetchCenterDirectory()]);
      setShifts(s);
      setCenters(c);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []); // eslint-disable-line

  // ── Derived ──
  const centerNames = unique([
    ...centers.map(c => c.centerId).filter(Boolean),
    ...shifts.map(s => s.center),
  ]);

  // ── Filter ──
  const filtered = shifts.filter(r => {
    const q = search.toLowerCase();
    return (
      (!q       || r.center?.toLowerCase().includes(q)) &&
      (!fCenter || r.center === fCenter) &&
      (!fStatus || r.status === fStatus)
    );
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  useEffect(() => { setPage(1); }, [search, fCenter, fStatus]);

  // ── Handlers ──
  async function handleAdd(form) {
    // Map shiftInTime/shiftOutTime → API fields
    await saveShiftTiming({
      center:    form.center,
      startTime: form.shiftInTime,
      endTime:   form.shiftOutTime,
      nextDay:   String(isNextDay(form.shiftInTime, form.shiftOutTime)),
      status:    form.status,
    });
    push('Shift added.');
    load();
  }

  async function handleEdit(form) {
    await updateShiftTiming({
      ...form,
      startTime: form.shiftInTime,
      endTime:   form.shiftOutTime,
      nextDay:   String(isNextDay(form.shiftInTime, form.shiftOutTime)),
    });
    push('Shift updated.');
    load();
  }

  async function handleDelete(id) {
    await deleteShiftTiming(id);
    push('Shift deleted.');
    load();
  }

  // Normalize record → form shape
  function toForm(r) {
    return {
      ...r,
      shiftInTime:  r.shiftInTime  || r.startTime  || '',
      shiftOutTime: r.shiftOutTime || r.endTime     || '',
    };
  }

  // Export CSV
  function exportCSV() {
    if (!filtered.length) { push('No data to export.', 'error'); return; }
    const headers = ['Sn', 'Center', 'Shift In Time', 'Shift Out Time', 'Status'];
    const rows = filtered.map((r, i) => [
      i + 1,
      r.center,
      fmt(r.shiftInTime  || r.startTime),
      fmt(r.shiftOutTime || r.endTime),
      r.status,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${v}"`).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'shift_timings.csv';
    a.click();
    push('CSV exported.');
  }

  const colHeaders = ['Sn.', 'Center', 'Shift In Time', 'Shift Out Time', 'Status', 'Actions'];

  return (
    <div style={{ background: C.bg, minHeight: '100%' }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* ── Page header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: C.dark }}>Shift Time</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: C.grey }}>
            Manage center-wise shift timings. A center can have multiple shifts.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={exportCSV}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px',
              borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff',
              color: C.dark, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
            <FiDownload size={14} /> Export CSV
          </button>
          <button onClick={() => setAddOpen(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 20px',
              borderRadius: 8, border: 'none', background: C.red, color: '#fff',
              fontWeight: 700, fontSize: 13, cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(208,17,43,0.22)' }}>
            <FiPlus size={15} /> Add shift
          </button>
        </div>
      </div>

      {/* ── Main card ── */}
      <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14,
        overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>

        {/* Filters */}
        <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.border}`,
          display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>

          {/* Search */}
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 320 }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
              pointerEvents: 'none', color: C.grey }}>
              <FiSearch size={14} />
            </span>
            <input style={{ ...inp, paddingLeft: 32 }} placeholder="Search center name"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          {/* Center filter */}
          <div style={{ position: 'relative', flex: '0 1 170px' }}>
            <select value={fCenter} onChange={e => setFCenter(e.target.value)}
              style={{ ...inp, appearance: 'none', paddingRight: 30 }}>
              <option value="">All centers</option>
              {centerNames.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
              pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>

          {/* Status filter */}
          <div style={{ position: 'relative', flex: '0 1 150px' }}>
            <select value={fStatus} onChange={e => setFStatus(e.target.value)}
              style={{ ...inp, appearance: 'none', paddingRight: 30 }}>
              <option value="">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
              pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>

          {/* Count chip */}
          <span style={{ marginLeft: 'auto', fontSize: 12, color: C.grey, whiteSpace: 'nowrap' }}>
            {filtered.length} shift{filtered.length !== 1 ? 's' : ''} found
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '64px 0' }}>
            <div style={{ width: 34, height: 34, borderRadius: '50%',
              border: `4px solid ${C.border}`, borderTopColor: C.red,
              animation: 'spin 0.7s linear infinite' }} />
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '20px',
            padding: '12px 16px', borderRadius: 10, background: '#fef2f2',
            border: `1px solid ${C.redB}`, color: C.red, fontSize: 13 }}>
            <FiAlertTriangle size={15} /> {error}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && shifts.length === 0 && (
          <div style={{ padding: '64px 20px', textAlign: 'center' }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#f3f4f6',
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <FiClock size={26} color={C.grey} />
            </div>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: C.dark }}>No shifts yet</p>
            <p style={{ margin: '6px 0 18px', fontSize: 13, color: C.grey }}>
              Add your first shift timing to get started.
            </p>
            <button onClick={() => setAddOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 20px',
                borderRadius: 8, border: 'none', background: C.red, color: '#fff',
                fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
              <FiPlus size={14} /> Add shift
            </button>
          </div>
        )}

        {/* Table */}
        {!loading && !error && shifts.length > 0 && (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f9fafb', borderBottom: `1px solid ${C.border}` }}>
                    {colHeaders.map(h => (
                      <th key={h} style={{ padding: '11px 18px', textAlign: 'left', fontSize: 11,
                        fontWeight: 700, color: C.grey, textTransform: 'uppercase',
                        letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paged.length === 0 ? (
                    <tr>
                      <td colSpan={colHeaders.length} style={{ padding: '40px', textAlign: 'center', color: C.grey, fontSize: 14 }}>
                        No shifts match your filters.
                      </td>
                    </tr>
                  ) : paged.map((r, i) => {
                    const globalSn = (page - 1) * PAGE_SIZE + i + 1;
                    const inTime   = r.shiftInTime  || r.startTime  || '';
                    const outTime  = r.shiftOutTime || r.endTime    || '';
                    const nd       = isNextDay(inTime, outTime);

                    return (
                      <tr key={(r.id || r.center + inTime) + i}
                        style={{ borderBottom: `1px solid #f3f4f6`, transition: 'background 0.1s' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

                        {/* Sn. */}
                        <td style={{ padding: '12px 18px', color: C.grey, fontSize: 12, fontWeight: 600 }}>
                          {globalSn}
                        </td>

                        {/* Center */}
                        <td style={{ padding: '12px 18px', fontWeight: 600, color: C.dark }}>
                          {r.center}
                        </td>

                        {/* Shift In Time */}
                        <td style={{ padding: '12px 18px', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: C.green, flexShrink: 0 }} />
                            <span style={{ color: C.dark, fontWeight: 500 }}>{fmt(inTime)}</span>
                          </div>
                        </td>

                        {/* Shift Out Time */}
                        <td style={{ padding: '12px 18px', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: C.red, flexShrink: 0 }} />
                            <span style={{ color: C.dark, fontWeight: 500 }}>{fmt(outTime)}</span>
                            {nd && (
                              <span style={{ fontSize: 10, fontWeight: 700, background: C.blueL,
                                color: C.blue, padding: '1px 5px', borderRadius: 3,
                                border: `1px solid ${C.blueB}` }}>+1</span>
                            )}
                          </div>
                        </td>

                        {/* Status */}
                        <td style={{ padding: '12px 18px' }}>
                          <StatusBadge status={r.status} />
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '12px 18px' }}>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {[
                              [<FiEye size={13} />,    'View',   () => { setViewRec(r); setViewSn(globalSn); }],
                              [<FiEdit2 size={13} />,  'Edit',   () => setEditRec(toForm(r))],
                              [<FiTrash2 size={13} />, 'Delete', () => setDelRec(r)],
                            ].map(([ico, title, fn]) => (
                              <button key={title} onClick={fn} title={title}
                                style={{ width: 28, height: 28, borderRadius: 6,
                                  border: `1px solid ${C.border}`, background: '#f9fafb',
                                  cursor: 'pointer', display: 'flex', alignItems: 'center',
                                  justifyContent: 'center', color: C.grey }}>
                                {ico}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={page} total={filtered.length} perPage={PAGE_SIZE} onChange={setPage} />
          </>
        )}
      </div>

      {/* ── Modals ── */}
      <ShiftFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        initial={null}
        onSave={handleAdd}
        centerNames={centerNames}
      />
      <ShiftFormModal
        open={!!editRec}
        onClose={() => setEditRec(null)}
        initial={editRec}
        onSave={handleEdit}
        centerNames={centerNames}
      />
      <ViewModal
        open={!!viewRec}
        onClose={() => setViewRec(null)}
        record={viewRec ? { ...viewRec, shiftInTime: viewRec.shiftInTime || viewRec.startTime, shiftOutTime: viewRec.shiftOutTime || viewRec.endTime } : null}
        sn={viewSn}
      />
      <DeleteModal
        open={!!delRec}
        onClose={() => setDelRec(null)}
        record={delRec ? { ...delRec, shiftInTime: delRec.shiftInTime || delRec.startTime, shiftOutTime: delRec.shiftOutTime || delRec.endTime } : null}
        onConfirm={async () => { await handleDelete(delRec.id); setDelRec(null); }}
      />

      <Toasts toasts={toasts} />
    </div>
  );
}
