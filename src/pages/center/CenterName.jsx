import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FiPlus, FiDownload, FiSearch, FiChevronDown, FiChevronLeft,
  FiChevronRight, FiEye, FiEdit2, FiTrash2, FiX, FiCheck,
  FiInfo, FiMapPin, FiAlertTriangle,
} from 'react-icons/fi';
import { MdOutlineStorefront } from 'react-icons/md';
import {
  fetchCenterDirectory,
  addCenter,
  updateCenter,
  deleteCenter,
} from '../../api/gsheet';

// ── Design tokens ──────────────────────────────────────────────
const C = {
  red: '#d0112b', redL: '#fff0f1', redB: '#fecdd3',
  bg: '#f3f4f8', border: '#e5e7eb',
  dark: '#111827', grey: '#6b7280',
  green: '#059669', greenL: '#ecfdf5', greenB: '#a7f3d0',
  yellow: '#d97706', yellowL: '#fffbeb', yellowB: '#fde68a',
  blue: '#2563eb', blueL: '#eff6ff', blueB: '#bfdbfe',
};

const PAGE_SIZE = 10;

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
          {t.type === 'success' ? <FiCheck size={14} /> : <FiX size={14} />}
          {t.msg}
        </div>
      ))}
    </div>
  );
}

// ── Modal shell ────────────────────────────────────────────────
function Modal({ open, onClose, children, maxWidth = 480 }) {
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
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.48)', zIndex: 50,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      }}>
      <div style={{
        background: '#fff', borderRadius: 16, padding: 28, width: '100%',
        maxWidth, boxShadow: '0 20px 60px rgba(0,0,0,0.15)', maxHeight: '90vh', overflowY: 'auto',
      }}>
        {children}
      </div>
    </div>
  );
}

// ── Center form modal (Add / Edit) ─────────────────────────────
const EMPTY = { centerId: '', name: '', centerCode: '', city: '', state: '', address: '', status: 'Active' };

function CenterFormModal({ open, onClose, initial, onSave }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const isEdit = !!initial;

  useEffect(() => {
    if (open) { setForm(initial ?? EMPTY); setErr(''); }
  }, [open, initial]);

  const s = (k, v) => setForm(p => ({ ...p, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    if (!form.name.trim())       { setErr('Center name is required.'); return; }
    if (!form.centerCode.trim()) { setErr('Center code is required.'); return; }
    if (!form.city.trim())       { setErr('City is required.'); return; }
    if (!form.state.trim())      { setErr('State is required.'); return; }
    setSaving(true); setErr('');
    try { await onSave(form); onClose(); }
    catch (ex) { setErr(ex.message); }
    finally { setSaving(false); }
  }

  const fields = [
    { key: 'centerId',   label: 'Center ID',   placeholder: 'CTR-007', disabled: isEdit },
    { key: 'name',       label: 'Center name', placeholder: 'Jodhpur Main', req: true },
    { key: 'centerCode', label: 'Center code', placeholder: 'JDP-01', req: true },
    { key: 'city',       label: 'City',        placeholder: 'Jodhpur', req: true },
    { key: 'state',      label: 'State',       placeholder: 'Rajasthan', req: true },
    { key: 'address',    label: 'Address',     placeholder: 'Basni Industrial Area' },
  ];

  return (
    <Modal open={open} onClose={onClose} maxWidth={440}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 9, background: C.redL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MdOutlineStorefront size={19} color={C.red} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.dark }}>{isEdit ? 'Edit center' : 'Add center'}</div>
            <div style={{ fontSize: 12, color: C.grey, marginTop: 1 }}>{isEdit ? 'Update center record.' : 'Create a new operational center.'}</div>
          </div>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: C.grey }}>&times;</button>
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        {fields.map(({ key, label, placeholder, req, disabled }) => (
          <div key={key}>
            <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 5 }}>
              {label} {req && <span style={{ color: C.red }}>*</span>}
            </label>
            <input
              style={{ ...inp, background: disabled ? '#f9fafb' : '#fff', color: disabled ? C.grey : C.dark }}
              value={form[key] || ''}
              onChange={e => !disabled && s(key, e.target.value)}
              placeholder={placeholder}
              disabled={disabled}
            />
          </div>
        ))}

        {/* Status */}
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 5 }}>
            Status <span style={{ color: C.red }}>*</span>
          </label>
          <div style={{ position: 'relative' }}>
            <select style={{ ...inp, appearance: 'none', paddingRight: 36 }}
              value={form.status} onChange={e => s('status', e.target.value)}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}>
              <FiChevronDown size={14} />
            </span>
          </div>
        </div>

        {/* Notice */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 11px', borderRadius: 8, background: '#f0f9ff', border: '1px solid #bae6fd', fontSize: 12, color: '#0369a1' }}>
          <FiInfo size={13} /> Center ID must be unique across the system.
        </div>

        {err && (
          <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fef2f2', border: `1px solid ${C.redB}`, color: C.red, fontSize: 13 }}>
            {err}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, marginTop: 2 }}>
          <button type="button" onClick={onClose}
            style={{ flex: 1, padding: '10px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontWeight: 600, cursor: 'pointer', fontSize: 14 }}>
            Cancel
          </button>
          <button type="submit" disabled={saving}
            style={{ flex: 1, padding: '10px', borderRadius: 8, border: 'none', background: saving ? '#fca5a5' : C.red, color: '#fff', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontSize: 14 }}>
            {saving ? 'Saving\u2026' : isEdit ? 'Save changes' : 'Add center'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── View modal ─────────────────────────────────────────────────
function ViewModal({ open, onClose, record }) {
  if (!record) return null;
  const rows = [
    ['Center ID',   record.centerId],
    ['Center name', record.name],
    ['Center code', record.centerCode],
    ['City',        record.city],
    ['State',       record.state],
    ['Address',     record.address],
    ['Status',      record.status],
  ];
  return (
    <Modal open={open} onClose={onClose} maxWidth={420}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: C.dark }}>Center details</h2>
          <p style={{ margin: '3px 0 0', fontSize: 13, color: C.grey }}>{record.name}</p>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: C.grey }}>&times;</button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {rows.map(([label, value]) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: `1px solid ${C.border}` }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.grey }}>{label}</span>
            <span style={{ fontSize: 13, color: C.dark, fontWeight: 500 }}>{value || '\u2014'}</span>
          </div>
        ))}
      </div>
    </Modal>
  );
}

// ── Delete confirm ─────────────────────────────────────────────
function DeleteModal({ open, onClose, name, onConfirm }) {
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
        <div style={{ width: 48, height: 48, borderRadius: '50%', background: C.redL, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
          <FiTrash2 size={22} color={C.red} />
        </div>
        <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700, color: C.dark }}>Delete center</h3>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: C.grey }}>
          Delete <strong style={{ color: C.dark }}>{name}</strong>? This cannot be undone.
        </p>
        {err && (
          <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fef2f2', border: `1px solid ${C.redB}`, color: C.red, fontSize: 13, marginBottom: 14 }}>
            {err}
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button onClick={onClose}
            style={{ padding: '8px 24px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#f9fafb', fontWeight: 600, cursor: 'pointer', fontSize: 13 }}>
            Cancel
          </button>
          <button onClick={handle} disabled={loading}
            style={{ padding: '8px 24px', borderRadius: 8, border: 'none', background: loading ? '#fca5a5' : C.red, color: '#fff', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', fontSize: 13 }}>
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
  const end = Math.min(page * perPage, total);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', borderTop: `1px solid ${C.border}`, fontSize: 13, color: C.grey }}>
      <span>Showing {total === 0 ? 0 : start}&ndash;{end} of {total} centers</span>
      <div style={{ display: 'flex', gap: 4 }}>
        <button onClick={() => onChange(page - 1)} disabled={page <= 1}
          style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${C.border}`, background: '#f9fafb', cursor: page <= 1 ? 'not-allowed' : 'pointer', color: page <= 1 ? '#d1d5db' : C.dark, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FiChevronLeft size={14} />
        </button>
        {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
          <button key={p} onClick={() => onChange(p)}
            style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${p === page ? C.red : C.border}`, background: p === page ? C.red : '#f9fafb', color: p === page ? '#fff' : C.dark, cursor: 'pointer', fontWeight: p === page ? 700 : 400, fontSize: 13 }}>
            {p}
          </button>
        ))}
        <button onClick={() => onChange(page + 1)} disabled={page >= pages}
          style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${C.border}`, background: '#f9fafb', cursor: page >= pages ? 'not-allowed' : 'pointer', color: page >= pages ? '#d1d5db' : C.dark, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
    <span style={{
      padding: '3px 11px', borderRadius: 999, fontSize: 11, fontWeight: 600,
      background: active ? C.greenL : '#f3f4f6',
      color: active ? C.green : C.grey,
      border: `1px solid ${active ? C.greenB : C.border}`,
    }}>
      {status}
    </span>
  );
}

// ── Toggle switch ──────────────────────────────────────────────
function Toggle({ active, onToggle }) {
  return (
    <button onClick={onToggle}
      style={{ width: 42, height: 23, borderRadius: 12, border: 'none', cursor: 'pointer', background: active ? C.green : '#d1d5db', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
      <span style={{ position: 'absolute', top: 2, left: active ? 21 : 2, width: 19, height: 19, borderRadius: '50%', background: '#fff', transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
    </button>
  );
}

// ── Main page ──────────────────────────────────────────────────
export default function CenterName() {
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  // Filters
  const [search,  setSearch]  = useState('');
  const [fCity,   setFCity]   = useState('');
  const [fState,  setFState]  = useState('');
  const [fStatus, setFStatus] = useState('');
  const [page,    setPage]    = useState(1);

  // Modals
  const [addOpen,  setAddOpen]  = useState(false);
  const [editRec,  setEditRec]  = useState(null);
  const [viewRec,  setViewRec]  = useState(null);
  const [delRec,   setDelRec]   = useState(null);

  const { toasts, push } = useToast();

  // ── Load ──
  async function load() {
    setLoading(true); setError('');
    try {
      const data = await fetchCenterDirectory();
      setCenters(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []); // eslint-disable-line

  // ── Derived ──
  const cities  = unique(centers.map(c => c.city));
  const states  = unique(centers.map(c => c.state));
  const total   = centers.length;
  const active  = centers.filter(c => c.status === 'Active').length;
  const inactive = total - active;

  // ── Filter ──
  const filtered = centers.filter(c => {
    const q = search.toLowerCase();
    const matchQ  = !q       || c.name?.toLowerCase().includes(q) || c.centerId?.toLowerCase().includes(q) || c.centerCode?.toLowerCase().includes(q);
    const matchC  = !fCity   || c.city   === fCity;
    const matchSt = !fState  || c.state  === fState;
    const matchS  = !fStatus || c.status === fStatus;
    return matchQ && matchC && matchSt && matchS;
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [search, fCity, fState, fStatus]);

  // ── Handlers ──
  async function handleAdd(form) {
    await addCenter(form);
    push(`Center "${form.name}" added.`);
    load();
  }
  async function handleEdit(form) {
    await updateCenter(form);
    push(`Center "${form.name}" updated.`);
    load();
  }
  async function handleDelete(centerId, name) {
    await deleteCenter(centerId);
    push(`"${name}" deleted.`);
    load();
  }
  async function handleToggle(record) {
    const next = record.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await updateCenter({ ...record, status: next });
      push(`${record.name} ${next === 'Active' ? 'activated' : 'deactivated'}.`);
      load();
    } catch (ex) { push(ex.message, 'error'); }
  }

  // ── Export CSV ──
  function exportCSV() {
    if (!filtered.length) { push('No data to export.', 'error'); return; }
    const headers = ['centerId', 'name', 'centerCode', 'city', 'state', 'address', 'status'];
    const csv = [
      headers.join(','),
      ...filtered.map(r => headers.map(h => `"${(r[h] || '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'centers.csv';
    a.click();
    push('CSV exported.');
  }

  // ── Stat cards config ──
  const stats = [
    {
      icon: <MdOutlineStorefront size={22} color={C.blue} />,
      accent: C.blue,
      value: total,
      label: 'Total centers',
    },
    {
      icon: <FiCheck size={22} color={C.green} />,
      accent: C.green,
      value: active,
      label: 'Active centers',
    },
    {
      icon: <FiX size={22} color={C.yellow} />,
      accent: C.yellow,
      value: inactive,
      label: 'Inactive centers',
    },
  ];

  const colHeaders = ['Center ID', 'Center name', 'Center code', 'City', 'State', 'Address', 'Status', 'Actions'];

  return (
    <div style={{ background: C.bg, minHeight: '100%' }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: C.dark }}>Center Name</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: C.grey }}>Manage operational center records.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={exportCSV}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
            <FiDownload size={14} /> Export CSV
          </button>
          <button onClick={() => setAddOpen(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 8, border: 'none', background: C.red, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 6px rgba(208,17,43,0.22)' }}>
            <FiPlus size={15} /> Add center
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px,1fr))', gap: 14, marginBottom: 20 }}>
        {stats.map(({ icon, accent, value, label }) => (
          <div key={label} style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 12, padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
            <div style={{ width: 46, height: 46, borderRadius: 11, background: `${accent}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {icon}
            </div>
            <div>
              <div style={{ fontSize: 28, fontWeight: 800, color: C.dark, lineHeight: 1 }}>{loading ? '—' : value}</div>
              <div style={{ fontSize: 12, color: C.grey, marginTop: 3 }}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Directory card */}
      <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>

        {/* Card header */}
        <div style={{ padding: '18px 20px 0' }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 17, fontWeight: 700, color: C.dark }}>Center directory</h2>

          {/* Filters */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {/* Search */}
            <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 320 }}>
              <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}>
                <FiSearch size={14} />
              </span>
              <input style={{ ...inp, paddingLeft: 32 }} placeholder="Search center name or code"
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>

            {/* City */}
            <div style={{ position: 'relative', flex: '0 1 150px' }}>
              <select value={fCity} onChange={e => setFCity(e.target.value)}
                style={{ ...inp, appearance: 'none', paddingRight: 30, width: 'auto', flex: 'unset' }}>
                <option value="">All cities</option>
                {cities.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}>
                <FiChevronDown size={13} />
              </span>
            </div>

            {/* State */}
            <div style={{ position: 'relative', flex: '0 1 150px' }}>
              <select value={fState} onChange={e => setFState(e.target.value)}
                style={{ ...inp, appearance: 'none', paddingRight: 30, width: 'auto', flex: 'unset' }}>
                <option value="">All states</option>
                {states.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}>
                <FiChevronDown size={13} />
              </span>
            </div>

            {/* Status */}
            <div style={{ position: 'relative', flex: '0 1 150px' }}>
              <select value={fStatus} onChange={e => setFStatus(e.target.value)}
                style={{ ...inp, appearance: 'none', paddingRight: 30, width: 'auto', flex: 'unset' }}>
                <option value="">All statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}>
                <FiChevronDown size={13} />
              </span>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '56px 0' }}>
            <div style={{ width: 34, height: 34, borderRadius: '50%', border: `4px solid ${C.border}`, borderTopColor: C.red, animation: 'spin 0.7s linear infinite' }} />
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 20px 20px', padding: '12px 16px', borderRadius: 10, background: '#fef2f2', border: `1px solid ${C.redB}`, color: C.red, fontSize: 13 }}>
            <FiAlertTriangle size={15} /> {error}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && centers.length === 0 && (
          <div style={{ padding: '56px 20px', textAlign: 'center' }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <FiMapPin size={26} color={C.grey} />
            </div>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: C.dark }}>No centers yet</p>
            <p style={{ margin: '6px 0 18px', fontSize: 13, color: C.grey }}>Add your first operational center to get started.</p>
            <button onClick={() => setAddOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 20px', borderRadius: 8, border: 'none', background: C.red, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
              <FiPlus size={14} /> Add center
            </button>
          </div>
        )}

        {/* Table */}
        {!loading && !error && centers.length > 0 && (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f9fafb', borderBottom: `1px solid ${C.border}` }}>
                    {colHeaders.map(h => (
                      <th key={h} style={{ padding: '11px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paged.length === 0 ? (
                    <tr>
                      <td colSpan={colHeaders.length} style={{ padding: '40px', textAlign: 'center', color: C.grey, fontSize: 14 }}>
                        No centers match your filters.
                      </td>
                    </tr>
                  ) : paged.map((r, i) => (
                    <tr key={r.centerId + i}
                      style={{ borderBottom: `1px solid #f3f4f6`, transition: 'background 0.1s' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '11px 16px', fontFamily: 'monospace', fontSize: 12, color: C.dark, whiteSpace: 'nowrap' }}>
                        {r.centerId}
                      </td>
                      <td style={{ padding: '11px 16px', fontWeight: 600, color: C.dark, whiteSpace: 'nowrap' }}>
                        {r.name}
                      </td>
                      <td style={{ padding: '11px 16px', color: C.grey, whiteSpace: 'nowrap' }}>
                        {r.centerCode}
                      </td>
                      <td style={{ padding: '11px 16px', color: C.grey }}>{r.city}</td>
                      <td style={{ padding: '11px 16px', color: C.grey }}>{r.state}</td>
                      <td style={{ padding: '11px 16px', color: C.grey, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {r.address || '\u2014'}
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <StatusBadge status={r.status} />
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {[
                            [<FiEye size={13} />,   'View',   () => setViewRec(r)],
                            [<FiEdit2 size={13} />, 'Edit',   () => setEditRec(r)],
                            [<FiTrash2 size={13} />, 'Delete', () => setDelRec(r)],
                          ].map(([ico, title, fn]) => (
                            <button key={title} onClick={fn} title={title}
                              style={{ width: 28, height: 28, borderRadius: 6, border: `1px solid ${C.border}`, background: '#f9fafb', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.grey }}>
                              {ico}
                            </button>
                          ))}
                          <Toggle active={r.status === 'Active'} onToggle={() => handleToggle(r)} />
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

      {/* Modals */}
      <CenterFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        initial={null}
        onSave={handleAdd}
      />
      <CenterFormModal
        open={!!editRec}
        onClose={() => setEditRec(null)}
        initial={editRec}
        onSave={handleEdit}
      />
      <ViewModal
        open={!!viewRec}
        onClose={() => setViewRec(null)}
        record={viewRec}
      />
      <DeleteModal
        open={!!delRec}
        onClose={() => setDelRec(null)}
        name={delRec?.name || ''}
        onConfirm={async () => {
          await handleDelete(delRec.centerId, delRec.name);
          setDelRec(null);
        }}
      />

      <Toasts toasts={toasts} />
    </div>
  );
}
