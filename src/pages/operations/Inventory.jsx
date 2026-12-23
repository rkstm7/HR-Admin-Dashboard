import { useState, useMemo, useEffect } from 'react';
import PageHeader from '../../components/ui/PageHeader';
import { usePermission } from '../../hooks/usePermission';
import {
  fetchInventory,
  addInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
} from '../../api/gsheet';

/* ─── Constants ─────────────────────────────────────────────── */
const STATUS_STYLES = {
  'In Stock':    { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  'Low Stock':   { bg: '#fffbeb', color: '#d97706', border: '#fde68a' },
  'Out of Stock':{ bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
  'Retired':     { bg: '#f9fafb', color: '#6b7280', border: '#e5e7eb' },
};

const CATEGORY_STYLES = {
  Equipment:  { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' },
  Consumable: { bg: '#f5f3ff', color: '#7c3aed', border: '#ddd6fe' },
  Uniform:    { bg: '#fff7ed', color: '#c2410c', border: '#fed7aa' },
  IT:         { bg: '#ecfdf5', color: '#059669', border: '#a7f3d0' },
  Other:      { bg: '#f9fafb', color: '#6b7280', border: '#e5e7eb' },
};

const STATUSES   = ['All', 'In Stock', 'Low Stock', 'Out of Stock', 'Retired'];
const CATEGORIES = ['All', 'Equipment', 'Consumable', 'Uniform', 'IT', 'Other'];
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
    }}>{label}</span>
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
  box:      'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
  warn:     'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
  chevL:    'M15 19l-7-7 7-7',
  chevR:    'M9 5l7 7-7 7',
  total:    'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
  close:    'M6 18L18 6M6 6l12 12',
  tag:      'M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z',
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

function EmptyRow({ cols }) {
  return (
    <tr>
      <td colSpan={cols} style={{ textAlign: 'center', padding: '56px 24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 38 }}>📦</span>
          <p style={{ fontSize: 15, fontWeight: 600, color: '#374151', margin: 0 }}>No inventory items found</p>
          <p style={{ fontSize: 13, color: '#9ca3af', margin: 0 }}>Adjust filters or add a new item.</p>
        </div>
      </td>
    </tr>
  );
}

/* ─── MODAL ──────────────────────────────────────────────────── */
const EMPTY_FORM = {
  itemName: '', itemCode: '', category: 'Equipment',
  quantity: '', unit: 'pcs', center: '', status: 'In Stock', remarks: '',
};

function ItemModal({ onClose, onSave, initial }) {
  const editing = !!initial;
  const [form, setForm]     = useState(initial || EMPTY_FORM);
  const [errors, setErrors] = useState({});

  function set(k, v) { setForm(p => ({ ...p, [k]: v })); setErrors(p => ({ ...p, [k]: '' })); }

  function validate() {
    const e = {};
    if (!form.itemName.trim()) e.itemName = 'Item name is required.';
    if (!form.center.trim())   e.center   = 'Center is required.';
    if (form.quantity === '' || isNaN(Number(form.quantity))) e.quantity = 'Valid quantity required.';
    return e;
  }

  function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onSave({ ...form, quantity: Number(form.quantity), id: form.id || Date.now() });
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
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 24px 16px', borderBottom: '1px solid #f3f4f6',
        }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#111827' }}>
              {editing ? 'Edit Item' : 'Add Inventory Item'}
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: '#6b7280' }}>
              {editing ? 'Update item details.' : 'Fill in the details to add a new item.'}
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
            {/* Item Name */}
            <div>
              <label style={lbl}>Item Name <span style={{ color: '#dc2626' }}>*</span></label>
              <input type="text" placeholder="e.g. Safety Helmet"
                value={form.itemName} onChange={e => set('itemName', e.target.value)}
                style={{ ...inp, borderColor: errors.itemName ? '#fca5a5' : '#e5e7eb' }} />
              {errors.itemName && <p style={err}>{errors.itemName}</p>}
            </div>
            {/* Item Code + Center */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={lbl}>Item Code</label>
                <input type="text" placeholder="e.g. ITEM-001"
                  value={form.itemCode} onChange={e => set('itemCode', e.target.value)}
                  style={inp} />
              </div>
              <div>
                <label style={lbl}>Center <span style={{ color: '#dc2626' }}>*</span></label>
                <input type="text" placeholder="e.g. Jodhpur Main"
                  value={form.center} onChange={e => set('center', e.target.value)}
                  style={{ ...inp, borderColor: errors.center ? '#fca5a5' : '#e5e7eb' }} />
                {errors.center && <p style={err}>{errors.center}</p>}
              </div>
            </div>
            {/* Category + Status */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={lbl}>Category</label>
                <div style={{ position: 'relative' }}>
                  <select value={form.category} onChange={e => set('category', e.target.value)}
                    style={{ ...inp, paddingRight: 32, appearance: 'none', cursor: 'pointer' }}>
                    {['Equipment', 'Consumable', 'Uniform', 'IT', 'Other'].map(c => <option key={c}>{c}</option>)}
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
                    {['In Stock', 'Low Stock', 'Out of Stock', 'Retired'].map(s => <option key={s}>{s}</option>)}
                  </select>
                  <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
                    <Ico d="M19 9l-7 7-7-7" size={11} sw={2.5} />
                  </span>
                </div>
              </div>
            </div>
            {/* Quantity + Unit */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={lbl}>Quantity <span style={{ color: '#dc2626' }}>*</span></label>
                <input type="number" min="0" placeholder="0"
                  value={form.quantity} onChange={e => set('quantity', e.target.value)}
                  style={{ ...inp, borderColor: errors.quantity ? '#fca5a5' : '#e5e7eb' }} />
                {errors.quantity && <p style={err}>{errors.quantity}</p>}
              </div>
              <div>
                <label style={lbl}>Unit</label>
                <div style={{ position: 'relative' }}>
                  <select value={form.unit} onChange={e => set('unit', e.target.value)}
                    style={{ ...inp, paddingRight: 32, appearance: 'none', cursor: 'pointer' }}>
                    {['pcs', 'kg', 'ltr', 'box', 'set', 'pair', 'unit'].map(u => <option key={u}>{u}</option>)}
                  </select>
                  <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
                    <Ico d="M19 9l-7 7-7-7" size={11} sw={2.5} />
                  </span>
                </div>
              </div>
            </div>
            {/* Remarks */}
            <div>
              <label style={lbl}>Remarks</label>
              <textarea rows={2} placeholder="Optional notes…"
                value={form.remarks} onChange={e => set('remarks', e.target.value)}
                style={{ ...inp, resize: 'vertical', minHeight: 60 }} />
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
              {editing ? 'Save Changes' : 'Add Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── DELETE CONFIRM ─────────────────────────────────────────── */
function DeleteConfirm({ item, onClose, onConfirm }) {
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
          color: '#dc2626',
        }}>
          <Ico d={ICONS.trash} size={24} sw={1.8} />
        </div>
        <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 700, color: '#111827' }}>Delete Item?</h3>
        <p style={{ margin: '0 0 24px', fontSize: 13, color: '#6b7280' }}>
          "<strong>{item.itemName}</strong>" will be permanently removed from inventory.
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
export default function Inventory() {
  const { canEdit, canDelete } = usePermission();

  const [items,    setItems]    = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [search,   setSearch]   = useState('');
  const [statusF,  setStatusF]  = useState('All');
  const [catF,     setCatF]     = useState('All');
  const [page,     setPage]     = useState(1);
  const [modal,    setModal]    = useState(null);
  const [delItem,  setDelItem]  = useState(null);

  async function load() {
    setLoading(true); setError('');
    try {
      const data = await fetchInventory();
      setItems(Array.isArray(data) ? data : []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    let out = items;
    if (statusF !== 'All') out = out.filter(i => i.status === statusF);
    if (catF !== 'All')    out = out.filter(i => i.category === catF);
    if (search.trim()) {
      const q = search.toLowerCase();
      out = out.filter(i =>
        (i.itemName || '').toLowerCase().includes(q) ||
        (i.itemCode || '').toLowerCase().includes(q) ||
        (i.center   || '').toLowerCase().includes(q)
      );
    }
    return [...out].sort((a, b) => (a.itemName || '').localeCompare(b.itemName || ''));
  }, [items, statusF, catF, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function handleSave(form) {
    try {
      if (form.id && modal !== 'add') {
        await updateInventoryItem(form);
      } else {
        await addInventoryItem(form);
      }
      setModal(null);
      load();
    } catch (e) { setError(e.message); }
  }

  async function handleDelete() {
    try {
      await deleteInventoryItem(delItem.id || delItem.itemId);
      setDelItem(null);
      load();
    } catch (e) { setError(e.message); }
  }

  function exportCSV() {
    if (!filtered.length) return;
    const header = ['Item Name', 'Item Code', 'Category', 'Center', 'Quantity', 'Unit', 'Status', 'Remarks'];
    const rows = filtered.map(r =>
      [r.itemName, r.itemCode, r.category, r.center, r.quantity, r.unit, r.status, r.remarks]
        .map(v => `"${(v || '').toString().replace(/"/g, '""')}"`).join(',')
    );
    const csv  = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: 'inventory.csv' });
    a.click();
    URL.revokeObjectURL(url);
  }

  const totalItems = items.length;
  const inStock    = items.filter(i => i.status === 'In Stock').length;
  const lowStock   = items.filter(i => i.status === 'Low Stock').length;
  const outOfStock = items.filter(i => i.status === 'Out of Stock').length;

  const selStyle = {
    padding: '7px 32px 7px 12px', border: '1px solid #e5e7eb', borderRadius: 8,
    fontSize: 13, color: '#374151', background: '#fff', appearance: 'none',
    cursor: 'pointer', outline: 'none', fontFamily: 'inherit',
  };

  return (
    <div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      <PageHeader title="Inventory" subtitle="Track and manage equipment, consumables, and supplies across centers.">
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
            <Ico d={ICONS.plus} size={15} sw={2.5} /> Add Item
          </button>
        )}
      </PageHeader>

      {/* Loading */}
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
          {/* Summary */}
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
            <SummaryCard iconD={ICONS.total} iconBg="#ede9fe" iconColor="#7c3aed" count={totalItems} label="Total items" />
            <SummaryCard iconD={ICONS.box}   iconBg="#f0fdf4" iconColor="#16a34a" count={inStock}    label="In Stock" />
            <SummaryCard iconD={ICONS.warn}  iconBg="#fffbeb" iconColor="#d97706" count={lowStock}   label="Low Stock" />
            <SummaryCard iconD={ICONS.tag}   iconBg="#fef2f2" iconColor="#dc2626" count={outOfStock} label="Out of Stock" />
          </div>

          {/* Table card */}
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
            {/* Toolbar */}
            <div style={{ padding: '14px 20px', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid #f3f4f6' }}>
              <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 300 }}>
                <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', pointerEvents: 'none' }}>
                  <Ico d={ICONS.search} size={15} sw={2} />
                </span>
                <input type="text" placeholder="Search items…" value={search}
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
              {/* Category filter */}
              <div style={{ position: 'relative' }}>
                <select value={catF} onChange={e => { setCatF(e.target.value); setPage(1); }} style={selStyle}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
                <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
                  <Ico d="M19 9l-7 7-7-7" size={11} sw={2.5} />
                </span>
              </div>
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
                    {['Item Name', 'Item Code', 'Category', 'Center', 'Qty', 'Status', 'Remarks', 'Actions'].map(h => (
                      <th key={h} style={{
                        padding: '11px 16px', textAlign: 'left', fontSize: 11.5,
                        fontWeight: 700, color: '#6b7280', textTransform: 'uppercase',
                        letterSpacing: '0.04em', whiteSpace: 'nowrap',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? <EmptyRow cols={8} /> : paginated.map((item, i) => (
                    <tr key={item.id || i} style={{ borderBottom: '1px solid #f3f4f6' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '12px 16px', fontWeight: 600, color: '#111827' }}>{item.itemName || '—'}</td>
                      <td style={{ padding: '12px 16px', color: '#6b7280', fontFamily: 'monospace', fontSize: 12 }}>{item.itemCode || '—'}</td>
                      <td style={{ padding: '12px 16px' }}><Pill label={item.category} map={CATEGORY_STYLES} /></td>
                      <td style={{ padding: '12px 16px', color: '#374151' }}>{item.center || '—'}</td>
                      <td style={{ padding: '12px 16px', fontWeight: 600, color: '#111827' }}>
                        {item.quantity ?? '—'} <span style={{ fontSize: 11, color: '#9ca3af', fontWeight: 400 }}>{item.unit || ''}</span>
                      </td>
                      <td style={{ padding: '12px 16px' }}><Pill label={item.status} map={STATUS_STYLES} /></td>
                      <td style={{ padding: '12px 16px', color: '#6b7280', maxWidth: 160 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.remarks || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', gap: 2 }}>
                          {canEdit && (
                            <IconBtn title="Edit" onClick={() => setModal(item)}>
                              <Ico d={ICONS.edit} size={15} sw={1.8} />
                            </IconBtn>
                          )}
                          {canDelete && (
                            <IconBtn title="Delete" onClick={() => setDelItem(item)} danger>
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
                  {filtered.length} item{filtered.length !== 1 ? 's' : ''}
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
        <ItemModal
          onClose={() => setModal(null)}
          onSave={handleSave}
          initial={modal === 'add' ? null : modal}
        />
      )}
      {delItem && (
        <DeleteConfirm
          item={delItem}
          onClose={() => setDelItem(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
