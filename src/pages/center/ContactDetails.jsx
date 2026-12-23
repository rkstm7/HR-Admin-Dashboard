import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FiPlus, FiDownload, FiSearch, FiChevronDown, FiChevronLeft,
  FiChevronRight, FiEye, FiEdit2, FiTrash2, FiX, FiCheck,
  FiPhone, FiMail, FiAlertTriangle, FiUser,
} from 'react-icons/fi';
import {
  fetchContacts, fetchCenterDirectory,
  addContact, updateContact, deleteContact,
} from '../../api/gsheet';

// ── Design tokens ──────────────────────────────────────────────
const C = {
  red: '#d0112b', redL: '#fff0f1', redB: '#fecdd3',
  bg: '#f3f4f8', border: '#e5e7eb',
  dark: '#111827', grey: '#6b7280',
  green: '#059669', greenL: '#ecfdf5', greenB: '#a7f3d0',
  blue: '#2563eb', blueL: '#eff6ff', blueB: '#bfdbfe',
  purple: '#7c3aed', purpleL: '#f5f3ff', purpleB: '#ddd6fe',
  yellow: '#d97706', yellowL: '#fffbeb', yellowB: '#fde68a',
  pink: '#db2777', pinkL: '#fdf2f8', pinkB: '#fbcfe8',
  teal: '#0d9488', tealL: '#f0fdfa', tealB: '#99f6e4',
  orange: '#ea580c', orangeL: '#fff7ed', orangeB: '#fed7aa',
};

const PAGE_SIZE = 10;

const CATEGORIES = ['Vendor', 'Manager', 'Team Leader', 'Executive', 'HR', 'Other'];

const CATEGORY_STYLE = {
  'Vendor':      { bg: C.blueL,   color: C.blue,   border: C.blueB   },
  'Manager':     { bg: C.purpleL, color: C.purple,  border: C.purpleB },
  'Team Leader': { bg: C.tealL,   color: C.teal,    border: C.tealB   },
  'Executive':   { bg: C.yellowL, color: C.yellow,  border: C.yellowB },
  'HR':          { bg: C.pinkL,   color: C.pink,    border: C.pinkB   },
  'Other':       { bg: '#f3f4f6', color: C.grey,    border: C.border  },
};

function unique(arr) { return [...new Set(arr.filter(Boolean))]; }

function maskPhone(phone) {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return phone;
  return `+91 ${digits.slice(0, 2)}\u2022\u2022\u2022 \u2022\u2022${digits.slice(-3)}`;
}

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
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.48)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: 28, width: '100%', maxWidth, boxShadow: '0 20px 60px rgba(0,0,0,0.15)', maxHeight: '90vh', overflowY: 'auto' }}>
        {children}
      </div>
    </div>
  );
}

// ── Contact form modal (Add / Edit) ───────────────────────────
const EMPTY = { id: '', name: '', center: '', category: '', company: '', mobile: '', email: '', status: 'Active' };

function ContactFormModal({ open, onClose, initial, onSave, centers }) {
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
    if (!form.name.trim())    { setErr('Contact name is required.'); return; }
    if (!form.center)         { setErr('Center is required.'); return; }
    if (!form.category)       { setErr('Category is required.'); return; }
    if (!form.mobile.trim())  { setErr('Mobile number is required.'); return; }
    setSaving(true); setErr('');
    try { await onSave(form); onClose(); }
    catch (ex) { setErr(ex.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} maxWidth={440}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 9, background: C.redL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FiUser size={18} color={C.red} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.dark }}>{isEdit ? 'Edit contact' : 'Add contact'}</div>
            <div style={{ fontSize: 12, color: C.grey, marginTop: 1 }}>{isEdit ? 'Update contact record.' : 'Add a new center contact.'}</div>
          </div>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: C.grey }}>&times;</button>
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        {/* Name */}
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 5 }}>
            Contact name <span style={{ color: C.red }}>*</span>
          </label>
          <input style={inp} value={form.name} onChange={e => s('name', e.target.value)} placeholder="e.g. Ravi Mehta" />
        </div>

        {/* Center */}
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 5 }}>
            Center <span style={{ color: C.red }}>*</span>
          </label>
          <div style={{ position: 'relative' }}>
            <select style={{ ...inp, appearance: 'none', paddingRight: 32 }}
              value={form.center} onChange={e => s('center', e.target.value)}>
              <option value="">Select center</option>
              {centers.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>
        </div>

        {/* Category */}
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 5 }}>
            Category <span style={{ color: C.red }}>*</span>
          </label>
          <div style={{ position: 'relative' }}>
            <select style={{ ...inp, appearance: 'none', paddingRight: 32 }}
              value={form.category} onChange={e => s('category', e.target.value)}>
              <option value="">Select category</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>
        </div>

        {/* Company / Vendor */}
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 5 }}>Company / Vendor</label>
          <input style={inp} value={form.company} onChange={e => s('company', e.target.value)} placeholder="e.g. Team Horizon" />
        </div>

        {/* Mobile */}
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 5 }}>
            Mobile <span style={{ color: C.red }}>*</span>
          </label>
          <input style={inp} value={form.mobile} onChange={e => s('mobile', e.target.value)} placeholder="+91 98XXXXXXXX" />
        </div>

        {/* Email */}
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 5 }}>Email</label>
          <input style={inp} type="email" value={form.email} onChange={e => s('email', e.target.value)} placeholder="name@example.com" />
        </div>

        {/* Status */}
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: C.dark, display: 'block', marginBottom: 5 }}>
            Status <span style={{ color: C.red }}>*</span>
          </label>
          <div style={{ position: 'relative' }}>
            <select style={{ ...inp, appearance: 'none', paddingRight: 32 }}
              value={form.status} onChange={e => s('status', e.target.value)}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>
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
            {saving ? 'Saving\u2026' : isEdit ? 'Save changes' : 'Add contact'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── View modal ─────────────────────────────────────────────────
function ViewModal({ open, onClose, record }) {
  if (!record) return null;
  const catStyle = CATEGORY_STYLE[record.category] || CATEGORY_STYLE['Other'];
  const rows = [
    ['Center',           record.center],
    ['Category',         null],
    ['Company / Vendor', record.company],
    ['Mobile',           record.mobile],
    ['Email',            record.email],
    ['Status',           record.status],
  ];
  return (
    <Modal open={open} onClose={onClose} maxWidth={420}>
      {/* Avatar header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: '50%', background: C.redL, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 700, color: C.red }}>
            {record.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.dark }}>{record.name}</div>
            <div style={{ fontSize: 12, color: C.grey, marginTop: 1 }}>{record.center}</div>
          </div>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: C.grey }}>&times;</button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {rows.map(([label, value]) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: `1px solid ${C.border}` }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.grey }}>{label}</span>
            {label === 'Category' ? (
              <span style={{ padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: catStyle.bg, color: catStyle.color, border: `1px solid ${catStyle.border}` }}>
                {record.category}
              </span>
            ) : label === 'Status' ? (
              <span style={{ padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: value === 'Active' ? C.greenL : '#f3f4f6', color: value === 'Active' ? C.green : C.grey, border: `1px solid ${value === 'Active' ? C.greenB : C.border}` }}>
                {value}
              </span>
            ) : (
              <span style={{ fontSize: 13, color: C.dark, fontWeight: 500 }}>{value || '\u2014'}</span>
            )}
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
        <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700, color: C.dark }}>Delete contact</h3>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: C.grey }}>
          Delete <strong style={{ color: C.dark }}>{name}</strong>? This cannot be undone.
        </p>
        {err && <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fef2f2', border: `1px solid ${C.redB}`, color: C.red, fontSize: 13, marginBottom: 14 }}>{err}</div>}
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
  const end   = Math.min(page * perPage, total);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', borderTop: `1px solid ${C.border}`, fontSize: 13, color: C.grey }}>
      <span>Showing {total === 0 ? 0 : start}&ndash;{end} of {total} contacts</span>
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

// ── Category badge ─────────────────────────────────────────────
function CategoryBadge({ category }) {
  const st = CATEGORY_STYLE[category] || CATEGORY_STYLE['Other'];
  return (
    <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: st.bg, color: st.color, border: `1px solid ${st.border}`, whiteSpace: 'nowrap' }}>
      {category}
    </span>
  );
}

// ── Status badge ───────────────────────────────────────────────
function StatusBadge({ status }) {
  const active = status === 'Active';
  return (
    <span style={{ padding: '3px 11px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: active ? C.greenL : '#f3f4f6', color: active ? C.green : C.grey, border: `1px solid ${active ? C.greenB : C.border}` }}>
      {status}
    </span>
  );
}

// ── Main page ──────────────────────────────────────────────────
export default function ContactDetails() {
  const [contacts, setContacts] = useState([]);
  const [centers,  setCenters]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');

  // Tabs + filters
  const [activeTab, setActiveTab] = useState('All contacts');
  const [search,    setSearch]    = useState('');
  const [fCenter,   setFCenter]   = useState('');
  const [fCat,      setFCat]      = useState('');
  const [fStatus,   setFStatus]   = useState('');
  const [page,      setPage]      = useState(1);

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
      const [ct, cn] = await Promise.all([fetchContacts(), fetchCenterDirectory()]);
      setContacts(ct);
      setCenters(cn);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []); // eslint-disable-line

  // ── Derived ──
  const centerNames = unique(centers.map(c => c.name));

  const tabs = ['All contacts', ...CATEGORIES];

  // Tab counts
  const tabCount = tab => tab === 'All contacts'
    ? contacts.length
    : contacts.filter(c => c.category === tab).length;

  // ── Filter ──
  const filtered = contacts.filter(c => {
    const q  = search.toLowerCase();
    const matchQ   = !q       || c.name?.toLowerCase().includes(q) || c.mobile?.includes(q) || c.company?.toLowerCase().includes(q);
    const matchC   = !fCenter || c.center   === fCenter;
    const matchCat = !fCat    || c.category === fCat;
    const matchS   = !fStatus || c.status   === fStatus;
    const matchTab = activeTab === 'All contacts' || c.category === activeTab;
    return matchQ && matchC && matchCat && matchS && matchTab;
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  useEffect(() => { setPage(1); }, [search, fCenter, fCat, fStatus, activeTab]);

  // ── Handlers ──
  async function handleAdd(form) {
    await addContact(form);
    push(`Contact "${form.name}" added.`);
    load();
  }
  async function handleEdit(form) {
    await updateContact(form);
    push(`Contact "${form.name}" updated.`);
    load();
  }
  async function handleDelete(id, name) {
    await deleteContact(id);
    push(`"${name}" deleted.`);
    load();
  }

  // ── Export CSV ──
  function exportCSV() {
    if (!filtered.length) { push('No data to export.', 'error'); return; }
    const headers = ['name', 'center', 'category', 'company', 'mobile', 'email', 'status'];
    const csv = [
      headers.join(','),
      ...filtered.map(r => headers.map(h => `"${(r[h] || '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'contacts.csv';
    a.click();
    push('CSV exported.');
  }

  const colHeaders = ['Contact name', 'Center', 'Category', 'Company / Vendor', 'Mobile', 'Email', 'Status', 'Actions'];

  return (
    <div style={{ background: C.bg, minHeight: '100%' }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: C.dark }}>Contact Details</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: C.grey }}>Manage center-wise contacts by category.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={exportCSV}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
            <FiDownload size={14} /> Export CSV
          </button>
          <button onClick={() => setAddOpen(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 8, border: 'none', background: C.red, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 6px rgba(208,17,43,0.22)' }}>
            <FiPlus size={15} /> Add contact
          </button>
        </div>
      </div>

      {/* Main card */}
      <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: 14, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>

        {/* Category tabs */}
        <div style={{ display: 'flex', borderBottom: `1px solid ${C.border}`, overflowX: 'auto' }}>
          {tabs.map(tab => {
            const active = activeTab === tab;
            return (
              <button key={tab} onClick={() => setActiveTab(tab)}
                style={{
                  padding: '13px 20px', fontSize: 13, fontWeight: active ? 700 : 500,
                  color: active ? C.red : C.grey, background: 'transparent', border: 'none',
                  cursor: 'pointer', whiteSpace: 'nowrap',
                  borderBottom: active ? `2.5px solid ${C.red}` : '2.5px solid transparent',
                  marginBottom: '-1px', transition: 'color 0.15s',
                }}>
                {tab}
                {!loading && (
                  <span style={{ marginLeft: 6, fontSize: 11, fontWeight: 600, padding: '1px 7px', borderRadius: 999, background: active ? C.redL : '#f3f4f6', color: active ? C.red : C.grey }}>
                    {tabCount(tab)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Filters */}
        <div style={{ padding: '14px 20px', borderBottom: `1px solid ${C.border}`, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 320 }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}>
              <FiSearch size={14} />
            </span>
            <input style={{ ...inp, paddingLeft: 32 }} placeholder="Search name, phone or company"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          {/* Center */}
          <div style={{ position: 'relative', flex: '0 1 160px' }}>
            <select value={fCenter} onChange={e => setFCenter(e.target.value)}
              style={{ ...inp, appearance: 'none', paddingRight: 30 }}>
              <option value="">All centers</option>
              {centerNames.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>

          {/* Category */}
          <div style={{ position: 'relative', flex: '0 1 160px' }}>
            <select value={fCat} onChange={e => setFCat(e.target.value)}
              style={{ ...inp, appearance: 'none', paddingRight: 30 }}>
              <option value="">All categories</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>

          {/* Status */}
          <div style={{ position: 'relative', flex: '0 1 150px' }}>
            <select value={fStatus} onChange={e => setFStatus(e.target.value)}
              style={{ ...inp, appearance: 'none', paddingRight: 30 }}>
              <option value="">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>
        </div>

        {/* Directory heading */}
        <div style={{ padding: '16px 20px 0' }}>
          <h2 style={{ margin: '0 0 16px', fontSize: 17, fontWeight: 700, color: C.dark }}>Contact directory</h2>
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
        {!loading && !error && contacts.length === 0 && (
          <div style={{ padding: '56px 20px', textAlign: 'center' }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <FiUser size={26} color={C.grey} />
            </div>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: C.dark }}>No contacts yet</p>
            <p style={{ margin: '6px 0 18px', fontSize: 13, color: C.grey }}>Add your first contact to get started.</p>
            <button onClick={() => setAddOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 20px', borderRadius: 8, border: 'none', background: C.red, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
              <FiPlus size={14} /> Add contact
            </button>
          </div>
        )}

        {/* Table */}
        {!loading && !error && contacts.length > 0 && (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f9fafb', borderBottom: `1px solid ${C.border}` }}>
                    {colHeaders.map(h => (
                      <th key={h} style={{ padding: '11px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paged.length === 0 ? (
                    <tr>
                      <td colSpan={colHeaders.length} style={{ padding: '40px', textAlign: 'center', color: C.grey, fontSize: 14 }}>
                        No contacts match your filters.
                      </td>
                    </tr>
                  ) : paged.map((r, i) => (
                    <tr key={(r.id || r.name) + i}
                      style={{ borderBottom: `1px solid #f3f4f6`, transition: 'background 0.1s' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

                      {/* Name with avatar */}
                      <td style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <div style={{ width: 30, height: 30, borderRadius: '50%', background: C.redL, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: C.red, flexShrink: 0 }}>
                            {r.name?.charAt(0).toUpperCase()}
                          </div>
                          <span style={{ fontWeight: 600, color: C.dark }}>{r.name}</span>
                        </div>
                      </td>

                      <td style={{ padding: '10px 16px', color: C.grey, whiteSpace: 'nowrap' }}>{r.center}</td>

                      <td style={{ padding: '10px 16px' }}>
                        <CategoryBadge category={r.category} />
                      </td>

                      <td style={{ padding: '10px 16px', color: C.grey }}>{r.company || '\u2014'}</td>

                      {/* Mobile */}
                      <td style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: C.grey }}>
                          <FiPhone size={12} />
                          <span>{maskPhone(r.mobile)}</span>
                        </div>
                      </td>

                      {/* Email */}
                      <td style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}>
                        {r.email ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: C.grey }}>
                            <FiMail size={12} />
                            <span>{r.email}</span>
                          </div>
                        ) : (
                          <span style={{ color: '#d1d5db' }}>&mdash;</span>
                        )}
                      </td>

                      <td style={{ padding: '10px 16px' }}>
                        <StatusBadge status={r.status} />
                      </td>

                      <td style={{ padding: '10px 16px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {[
                            [<FiEye size={13} />,    'View',   () => setViewRec(r)],
                            [<FiEdit2 size={13} />,  'Edit',   () => setEditRec(r)],
                            [<FiTrash2 size={13} />, 'Delete', () => setDelRec(r)],
                          ].map(([ico, title, fn]) => (
                            <button key={title} onClick={fn} title={title}
                              style={{ width: 28, height: 28, borderRadius: 6, border: `1px solid ${C.border}`, background: '#f9fafb', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.grey }}>
                              {ico}
                            </button>
                          ))}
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
      <ContactFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        initial={null}
        onSave={handleAdd}
        centers={centerNames}
      />
      <ContactFormModal
        open={!!editRec}
        onClose={() => setEditRec(null)}
        initial={editRec}
        onSave={handleEdit}
        centers={centerNames}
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
          await handleDelete(delRec.id, delRec.name);
          setDelRec(null);
        }}
      />

      <Toasts toasts={toasts} />
    </div>
  );
}
