import { useState, useMemo, useEffect } from 'react';
import PageHeader from '../../components/ui/PageHeader';
import { usePermission } from '../../hooks/usePermission';
import {
  fetchOtherExpenses,
  addOtherExpense,
  deleteOtherExpense,
  fetchCenterDirectory,
} from '../../api/gsheet';

/* ─── Constants ─────────────────────────────────────────────────────────── */
const PAY_STATUS_STYLES = {
  Paid:    { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  Pending: { bg: '#fff7ed', color: '#d97706', border: '#fde68a' },
};

const STATUS_TABS  = ['All expenses', 'Pending', 'Paid'];
const PAGE_SIZE    = 6;

const CENTERS    = ['Center A', 'Center B', 'Center C', 'Center D', 'Center E'];
const CATEGORIES = ['Transport', 'Office supplies', 'Maintenance', 'Utilities', 'Refreshments', 'Miscellaneous'];

/* ─── Shared helper components ───────────────────────────────────────────── */
function Ico({ d, size = 16, sw = 1.8, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} fill="none" viewBox="0 0 24 24"
      stroke={color} strokeWidth={sw}>
      {(Array.isArray(d) ? d : [d]).map((p, i) => (
        <path key={i} strokeLinecap="round" strokeLinejoin="round" d={p} />
      ))}
    </svg>
  );
}

function Pill({ label, styles }) {
  if (!label || !styles) return null;
  return (
    <span style={{
      display: 'inline-block', padding: '2px 10px', borderRadius: 20,
      fontSize: 11.5, fontWeight: 600,
      background: styles.bg, color: styles.color,
      border: `1px solid ${styles.border}`, whiteSpace: 'nowrap',
    }}>
      {label}
    </span>
  );
}

function SummaryCard({ icon, iconBg, iconColor, count, label }) {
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
        {icon}
      </div>
      <div>
        <p style={{ fontSize: 22, fontWeight: 700, color: '#111827', margin: 0, lineHeight: 1 }}>
          {count}
        </p>
        <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0', fontWeight: 500 }}>
          {label}
        </p>
      </div>
    </div>
  );
}

function DropSelect({ value, onChange, options }) {
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{
          padding: '7px 32px 7px 12px',
          border: '1px solid #e5e7eb', borderRadius: 8,
          fontSize: 13, color: '#374151', background: '#fff',
          appearance: 'none', cursor: 'pointer', outline: 'none',
          fontFamily: 'inherit',
        }}
      >
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <span style={{
        position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
        pointerEvents: 'none', color: '#9ca3af',
      }}>
        <Ico d="M19 9l-7 7-7-7" size={11} sw={2.5} />
      </span>
    </div>
  );
}

function EmptyRow({ colSpan }) {
  return (
    <tr>
      <td colSpan={colSpan} style={{ textAlign: 'center', padding: '56px 24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 38 }}>💰</span>
          <p style={{ fontSize: 15, fontWeight: 600, color: '#374151', margin: 0 }}>No expenses found</p>
          <p style={{ fontSize: 13, color: '#9ca3af', margin: 0 }}>
            Adjust your filters or add a new expense to get started.
          </p>
        </div>
      </td>
    </tr>
  );
}

function IconBtn({ title, onClick, danger, children }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      title={title}
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 30, height: 30, borderRadius: 6, border: 'none', cursor: 'pointer',
        background: hov ? (danger ? '#fef2f2' : '#f3f4f6') : 'transparent',
        color:      hov ? (danger ? '#dc2626' : '#374151') : '#9ca3af',
        transition: 'all 0.15s',
      }}
    >
      {children}
    </button>
  );
}

/* ─── SVG icon paths ─────────────────────────────────────────────────────── */
const ICONS = {
  search:    'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
  cal:       'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  download:  'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4',
  plus:      'M12 4v16m8-8H4',
  eye:       ['M15 12a3 3 0 11-6 0 3 3 0 016 0z', 'M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'],
  edit:      'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  trash:     'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
  list:      ['M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2'],
  rupee:     'M9 8h6m-5 0a3 3 0 110 6H9l3 3m-3-6h6m6 1a9 9 0 11-18 0 9 9 0 0118 0z',
  wallet:    ['M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z'],
  alert:     ['M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z'],
  doc:       ['M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'],
  linkOff:   ['M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1'],
  chevL:     'M15 19l-7-7 7-7',
  chevR:     'M9 5l7 7-7 7',
};

/* ─── Month options helper ───────────────────────────────────────────────── */
function buildMonthOptions() {
  const opts = ['All months'];
  const now = new Date();
  for (let i = 0; i < 24; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    opts.push(d.toLocaleString('default', { month: 'short', year: 'numeric' }));
  }
  return opts;
}
const MONTH_OPTIONS = buildMonthOptions();

/* ─── Add Expense Modal ──────────────────────────────────────────────────── */
const EMPTY_FORM = {
  expenseId: '', date: '', center: '', category: '',
  description: '', amount: '', paymentStatus: 'Pending', receiptUrl: '',
};

function AddExpenseModal({ onClose, onSave, nextId, centerOptions }) {
  const [form,   setForm]   = useState({ ...EMPTY_FORM, expenseId: `EXP-${String(nextId).padStart(3, '0')}` });
  const [errors, setErrors] = useState({});

  function set(field, val) {
    setForm(prev => ({ ...prev, [field]: val }));
    setErrors(prev => ({ ...prev, [field]: '' }));
  }

  function validate() {
    const e = {};
    if (!form.date)                              e.date     = 'Date is required.';
    if (!form.center)                            e.center   = 'Center is required.';
    if (!form.category)                          e.category = 'Category is required.';
    if (!form.amount || Number(form.amount) <= 0) e.amount  = 'Amount must be greater than 0.';
    return e;
  }

  function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onSave({
      ...form,
      id:     Date.now(),
      amount: Number(form.amount),
    });
  }

  function handleBackdrop(e) {
    if (e.target === e.currentTarget) onClose();
  }

  const labelStyle = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 5 };
  const inputStyle = {
    width: '100%', boxSizing: 'border-box',
    padding: '9px 12px', border: '1px solid #e5e7eb', borderRadius: 8,
    fontSize: 13, color: '#111827', outline: 'none', fontFamily: 'inherit', background: '#fff',
  };
  const errStyle = { fontSize: 11.5, color: '#dc2626', marginTop: 4 };

  return (
    <div onClick={handleBackdrop} style={{
      position: 'fixed', inset: 0, zIndex: 50,
      background: 'rgba(17,24,39,0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 16, backdropFilter: 'blur(2px)',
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
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#111827' }}>Add Expense</h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: '#6b7280' }}>Fill in the expense details below.</p>
          </div>
          <button onClick={onClose} style={{
            width: 32, height: 32, borderRadius: 8, border: '1px solid #e5e7eb',
            background: '#f9fafb', cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center', color: '#6b7280', flexShrink: 0,
          }}>
            <Ico d={['M6 18L18 6M6 6l12 12']} size={14} sw={2.5} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Expense ID */}
            <div>
              <label style={labelStyle}>Expense ID</label>
              <input
                type="text"
                value={form.expenseId}
                readOnly
                style={{ ...inputStyle, background: '#f9fafb', color: '#6b7280', cursor: 'default' }}
              />
            </div>

            {/* Date + Center */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={labelStyle}>
                  Date <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="date"
                  value={form.date}
                  onChange={e => set('date', e.target.value)}
                  style={{ ...inputStyle, borderColor: errors.date ? '#fca5a5' : '#e5e7eb' }}
                  onFocus={e => e.target.style.borderColor = errors.date ? '#dc2626' : '#d0112b'}
                  onBlur={e => e.target.style.borderColor  = errors.date ? '#fca5a5' : '#e5e7eb'}
                />
                {errors.date && <p style={errStyle}>{errors.date}</p>}
              </div>

              <div>
                <label style={labelStyle}>
                  Center <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <select
                    value={form.center}
                    onChange={e => set('center', e.target.value)}
                    style={{ ...inputStyle, paddingRight: 32, appearance: 'none', cursor: 'pointer', borderColor: errors.center ? '#fca5a5' : '#e5e7eb' }}
                  >
                    <option value="">Select center</option>
                    {centerOptions.map(c => <option key={c}>{c}</option>)}
                  </select>
                  <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
                    <Ico d="M19 9l-7 7-7-7" size={11} sw={2.5} />
                  </span>
                </div>
                {errors.center && <p style={errStyle}>{errors.center}</p>}
              </div>
            </div>

            {/* Category */}
            <div>
              <label style={labelStyle}>
                Category <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <select
                  value={form.category}
                  onChange={e => set('category', e.target.value)}
                  style={{ ...inputStyle, paddingRight: 32, appearance: 'none', cursor: 'pointer', borderColor: errors.category ? '#fca5a5' : '#e5e7eb' }}
                >
                  <option value="">Select category</option>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
                <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
                  <Ico d="M19 9l-7 7-7-7" size={11} sw={2.5} />
                </span>
              </div>
              {errors.category && <p style={errStyle}>{errors.category}</p>}
            </div>

            {/* Description */}
            <div>
              <label style={labelStyle}>Description</label>
              <textarea
                rows={2}
                placeholder="Optional — brief description of the expense…"
                value={form.description}
                onChange={e => set('description', e.target.value)}
                style={{ ...inputStyle, resize: 'vertical', minHeight: 60 }}
                onFocus={e => e.target.style.borderColor = '#d0112b'}
                onBlur={e => e.target.style.borderColor  = '#e5e7eb'}
              />
            </div>

            {/* Amount + Payment status */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={labelStyle}>
                  Amount (₹) <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={e => set('amount', e.target.value)}
                  style={{ ...inputStyle, borderColor: errors.amount ? '#fca5a5' : '#e5e7eb' }}
                  onFocus={e => e.target.style.borderColor = errors.amount ? '#dc2626' : '#d0112b'}
                  onBlur={e => e.target.style.borderColor  = errors.amount ? '#fca5a5' : '#e5e7eb'}
                />
                {errors.amount && <p style={errStyle}>{errors.amount}</p>}
              </div>

              <div>
                <label style={labelStyle}>Payment Status</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['Pending', 'Paid'].map(s => {
                    const sel = form.paymentStatus === s;
                    const st  = PAY_STATUS_STYLES[s];
                    return (
                      <button
                        type="button"
                        key={s}
                        onClick={() => set('paymentStatus', s)}
                        style={{
                          flex: 1, padding: '9px 4px', borderRadius: 8, cursor: 'pointer',
                          fontSize: 13, fontWeight: 600, fontFamily: 'inherit',
                          border: sel ? `2px solid ${st.color}` : '1.5px solid #e5e7eb',
                          background: sel ? st.bg : '#fff',
                          color: sel ? st.color : '#6b7280',
                          transition: 'all 0.15s',
                        }}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Receipt URL */}
            <div>
              <label style={labelStyle}>Receipt link <span style={{ color: '#9ca3af', fontWeight: 400 }}>(optional)</span></label>
              <input
                type="url"
                placeholder="https://drive.google.com/…"
                value={form.receiptUrl}
                onChange={e => set('receiptUrl', e.target.value)}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#d0112b'}
                onBlur={e => e.target.style.borderColor  = '#e5e7eb'}
              />
            </div>

          </div>

          {/* Footer */}
          <div style={{
            padding: '14px 24px 20px', borderTop: '1px solid #f3f4f6',
            display: 'flex', justifyContent: 'flex-end', gap: 10,
          }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '9px 20px', borderRadius: 8, border: '1px solid #e5e7eb',
                background: '#fff', fontSize: 13, fontWeight: 600,
                color: '#374151', cursor: 'pointer', fontFamily: 'inherit',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
              onMouseLeave={e => e.currentTarget.style.background = '#fff'}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                padding: '9px 24px', borderRadius: 8, border: 'none',
                background: '#d0112b', fontSize: 13, fontWeight: 600,
                color: '#fff', cursor: 'pointer', fontFamily: 'inherit',
                display: 'inline-flex', alignItems: 'center', gap: 6,
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#b30f24'}
              onMouseLeave={e => e.currentTarget.style.background = '#d0112b'}
            >
              <Ico d={ICONS.plus} size={14} sw={2.5} /> Add Expense
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Main page ──────────────────────────────────────────────────────────── */
export default function OtherExpense() {
  const { canEdit, canDelete } = usePermission();

  const [expenses,   setExpenses]  = useState([]);
  const [loading,    setLoading]   = useState(false);
  const [error,      setError]     = useState('');
  const [centerList, setCenterList] = useState([]);
  const [statusTab, setStatusTab] = useState('All expenses');
  const [search,    setSearch]    = useState('');
  const [centerF,   setCenterF]   = useState('All centers');
  const [categoryF, setCategoryF] = useState('All categories');
  const [monthF,    setMonthF]    = useState('All months');
  const [page,      setPage]      = useState(1);
  const [showModal, setShowModal] = useState(false);

  async function load() {
    setLoading(true); setError('');
    try {
      const [data, centers] = await Promise.all([
        fetchOtherExpenses(),
        fetchCenterDirectory(),
      ]);
      setExpenses(Array.isArray(data) ? data : []);
      const names = centers.map(c => c.name).filter(Boolean);
      setCenterList(names.length ? names : CENTERS);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  /* Derived summary counts */
  const totalCount   = expenses.length;
  const totalAmount  = expenses.reduce((s, e) => s + e.amount, 0);
  const paidAmount   = expenses.filter(e => e.paymentStatus === 'Paid').reduce((s, e) => s + e.amount, 0);
  const outstanding  = expenses.filter(e => e.paymentStatus === 'Pending').reduce((s, e) => s + e.amount, 0);

  /* Filtered list */
  const filtered = useMemo(() => {
    let out = expenses;
    if (statusTab !== 'All expenses')    out = out.filter(e => e.paymentStatus === statusTab);
    if (centerF   !== 'All centers')     out = out.filter(e => e.center === centerF);
    if (categoryF !== 'All categories')  out = out.filter(e => e.category === categoryF);
    if (monthF    !== 'All months') {
      out = out.filter(e => {
        if (!e.date) return false;
        const d = new Date(e.date);
        const label = d.toLocaleString('default', { month: 'short', year: 'numeric' });
        return label === monthF;
      });
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      out = out.filter(e =>
        e.expenseId?.toLowerCase().includes(q) ||
        e.description?.toLowerCase().includes(q)
      );
    }
    return out;
  }, [expenses, statusTab, centerF, categoryF, monthF, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  /* Handlers */
  function handleSearch(val)     { setSearch(val);     setPage(1); }
  function handleStatusTab(val)  { setStatusTab(val);  setPage(1); }
  function handleCenterF(val)    { setCenterF(val);    setPage(1); }
  function handleCategoryF(val)  { setCategoryF(val);  setPage(1); }
  function handleMonthF(val)     { setMonthF(val);     setPage(1); }

  async function handleAddExpense(expense) {
    try {
      await addOtherExpense(expense);
      setShowModal(false);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteOtherExpense(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  function handleExportCSV() {
    if (!filtered.length) return;
    const header = ['Expense ID', 'Date', 'Center', 'Category', 'Description', 'Amount', 'Payment Status', 'Receipt'];
    const rows = filtered.map(e =>
      [e.expenseId, e.date, e.center, e.category, e.description,
       e.amount, e.paymentStatus, e.receiptUrl || '']
        .map(v => `"${v}"`).join(',')
    );
    const csv  = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: 'other-expenses.csv' });
    a.click();
    URL.revokeObjectURL(url);
  }

  const fmtINR = n =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

  /* ── Render ───────────────────────────────────────────────────────────── */
  return (
    <div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* Page header */}
      <PageHeader
        title="Other Expense"
        subtitle="Track and manage center-wise operational expenses."
      >
        <button
          onClick={handleExportCSV}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '8px 16px', borderRadius: 8,
            border: '1px solid #e5e7eb', background: '#fff',
            fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer',
            fontFamily: 'inherit',
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
          onMouseLeave={e => e.currentTarget.style.background = '#fff'}
        >
          <Ico d={ICONS.download} size={15} sw={2} /> Export CSV
        </button>

        {canEdit && (
          <button
            onClick={() => setShowModal(true)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 18px', borderRadius: 8,
              border: 'none', background: '#d0112b',
              fontSize: 13, fontWeight: 600, color: '#fff', cursor: 'pointer',
              fontFamily: 'inherit',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#b30f24'}
            onMouseLeave={e => e.currentTarget.style.background = '#d0112b'}
          >
            <Ico d={ICONS.plus} size={15} sw={2.5} /> Add expense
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
        <SummaryCard
          icon={<Ico d={ICONS.list} size={22} />}
          iconBg="#ede9fe" iconColor="#7c3aed"
          count={totalCount}
          label="Total expenses"
        />
        <SummaryCard
          icon={<Ico d={ICONS.rupee} size={22} />}
          iconBg="#fff7ed" iconColor="#d97706"
          count={fmtINR(totalAmount)}
          label="Total amount"
        />
        <SummaryCard
          icon={<Ico d={ICONS.wallet} size={22} />}
          iconBg="#f0fdf4" iconColor="#16a34a"
          count={fmtINR(paidAmount)}
          label="Paid amount"
        />
        <SummaryCard
          icon={<Ico d={ICONS.alert} size={22} />}
          iconBg="#fef2f2" iconColor="#dc2626"
          count={fmtINR(outstanding)}
          label="Outstanding"
        />
      </div>

      {/* Main card */}
      <div style={{
        background: '#fff', border: '1px solid #e5e7eb',
        borderRadius: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.05)', overflow: 'hidden',
      }}>
        {/* Card title */}
        <div style={{ padding: '18px 24px 0' }}>
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#111827' }}>
            Expense register
          </h2>
        </div>

        {/* Status tabs */}
        <div style={{
          borderBottom: '1px solid #e5e7eb', padding: '0 24px',
          display: 'flex', overflowX: 'auto', marginTop: 4,
        }}>
          {STATUS_TABS.map(tab => {
            const active = statusTab === tab;
            return (
              <button key={tab} onClick={() => handleStatusTab(tab)}
                style={{
                  padding: '14px 18px', border: 'none', background: 'transparent',
                  fontSize: 13.5, fontWeight: active ? 700 : 500,
                  color: active ? '#d0112b' : '#6b7280',
                  borderBottom: active ? '2.5px solid #d0112b' : '2.5px solid transparent',
                  cursor: 'pointer', whiteSpace: 'nowrap',
                  transition: 'color 0.15s', fontFamily: 'inherit',
                }}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Toolbar */}
        <div style={{
          padding: '14px 24px', display: 'flex', gap: 10,
          flexWrap: 'wrap', alignItems: 'center', borderBottom: '1px solid #f3f4f6',
        }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
            <span style={{
              position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
              color: '#9ca3af', pointerEvents: 'none',
            }}>
              <Ico d={ICONS.search} size={16} sw={2} />
            </span>
            <input
              type="text"
              placeholder="Search expense ID or description…"
              value={search}
              onChange={e => handleSearch(e.target.value)}
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '7px 12px 7px 34px',
                border: '1px solid #e5e7eb', borderRadius: 8,
                fontSize: 13, color: '#374151', outline: 'none', fontFamily: 'inherit',
              }}
              onFocus={e => e.target.style.borderColor = '#d0112b'}
              onBlur={e => e.target.style.borderColor = '#e5e7eb'}
            />
          </div>

          <DropSelect value={centerF}   onChange={handleCenterF}   options={['All centers', ...centerList]} />
          <DropSelect value={categoryF} onChange={handleCategoryF} options={['All categories', ...CATEGORIES]} />

          {/* Month picker */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: '#9ca3af' }}><Ico d={ICONS.cal} size={15} /></span>
            <DropSelect value={monthF} onChange={handleMonthF} options={MONTH_OPTIONS} />
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 920 }}>
            <thead>
              <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                {['Expense ID', 'Date', 'Center', 'Category', 'Description', 'Amount', 'Payment status', 'Receipt', 'Actions'].map(col => (
                  <th key={col} style={{
                    padding: '11px 16px', textAlign: 'left',
                    fontSize: 12, fontWeight: 600, color: '#6b7280',
                    textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap',
                  }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0
                ? <EmptyRow colSpan={9} />
                : paginated.map((exp, idx) => (
                  <tr key={exp.id}
                    style={{ borderBottom: idx < paginated.length - 1 ? '1px solid #f3f4f6' : 'none' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '13px 16px', fontSize: 13, fontWeight: 600, color: '#d0112b', whiteSpace: 'nowrap' }}>
                      {exp.expenseId}
                    </td>
                    <td style={{ padding: '13px 16px', fontSize: 13, color: '#6b7280', whiteSpace: 'nowrap' }}>
                      {exp.date
                        ? new Date(exp.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                        : '—'}
                    </td>
                    <td style={{ padding: '13px 16px', fontSize: 13, color: '#6b7280' }}>
                      {exp.center}
                    </td>
                    <td style={{ padding: '13px 16px' }}>
                      <span style={{
                        display: 'inline-block', padding: '2px 10px', borderRadius: 20,
                        fontSize: 11.5, fontWeight: 600,
                        background: '#f3f4f6', color: '#374151',
                        border: '1px solid #e5e7eb', whiteSpace: 'nowrap',
                      }}>
                        {exp.category}
                      </span>
                    </td>
                    <td style={{ padding: '13px 16px', fontSize: 13, color: '#374151', maxWidth: 200 }}>
                      <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {exp.description || '—'}
                      </span>
                    </td>
                    <td style={{ padding: '13px 16px', fontSize: 13, color: '#111827', fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {fmtINR(exp.amount)}
                    </td>
                    <td style={{ padding: '13px 16px' }}>
                      <Pill label={exp.paymentStatus} styles={PAY_STATUS_STYLES[exp.paymentStatus]} />
                    </td>
                    <td style={{ padding: '13px 16px', whiteSpace: 'nowrap' }}>
                      {exp.receiptUrl ? (
                        <a
                          href={exp.receiptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            fontSize: 13, color: '#2563eb', fontWeight: 500,
                            textDecoration: 'none',
                          }}
                          onMouseEnter={e => e.currentTarget.style.textDecoration = 'underline'}
                          onMouseLeave={e => e.currentTarget.style.textDecoration = 'none'}
                        >
                          <Ico d={ICONS.doc} size={14} color="#2563eb" /> View receipt
                        </a>
                      ) : (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 5,
                          fontSize: 13, color: '#9ca3af',
                        }}>
                          <Ico d={ICONS.linkOff} size={14} color="#9ca3af" /> Not attached
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '13px 16px' }}>
                      <div style={{ display: 'flex', gap: 2 }}>
                        <IconBtn title="View"><Ico d={ICONS.eye} size={15} /></IconBtn>
                        {canEdit   && <IconBtn title="Edit"><Ico d={ICONS.edit} size={15} /></IconBtn>}
                        {canDelete && (
                          <IconBtn title="Delete" danger onClick={() => handleDelete(exp.id)}>
                            <Ico d={ICONS.trash} size={15} />
                          </IconBtn>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{
          padding: '14px 24px', borderTop: '1px solid #f3f4f6',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: 10,
        }}>
          <span style={{ fontSize: 13, color: '#6b7280' }}>
            {filtered.length === 0
              ? 'No expenses'
              : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, filtered.length)} of ${filtered.length} expense${filtered.length !== 1 ? 's' : ''}`
            }
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              style={{
                width: 32, height: 32, borderRadius: 8,
                border: '1px solid #e5e7eb', background: '#fff',
                cursor: page === 1 ? 'default' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: page === 1 ? '#d1d5db' : '#374151',
              }}
            >
              <Ico d={ICONS.chevL} size={14} sw={2.5} />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
              <button key={n} onClick={() => setPage(n)}
                style={{
                  width: 32, height: 32, borderRadius: 8,
                  border: n === page ? 'none' : '1px solid #e5e7eb',
                  background: n === page ? '#d0112b' : '#fff',
                  color: n === page ? '#fff' : '#374151',
                  fontSize: 13, fontWeight: n === page ? 700 : 400,
                  cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                {n}
              </button>
            ))}

            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              style={{
                width: 32, height: 32, borderRadius: 8,
                border: '1px solid #e5e7eb', background: '#fff',
                cursor: page === totalPages ? 'default' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: page === totalPages ? '#d1d5db' : '#374151',
              }}
            >
              <Ico d={ICONS.chevR} size={14} sw={2.5} />
            </button>
          </div>
        </div>
      </div>

      {/* Add Expense Modal */}
      {showModal && (
        <AddExpenseModal
          onClose={() => setShowModal(false)}
          onSave={handleAddExpense}
          nextId={expenses.length + 1}
          centerOptions={centerList}
        />
      )}
      </>
      )}
    </div>
  );
}
