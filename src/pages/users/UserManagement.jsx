import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchUsers, addUser, updateUser, deleteUser,
  updateUserPermissions, fetchActiveRoles,
} from '../../api/gsheet';
import { ROLES, ROLE_META, EXTENDED_PERMISSIONS, PERMISSION_LABELS } from '../../config/roles';

// ─── Design tokens ────────────────────────────────────────────────────────────
const C = {
  red:        '#d0112b',
  redLight:   '#fff1f2',
  redBorder:  '#fecdd3',
  bg:         '#f3f4f8',
  card:       '#ffffff',
  border:     '#e5e7eb',
  textDark:   '#111827',
  textGrey:   '#6b7280',
  purple:     '#7c3aed',
  purpleLight:'#f5f3ff',
  purpleBorder:'#ddd6fe',
  blue:       '#2563eb',
  blueLight:  '#eff6ff',
  blueBorder: '#bfdbfe',
  green:      '#059669',
  greenLight: '#ecfdf5',
  greenBorder:'#a7f3d0',
};

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL || 'rohit.kumar214@delhivery.com';

// Role options loaded dynamically from active roles — set via loadRoleOptions()
let _cachedRoleOptions = [
  { value: ROLES.ADMIN,           label: 'Admin' },
  { value: ROLES.EXECUTIVE,       label: 'Executive' },
  { value: ROLES.SUPERVISOR,      label: 'Supervisor' },
  { value: ROLES.FIELD_EXECUTIVE, label: 'Field Executive' },
  { value: ROLES.JUMBO_LOADER,    label: 'Jumbo Loader' },
];

function useActiveRoles() {
  const [roleOptions, setRoleOptions] = useState(_cachedRoleOptions);
  useEffect(() => {
    fetchActiveRoles().then(roles => {
      const opts = roles.map(r => ({ value: r.key, label: r.label }));
      if (opts.length) {
        _cachedRoleOptions = opts;
        setRoleOptions(opts);
      }
    }).catch(() => {});
  }, []);
  return roleOptions;
}

const PERM_KEYS = ['view', 'edit', 'update', 'delete', 'markAttendance', 'exportData'];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function rolePillStyle(role) {
  const map = {
    admin:           { bg: '#fee2e2', color: '#b91c1c', border: '#fca5a5' },
    executive:       { bg: '#ede9fe', color: '#6d28d9', border: '#c4b5fd' },
    supervisor:      { bg: '#dbeafe', color: '#1d4ed8', border: '#93c5fd' },
    field_executive: { bg: '#dcfce7', color: '#15803d', border: '#86efac' },
    jumbo_loader:    { bg: '#ffedd5', color: '#c2410c', border: '#fdba74' },
  };
  const s = map[role?.toLowerCase()] || { bg: '#f3f4f6', color: '#374151', border: '#d1d5db' };
  return {
    display: 'inline-flex', alignItems: 'center',
    padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
    background: s.bg, color: s.color, border: `1px solid ${s.border}`,
    textTransform: 'capitalize',
  };
}

function avatarStyle(role) {
  const map = {
    admin:           { bg: '#fee2e2', color: '#b91c1c' },
    executive:       { bg: '#ede9fe', color: '#6d28d9' },
    supervisor:      { bg: '#dbeafe', color: '#1d4ed8' },
    field_executive: { bg: '#dcfce7', color: '#15803d' },
    jumbo_loader:    { bg: '#ffedd5', color: '#c2410c' },
  };
  const s = map[role?.toLowerCase()] || { bg: '#f3f4f6', color: '#374151' };
  return {
    width: 34, height: 34, borderRadius: '50%',
    background: s.bg, color: s.color,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontWeight: 700, fontSize: 13, flexShrink: 0,
  };
}

function roleLabelFromValue(v) {
  return _cachedRoleOptions.find((r) => r.value === v)?.label || v;
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({ toasts }) {
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
      display: 'flex', flexDirection: 'column', gap: 10,
    }}>
      {toasts.map((t) => (
        <div key={t.id} style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '12px 18px', borderRadius: 10,
          background: t.type === 'success' ? C.greenLight : C.redLight,
          border: `1px solid ${t.type === 'success' ? C.greenBorder : C.redBorder}`,
          color: t.type === 'success' ? C.green : C.red,
          fontWeight: 500, fontSize: 13,
          boxShadow: '0 4px 16px rgba(0,0,0,0.10)',
          minWidth: 240,
        }}>
          <span>{t.type === 'success' ? '✓' : '✕'}</span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

function useToast() {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3000);
  }, []);
  return { toasts, push };
}

// ─── Modal shell ──────────────────────────────────────────────────────────────

function Modal({ open, onClose, children, maxWidth = 480 }) {
  const overlayRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    function onKey(e) { if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={overlayRef}
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.50)',
        zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16,
      }}
    >
      <div style={{
        background: '#fff', borderRadius: 16, padding: 28,
        width: '100%', maxWidth, boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
        maxHeight: '90vh', overflowY: 'auto',
      }}>
        {children}
      </div>
    </div>
  );
}

// ─── Form field ───────────────────────────────────────────────────────────────

function Field({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: C.textGrey, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {label}
      </label>
      {children}
    </div>
  );
}

const inputStyle = {
  width: '100%', padding: '9px 12px', borderRadius: 8,
  border: `1px solid ${C.border}`, fontSize: 14, color: C.textDark,
  outline: 'none', background: '#fff', boxSizing: 'border-box',
  fontFamily: 'inherit',
};

// ─── Add / Edit User Modal ────────────────────────────────────────────────────

const EMPTY_FORM = { name: '', email: '', password: '', role: '', phone: '', active: 'true' };

function UserFormModal({ open, onClose, initial, onSave, title, roleOptions = _cachedRoleOptions }) {
  const [form, setForm]       = useState(EMPTY_FORM);
  const [showPw, setShowPw]   = useState(false);
  const [saving, setSaving]   = useState(false);
  const [err, setErr]         = useState('');

  useEffect(() => {
    if (open) {
      setForm(initial || EMPTY_FORM);
      setErr('');
      setShowPw(false);
    }
  }, [open, initial]);

  function set(k, v) { setForm((p) => ({ ...p, [k]: v })); }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim())  { setErr('Name is required.'); return; }
    if (!form.email.trim()) { setErr('Email is required.'); return; }
    if (!initial && !form.password.trim()) { setErr('Password is required.'); return; }
    if (!form.role)         { setErr('Please select a role.'); return; }
    setSaving(true);
    setErr('');
    try {
      await onSave(form);
      onClose();
    } catch (ex) {
      setErr(ex.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: C.textDark }}>{title}</h2>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: C.textGrey, lineHeight: 1 }}>×</button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Field label="Full Name">
          <input style={inputStyle} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Enter full name" />
        </Field>

        <Field label="Email">
          <input style={inputStyle} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="user@example.com" disabled={!!initial} />
        </Field>

        <Field label={initial ? 'New Password (leave blank to keep)' : 'Password'}>
          <div style={{ position: 'relative' }}>
            <input
              style={{ ...inputStyle, paddingRight: 40 }}
              type={showPw ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              placeholder={initial ? 'Leave blank to keep current' : 'Set a password'}
            />
            <button
              type="button"
              onClick={() => setShowPw((p) => !p)}
              style={{
                position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                background: 'none', border: 'none', cursor: 'pointer', color: C.textGrey, fontSize: 13,
              }}
            >
              {showPw ? 'Hide' : 'Show'}
            </button>
          </div>
        </Field>

        <Field label="Role *">
          <select style={{ ...inputStyle, color: form.role ? C.textDark : C.textGrey }}
            value={form.role} onChange={(e) => set('role', e.target.value)}>
            <option value="" disabled>— Select an active role —</option>
            {roleOptions.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
          {!roleOptions.length && (
            <p style={{ margin:'4px 0 0', fontSize:11, color:C.orange }}>
              ⚠ No active roles found. Go to Roles & Permissions to activate a role first.
            </p>
          )}
        </Field>

        <Field label="Phone">
          <input style={inputStyle} value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91 00000 00000" />
        </Field>

        <Field label="Status">
          <div style={{ display: 'flex', gap: 10 }}>
            {['true', 'false'].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => set('active', v)}
                style={{
                  padding: '7px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                  cursor: 'pointer', border: '1px solid',
                  background: form.active === v ? (v === 'true' ? C.greenLight : C.redLight) : '#f9fafb',
                  color:      form.active === v ? (v === 'true' ? C.green : C.red)       : C.textGrey,
                  borderColor:form.active === v ? (v === 'true' ? C.greenBorder : C.redBorder) : C.border,
                }}
              >
                {v === 'true' ? 'Active' : 'Inactive'}
              </button>
            ))}
          </div>
        </Field>

        {err && (
          <div style={{ padding: '10px 14px', borderRadius: 8, background: C.redLight, border: `1px solid ${C.redBorder}`, color: C.red, fontSize: 13 }}>
            {err}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 4 }}>
          <button type="button" onClick={onClose} style={{ padding: '9px 20px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#f9fafb', color: C.textDark, fontWeight: 600, cursor: 'pointer', fontSize: 14 }}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            style={{ padding: '9px 22px', borderRadius: 8, border: 'none', background: saving ? '#fca5a5' : C.red, color: '#fff', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontSize: 14 }}
          >
            {saving ? 'Saving…' : 'Save User'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ─── Permission Modal ─────────────────────────────────────────────────────────

function PermissionModal({ open, onClose, user, onSave }) {
  const [perms, setPerms]   = useState({});
  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState('');

  useEffect(() => {
    if (open && user) {
      const defaults = EXTENDED_PERMISSIONS[user.role?.toLowerCase()] || {};
      // Merge user's saved custom permissions if any
      setPerms({ ...defaults, ...(user.permissions || {}) });
      setErr('');
    }
  }, [open, user]);

  function toggle(key) {
    setPerms((p) => ({ ...p, [key]: !p[key] }));
  }

  async function handleSave() {
    setSaving(true);
    setErr('');
    try {
      await onSave(user.email, perms);
      onClose();
    } catch (ex) {
      setErr(ex.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  const defaultPerms = EXTENDED_PERMISSIONS[user.role?.toLowerCase()] || {};

  return (
    <Modal open={open} onClose={onClose} maxWidth={520}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: C.textDark }}>Manage Permissions</h2>
          <p style={{ margin: '3px 0 0', fontSize: 13, color: C.textGrey }}>{user.name || user.email}</p>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: C.textGrey, lineHeight: 1 }}>×</button>
      </div>

      {/* Permission matrix */}
      <div style={{ border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden', marginBottom: 16 }}>
        {/* Header */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 80px 1fr',
          padding: '10px 16px', background: '#f9fafb',
          borderBottom: `1px solid ${C.border}`,
        }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: C.textGrey, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Permission</span>
          <span style={{ fontSize: 11, fontWeight: 700, color: C.textGrey, textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'center' }}>Grant</span>
          <span style={{ fontSize: 11, fontWeight: 700, color: C.textGrey, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Description</span>
        </div>

        {PERM_KEYS.map((key, idx) => {
          const meta    = PERMISSION_LABELS[key];
          const granted = !!perms[key];
          const isDefault = !!defaultPerms[key];
          return (
            <div
              key={key}
              style={{
                display: 'grid', gridTemplateColumns: '1fr 80px 1fr',
                padding: '12px 16px', alignItems: 'center',
                borderBottom: idx < PERM_KEYS.length - 1 ? `1px solid ${C.border}` : 'none',
                background: idx % 2 === 0 ? '#fff' : '#fafafa',
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 600, color: C.textDark }}>{meta.label}</span>

              {/* Toggle switch */}
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={() => toggle(key)}
                  aria-label={`Toggle ${meta.label}`}
                  style={{
                    width: 42, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer',
                    background: granted ? C.red : '#d1d5db',
                    position: 'relative', transition: 'background 0.2s',
                    flexShrink: 0,
                  }}
                >
                  <span style={{
                    position: 'absolute', top: 3,
                    left: granted ? 20 : 3,
                    width: 18, height: 18, borderRadius: '50%',
                    background: '#fff', transition: 'left 0.2s',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                  }} />
                </button>
              </div>

              <span style={{ fontSize: 12, color: C.textGrey }}>{meta.desc}</span>
            </div>
          );
        })}
      </div>

      {/* Role defaults notice */}
      <div style={{
        padding: '10px 14px', borderRadius: 8,
        background: '#f0f9ff', border: '1px solid #bae6fd',
        fontSize: 12, color: '#0369a1', marginBottom: 16,
      }}>
        Default permissions for <strong>{roleLabelFromValue(user.role)}</strong> role. Custom overrides are saved separately.
      </div>

      {err && (
        <div style={{ padding: '10px 14px', borderRadius: 8, background: C.redLight, border: `1px solid ${C.redBorder}`, color: C.red, fontSize: 13, marginBottom: 12 }}>
          {err}
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button type="button" onClick={onClose} style={{ padding: '9px 20px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#f9fafb', color: C.textDark, fontWeight: 600, cursor: 'pointer', fontSize: 14 }}>
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          style={{ padding: '9px 22px', borderRadius: 8, border: 'none', background: saving ? '#fca5a5' : C.red, color: '#fff', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontSize: 14 }}
        >
          {saving ? 'Saving…' : 'Save Permissions'}
        </button>
      </div>
    </Modal>
  );
}

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────

function DeleteModal({ open, onClose, user, onConfirm }) {
  const [deleting, setDeleting] = useState(false);
  const [err, setErr]           = useState('');

  useEffect(() => { if (open) setErr(''); }, [open]);

  async function handleDelete() {
    setDeleting(true);
    setErr('');
    try {
      await onConfirm(user.email);
      onClose();
    } catch (ex) {
      setErr(ex.message || 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  }

  if (!user) return null;

  return (
    <Modal open={open} onClose={onClose} maxWidth={420}>
      <div style={{ textAlign: 'center', padding: '8px 0' }}>
        <div style={{ width: 52, height: 52, borderRadius: '50%', background: C.redLight, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 22 }}>
          🗑️
        </div>
        <h3 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 700, color: C.textDark }}>Delete User</h3>
        <p style={{ margin: '0 0 20px', fontSize: 14, color: C.textGrey }}>
          Are you sure you want to delete <strong style={{ color: C.textDark }}>{user.name || user.email}</strong>?
          This action cannot be undone.
        </p>

        {err && (
          <div style={{ padding: '10px 14px', borderRadius: 8, background: C.redLight, border: `1px solid ${C.redBorder}`, color: C.red, fontSize: 13, marginBottom: 16, textAlign: 'left' }}>
            {err}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button type="button" onClick={onClose} style={{ padding: '9px 24px', borderRadius: 8, border: `1px solid ${C.border}`, background: '#f9fafb', color: C.textDark, fontWeight: 600, cursor: 'pointer', fontSize: 14 }}>
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            style={{ padding: '9px 24px', borderRadius: 8, border: 'none', background: deleting ? '#fca5a5' : C.red, color: '#fff', fontWeight: 700, cursor: deleting ? 'not-allowed' : 'pointer', fontSize: 14 }}
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, accent }) {
  return (
    <div style={{
      background: C.card, border: `1px solid ${C.border}`, borderRadius: 12,
      padding: '16px 20px', flex: 1, minWidth: 120,
    }}>
      <div style={{ fontSize: 24, fontWeight: 800, color: accent || C.textDark }}>{value}</div>
      <div style={{ fontSize: 12, color: C.textGrey, marginTop: 2, fontWeight: 500 }}>{label}</div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function UserManagement() {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');
  const [roleFilter,   setRoleFilter]   = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const roleOptions = useActiveRoles();

  // Modal states
  const [addOpen,  setAddOpen]  = useState(false);
  const [editUser, setEditUser] = useState(null);   // user object to edit
  const [permUser, setPermUser] = useState(null);   // user object for perms
  const [delUser,  setDelUser]  = useState(null);   // user object to delete

  const { toasts, push } = useToast();

  // ── Load ──
  function loadUsers() {
    setLoading(true);
    fetchUsers()
      .then(setUsers)
      .catch(() => push('Failed to load users.', 'error'))
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadUsers(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── Derived stats ──
  const activeCount   = users.filter((u) => u.active !== 'false').length;
  const inactiveCount = users.filter((u) => u.active === 'false').length;
  const rolesCount    = new Set(users.map((u) => u.role?.toLowerCase()).filter(Boolean)).size;

  // ── Filter ──
  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    const matchSearch = !q || u.email?.toLowerCase().includes(q) || u.name?.toLowerCase().includes(q);
    const matchRole   = roleFilter === 'all' || u.role?.toLowerCase() === roleFilter;
    const matchStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active'   && u.active !== 'false') ||
      (statusFilter === 'inactive' && u.active === 'false');
    return matchSearch && matchRole && matchStatus;
  });

  // ── CRUD handlers ──
  async function handleAdd(form) {
    await addUser(form);
    push(`User "${form.name}" added successfully.`);
    loadUsers();
  }

  async function handleEdit(form) {
    await updateUser(form);
    push(`User "${form.name}" updated.`);
    loadUsers();
  }

  async function handleDelete(email) {
    await deleteUser(email);
    push('User deleted successfully.');
    loadUsers();
  }

  async function handlePermSave(email, permissions) {
    await updateUserPermissions(email, permissions);
    push('Permissions saved.');
    loadUsers();
  }

  // ── Render ──
  return (
    <div style={{ background: C.bg, minHeight: '100%', padding: '24px 24px 40px' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: C.textDark }}>User Management</h1>
          <p style={{ margin: '4px 0 0', fontSize: 14, color: C.textGrey }}>Manage users, roles and permissions</p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '10px 20px', borderRadius: 10, border: 'none',
            background: C.red, color: '#fff', fontWeight: 700, fontSize: 14,
            cursor: 'pointer', boxShadow: '0 2px 8px rgba(208,17,43,0.25)',
          }}
        >
          <span style={{ fontSize: 18, lineHeight: 1 }}>+</span> Add User
        </button>
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 22, flexWrap: 'wrap' }}>
        <StatCard label="Total Users"    value={users.length}  accent={C.textDark} />
        <StatCard label="Active Users"   value={activeCount}   accent={C.green} />
        <StatCard label="Inactive Users" value={inactiveCount} accent={C.textGrey} />
        <StatCard label="Roles"          value={rolesCount}    accent={C.purple} />
      </div>

      {/* Filter bar */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 18, flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 300 }}>
          <span style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: C.textGrey, fontSize: 15, pointerEvents: 'none' }}>🔍</span>
          <input
            type="search"
            placeholder="Search name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ ...inputStyle, paddingLeft: 34 }}
          />
        </div>

        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
          style={{ ...inputStyle, width:'auto', flex:'0 0 auto' }}>
          <option value="all">All Roles</option>
          {roleOptions.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>

        {/* Status filter */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ ...inputStyle, width: 'auto', flex: '0 0 auto' }}
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

        {/* Refresh */}
        <button
          onClick={loadUsers}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '9px 16px', borderRadius: 8, border: `1px solid ${C.border}`,
            background: C.card, color: C.textDark, fontWeight: 600, fontSize: 13,
            cursor: 'pointer',
          }}
        >
          ↻ Refresh
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '64px 0' }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            border: `4px solid ${C.border}`, borderTopColor: C.red,
            animation: 'spin 0.7s linear infinite',
          }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      )}

      {/* Table */}
      {!loading && (
        <div style={{ background: C.card, borderRadius: 14, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: '0 1px 6px rgba(0,0,0,0.05)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: `1px solid ${C.border}` }}>
                  {['#', 'Name', 'Email', 'Phone', 'Role', 'Status', 'Actions'].map((h) => (
                    <th key={h} style={{
                      padding: '12px 16px', textAlign: 'left',
                      fontSize: 11, fontWeight: 700, color: C.textGrey,
                      textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap',
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '48px 16px', textAlign: 'center', color: C.textGrey, fontSize: 14 }}>
                      {users.length === 0
                        ? 'No users found. Add your first user using the button above.'
                        : 'No users match your current filters.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((u, i) => {
                    const isAdmin    = u.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
                    const isActive   = u.active !== 'false';

                    return (
                      <tr
                        key={u.email + i}
                        style={{ borderBottom: `1px solid #f3f4f6`, transition: 'background 0.1s' }}
                        onMouseEnter={(e) => e.currentTarget.style.background = '#fafafa'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        {/* # */}
                        <td style={{ padding: '12px 16px', color: C.textGrey, fontFamily: 'monospace', fontSize: 12 }}>
                          {String(i + 1).padStart(2, '0')}
                        </td>

                        {/* Name + Avatar */}
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={avatarStyle(u.role)}>
                              {(u.name || u.email || '?').charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontWeight: 600, color: C.textDark }}>{u.name || '—'}</div>
                              {isAdmin && (
                                <div style={{ fontSize: 10, color: C.red, fontWeight: 600, marginTop: 1 }}>System Admin</div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Email */}
                        <td style={{ padding: '12px 16px', color: C.textGrey }}>{u.email}</td>

                        {/* Phone */}
                        <td style={{ padding: '12px 16px', color: C.textGrey }}>{u.phone || '—'}</td>

                        {/* Role */}
                        <td style={{ padding: '12px 16px' }}>
                          <span style={rolePillStyle(u.role)}>
                            {roleLabelFromValue(u.role?.toLowerCase()) || u.role || '—'}
                          </span>
                        </td>

                        {/* Status */}
                        <td style={{ padding: '12px 16px' }}>
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                            background: isActive ? C.greenLight : '#f3f4f6',
                            color:      isActive ? C.green      : C.textGrey,
                            border:     `1px solid ${isActive ? C.greenBorder : C.border}`,
                          }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: isActive ? C.green : '#9ca3af' }} />
                            {isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            {/* Edit */}
                            <button
                              onClick={() => setEditUser(u)}
                              style={{
                                padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                                border: `1px solid ${C.blueBorder}`, background: C.blueLight, color: C.blue,
                                cursor: 'pointer',
                              }}
                            >
                              Edit
                            </button>

                            {/* Permissions */}
                            <button
                              onClick={() => setPermUser(u)}
                              style={{
                                padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                                border: `1px solid ${C.purpleBorder}`, background: C.purpleLight, color: C.purple,
                                cursor: 'pointer',
                              }}
                            >
                              Permissions
                            </button>

                            {/* Delete */}
                            {isAdmin ? (
                              <span
                                title="Cannot delete admin"
                                style={{
                                  padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                                  border: `1px solid ${C.border}`, background: '#f3f4f6', color: '#d1d5db',
                                  cursor: 'not-allowed', userSelect: 'none',
                                }}
                              >
                                Delete
                              </span>
                            ) : (
                              <button
                                onClick={() => setDelUser(u)}
                                style={{
                                  padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                                  border: `1px solid ${C.redBorder}`, background: C.redLight, color: C.red,
                                  cursor: 'pointer',
                                }}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div style={{ padding: '10px 16px', borderTop: `1px solid ${C.border}`, background: '#f9fafb', fontSize: 12, color: C.textGrey }}>
            Showing <strong>{filtered.length}</strong> of <strong>{users.length}</strong> users
          </div>
        </div>
      )}

      {/* ── Modals ── */}
      <UserFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        initial={null}
        onSave={handleAdd}
        title="Add New User"
        roleOptions={roleOptions}
      />

      <UserFormModal
        open={!!editUser}
        onClose={() => setEditUser(null)}
        initial={editUser}
        onSave={handleEdit}
        title="Edit User"
        roleOptions={roleOptions}
      />

      <PermissionModal
        open={!!permUser}
        onClose={() => setPermUser(null)}
        user={permUser}
        onSave={handlePermSave}
      />

      <DeleteModal
        open={!!delUser}
        onClose={() => setDelUser(null)}
        user={delUser}
        onConfirm={handleDelete}
      />

      {/* ── Toasts ── */}
      <Toast toasts={toasts} />
    </div>
  );
}
