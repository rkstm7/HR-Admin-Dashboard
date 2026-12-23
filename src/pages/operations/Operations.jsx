import { useState, useMemo, useEffect } from 'react';
import PageHeader from '../../components/ui/PageHeader';
import { usePermission } from '../../hooks/usePermission';
import {
  fetchOperationsTasks,
  addOperationsTask,
  deleteOperationsTask,
} from '../../api/gsheet';

/* ─── Constants ─────────────────────────────────────────────────────────── */
const FREQ_STYLES = {
  Daily:     { bg: '#eff6ff',  color: '#2563eb', border: '#bfdbfe' },
  Weekly:    { bg: '#f5f3ff',  color: '#7c3aed', border: '#ddd6fe' },
  Monthly:   { bg: '#fff7ed',  color: '#c2410c', border: '#fed7aa' },
  Temporary: { bg: '#f0fdf4',  color: '#15803d', border: '#bbf7d0' },
};

const PRIORITY_STYLES = {
  High:   { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
  Medium: { bg: '#fff7ed', color: '#d97706', border: '#fde68a' },
  Low:    { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
};

const STATUS_STYLES = {
  'In process': { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' },
  Pending:      { bg: '#fffbeb', color: '#d97706', border: '#fde68a' },
  Complete:     { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
};

const FREQ_TABS   = ['All tasks', 'Temporary', 'Daily', 'Weekly', 'Monthly'];
const STATUSES    = ['All statuses', 'In process', 'Pending', 'Complete'];
const PRIORITIES  = ['All priorities', 'High', 'Medium', 'Low'];
const SORT_OPTS   = ['Due date', 'Priority', 'Progress', 'Task name'];
const PAGE_SIZE   = 6;

/* ─── Small reusable components ─────────────────────────────────────────── */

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

function ProgressBar({ value }) {
  const pct   = Math.min(100, Math.max(0, value ?? 0));
  const color = pct === 100 ? '#16a34a' : pct >= 50 ? '#2563eb' : pct >= 20 ? '#d97706' : '#dc2626';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{
        flex: 1, height: 7, borderRadius: 10,
        background: '#e5e7eb', overflow: 'hidden', minWidth: 72,
      }}>
        <div style={{ width: `${pct}%`, height: '100%', borderRadius: 10, background: color }} />
      </div>
      <span style={{ fontSize: 12, color: '#6b7280', minWidth: 32, textAlign: 'right' }}>
        {pct}%
      </span>
    </div>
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
        <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </span>
    </div>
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
        <p style={{ fontSize: 26, fontWeight: 700, color: '#111827', margin: 0, lineHeight: 1 }}>
          {count}
        </p>
        <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0', fontWeight: 500 }}>
          {label}
        </p>
      </div>
    </div>
  );
}

/* ─── SVG icons ─────────────────────────────────────────────────────────── */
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
  cal:      'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  list:     ['M4 6h16', 'M4 10h16', 'M4 14h16', 'M4 18h16'],
  board:    'M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2',
  download: 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4',
  plus:     'M12 4v16m8-8H4',
  eye:      ['M15 12a3 3 0 11-6 0 3 3 0 016 0z', 'M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'],
  edit:     'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  trash:    'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
  total:    'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
  clock:    'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
  refresh:  'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',
  check:    'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  chevL:    'M15 19l-7-7 7-7',
  chevR:    'M9 5l7 7-7 7',
};

/* ─── Board column ───────────────────────────────────────────────────────── */
function BoardColumn({ status, tasks }) {
  const st = STATUS_STYLES[status] || STATUS_STYLES['Pending'];
  return (
    <div style={{
      flex: '1 1 240px', minWidth: 240,
      background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, overflow: 'hidden',
    }}>
      <div style={{
        padding: '12px 16px', borderBottom: '1px solid #e5e7eb',
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: st.color, display: 'inline-block' }} />
        <span style={{ fontWeight: 600, fontSize: 13.5, color: '#111827' }}>{status}</span>
        <span style={{
          marginLeft: 'auto', background: st.bg, color: st.color,
          border: `1px solid ${st.border}`, borderRadius: 20,
          padding: '1px 8px', fontSize: 11.5, fontWeight: 600,
        }}>{tasks.length}</span>
      </div>
      <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 80 }}>
        {tasks.length === 0 && (
          <p style={{ textAlign: 'center', fontSize: 12, color: '#d1d5db', padding: '16px 0' }}>No tasks</p>
        )}
        {tasks.map(t => (
          <div key={t.id}
            style={{ border: '1px solid #f3f4f6', borderRadius: 10, padding: '12px 14px', background: '#fafafa' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: '#111827', margin: 0, flex: 1 }}>{t.title}</p>
              <Pill label={t.priority} styles={PRIORITY_STYLES[t.priority]} />
            </div>
            <div style={{ marginTop: 8 }}><ProgressBar value={t.progress} /></div>
            <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Pill label={t.frequency} styles={FREQ_STYLES[t.frequency]} />
              <span style={{ fontSize: 11, color: '#9ca3af' }}>{t.dueDate}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Empty state row ────────────────────────────────────────────────────── */
function EmptyRow() {
  return (
    <tr>
      <td colSpan={7} style={{ textAlign: 'center', padding: '56px 24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 38 }}>📋</span>
          <p style={{ fontSize: 15, fontWeight: 600, color: '#374151', margin: 0 }}>No tasks found</p>
          <p style={{ fontSize: 13, color: '#9ca3af', margin: 0 }}>
            Adjust your filters or add a new task to get started.
          </p>
        </div>
      </td>
    </tr>
  );
}

/* ─── Add Task Modal ─────────────────────────────────────────────────────── */
const EMPTY_FORM = { title: '', frequency: 'Daily', dueDate: '', priority: 'Medium', progress: 0, status: 'Pending', description: '' };

function AddTaskModal({ onClose, onSave }) {
  const [form,   setForm]   = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  function set(field, val) {
    setForm(prev => ({ ...prev, [field]: val }));
    setErrors(prev => ({ ...prev, [field]: '' }));
  }

  function validate() {
    const e = {};
    if (!form.title.trim())   e.title   = 'Task name is required.';
    if (!form.dueDate)        e.dueDate = 'Due date is required.';
    return e;
  }

  function handleSubmit(e) {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    onSave({ ...form, id: Date.now(), progress: Number(form.progress) });
  }

  /* close on backdrop click */
  function handleBackdrop(e) {
    if (e.target === e.currentTarget) onClose();
  }

  const labelStyle = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 5 };
  const inputStyle = {
    width: '100%', boxSizing: 'border-box',
    padding: '9px 12px', border: '1px solid #e5e7eb', borderRadius: 8,
    fontSize: 13, color: '#111827', outline: 'none', fontFamily: 'inherit',
    background: '#fff',
  };
  const errStyle = { fontSize: 11.5, color: '#dc2626', marginTop: 4 };

  return (
    <div
      onClick={handleBackdrop}
      style={{
        position: 'fixed', inset: 0, zIndex: 50,
        background: 'rgba(17,24,39,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '16px',
        backdropFilter: 'blur(2px)',
      }}
    >
      <div style={{
        background: '#fff', borderRadius: 16, width: '100%', maxWidth: 520,
        boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
        maxHeight: '90vh', overflowY: 'auto',
        animation: 'modalIn 0.2s ease',
      }}>
        <style>{`
          @keyframes modalIn {
            from { opacity: 0; transform: translateY(-16px) scale(0.97); }
            to   { opacity: 1; transform: translateY(0)     scale(1);    }
          }
        `}</style>

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 24px 16px', borderBottom: '1px solid #f3f4f6',
        }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#111827' }}>Add New Task</h2>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: '#6b7280' }}>Fill in the details to create a task.</p>
          </div>
          <button onClick={onClose} style={{
            width: 32, height: 32, borderRadius: 8, border: '1px solid #e5e7eb',
            background: '#f9fafb', cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center', color: '#6b7280',
            flexShrink: 0,
          }}>
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} noValidate>
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Task name */}
            <div>
              <label style={labelStyle}>
                Task Name <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Reconcile JL attendance"
                value={form.title}
                onChange={e => set('title', e.target.value)}
                style={{ ...inputStyle, borderColor: errors.title ? '#fca5a5' : '#e5e7eb' }}
                onFocus={e => e.target.style.borderColor = errors.title ? '#dc2626' : '#d0112b'}
                onBlur={e => e.target.style.borderColor  = errors.title ? '#fca5a5' : '#e5e7eb'}
              />
              {errors.title && <p style={errStyle}>{errors.title}</p>}
            </div>

            {/* Description */}
            <div>
              <label style={labelStyle}>Description</label>
              <textarea
                rows={2}
                placeholder="Optional — brief description of the task…"
                value={form.description}
                onChange={e => set('description', e.target.value)}
                style={{ ...inputStyle, resize: 'vertical', minHeight: 60 }}
                onFocus={e => e.target.style.borderColor = '#d0112b'}
                onBlur={e => e.target.style.borderColor  = '#e5e7eb'}
              />
            </div>

            {/* Frequency + Due date */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={labelStyle}>Frequency</label>
                <div style={{ position: 'relative' }}>
                  <select
                    value={form.frequency}
                    onChange={e => set('frequency', e.target.value)}
                    style={{ ...inputStyle, paddingRight: 32, appearance: 'none', cursor: 'pointer' }}
                  >
                    {['Daily', 'Weekly', 'Monthly', 'Temporary'].map(f => <option key={f}>{f}</option>)}
                  </select>
                  <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
                    <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </span>
                </div>
              </div>

              <div>
                <label style={labelStyle}>
                  Due Date <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={e => set('dueDate', e.target.value)}
                  style={{ ...inputStyle, borderColor: errors.dueDate ? '#fca5a5' : '#e5e7eb' }}
                  onFocus={e => e.target.style.borderColor = errors.dueDate ? '#dc2626' : '#d0112b'}
                  onBlur={e => e.target.style.borderColor  = errors.dueDate ? '#fca5a5' : '#e5e7eb'}
                />
                {errors.dueDate && <p style={errStyle}>{errors.dueDate}</p>}
              </div>
            </div>

            {/* Priority + Status */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={labelStyle}>Priority</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['High', 'Medium', 'Low'].map(p => {
                    const sel = form.priority === p;
                    const s   = PRIORITY_STYLES[p];
                    return (
                      <button
                        type="button"
                        key={p}
                        onClick={() => set('priority', p)}
                        style={{
                          flex: 1, padding: '7px 4px', borderRadius: 8, cursor: 'pointer',
                          fontSize: 12.5, fontWeight: 600, fontFamily: 'inherit',
                          border: sel ? `2px solid ${s.color}` : '1.5px solid #e5e7eb',
                          background: sel ? s.bg : '#fff',
                          color: sel ? s.color : '#6b7280',
                          transition: 'all 0.15s',
                        }}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label style={labelStyle}>Status</label>
                <div style={{ position: 'relative' }}>
                  <select
                    value={form.status}
                    onChange={e => set('status', e.target.value)}
                    style={{ ...inputStyle, paddingRight: 32, appearance: 'none', cursor: 'pointer' }}
                  >
                    {['Pending', 'In process', 'Complete'].map(s => <option key={s}>{s}</option>)}
                  </select>
                  <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#9ca3af' }}>
                    <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </span>
                </div>
              </div>
            </div>

            {/* Progress slider */}
            <div>
              <label style={{ ...labelStyle, display: 'flex', justifyContent: 'space-between' }}>
                <span>Progress</span>
                <span style={{
                  fontSize: 12, fontWeight: 700, color: '#fff',
                  background: '#d0112b', borderRadius: 20, padding: '1px 10px',
                }}>
                  {form.progress}%
                </span>
              </label>
              <input
                type="range"
                min={0} max={100} step={5}
                value={form.progress}
                onChange={e => set('progress', e.target.value)}
                style={{ width: '100%', accentColor: '#d0112b', cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
                <span style={{ fontSize: 11, color: '#9ca3af' }}>0%</span>
                <span style={{ fontSize: 11, color: '#9ca3af' }}>100%</span>
              </div>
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
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Add Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Main page ─────────────────────────────────────────────────────────── */
export default function Operations() {
  const { canEdit, canDelete } = usePermission();

  /* Filter / sort state */
  const [search,    setSearch]    = useState('');
  const [freqTab,   setFreqTab]   = useState('All tasks');
  const [statusF,   setStatusF]   = useState('All statuses');
  const [priorityF, setPriorityF] = useState('All priorities');
  const [sortBy,    setSortBy]    = useState('Due date');
  const [viewMode,  setViewMode]  = useState('list');
  const [page,      setPage]      = useState(1);

  /* Modal state */
  const [showModal, setShowModal] = useState(false);

  /* Loading / error */
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  /* Task data */
  const [tasks, setTasks] = useState([]);

  async function load() {
    setLoading(true); setError('');
    try {
      const data = await fetchOperationsTasks();
      setTasks(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  /* Derived filtered + sorted list */
  const filtered = useMemo(() => {
    let out = tasks;
    if (freqTab !== 'All tasks')       out = out.filter(t => t.frequency === freqTab);
    if (statusF !== 'All statuses')    out = out.filter(t => t.status === statusF);
    if (priorityF !== 'All priorities') out = out.filter(t => t.priority === priorityF);
    if (search.trim()) {
      const q = search.toLowerCase();
      out = out.filter(t => t.title?.toLowerCase().includes(q));
    }
    return [...out].sort((a, b) => {
      if (sortBy === 'Due date')  return new Date(a.dueDate) - new Date(b.dueDate);
      if (sortBy === 'Task name') return a.title.localeCompare(b.title);
      if (sortBy === 'Progress')  return b.progress - a.progress;
      if (sortBy === 'Priority') {
        const ord = { High: 0, Medium: 1, Low: 2 };
        return (ord[a.priority] ?? 9) - (ord[b.priority] ?? 9);
      }
      return 0;
    });
  }, [tasks, freqTab, statusF, priorityF, search, sortBy]);

  /* Pagination */
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  /* Summary counts */
  const total     = tasks.length;
  const pending   = tasks.filter(t => t.status === 'Pending').length;
  const inProcess = tasks.filter(t => t.status === 'In process').length;
  const complete  = tasks.filter(t => t.status === 'Complete').length;

  /* Handlers */
  function handleSearch(val)    { setSearch(val);    setPage(1); }
  function handleFreqTab(val)   { setFreqTab(val);   setPage(1); }
  function handleStatusF(val)   { setStatusF(val);   setPage(1); }
  function handlePriorityF(val) { setPriorityF(val); setPage(1); }

  async function handleAddTask(task) {
    try {
      await addOperationsTask(task);
      setShowModal(false);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteOperationsTask(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  function handleExportCSV() {
    if (!filtered.length) return;
    const header = ['Task', 'Frequency', 'Due Date', 'Priority', 'Progress', 'Status'];
    const rows   = filtered.map(t =>
      [t.title, t.frequency, t.dueDate, t.priority, `${t.progress}%`, t.status]
        .map(v => `"${v}"`).join(',')
    );
    const csv  = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: 'task-tracker.csv' });
    a.click();
    URL.revokeObjectURL(url);
  }

  /* ── Render ───────────────────────────────────────────────────────────── */
  return (
    <div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* Page header */}
      <PageHeader
        title="Task Tracker"
        subtitle="Manage and track your personal HR & operations tasks."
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
            <Ico d={ICONS.plus} size={15} sw={2.5} /> Add task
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
        <SummaryCard icon={<Ico d={ICONS.total}   size={22} />} iconBg="#ede9fe" iconColor="#7c3aed" count={total}     label="Total tasks" />
        <SummaryCard icon={<Ico d={ICONS.clock}   size={22} />} iconBg="#fff7ed" iconColor="#d97706" count={pending}   label="Pending"     />
        <SummaryCard icon={<Ico d={ICONS.refresh} size={22} />} iconBg="#eff6ff" iconColor="#2563eb" count={inProcess} label="In process"  />
        <SummaryCard icon={<Ico d={ICONS.check}   size={22} />} iconBg="#f0fdf4" iconColor="#16a34a" count={complete}  label="Complete"    />
      </div>

      {/* Main card */}
      <div style={{
        background: '#fff', border: '1px solid #e5e7eb',
        borderRadius: 16, boxShadow: '0 1px 4px rgba(0,0,0,0.05)', overflow: 'hidden',
      }}>

        {/* Frequency tabs */}
        <div style={{
          borderBottom: '1px solid #e5e7eb', padding: '0 24px',
          display: 'flex', overflowX: 'auto',
        }}>
          {FREQ_TABS.map(tab => {
            const active = freqTab === tab;
            return (
              <button key={tab} onClick={() => handleFreqTab(tab)}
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
              placeholder="Search tasks…"
              value={search}
              onChange={e => handleSearch(e.target.value)}
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '7px 12px 7px 34px',
                border: '1px solid #e5e7eb', borderRadius: 8,
                fontSize: 13, color: '#374151', outline: 'none',
                fontFamily: 'inherit',
              }}
              onFocus={e => e.target.style.borderColor = '#d0112b'}
              onBlur={e => e.target.style.borderColor = '#e5e7eb'}
            />
          </div>

          <DropSelect value={statusF}   onChange={handleStatusF}   options={STATUSES}   />
          <DropSelect value={priorityF} onChange={handlePriorityF} options={PRIORITIES} />

          {/* Sort with calendar icon */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: '#9ca3af' }}><Ico d={ICONS.cal} size={15} /></span>
            <DropSelect value={sortBy} onChange={setSortBy} options={SORT_OPTS} />
          </div>

          {/* Spacer */}
          <div style={{ flex: 1 }} />

          {/* List / Board toggle */}
          <div style={{ display: 'flex', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
            {[
              { key: 'list',  label: 'List',  icon: ICONS.list  },
              { key: 'board', label: 'Board', icon: ICONS.board },
            ].map(({ key, label, icon }) => {
              const active = viewMode === key;
              return (
                <button key={key} onClick={() => setViewMode(key)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    padding: '7px 14px', border: 'none', cursor: 'pointer',
                    fontSize: 13, fontWeight: 500, fontFamily: 'inherit',
                    background: active ? '#fff0f1' : '#fff',
                    color:      active ? '#d0112b' : '#6b7280',
                    borderRight: key === 'list' ? '1px solid #e5e7eb' : 'none',
                  }}
                >
                  <Ico d={icon} size={16} sw={2} /> {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── List view ── */}
        {viewMode === 'list' && (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 760 }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                  {['Task', 'Frequency', 'Due date', 'Priority', 'Progress', 'Status', 'Actions'].map(col => (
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
                  ? <EmptyRow />
                  : paginated.map((task, idx) => (
                    <tr key={task.id}
                      style={{ borderBottom: idx < paginated.length - 1 ? '1px solid #f3f4f6' : 'none' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '13px 16px', fontSize: 13.5, fontWeight: 500, color: '#111827', minWidth: 180 }}>
                        {task.title}
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        <Pill label={task.frequency} styles={FREQ_STYLES[task.frequency]} />
                      </td>
                      <td style={{ padding: '13px 16px', fontSize: 13, color: '#6b7280', whiteSpace: 'nowrap' }}>
                        {task.dueDate}
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        <Pill label={task.priority} styles={PRIORITY_STYLES[task.priority]} />
                      </td>
                      <td style={{ padding: '13px 16px', minWidth: 140 }}>
                        <ProgressBar value={task.progress} />
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        <Pill label={task.status} styles={STATUS_STYLES[task.status]} />
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        <div style={{ display: 'flex', gap: 2 }}>
                          <IconBtn title="View"><Ico d={ICONS.eye} size={15} /></IconBtn>
                          {canEdit   && <IconBtn title="Edit">   <Ico d={ICONS.edit}  size={15} /></IconBtn>}
                          {canDelete && (
                            <IconBtn title="Delete" danger onClick={() => handleDelete(task.id)}>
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
        )}

        {/* ── Board view ── */}
        {viewMode === 'board' && (
          <div style={{ padding: 20 }}>
            {filtered.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '56px 0' }}>
                <span style={{ fontSize: 38 }}>📋</span>
                <p style={{ fontSize: 15, fontWeight: 600, color: '#374151', marginTop: 12 }}>No tasks found</p>
                <p style={{ fontSize: 13, color: '#9ca3af' }}>Adjust your filters or add a new task to get started.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                {['Pending', 'In process', 'Complete'].map(status => (
                  <BoardColumn key={status} status={status}
                    tasks={filtered.filter(t => t.status === status)} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Pagination ── */}
        <div style={{
          padding: '14px 24px', borderTop: '1px solid #f3f4f6',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: 10,
        }}>
          <span style={{ fontSize: 13, color: '#6b7280' }}>
            {filtered.length === 0
              ? 'No tasks'
              : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, filtered.length)} of ${filtered.length} task${filtered.length !== 1 ? 's' : ''}`
            }
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {/* Prev */}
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

            {/* Page numbers */}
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

            {/* Next */}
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

      {/* ── Add Task Modal ── */}
      {showModal && (
        <AddTaskModal
          onClose={() => setShowModal(false)}
          onSave={handleAddTask}
        />
      )}
      </>
      )}
    </div>
  );
}
