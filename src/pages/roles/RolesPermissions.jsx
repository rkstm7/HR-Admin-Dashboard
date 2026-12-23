import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchRoles, saveRole, deleteRole as apiDeleteRole, fetchUsers } from '../../api/gsheet';
import { PERMISSION_LABELS } from '../../config/roles';

// ── Design tokens ────────────────────────────────────────────
const C = {
  red: '#d0112b', redL: '#fff0f1', redB: '#fecdd3',
  bg: '#f3f4f8', card: '#ffffff', border: '#e5e7eb',
  dark: '#111827', grey: '#6b7280',
  green: '#059669', greenL: '#ecfdf5', greenB: '#a7f3d0',
  blue: '#2563eb', blueL: '#eff6ff', blueB: '#bfdbfe',
  orange: '#d97706', orangeL: '#fffbeb',
  purple: '#7c3aed', purpleL: '#f5f3ff',
};

// Modules shown in the permissions matrix (image-matched)
const MODULES = [
  { key: 'dashboard',         label: 'Dashboard',         icon: '⌂' },
  { key: 'fe_attendance',     label: 'FE Attendance',     icon: '📅' },
  { key: 'jl_attendance',     label: 'JL Attendance',     icon: '📅' },
  { key: 'manpower',          label: 'Manpower',          icon: '👥' },
  { key: 'field_executives',  label: 'Field Executives',  icon: '📍' },
  { key: 'centers',           label: 'Centers',           icon: '🏢' },
  { key: 'task_tracker',      label: 'Task Tracker',      icon: '📋' },
  { key: 'billing_expenses',  label: 'Billing & Expenses',icon: '💳' },
  { key: 'support_requests',  label: 'Support Requests',  icon: '🔧' },
  { key: 'reports',           label: 'Reports',           icon: '📊' },
  { key: 'user_management',   label: 'User Management',   icon: '👤' },
  { key: 'roles_permissions', label: 'Roles & Permissions', icon: '🔑' },
  { key: 'settings',          label: 'Settings',          icon: '⚙️' },
];

const PERM_COLS = ['view', 'add', 'edit', 'delete', 'export'];

const ROLE_COLORS = [
  { value: 'red',    bg: '#fee2e2', color: '#b91c1c', border: '#fca5a5' },
  { value: 'purple', bg: '#ede9fe', color: '#6d28d9', border: '#c4b5fd' },
  { value: 'blue',   bg: '#dbeafe', color: '#1d4ed8', border: '#93c5fd' },
  { value: 'green',  bg: '#dcfce7', color: '#15803d', border: '#86efac' },
  { value: 'orange', bg: '#ffedd5', color: '#c2410c', border: '#fdba74' },
  { value: 'grey',   bg: '#f3f4f6', color: '#374151', border: '#d1d5db' },
];

const SYSTEM_ROLE_KEYS = ['admin', 'executive', 'supervisor', 'field_executive', 'jumbo_loader'];

function colorMeta(val) {
  return ROLE_COLORS.find(c => c.value === val) || ROLE_COLORS[5];
}

function emptyModulePerms() {
  return Object.fromEntries(
    MODULES.map(m => [m.key, Object.fromEntries(PERM_COLS.map(p => [p, false]))])
  );
}

function makeEmptyRole() {
  return {
    key: '', label: '', description: '', color: 'blue',
    active: true, type: 'custom', accessScope: 'all_centers',
    modulePermissions: emptyModulePerms(),
    // legacy flat perms still saved for compatibility
    permissions: { view: false, add: false, edit: false, delete: false, export: false },
  };
}

// ── Toast ────────────────────────────────────────────────────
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
          background: t.type === 'success' ? C.greenL : C.redL,
          border: `1px solid ${t.type === 'success' ? C.greenB : C.redB}`,
          color: t.type === 'success' ? C.green : C.red,
        }}>
          {t.type === 'success' ? '✓' : '✕'} {t.msg}
        </div>
      ))}
    </div>
  );
}

// ── Modal shell ───────────────────────────────────────────────
function Modal({ open, onClose, children, maxWidth = 520 }) {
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

// ── Create / Edit Role modal ─────────────────────────────────
const inp = {
  width: '100%', padding: '8px 12px', borderRadius: 8,
  border: `1px solid ${C.border}`, fontSize: 13, color: C.dark,
  outline: 'none', background: '#fff', boxSizing: 'border-box', fontFamily: 'inherit',
};

function RoleFormModal({ open, onClose, initial, onSave, existingKeys }) {
  const [form,   setForm]   = useState(makeEmptyRole());
  const [saving, setSaving] = useState(false);
  const [err,    setErr]    = useState('');
  const isEdit = !!initial;

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        ...makeEmptyRole(), ...initial,
        modulePermissions: { ...emptyModulePerms(), ...(initial.modulePermissions || {}) },
        permissions: initial.permissions || {},
      });
    } else {
      setForm(makeEmptyRole());
    }
    setErr('');
  }, [open, initial]);

  const s = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const handleLabel = v => {
    s('label', v);
    if (!isEdit) s('key', v.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''));
  };
  const toggleMod = (mod, perm) =>
    setForm(p => ({
      ...p,
      modulePermissions: {
        ...p.modulePermissions,
        [mod]: { ...(p.modulePermissions[mod] || {}), [perm]: !(p.modulePermissions[mod]?.[perm]) },
      },
    }));

  async function submit(e) {
    e.preventDefault();
    if (!form.label.trim()) { setErr('Role name is required.'); return; }
    if (!form.key.trim())   { setErr('Role key is required.'); return; }
    if (!isEdit && existingKeys.includes(form.key)) { setErr(`Key "${form.key}" already exists.`); return; }
    setSaving(true); setErr('');
    try { await onSave(form); onClose(); }
    catch (ex) { setErr(ex.message); }
    finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} maxWidth={560}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: C.dark }}>{isEdit ? 'Edit role' : 'Create new role'}</h2>
          <p style={{ margin: '3px 0 0', fontSize: 12, color: C.grey }}>Define name, permissions and status.</p>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: C.grey }}>×</button>
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 5 }}>Role Name *</label>
            <input style={inp} value={form.label} onChange={e => handleLabel(e.target.value)} placeholder="e.g. Center Manager" />
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 5 }}>Role Key *</label>
            <input style={{ ...inp, background: isEdit ? '#f9fafb' : '#fff', color: isEdit ? C.grey : C.dark }}
              value={form.key} onChange={e => !isEdit && s('key', e.target.value.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''))}
              placeholder="center_manager" disabled={isEdit} />
          </div>
        </div>

        <div>
          <label style={{ fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 5 }}>Description</label>
          <input style={inp} value={form.description} onChange={e => s('description', e.target.value)} placeholder="Brief role description" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {/* Badge color */}
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 5 }}>Badge Color</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {ROLE_COLORS.map(c => (
                <button key={c.value} type="button" onClick={() => s('color', c.value)}
                  style={{ width: 26, height: 26, borderRadius: 6, background: c.bg, border: `2px solid ${form.color === c.value ? c.color : c.border}`, cursor: 'pointer', boxShadow: form.color === c.value ? `0 0 0 2px ${c.color}40` : 'none', transition: 'all 0.15s' }} />
              ))}
            </div>
          </div>
          {/* Access scope */}
          <div>
            <label style={{ fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 5 }}>Access Scope</label>
            <div style={{ position: 'relative' }}>
              <select style={{ ...inp, appearance: 'none', paddingRight: 28 }} value={form.accessScope} onChange={e => s('accessScope', e.target.value)}>
                <option value="all_centers">All centers</option>
                <option value="assigned_centers">Assigned centers only</option>
                <option value="own_center">Own center only</option>
              </select>
              <span style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', fontSize: 10, pointerEvents: 'none', color: C.grey }}>▼</span>
            </div>
          </div>
        </div>

        {/* Status */}
        <div>
          <label style={{ fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 5 }}>Status</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {[true, false].map(v => (
              <button key={String(v)} type="button" onClick={() => s('active', v)}
                style={{ padding: '7px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', border: `1px solid ${form.active === v ? (v ? C.greenB : C.redB) : C.border}`, background: form.active === v ? (v ? C.greenL : C.redL) : '#f9fafb', color: form.active === v ? (v ? C.green : C.red) : C.grey }}>
                {v ? '● Active' : '○ Inactive'}
              </button>
            ))}
          </div>
        </div>

        {err && <div style={{ padding: '9px 12px', borderRadius: 8, background: C.redL, border: `1px solid ${C.redB}`, color: C.red, fontSize: 13 }}>{err}</div>}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 4 }}>
          <button type="button" onClick={onClose} style={{ padding: '9px 20px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#f9fafb', color: C.dark, fontWeight: 600, cursor: 'pointer', fontSize: 14 }}>Cancel</button>
          <button type="submit" disabled={saving} style={{ padding: '9px 22px', borderRadius: 8, border: 'none', background: saving ? '#fca5a5' : C.red, color: '#fff', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontSize: 14 }}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create role'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── Delete confirm modal ─────────────────────────────────────
function DeleteModal({ open, onClose, role, onConfirm }) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { if (open) setErr(''); }, [open]);
  if (!role) return null;
  async function handle() {
    setLoading(true); setErr('');
    try { await onConfirm(role.key); onClose(); }
    catch (ex) { setErr(ex.message); }
    finally { setLoading(false); }
  }
  return (
    <Modal open={open} onClose={onClose} maxWidth={380}>
      <div style={{ textAlign: 'center', padding: '8px 0' }}>
        <div style={{ width: 48, height: 48, borderRadius: '50%', background: C.redL, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', fontSize: 20 }}>🗑️</div>
        <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700, color: C.dark }}>Delete role</h3>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: C.grey }}>Delete <strong style={{ color: C.dark }}>{role.label}</strong>? Users assigned this role will lose access.</p>
        {err && <div style={{ padding: '9px 12px', borderRadius: 8, background: C.redL, border: `1px solid ${C.redB}`, color: C.red, fontSize: 13, marginBottom: 14 }}>{err}</div>}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button onClick={onClose} style={{ padding: '8px 20px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#f9fafb', fontWeight: 600, cursor: 'pointer', fontSize: 13 }}>Cancel</button>
          <button onClick={handle} disabled={loading} style={{ padding: '8px 20px', borderRadius: 8, border: 'none', background: loading ? '#fca5a5' : C.red, color: '#fff', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', fontSize: 13 }}>
            {loading ? 'Deleting…' : 'Delete role'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ── Checkbox cell ────────────────────────────────────────────
function PermCheckbox({ checked, onChange, disabled }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      {disabled ? (
        <span style={{ fontSize: 14, color: '#d1d5db' }}>—</span>
      ) : (
        <div onClick={() => !disabled && onChange(!checked)}
          style={{
            width: 18, height: 18, borderRadius: 4, cursor: disabled ? 'default' : 'pointer',
            background: checked ? C.red : '#fff',
            border: `2px solid ${checked ? C.red : '#d1d5db'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.15s', flexShrink: 0,
          }}>
          {checked && (
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M1.5 5L4 7.5L8.5 2.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────
export default function RolesPermissions() {
  const [roles,       setRoles]       = useState([]);
  const [users,       setUsers]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState('');
  const [selected,    setSelected]    = useState(null);   // selected role object
  const [editing,     setEditing]     = useState(false);  // editing permissions inline
  const [draftPerms,  setDraftPerms]  = useState(null);   // draft module permissions
  const [saving,      setSaving]      = useState(false);
  const [createOpen,  setCreateOpen]  = useState(false);
  const [editModal,   setEditModal]   = useState(null);
  const [deleteRole_, setDeleteRole_] = useState(null);

  const { toasts, push } = useToast();

  // ── Load ──
  async function load() {
    setLoading(true);
    try {
      const [r, u] = await Promise.all([fetchRoles(), fetchUsers()]);
      setRoles(r);
      setUsers(u);
      // Auto-select first role
      if (r.length > 0 && !selected) setSelected(r[0]);
    } catch (e) {
      push('Failed to load data: ' + e.message, 'error');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []); // eslint-disable-line

  // Keep selected in sync after reload
  useEffect(() => {
    if (selected && roles.length) {
      const fresh = roles.find(r => r.key === selected.key);
      if (fresh) setSelected(fresh);
    }
  }, [roles]); // eslint-disable-line

  // ── Derived ──
  const filteredRoles = roles.filter(r => {
    const q = search.toLowerCase();
    return !q || r.label?.toLowerCase().includes(q) || r.key?.toLowerCase().includes(q);
  });

  function userCountForRole(roleKey) {
    return users.filter(u => u.role === roleKey).length;
  }

  const isSystem = selected && SYSTEM_ROLE_KEYS.includes(selected.key);
  const isAdminRole = selected?.key === 'admin';

  // Module permissions for selected role
  const modPerms = editing
    ? draftPerms
    : (selected?.modulePermissions || emptyModulePerms());

  // ── Start editing ──
  function startEdit() {
    if (!selected) return;
    setDraftPerms({ ...emptyModulePerms(), ...(selected.modulePermissions || {}) });
    setEditing(true);
  }

  function cancelEdit() { setEditing(false); setDraftPerms(null); }

  function toggleDraft(mod, perm) {
    setDraftPerms(p => ({
      ...p,
      [mod]: { ...(p[mod] || {}), [perm]: !(p[mod]?.[perm]) },
    }));
  }

  async function savePermissions() {
    if (!selected) return;
    setSaving(true);
    try {
      const updated = { ...selected, modulePermissions: draftPerms };
      await saveRole(updated);
      push(`Permissions saved for "${selected.label}".`);
      setEditing(false);
      setDraftPerms(null);
      load();
    } catch (e) {
      push('Save failed: ' + e.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  // ── CRUD handlers ──
  async function handleCreate(form) {
    await saveRole(form);
    push(`Role "${form.label}" created.`);
    load();
  }
  async function handleEdit(form) {
    await saveRole(form);
    push(`Role "${form.label}" updated.`);
    load();
  }
  async function handleDelete(key) {
    await apiDeleteRole(key);
    push('Role deleted.');
    if (selected?.key === key) setSelected(null);
    load();
  }

  const accessScopeLabel = {
    all_centers: 'All centers',
    assigned_centers: 'Assigned centers only',
    own_center: 'Own center only',
  };

  return (
    <div style={{ background: C.bg, minHeight: '100%' }}>
      <style>{`@keyframes rp-spin { to { transform: rotate(360deg); } }`}</style>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: C.dark }}>Roles &amp; Permissions</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: C.grey }}>Manage access to modules, actions and center-level data.</p>
        </div>
        <button onClick={() => setCreateOpen(true)}
          style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 20px', borderRadius: 10, border: 'none', background: C.red, color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer', boxShadow: '0 2px 8px rgba(208,17,43,0.25)' }}>
          <span style={{ fontSize: 18, lineHeight: 1 }}>+</span> Create role
        </button>
      </div>

      {/* ── Main two-column layout ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20, alignItems: 'start' }}>

        {/* ════ LEFT: Roles list ════ */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          {/* Panel header */}
          <div style={{ padding: '16px 18px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 18 }}>👥</span>
            <span style={{ fontSize: 16, fontWeight: 700, color: C.dark }}>Roles</span>
          </div>

          {/* Search */}
          <div style={{ padding: '12px 14px', borderBottom: `1px solid ${C.border}` }}>
            <div style={{ position: 'relative' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.grey} strokeWidth="2" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
              </svg>
              <input style={{ ...inp, paddingLeft: 32 }} placeholder="Search roles…"
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div style={{ padding: '32px 0', display: 'flex', justifyContent: 'center' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', border: `3px solid ${C.border}`, borderTopColor: C.red, animation: 'rp-spin 0.7s linear infinite' }} />
            </div>
          )}

          {/* Roles list */}
          {!loading && (
            <ul style={{ listStyle: 'none', margin: 0, padding: '8px 0' }}>
              {filteredRoles.length === 0 ? (
                <li style={{ padding: '24px 18px', textAlign: 'center', color: C.grey, fontSize: 13 }}>No roles found.</li>
              ) : filteredRoles.map(role => {
                const cm        = colorMeta(role.color || 'blue');
                const isActive  = role.active !== false && role.active !== 'false';
                const isSel     = selected?.key === role.key;
                const isSys     = SYSTEM_ROLE_KEYS.includes(role.key);
                const uCount    = userCountForRole(role.key);

                return (
                  <li key={role.key}
                    onClick={() => { setSelected(role); if (editing) cancelEdit(); }}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '12px 16px', cursor: 'pointer',
                      background: isSel ? C.redL : 'transparent',
                      borderLeft: `3px solid ${isSel ? C.red : 'transparent'}`,
                      transition: 'background 0.15s',
                    }}
                    onMouseEnter={e => { if (!isSel) e.currentTarget.style.background = '#f9fafb'; }}
                    onMouseLeave={e => { if (!isSel) e.currentTarget.style.background = 'transparent'; }}>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      {/* Shield icon */}
                      <div style={{ width: 36, height: 36, borderRadius: 8, background: isSel ? C.redL : '#f3f4f6', border: `1px solid ${isSel ? C.redB : C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={isSel ? C.red : C.grey} strokeWidth="2">
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        </svg>
                      </div>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: isSel ? C.red : C.dark }}>{role.label}</div>
                        <div style={{ fontSize: 12, color: C.grey }}>{uCount} {uCount === 1 ? 'user' : 'users'}</div>
                      </div>
                    </div>

                    {/* Badge: System or Custom */}
                    <span style={{
                      fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 6, letterSpacing: '0.03em',
                      background: isSys ? '#f3f4f6' : cm.bg,
                      color: isSys ? C.grey : cm.color,
                      border: `1px solid ${isSys ? C.border : cm.border}`,
                    }}>
                      {isSys ? 'System' : 'Custom'}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Admin note */}
          {!loading && (
            <div style={{ padding: '12px 16px', borderTop: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: C.grey, background: '#fafafa' }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={C.grey} strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></svg>
              HR Admin has full access.
            </div>
          )}
        </div>

        {/* ════ RIGHT: Permissions panel ════ */}
        {!selected ? (
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, padding: '64px 24px', textAlign: 'center', color: C.grey }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={C.grey} strokeWidth="1.5" style={{ opacity: 0.3, marginBottom: 12 }}>
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <p style={{ margin: 0, fontSize: 14 }}>Select a role to view and edit permissions.</p>
          </div>
        ) : (
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>

            {/* Panel header */}
            <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: C.redL, border: `1px solid ${C.redB}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={C.red} strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 18, fontWeight: 800, color: C.dark }}>{selected.label}</span>
                    {/* System / Custom pill */}
                    <span style={{
                      fontSize: 10, fontWeight: 700, padding: '3px 9px', borderRadius: 6,
                      background: isSystem ? '#f3f4f6' : C.redL,
                      color: isSystem ? C.grey : C.red,
                      border: `1px solid ${isSystem ? C.border : C.redB}`,
                    }}>
                      {isSystem ? 'System role' : 'Custom role'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Edit + Save buttons */}
              <div style={{ display: 'flex', gap: 8 }}>
                {!editing ? (
                  <button onClick={startEdit}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                    Edit role
                  </button>
                ) : null}
                <button
                  onClick={editing ? savePermissions : startEdit}
                  disabled={saving}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px', borderRadius: 8, border: 'none', background: saving ? '#fca5a5' : C.red, color: '#fff', fontWeight: 700, fontSize: 13, cursor: saving ? 'not-allowed' : 'pointer', boxShadow: '0 2px 6px rgba(208,17,43,0.22)' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" /><polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" /></svg>
                  {saving ? 'Saving…' : 'Save permissions'}
                </button>
              </div>
            </div>

            {/* Access scope + Role status bar */}
            <div style={{ padding: '12px 20px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', background: '#fafafa' }}>
              {/* Access scope */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Access scope</span>
                {editing ? (
                  <div style={{ position: 'relative' }}>
                    <select
                      style={{ ...inp, appearance: 'none', paddingRight: 28, fontSize: 13, padding: '5px 28px 5px 10px', width: 200 }}
                      value={selected.accessScope || 'all_centers'}
                      onChange={async e => {
                        const updated = { ...selected, accessScope: e.target.value };
                        setSelected(updated);
                        try { await saveRole(updated); load(); } catch {}
                      }}>
                      <option value="all_centers">All centers</option>
                      <option value="assigned_centers">Assigned centers only</option>
                      <option value="own_center">Own center only</option>
                    </select>
                    <span style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', fontSize: 10, pointerEvents: 'none', color: C.grey }}>▼</span>
                  </div>
                ) : (
                  <span style={{ fontSize: 13, fontWeight: 600, color: C.dark }}>
                    {accessScopeLabel[selected.accessScope || 'all_centers']}
                  </span>
                )}
              </div>

              <div style={{ width: 1, height: 32, background: C.border }} />

              {/* Role status */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Role status</span>
                {editing ? (
                  <div style={{ position: 'relative' }}>
                    <select
                      style={{ ...inp, appearance: 'none', paddingRight: 28, fontSize: 13, padding: '5px 28px 5px 10px', width: 140 }}
                      value={selected.active === false || selected.active === 'false' ? 'inactive' : 'active'}
                      onChange={async e => {
                        const newActive = e.target.value === 'active';
                        const updated   = { ...selected, active: newActive };
                        setSelected(updated);
                        try { await saveRole(updated); load(); } catch {}
                      }}>
                      <option value="active">● Active</option>
                      <option value="inactive">○ Inactive</option>
                    </select>
                    <span style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', fontSize: 10, pointerEvents: 'none', color: C.grey }}>▼</span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: (selected.active === false || selected.active === 'false') ? '#d1d5db' : C.green, display: 'inline-block' }} />
                    <span style={{ fontSize: 13, fontWeight: 600, color: C.dark }}>
                      {(selected.active === false || selected.active === 'false') ? 'Inactive' : 'Active'}
                    </span>
                  </div>
                )}
              </div>

              <div style={{ width: 1, height: 32, background: C.border }} />

              {/* Assigned users count */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={C.grey} strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" /></svg>
                <span style={{ fontSize: 13, color: C.grey }}><strong style={{ color: C.dark }}>{userCountForRole(selected.key)}</strong> assigned {userCountForRole(selected.key) === 1 ? 'user' : 'users'}</span>
              </div>

              {/* Quick action buttons (non-admin roles) */}
              {!isAdminRole && (
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                  <button onClick={() => setEditModal(selected)}
                    style={{ padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, border: `1px solid ${C.blueB}`, background: C.blueL, color: C.blue, cursor: 'pointer' }}>
                    Edit details
                  </button>
                  {!isSystem && (
                    <button onClick={() => setDeleteRole_(selected)}
                      style={{ padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, border: `1px solid ${C.redB}`, background: C.redL, color: C.red, cursor: 'pointer' }}>
                      Delete
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* ── Permissions matrix table ── */}
            {isAdminRole ? (
              <div style={{ padding: '32px 24px', textAlign: 'center', color: C.grey }}>
                <div style={{ fontSize: 32, marginBottom: 10 }}>🛡️</div>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: C.dark }}>HR Admin has full access to all modules.</p>
                <p style={{ margin: '6px 0 0', fontSize: 13 }}>Admin permissions cannot be restricted.</p>
              </div>
            ) : (
              <>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#f9fafb', borderBottom: `1px solid ${C.border}` }}>
                        <th style={{ padding: '10px 20px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em', width: '35%' }}>Module</th>
                        {PERM_COLS.map(col => (
                          <th key={col} style={{ padding: '10px 0', textAlign: 'center', fontSize: 11, fontWeight: 700, color: C.grey, textTransform: 'uppercase', letterSpacing: '0.05em', minWidth: 68 }}>
                            {col.charAt(0).toUpperCase() + col.slice(1)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {MODULES.map((mod, i) => {
                        const perms = modPerms[mod.key] || {};
                        return (
                          <tr key={mod.key}
                            style={{ borderBottom: `1px solid #f3f4f6`, background: i % 2 === 0 ? '#fff' : '#fafafa' }}
                            onMouseEnter={e => e.currentTarget.style.background = '#f0f9ff'}
                            onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? '#fff' : '#fafafa'}>
                            {/* Module label */}
                            <td style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
                              <span style={{ fontSize: 15 }}>{mod.icon}</span>
                              <span style={{ fontWeight: 500, color: C.dark }}>{mod.label}</span>
                            </td>
                            {/* Permission columns */}
                            {PERM_COLS.map(perm => (
                              <td key={perm} style={{ padding: '10px 0', textAlign: 'center' }}>
                                <PermCheckbox
                                  checked={!!perms[perm]}
                                  onChange={v => editing && toggleDraft(mod.key, perm)}
                                  disabled={!editing}
                                />
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Footer */}
                <div style={{ padding: '12px 20px', borderTop: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, background: '#fafafa' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: C.grey }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={C.grey} strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></svg>
                    {editing
                      ? 'Changes affect all users assigned to this role.'
                      : 'Click "Edit role" to modify permissions.'}
                  </div>
                  {editing && (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={cancelEdit}
                        style={{ padding: '7px 18px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#fff', color: C.dark, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
                        Cancel
                      </button>
                      <button onClick={savePermissions} disabled={saving}
                        style={{ padding: '7px 20px', borderRadius: 8, border: 'none', background: saving ? '#fca5a5' : C.red, color: '#fff', fontWeight: 700, fontSize: 13, cursor: saving ? 'not-allowed' : 'pointer' }}>
                        {saving ? 'Saving…' : 'Save permissions'}
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* ── Info footer ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 14, fontSize: 12, color: C.grey }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C.grey} strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></svg>
        Permissions are live settings — server-side enforcement is required for security.
      </div>

      {/* ── Modals ── */}
      <RoleFormModal open={createOpen}  onClose={() => setCreateOpen(false)} initial={null}       onSave={handleCreate} existingKeys={roles.map(r => r.key)} />
      <RoleFormModal open={!!editModal} onClose={() => setEditModal(null)}  initial={editModal}  onSave={handleEdit}   existingKeys={roles.map(r => r.key)} />
      <DeleteModal   open={!!deleteRole_} onClose={() => setDeleteRole_(null)} role={deleteRole_} onConfirm={handleDelete} />
      <Toasts toasts={toasts} />
    </div>
  );
}
