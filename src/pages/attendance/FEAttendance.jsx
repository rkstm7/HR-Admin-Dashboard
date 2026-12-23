import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FiCheck, FiX, FiUserPlus, FiUser, FiUsers, FiChevronDown,
  FiChevronLeft, FiChevronRight, FiInfo, FiTrash2, FiEdit2,
  FiEye, FiDownload, FiLock, FiCalendar, FiSearch,
  FiAlertTriangle, FiCheckCircle, FiClock,
} from 'react-icons/fi';
import { MdFingerprint } from 'react-icons/md';
import {
  fetchFEMaster, fetchFEAttendance, fetchCenterDirectory,
  addFEEmployee, updateFEEmployee, deleteFEEmployee, markFEAttendance,
  fetchShiftTimings,
} from '../../api/gsheet';

// ── Design tokens ──────────────────────────────────────────────
const C = {
  red: '#d0112b', redL: '#fff0f1', redB: '#fecdd3',
  bg: '#f3f4f8', border: '#e5e7eb',
  dark: '#111827', grey: '#6b7280',
  green: '#059669', greenL: '#ecfdf5', greenB: '#a7f3d0',
  yellow: '#d97706', yellowL: '#fffbeb', yellowB: '#fde68a',
  blue: '#2563eb', blueL: '#eff6ff', blueB: '#bfdbfe',
  purple: '#7c3aed', purpleL: '#f5f3ff', purpleB: '#ddd6fe',
  orange: '#c2410c', orangeL: '#ffedd5',
};

const PAGE_SIZE = 6;
const DEPT_OPTIONS = ['FM', 'LM'];

function unique(arr) { return [...new Set(arr.filter(Boolean))]; }

function todayStr() {
  return new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function computeStatus(manual, biometric) {
  const m = manual === 'true' || manual === true;
  const b = biometric === 'true' || biometric === true;
  if (m && b) return 'Present';
  if (m)      return 'Manual only';
  if (b)      return 'Biometric only';
  return 'Absent';
}

function statusStyle(s) {
  if (s === 'Present')        return { bg: C.greenL,  color: C.green,  border: C.greenB };
  if (s === 'Manual only')    return { bg: C.yellowL, color: C.yellow, border: C.yellowB };
  if (s === 'Biometric only') return { bg: C.blueL,   color: C.blue,   border: C.blueB };
  return { bg: '#fef2f2', color: C.red, border: C.redB };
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
          {t.type === 'success' ? <FiCheck size={14} /> : <FiX size={14} />} {t.msg}
        </div>
      ))}
    </div>
  );
}

// ── Modal ──────────────────────────────────────────────────────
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

// ── Quick Mark Modal ───────────────────────────────────────────
function QuickMarkModal({ open, onClose, employees, date, centers, onSave }) {
  const [center, setCenter] = useState('');
  const [search, setSearch] = useState('');
  const [marks,  setMarks]  = useState({});
  const [saving, setSaving] = useState(false);
  const [err,    setErr]    = useState('');
  const searchRef           = useRef();

  useEffect(() => { if (open) { setCenter(''); setSearch(''); setMarks({}); setErr(''); } }, [open]);

  // Auto-focus search on open
  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 80);
  }, [open]);

  const filtered = employees.filter(e => {
    const q = search.trim().toLowerCase();
    const matchCenter = !center || e.center === center;
    const matchSearch = !q ||
      e.name?.toLowerCase().includes(q) ||
      e.employeeId?.toLowerCase().includes(q);
    return matchCenter && matchSearch;
  });

  const markedCount = Object.values(marks).filter(v => v.manual || v.biometric).length;
  const toggle = (id, field) => setMarks(p => ({ ...p, [id]: { ...p[id], [field]: !(p[id]?.[field]) } }));

  async function submit(e) {
    e.preventDefault();
    const entries = Object.entries(marks).filter(([, v]) => v.manual || v.biometric);
    if (!entries.length) { setErr('Mark at least one employee.'); return; }
    setSaving(true); setErr('');
    try {
      await Promise.all(entries.map(([id, v]) => {
        const emp = employees.find(e => e.employeeId === id);
        return onSave({ ...emp, manual: String(!!v.manual), biometric: String(!!v.biometric), date, type: 'regular' });
      }));
      onClose();
    } catch (ex) { setErr(ex.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} maxWidth={540}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: C.dark }}>Quick mark attendance</h2>
          <p style={{ margin: '3px 0 0', fontSize: 13, color: C.grey }}>Date: {date}</p>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: C.grey }}>&times;</button>
      </div>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

        {/* Search + Center filter row */}
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}>
              <FiSearch size={14} />
            </span>
            <input
              ref={searchRef}
              style={{ ...inp, paddingLeft: 32 }}
              placeholder="Search by name or Employee ID…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button type="button" onClick={() => setSearch('')}
                style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: C.grey, display: 'flex', alignItems: 'center' }}>
                <FiX size={13} />
              </button>
            )}
          </div>
          <div style={{ position: 'relative', flexShrink: 0, width: 170 }}>
            <select style={{ ...inp, appearance: 'none', paddingRight: 28 }} value={center} onChange={e => setCenter(e.target.value)}>
              <option value="">All centers</option>
              {centers.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <span style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>
        </div>

        {/* Result count */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 12, color: C.grey }}>
            {filtered.length} employee{filtered.length !== 1 ? 's' : ''} shown
            {markedCount > 0 && <span style={{ marginLeft: 8, fontWeight: 600, color: C.red }}>{markedCount} marked</span>}
          </span>
          {markedCount > 0 && (
            <button type="button" onClick={() => setMarks({})}
              style={{ fontSize: 11, color: C.grey, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>
              Clear all
            </button>
          )}
        </div>

        {/* Employee list */}
        <div style={{ maxHeight: 300, overflowY: 'auto', border: `1px solid ${C.border}`, borderRadius: 8 }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center' }}>
              <p style={{ margin: 0, fontSize: 13, color: C.grey }}>
                {search ? `No results for "${search}"` : 'No employees.'}
              </p>
            </div>
          ) : filtered.map((e, i) => {
            const marked = marks[e.employeeId];
            const isMarked = marked?.manual || marked?.biometric;
            return (
              <div key={e.employeeId} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px',
                borderBottom: i < filtered.length - 1 ? `1px solid #f3f4f6` : 'none',
                background: isMarked ? '#fdfafc' : 'transparent',
              }}>
                <div style={{ width: 30, height: 30, borderRadius: '50%', background: isMarked ? C.redL : '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <FiUser size={14} color={isMarked ? C.red : C.grey} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.dark, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.name}</div>
                  <div style={{ fontSize: 11, color: C.grey, fontFamily: 'monospace' }}>{e.employeeId}</div>
                </div>
                {[['Manual', 'manual'], ['Biometric', 'biometric']].map(([label, field]) => (
                  <label key={field} style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', fontSize: 12, color: C.dark, flexShrink: 0 }}
                    onClick={() => toggle(e.employeeId, field)}>
                    <div style={{ width: 16, height: 16, borderRadius: 3, flexShrink: 0, background: marks[e.employeeId]?.[field] ? C.red : '#fff', border: `2px solid ${marks[e.employeeId]?.[field] ? C.red : '#d1d5db'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.12s' }}>
                      {marks[e.employeeId]?.[field] && <FiCheck size={10} color="#fff" />}
                    </div>
                    {label}
                  </label>
                ))}
              </div>
            );
          })}
        </div>

        {err && <div style={{ padding: '9px 12px', borderRadius: 8, background: C.redL, border: `1px solid ${C.redB}`, color: C.red, fontSize: 13 }}>{err}</div>}
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" onClick={onClose} style={{ flex: 1, padding: '10px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontWeight: 600, cursor: 'pointer', fontSize: 14 }}>Cancel</button>
          <button type="submit" disabled={saving} style={{ flex: 1, padding: '10px', borderRadius: 8, border: 'none', background: saving ? '#fca5a5' : C.red, color: '#fff', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontSize: 14 }}>
            {saving ? 'Saving\u2026' : `Save attendance${markedCount > 0 ? ` (${markedCount})` : ''}`}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── FE Form Modal (Add/Edit) ───────────────────────────────────
// -- Add / Edit FE Modal --
const EMPTY_FE = {
  employeeId: '', name: '', center: '', shift: '', department: '',
  vendorName: '', mobile: '', aadhar: '', dob: '',
  city: '', state: '', status: 'Active',
};

function FEFormModal({ open, onClose, initial, onSave, centers }) {
  const [form,          setForm]          = useState(EMPTY_FE);
  const [saving,        setSaving]        = useState(false);
  const [err,           setErr]           = useState('');
  const [shiftOpts,     setShiftOpts]     = useState([]);
  const [loadingShifts, setLoadingShifts] = useState(false);
  const isEdit = !!initial;

  useEffect(() => {
    if (open) { setForm(initial ? { ...EMPTY_FE, ...initial } : EMPTY_FE); setErr(''); }
  }, [open, initial]);

  // Fetch shifts when center changes
  useEffect(() => {
    if (!form.center) { setShiftOpts([]); return; }
    setLoadingShifts(true);
    fetchShiftTimings()
      .then(all => setShiftOpts(all.filter(s => s.center === form.center)))
      .catch(() => setShiftOpts([]))
      .finally(() => setLoadingShifts(false));
  }, [form.center]);

  const s = (k, v) => setForm(p => ({ ...p, [k]: v }));

  function fmt(val) {
    if (!val) return '';
    const [h, m] = val.split(':').map(Number);
    if (isNaN(h)) return val;
    const ampm = h < 12 ? 'AM' : 'PM';
    const h12  = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${String(h12).padStart(2,'0')}:${String(m).padStart(2,'0')} ${ampm}`;
  }

  async function submit(e) {
    e.preventDefault();
    if (!form.name.trim())   { setErr('Full name is required.'); return; }
    if (!form.center)        { setErr('Center is required.'); return; }
    if (!form.department)    { setErr('Department is required.'); return; }
    if (!form.shift)         { setErr('Shift is required.'); return; }
    if (!form.mobile.trim()) { setErr('Mobile number is required.'); return; }
    setSaving(true); setErr('');
    try { await onSave(form); onClose(); }
    catch (ex) { setErr(ex.message); }
    finally { setSaving(false); }
  }

  const Field = ({ label, req, children }) => (
    <div>
      <label style={{ fontSize:13, fontWeight:600, color:C.dark, display:'block', marginBottom:5 }}>
        {label} {req && <span style={{ color:C.red }}>*</span>}
      </label>
      {children}
    </div>
  );

  const Sel = ({ value, onChange, children, disabled }) => (
    <div style={{ position:'relative' }}>
      <select style={{ ...inp, appearance:'none', paddingRight:36, background: disabled?'#f9fafb':'#fff' }}
        value={value} onChange={e => onChange(e.target.value)} disabled={disabled}>
        {children}
      </select>
      <span style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', pointerEvents:'none', color:C.grey }}>
        <FiChevronDown size={14} />
      </span>
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} maxWidth={520}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:20 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:36, height:36, borderRadius:8, background:C.redL, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <FiUserPlus size={18} color={C.red} />
          </div>
          <div>
            <div style={{ fontSize:16, fontWeight:700, color:C.dark }}>{isEdit ? 'Edit FE' : 'Add FE'}</div>
            <div style={{ fontSize:12, color:C.grey, marginTop:2 }}>{isEdit ? 'Update employee record.' : 'Create permanent FE record.'}</div>
          </div>
        </div>
        <button onClick={onClose} style={{ background:'none', border:'none', fontSize:20, cursor:'pointer', color:C.grey }}>&times;</button>
      </div>

      <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:13 }}>

        {/* Row 1: Employee ID + Full Name */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <Field label="Employee ID" req>
            <input style={{ ...inp, background: isEdit?'#f9fafb':'#fff', color: isEdit?C.grey:C.dark }}
              value={form.employeeId} onChange={e => !isEdit && s('employeeId', e.target.value)}
              placeholder="FE1001" disabled={isEdit} />
          </Field>
          <Field label="Full Name" req>
            <input style={inp} value={form.name} onChange={e => s('name', e.target.value)} placeholder="Enter full name" />
          </Field>
        </div>

        {/* Row 2: Center + Department */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <Field label="Center Name" req>
            <Sel value={form.center} onChange={v => { s('center', v); s('shift', ''); }}>
              <option value="">Select center</option>
              {centers.map(c => <option key={c} value={c}>{c}</option>)}
            </Sel>
          </Field>
          <Field label="Department" req>
            <Sel value={form.department} onChange={v => s('department', v)}>
              <option value="">Select department</option>
              {DEPT_OPTIONS.map(d => <option key={d} value={d}>{d === 'FM' ? 'FM · First Mile' : 'LM · Last Mile'}</option>)}
            </Sel>
          </Field>
        </div>

        {/* Row 3: Shift Time (fetched by center) */}
        <Field label="Shift Time" req>
          <Sel value={form.shift} onChange={v => s('shift', v)} disabled={!form.center || loadingShifts}>
            <option value="">
              {!form.center ? 'Select center first' : loadingShifts ? 'Loading shifts...' : shiftOpts.length === 0 ? 'No shifts configured' : 'Select shift'}
            </option>
            {shiftOpts.map((sh, i) => {
              const inT  = sh.startTime  || sh.shiftInTime  || '';
              const outT = sh.endTime    || sh.shiftOutTime || '';
              const label = inT && outT ? `${fmt(inT)} → ${fmt(outT)}` : sh.shift || `Shift ${i+1}`;
              const val   = inT && outT ? `${inT}-${outT}` : sh.id || label;
              return <option key={i} value={val}>{label}</option>;
            })}
          </Sel>
          {form.center && !loadingShifts && shiftOpts.length === 0 && (
            <p style={{ margin:'4px 0 0', fontSize:11, color:C.yellow }}>No shifts configured for this center yet.</p>
          )}
        </Field>

        {/* Row 4: Vendor Name + Mobile */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <Field label="Vendor Name">
            <input style={inp} value={form.vendorName || ''} onChange={e => s('vendorName', e.target.value)} placeholder="e.g. Team Horizon" />
          </Field>
          <Field label="Mobile Number" req>
            <input style={inp} value={form.mobile || ''} onChange={e => s('mobile', e.target.value)} placeholder="+91 98XXXXXXXX" maxLength={15} />
          </Field>
        </div>

        {/* Row 5: Aadhar + DOB */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <Field label="Aadhar Number">
            <input style={inp} value={form.aadhar || ''} onChange={e => s('aadhar', e.target.value)} placeholder="XXXX XXXX XXXX" maxLength={14} />
          </Field>
          <Field label="Date of Birth">
            <input style={inp} type="date" value={form.dob || ''} onChange={e => s('dob', e.target.value)} />
          </Field>
        </div>

        {/* Row 6: City + State */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <Field label="City">
            <input style={inp} value={form.city || ''} onChange={e => s('city', e.target.value)} placeholder="e.g. Jodhpur" />
          </Field>
          <Field label="State">
            <input style={inp} value={form.state || ''} onChange={e => s('state', e.target.value)} placeholder="e.g. Rajasthan" />
          </Field>
        </div>

        {/* Status */}
        <Field label="Status" req>
          <Sel value={form.status} onChange={v => s('status', v)}>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </Sel>
        </Field>

        <div style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 11px', borderRadius:8,
          background:'#f0f9ff', border:'1px solid #bae6fd', fontSize:12, color:'#0369a1' }}>
          <FiInfo size={13} /> Employee ID must be unique across the system.
        </div>

        {err && <div style={{ padding:'9px 12px', borderRadius:8, background:'#fef2f2', border:`1px solid ${C.redB}`, color:C.red, fontSize:13 }}>{err}</div>}

        <div style={{ display:'flex', gap:10, marginTop:2 }}>
          <button type="button" onClick={onClose}
            style={{ flex:1, padding:'10px', borderRadius:8, border:`1px solid ${C.border}`, background:'#fff', color:C.dark, fontWeight:600, cursor:'pointer', fontSize:14 }}>
            Cancel
          </button>
          <button type="submit" disabled={saving}
            style={{ flex:1, padding:'10px', borderRadius:8, border:'none', background: saving?'#fca5a5':C.red, color:'#fff', fontWeight:700, cursor: saving?'not-allowed':'pointer', fontSize:14 }}>
            {saving ? 'Saving\u2026' : isEdit ? 'Save Changes' : 'Save FE'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── View Modal ─────────────────────────────────────────────────
function ViewModal({ open, onClose, record }) {
  if (!record) return null;
  const rows = Object.entries(record).filter(([k]) => k !== 'type');
  return (
    <Modal open={open} onClose={onClose} maxWidth={420}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: C.dark }}>Employee Details</h2>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: C.grey }}>&times;</button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${C.border}` }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.grey, textTransform: 'capitalize' }}>{k.replace(/([A-Z])/g, ' $1')}</span>
            <span style={{ fontSize: 13, color: C.dark, fontWeight: 500 }}>{String(v) || '\u2014'}</span>
          </div>
        ))}
      </div>
    </Modal>
  );
}

// ── Delete Modal ───────────────────────────────────────────────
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
        <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700, color: C.dark }}>Delete Record</h3>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: C.grey }}>Delete <strong style={{ color: C.dark }}>{name}</strong>? This cannot be undone.</p>
        {err && <div style={{ padding: '9px 12px', borderRadius: 8, background: '#fef2f2', border: `1px solid ${C.redB}`, color: C.red, fontSize: 13, marginBottom: 14 }}>{err}</div>}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button onClick={onClose} style={{ padding: '8px 20px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#f9fafb', fontWeight: 600, cursor: 'pointer', fontSize: 13 }}>Cancel</button>
          <button onClick={handle} disabled={loading} style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: loading ? '#fca5a5' : C.red, color: '#fff', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', fontSize: 13 }}>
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
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: `1px solid ${C.border}`, fontSize: 13, color: C.grey }}>
      <span>Showing {total === 0 ? 0 : start}&ndash;{end} of {total}</span>
      <div style={{ display: 'flex', gap: 4 }}>
        <button onClick={() => onChange(page - 1)} disabled={page <= 1}
          style={{ width: 30, height: 30, borderRadius: 6, border: `1px solid ${C.border}`, background: '#f9fafb', cursor: page <= 1 ? 'not-allowed' : 'pointer', color: page <= 1 ? '#d1d5db' : C.dark, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <FiChevronLeft size={14} />
        </button>
        <span className="fe-att-pagination-pages" style={{ display: 'flex', gap: 4 }}>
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

// ── Dept badge ─────────────────────────────────────────────────
function DeptBadge({ dept }) {
  const isFM = dept === 'FM';
  return (
    <span style={{ padding: '2px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: isFM ? C.purpleL : C.blueL, color: isFM ? C.purple : C.blue, border: `1px solid ${isFM ? C.purpleB : C.blueB}` }}>
      {dept}
    </span>
  );
}

// ── Main Page ──────────────────────────────────────────────────
export default function FEAttendance() {
  const [master,     setMaster]     = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [centers,    setCenters]    = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [date,       setDate]       = useState(todayStr());
  const [activeTab,  setActiveTab]  = useState('register');
  const [deptTab,    setDeptTab]    = useState('all');
  const [page,       setPage]       = useState(1);
  const [masterPage, setMasterPage] = useState(1);

  // Center multi-select
  const [selCenters,     setSelCenters]     = useState([]);
  const [centerDropOpen, setCenterDropOpen] = useState(false);
  const centerDropRef = useRef();

  // Filters
  const [search,  setSearch]  = useState('');
  const [fShift,  setFShift]  = useState('');
  const [fOwner,  setFOwner]  = useState('');
  const [fStatus, setFStatus] = useState('');

  // Modals
  const [addOpen,   setAddOpen]   = useState(false);
  const [editRec,   setEditRec]   = useState(null);
  const [viewRec,   setViewRec]   = useState(null);
  const [delRec,    setDelRec]    = useState(null);
  const [quickOpen, setQuickOpen] = useState(false);

  const { toasts, push } = useToast();

  // ── Load ──
  async function load() {
    setLoading(true); setError('');
    try {
      const [m, a, c] = await Promise.all([fetchFEMaster(), fetchFEAttendance(date), fetchCenterDirectory()]);
      setMaster(m);
      setAttendance(a);
      setCenters(c);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [date]); // eslint-disable-line

  // Close center dropdown outside click
  useEffect(() => {
    if (!centerDropOpen) return;
    const h = e => { if (centerDropRef.current && !centerDropRef.current.contains(e.target)) setCenterDropOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [centerDropOpen]);

  // ── Derived ──
  const centerNames = unique([...centers.map(c => c.name), ...master.map(r => r.center), ...attendance.map(r => r.center)]);
  const shifts      = unique([...master.map(r => r.shift), ...attendance.map(r => r.shift)]);
  const owners      = unique([...master.map(r => r.manpowerOwner), ...attendance.map(r => r.manpowerOwner)]);

  // Stats
  const manualCount  = attendance.filter(r => r.manual === 'true').length;
  const bioCount     = attendance.filter(r => r.biometric === 'true').length;
  const bothCount    = attendance.filter(r => r.manual === 'true' && r.biometric === 'true').length;
  const pendingCount = attendance.filter(r => computeStatus(r.manual, r.biometric) === 'Absent').length;

  // Filter by selected centers
  const activeCenterFilter = selCenters.length > 0;

  // Filter attendance
  const filteredAtt = attendance.filter(r => {
    const q = search.toLowerCase();
    const matchQ   = !q       || r.employeeId?.toLowerCase().includes(q) || r.name?.toLowerCase().includes(q);
    const matchC   = !activeCenterFilter || selCenters.includes(r.center);
    const matchSh  = !fShift  || r.shift === fShift;
    const matchO   = !fOwner  || r.manpowerOwner === fOwner;
    const status   = computeStatus(r.manual, r.biometric);
    const matchS   = !fStatus || status === fStatus;
    const matchD   = deptTab === 'all' || r.department === deptTab;
    return matchQ && matchC && matchSh && matchO && matchS && matchD;
  });

  // Filter master
  const filteredMaster = master.filter(r => {
    const q = search.toLowerCase();
    const matchQ  = !q       || r.employeeId?.toLowerCase().includes(q) || r.name?.toLowerCase().includes(q);
    const matchC  = !activeCenterFilter || selCenters.includes(r.center);
    const matchSh = !fShift  || r.shift  === fShift;
    const matchO  = !fOwner  || r.manpowerOwner === fOwner;
    const matchS  = !fStatus || r.status === fStatus;
    const matchD  = deptTab === 'all' || r.department === deptTab;
    return matchQ && matchC && matchSh && matchO && matchS && matchD;
  });

  const attPaged  = filteredAtt.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const mastPaged = filteredMaster.slice((masterPage - 1) * PAGE_SIZE, masterPage * PAGE_SIZE);

  useEffect(() => { setPage(1); setMasterPage(1); }, [search, selCenters, fShift, fOwner, fStatus, deptTab, activeTab]);

  // ── Handlers ──
  async function handleAddFE(form)    { await addFEEmployee(form);    push(`"${form.name}" added.`);   load(); }
  async function handleEditFE(form)   { await updateFEEmployee(form); push(`"${form.name}" updated.`); load(); }
  async function handleDeleteFE(id, name) { await deleteFEEmployee(id); push(`"${name}" deleted.`);   load(); }
  async function handleQuickMark(data)    { await markFEAttendance(data); push('Attendance marked.');  load(); }

  function toggleCenter(name) {
    setSelCenters(p => p.includes(name) ? p.filter(c => c !== name) : [...p, name]);
  }

  function exportCSV() {
    const rows = activeTab === 'register' ? filteredAtt : filteredMaster;
    if (!rows.length) { push('No data to export.', 'error'); return; }
    const headers = Object.keys(rows[0]);
    const csv = [headers.join(','), ...rows.map(r => headers.map(h => `"${(r[h] || '').toString().replace(/"/g, '""')}"`).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `FE_${activeTab}_${date.replace(/ /g, '_')}.csv`;
    a.click();
    push('CSV exported.');
  }

  const attCols    = ['Employee ID', 'Employee name', 'Center', 'Department', 'Shift', 'Manpower owner', 'Manual', 'Biometric', 'Status', 'Actions'];
  const masterCols = ['Employee ID', 'Employee name', 'Center', 'Department', 'Shift', 'Manpower owner', 'Status', 'Actions'];

  return (
    <div style={{ background: C.bg, minHeight: '100%' }}>
      <style>{`
        @keyframes spin{to{transform:rotate(360deg)}}
        @media (max-width: 639px) {
          .fe-att-pagination-pages { display: none !important; }
        }
      `}</style>

      {/* ── Page header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: C.dark }}>FE Attendance</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: C.grey }}>Manage First Mile and Last Mile attendance.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={exportCSV}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
            <FiDownload size={14} /> Export CSV
          </button>
          <button onClick={() => setAddOpen(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: `1px solid ${C.red}`, background: '#fff', color: C.red, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            + Add FE
          </button>
          <button onClick={() => setQuickOpen(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: 'none', background: C.red, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 6px rgba(208,17,43,0.22)' }}>
            + Quick mark
          </button>
        </div>
      </div>

      {/* ── Filter bar ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, flexWrap: 'wrap', background: '#fff', border: `1px solid ${C.border}`, borderRadius: 10, padding: '10px 16px' }}>
        {/* Center multi-select */}
        <div ref={centerDropRef} style={{ position: 'relative', flex: '1 1 240px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: C.grey, marginBottom: 4 }}>Select centers</div>
          <div onClick={() => setCenterDropOpen(p => !p)}
            style={{ ...inp, cursor: 'pointer', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 5, minHeight: 36, paddingRight: 32 }}>
            {selCenters.length === 0
              ? <span style={{ color: C.grey, fontSize: 12 }}>All centers</span>
              : selCenters.map(c => (
                <span key={c} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: '#f3f4f6', border: `1px solid ${C.border}`, borderRadius: 5, padding: '1px 7px', fontSize: 11, color: C.dark }}>
                  {c}
                  <button onClick={e => { e.stopPropagation(); toggleCenter(c); }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.grey, lineHeight: 1, padding: 0, fontSize: 12 }}>&times;</button>
                </span>
              ))}
            <span style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
          </div>
          {centerDropOpen && (
            <div style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, background: '#fff', border: `1px solid ${C.border}`, borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.10)', zIndex: 20, maxHeight: 180, overflowY: 'auto' }}>
              {centerNames.map(name => {
                const checked = selCenters.includes(name);
                return (
                  <div key={name} onClick={() => toggleCenter(name)}
                    style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '8px 12px', cursor: 'pointer', background: checked ? C.redL : 'transparent', borderBottom: `1px solid #f3f4f6` }}>
                    <div style={{ width: 15, height: 15, borderRadius: 3, flexShrink: 0, background: checked ? C.red : '#fff', border: `2px solid ${checked ? C.red : '#d1d5db'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {checked && <FiCheck size={9} color="#fff" />}
                    </div>
                    <span style={{ fontSize: 13, color: C.dark }}>{name}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: C.grey, padding: '0 4px' }}>
          <FiLock size={12} /> <span>Selection retained until changed</span>
        </div>

        {/* Date */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, border: `1px solid ${C.border}`, borderRadius: 8, padding: '6px 10px', background: '#f9fafb' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: C.grey, marginRight: 2 }}>Reporting date</div>
          <FiCalendar size={13} color={C.grey} />
          <input type="text" value={date} onChange={e => setDate(e.target.value)}
            style={{ border: 'none', background: 'transparent', fontSize: 13, color: C.dark, outline: 'none', width: 110, fontFamily: 'inherit' }} />
          <FiChevronDown size={13} color={C.grey} />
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 18px', borderRadius: 10, background: '#fef2f2', border: `1px solid ${C.redB}`, color: C.red, fontSize: 13, marginBottom: 16 }}>
          <FiAlertTriangle size={15} /> {error}
        </div>
      )}

      {!loading && !error && (
        <>
          {/* ── Stat cards ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px,1fr))', gap: 14, marginBottom: 20 }}>
            {[
              { icon: <FiUsers size={20} color={C.blue} />,        accent: C.blue,   value: manualCount,  label: 'Manual count' },
              { icon: <MdFingerprint size={22} color={C.green} />, accent: C.green,  value: bioCount,     label: 'Biometric count' },
              { icon: <FiCheckCircle size={20} color={C.green} />, accent: C.green,  value: bothCount,    label: 'Both present' },
              { icon: <FiClock size={20} color={C.yellow} />,      accent: C.yellow, value: pendingCount, label: 'Pending verification' },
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

            {/* Main tabs */}
            <div style={{ display: 'flex', borderBottom: `1px solid ${C.border}` }}>
              {[['register', 'Attendance register'], ['master', 'FE Master']].map(([key, label]) => (
                <button key={key} onClick={() => setActiveTab(key)}
                  style={{ padding: '13px 24px', fontSize: 14, fontWeight: activeTab === key ? 700 : 500, color: activeTab === key ? C.red : C.grey, background: 'transparent', border: 'none', cursor: 'pointer', borderBottom: activeTab === key ? `2.5px solid ${C.red}` : '2.5px solid transparent', marginBottom: '-1px', transition: 'color 0.15s' }}>
                  {label}
                </button>
              ))}
            </div>

            <div style={{ padding: '16px 16px 0' }}>
              {/* Dept sub-tabs */}
              <div style={{ display: 'flex', gap: 4, marginBottom: 14 }}>
                {[['all', 'All departments'], ['FM', 'FM \u00b7 First Mile'], ['LM', 'LM \u00b7 Last Mile']].map(([key, label]) => (
                  <button key={key} onClick={() => setDeptTab(key)}
                    style={{ padding: '6px 16px', borderRadius: 20, fontSize: 12, fontWeight: deptTab === key ? 700 : 500, border: `1px solid ${deptTab === key ? C.red : C.border}`, background: deptTab === key ? C.redL : 'transparent', color: deptTab === key ? C.red : C.grey, cursor: 'pointer' }}>
                    {label}
                  </button>
                ))}
              </div>

              {/* Filters row */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                <div style={{ position: 'relative', flex: '1 1 100%', maxWidth: 280 }}>
                  <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiSearch size={14} /></span>
                  <input style={{ ...inp, paddingLeft: 32 }} placeholder="Search employee ID or name" value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                {[
                  ['All shifts',    fShift,  setFShift,  ['', ...shifts],                               ['All shifts', ...shifts]],
                  ['All manpower',  fOwner,  setFOwner,  ['', ...owners],                               ['All manpower', ...owners]],
                  ['All statuses',  fStatus, setFStatus, ['', 'Present', 'Manual only', 'Biometric only', 'Absent'], ['All statuses', 'Present', 'Manual only', 'Biometric only', 'Absent']],
                ].map(([ph, val, fn, vals, labels]) => (
                  <div key={ph} style={{ position: 'relative', flex: '0 1 150px' }}>
                    <select value={val} onChange={e => fn(e.target.value)} style={{ ...inp, appearance: 'none', paddingRight: 30 }}>
                      {vals.map((v, i) => <option key={v} value={v}>{labels[i]}</option>)}
                    </select>
                    <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: C.grey }}><FiChevronDown size={13} /></span>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Attendance Register table ── */}
            {activeTab === 'register' && (
              <>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#f9fafb', borderBottom: `1px solid ${C.border}` }}>
                        {attCols.map(h => (
                          <th key={h} style={{ padding: '11px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {attPaged.length === 0 ? (
                        <tr><td colSpan={attCols.length} style={{ padding: '40px', textAlign: 'center', color: C.grey, fontSize: 14 }}>No records found.</td></tr>
                      ) : attPaged.map((r, i) => {
                        const status = computeStatus(r.manual, r.biometric);
                        const ss = statusStyle(status);
                        return (
                          <tr key={r.employeeId + i}
                            style={{ borderBottom: `1px solid #f3f4f6`, transition: 'background 0.1s' }}
                            onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                            <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontSize: 12, color: C.dark }}>{r.employeeId}</td>
                            <td style={{ padding: '10px 14px', fontWeight: 500, color: C.dark }}>{r.name}</td>
                            <td style={{ padding: '10px 14px', color: C.grey }}>{r.center}</td>
                            <td style={{ padding: '10px 14px' }}><DeptBadge dept={r.department} /></td>
                            <td style={{ padding: '10px 14px', color: C.grey }}>{r.shift}</td>
                            <td style={{ padding: '10px 14px', color: C.grey }}>{r.manpowerOwner}</td>
                            <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                              {r.manual === 'true' ? <FiCheck size={16} color={C.green} /> : <span style={{ color: '#d1d5db' }}>&mdash;</span>}
                            </td>
                            <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                              {r.biometric === 'true' ? <FiCheck size={16} color={C.green} /> : <span style={{ color: '#d1d5db' }}>&mdash;</span>}
                            </td>
                            <td style={{ padding: '10px 14px' }}>
                              <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: ss.bg, color: ss.color, border: `1px solid ${ss.border}` }}>{status}</span>
                            </td>
                            <td style={{ padding: '10px 14px' }}>
                              <div style={{ display: 'flex', gap: 5 }}>
                                {[[<FiEye size={13} />, 'View', () => setViewRec(r)], [<FiEdit2 size={13} />, 'Edit', () => setEditRec(r)], [<FiTrash2 size={13} />, 'Delete', () => setDelRec(r)]].map(([ico, title, fn]) => (
                                  <button key={title} onClick={fn} title={title}
                                    style={{ width: 28, height: 28, borderRadius: 6, border: `1px solid ${C.border}`, background: '#f9fafb', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.grey }}>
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
                <Pagination page={page} total={filteredAtt.length} perPage={PAGE_SIZE} onChange={setPage} />
              </>
            )}

            {/* ── FE Master table ── */}
            {activeTab === 'master' && (
              <>
                <div style={{ padding: '0 16px 14px' }}>
                  <p style={{ margin: 0, fontSize: 12, color: C.grey }}>Permanent FE employee records.</p>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#f9fafb', borderBottom: `1px solid ${C.border}` }}>
                        {masterCols.map(h => (
                          <th key={h} style={{ padding: '11px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {mastPaged.length === 0 ? (
                        <tr><td colSpan={masterCols.length} style={{ padding: '40px', textAlign: 'center', color: C.grey, fontSize: 14 }}>No employees found.</td></tr>
                      ) : mastPaged.map((r, i) => {
                        const isActive = r.status !== 'Inactive';
                        return (
                          <tr key={r.employeeId + i}
                            style={{ borderBottom: `1px solid #f3f4f6`, transition: 'background 0.1s' }}
                            onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                            <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontSize: 12, color: C.dark }}>{r.employeeId}</td>
                            <td style={{ padding: '10px 14px', fontWeight: 500, color: C.dark }}>{r.name}</td>
                            <td style={{ padding: '10px 14px', color: C.grey }}>{r.center}</td>
                            <td style={{ padding: '10px 14px' }}><DeptBadge dept={r.department} /></td>
                            <td style={{ padding: '10px 14px', color: C.grey }}>{r.shift}</td>
                            <td style={{ padding: '10px 14px', color: C.grey }}>{r.manpowerOwner}</td>
                            <td style={{ padding: '10px 14px' }}>
                              <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: isActive ? C.greenL : '#f3f4f6', color: isActive ? C.green : C.grey, border: `1px solid ${isActive ? C.greenB : C.border}` }}>
                                {r.status}
                              </span>
                            </td>
                            <td style={{ padding: '10px 14px' }}>
                              <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                                {[[<FiEye size={13} />, 'View', () => setViewRec(r)], [<FiEdit2 size={13} />, 'Edit', () => setEditRec(r)], [<FiTrash2 size={13} />, 'Delete', () => setDelRec(r)]].map(([ico, title, fn]) => (
                                  <button key={title} onClick={fn} title={title}
                                    style={{ width: 28, height: 28, borderRadius: 6, border: `1px solid ${C.border}`, background: '#f9fafb', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.grey }}>
                                    {ico}
                                  </button>
                                ))}
                                {/* Active toggle */}
                                <button onClick={async () => {
                                  try {
                                    await updateFEEmployee({ ...r, status: isActive ? 'Inactive' : 'Active' });
                                    push(`${r.name} ${isActive ? 'deactivated' : 'activated'}.`);
                                    load();
                                  } catch (ex) { push(ex.message, 'error'); }
                                }}
                                  style={{ width: 40, height: 22, borderRadius: 11, border: 'none', cursor: 'pointer', background: isActive ? C.green : '#d1d5db', position: 'relative', transition: 'background 0.2s' }}>
                                  <span style={{ position: 'absolute', top: 2, left: isActive ? 20 : 2, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <Pagination page={masterPage} total={filteredMaster.length} perPage={PAGE_SIZE} onChange={setMasterPage} />
              </>
            )}
          </div>
        </>
      )}

      {/* ── Modals ── */}
      <FEFormModal open={addOpen} onClose={() => setAddOpen(false)} initial={null}
        onSave={handleAddFE} centers={centerNames} />

      <FEFormModal open={!!editRec} onClose={() => setEditRec(null)} initial={editRec}
        onSave={async form => {
          if (activeTab === 'master') await handleEditFE(form);
          else { await markFEAttendance({ ...form, date }); push('Record updated.'); load(); }
        }}
        centers={centerNames} />

      <ViewModal open={!!viewRec} onClose={() => setViewRec(null)} record={viewRec} />

      <DeleteModal open={!!delRec} onClose={() => setDelRec(null)} name={delRec?.name || ''}
        onConfirm={async () => {
          if (activeTab === 'master') await handleDeleteFE(delRec.employeeId, delRec.name);
          else { await markFEAttendance({ ...delRec, manual: 'false', biometric: 'false', date }); push(`${delRec.name} marked absent.`); load(); }
          setDelRec(null);
        }} />

      <QuickMarkModal open={quickOpen} onClose={() => setQuickOpen(false)}
        employees={master.filter(e => e.status !== 'Inactive')}
        date={date} centers={centerNames} onSave={handleQuickMark} />

      <Toasts toasts={toasts} />
    </div>
  );
}
