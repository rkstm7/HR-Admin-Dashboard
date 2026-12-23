import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';

/* ─── Breadcrumb map ─────────────────────────────────────────────────────── */
const BREADCRUMB_MAP = {
  '/dashboard':                  ['Operations', 'Dashboard'],
  '/attendance/fe':              ['Attendance',  'FE Attendance'],
  '/attendance/jl':              ['Attendance',  'JL Attendance'],
  '/operations':                 ['Operations',  'Task Tracker'],
  '/center-management/centers':  ['Center Mgmt', 'Centers'],
  '/center-management/shifts':   ['Center Mgmt', 'Shift Time'],
  '/center-management/contacts': ['Center Mgmt', 'Contacts'],
  '/billing/vendor-bill':        ['Billing',     'Vendor Bill'],
  '/billing/other-expense':      ['Billing',     'Other Expense'],
  '/support/all-requests':       ['Support',     'All Requests'],
  '/support/fe-support':         ['Support',     'FE Support'],
  '/support/jl-support':         ['Support',     'JL Support'],
  '/support/resolved':           ['Support',     'Resolved'],
  '/support/public-links':       ['Support',     'Public Links'],
  '/field-reports':              ['Operations',  'Field Reports'],
  '/inventory':                  ['Operations',  'Inventory'],
  '/reports':                    ['Analytics',   'Reports'],
  '/users':                      ['System',      'User Management'],
  '/roles':                      ['System',      'Roles & Permissions'],
  '/settings':                   ['Settings',    'Settings'],
  '/profile':                    ['Settings',    'Admin Profile'],
};

/* ─── Relative time helper ───────────────────────────────────────────────── */
function relTime(date) {
  const diff = Math.floor((Date.now() - new Date(date)) / 1000);
  if (diff < 60)   return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

/* ─── SVG icon helper ────────────────────────────────────────────────────── */
function Ico({ d, size = 18, sw = 1.8, color = 'currentColor', fill = 'none' }) {
  const paths = Array.isArray(d) ? d : [d];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24"
      fill={fill} stroke={color} strokeWidth={sw}>
      {paths.map((p, i) => (
        <path key={i} strokeLinecap="round" strokeLinejoin="round" d={p} />
      ))}
    </svg>
  );
}

const IC = {
  bell:     ['M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9'],
  settings: ['M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z', 'M15 12a3 3 0 11-6 0 3 3 0 016 0z'],
  user:     ['M16 7a4 4 0 11-8 0 4 4 0 018 0z', 'M12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z'],
  edit:     'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  logout:   'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
  chevron:  'M19 9l-7 7-7-7',
  menu:     ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  check:    'M5 13l4 4L19 7',
  trash:    'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
  close:    'M6 18L18 6M6 6l12 12',
  inbox:    'M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4',
};

/* ─── Notification panel ─────────────────────────────────────────────────── */
function NotificationPanel({ onClose }) {
  const { notifications, unreadCount, markRead, markAllRead, dismiss, clearAll, SOURCE_META } = useNotifications();
  const navigate = useNavigate();
  const ref = useRef(null);

  useEffect(() => {
    function handler(e) { if (ref.current && !ref.current.contains(e.target)) onClose(); }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  function handleClick(n) {
    markRead(n.id);
    if (n.link) { navigate(n.link); onClose(); }
  }

  return (
    <div ref={ref} className="dlv-notif-panel" style={{
      position: 'absolute', right: 0, top: 'calc(100% + 10px)',
      width: 360, background: '#fff',
      border: '1px solid #e5e7eb', borderRadius: 14,
      boxShadow: '0 12px 40px rgba(0,0,0,0.13)',
      zIndex: 50, overflow: 'hidden',
      animation: 'topDrop 0.18s ease',
    }}>
      <style>{`
        @keyframes topDrop {
          from { opacity:0; transform:translateY(-8px) scale(.98); }
          to   { opacity:1; transform:none; }
        }
      `}</style>

      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '14px 16px 12px', borderBottom: '1px solid #f3f4f6',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Notifications</span>
          {unreadCount > 0 && (
            <span style={{
              background: '#d0112b', color: '#fff',
              borderRadius: 20, padding: '1px 7px',
              fontSize: 11, fontWeight: 700,
            }}>{unreadCount}</span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {unreadCount > 0 && (
            <button onClick={markAllRead} style={{
              fontSize: 11.5, fontWeight: 600, color: '#2563eb',
              background: 'none', border: 'none', cursor: 'pointer', padding: '3px 6px',
              borderRadius: 5,
            }}
              onMouseEnter={e => e.currentTarget.style.background = '#eff6ff'}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}
            >Mark all read</button>
          )}
          {notifications.length > 0 && (
            <button onClick={clearAll} style={{
              fontSize: 11.5, fontWeight: 600, color: '#9ca3af',
              background: 'none', border: 'none', cursor: 'pointer', padding: '3px 6px',
              borderRadius: 5,
            }}
              onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}
            >Clear all</button>
          )}
        </div>
      </div>

      {/* List */}
      <div style={{ maxHeight: 380, overflowY: 'auto' }}>
        {notifications.length === 0 ? (
          <div style={{ padding: '36px 16px', textAlign: 'center' }}>
            <div style={{
              width: 48, height: 48, borderRadius: '50%', background: '#f3f4f6',
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px',
              color: '#d1d5db',
            }}>
              <Ico d={IC.inbox} size={22} sw={1.6} color="#d1d5db" />
            </div>
            <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: '#374151' }}>All caught up!</p>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#9ca3af' }}>No new notifications right now.</p>
          </div>
        ) : (
          notifications.map(n => {
            const meta = SOURCE_META[n.source] || SOURCE_META.system;
            return (
              <div key={n.id}
                onClick={() => handleClick(n)}
                style={{
                  display: 'flex', gap: 12, padding: '12px 16px',
                  borderBottom: '1px solid #f9fafb',
                  background: n.read ? '#fff' : '#fffbf5',
                  cursor: n.link ? 'pointer' : 'default',
                  transition: 'background 0.12s',
                  position: 'relative',
                }}
                onMouseEnter={e => e.currentTarget.style.background = n.read ? '#f9fafb' : '#fff7ed'}
                onMouseLeave={e => e.currentTarget.style.background = n.read ? '#fff' : '#fffbf5'}
              >
                {/* Source icon */}
                <div style={{
                  width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                  background: meta.bg, border: `1px solid ${meta.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 16,
                }}>
                  {meta.emoji}
                </div>

                {/* Text */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    margin: 0, fontSize: 13, fontWeight: n.read ? 500 : 700,
                    color: '#111827', lineHeight: 1.4,
                  }}>{n.title}</p>
                  <p style={{
                    margin: '2px 0 0', fontSize: 12, color: '#6b7280',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>{n.body}</p>
                  <p style={{ margin: '4px 0 0', fontSize: 11, color: '#9ca3af' }}>
                    {relTime(n.time)}
                  </p>
                </div>

                {/* Unread dot */}
                {!n.read && (
                  <span style={{
                    position: 'absolute', top: 14, right: 36,
                    width: 7, height: 7, borderRadius: '50%', background: '#d0112b',
                  }} />
                )}

                {/* Dismiss */}
                <button
                  onClick={e => { e.stopPropagation(); dismiss(n.id); }}
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: '#d1d5db', padding: 2, flexShrink: 0, alignSelf: 'flex-start',
                    marginTop: 2,
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = '#9ca3af'}
                  onMouseLeave={e => e.currentTarget.style.color = '#d1d5db'}
                >
                  <Ico d={IC.close} size={12} sw={2.5} color="currentColor" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div style={{
          padding: '10px 16px', borderTop: '1px solid #f3f4f6',
          textAlign: 'center',
        }}>
          <span style={{ fontSize: 12, color: '#9ca3af' }}>
            Notifications come from Attendance, Tasks, Billing &amp; Support events.
          </span>
        </div>
      )}
    </div>
  );
}

/* ─── User dropdown ──────────────────────────────────────────────────────── */
function UserDropdown({ user, initials, onClose, onLogout }) {
  const ref = useRef(null);

  useEffect(() => {
    function handler(e) { if (ref.current && !ref.current.contains(e.target)) onClose(); }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  const roleLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1).replace('_', ' ')
    : 'HR Admin';

  const menuItem = (label, icon, onClick, red = false) => (
    <button onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: 9,
      width: '100%', padding: '8px 12px',
      background: 'none', border: 'none', borderRadius: 7,
      fontSize: 13.5, fontWeight: 600,
      color: red ? '#dc2626' : '#374151',
      cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
      transition: 'background 0.12s',
    }}
      onMouseEnter={e => e.currentTarget.style.background = red ? '#fef2f2' : '#f9fafb'}
      onMouseLeave={e => e.currentTarget.style.background = 'none'}
    >
      <Ico d={icon} size={15} sw={2} color={red ? '#dc2626' : '#6b7280'} />
      {label}
    </button>
  );

  return (
    <div ref={ref} style={{
      position: 'absolute', right: 0, top: 'calc(100% + 10px)',
      width: 230, background: '#fff',
      border: '1px solid #e5e7eb', borderRadius: 14,
      boxShadow: '0 12px 40px rgba(0,0,0,0.13)',
      zIndex: 50, overflow: 'hidden',
      animation: 'topDrop 0.18s ease',
    }}>
      {/* User info */}
      <div style={{ padding: '14px 16px 12px', borderBottom: '1px solid #f3f4f6' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
            background: 'linear-gradient(135deg,#d0112b,#ff4d6d)',
            color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, fontWeight: 800,
          }}>{initials}</div>
          <div style={{ minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.name || '—'}
            </p>
            <p style={{ margin: '1px 0 0', fontSize: 12, color: '#6b7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.email || '—'}
            </p>
          </div>
        </div>
        <span style={{
          display: 'inline-block', marginTop: 8,
          padding: '2px 10px', borderRadius: 20,
          background: '#fff0f1', color: '#d0112b',
          border: '1px solid #fecdd3',
          fontSize: 11, fontWeight: 600,
        }}>{roleLabel}</span>
      </div>

      {/* Links */}
      <div style={{ padding: '6px 8px' }}>
        <Link to="/profile" onClick={onClose} style={{ textDecoration: 'none' }}>
          {menuItem('Edit Profile', IC.edit, onClose)}
        </Link>
        <Link to="/settings" onClick={onClose} style={{ textDecoration: 'none' }}>
          {menuItem('Settings', IC.settings, onClose)}
        </Link>
      </div>

      <div style={{ height: 1, background: '#f3f4f6', margin: '0 8px' }} />

      <div style={{ padding: '6px 8px 8px' }}>
        {menuItem('Sign Out', IC.logout, onLogout, true)}
      </div>
    </div>
  );
}

/* ─── Main Topbar ────────────────────────────────────────────────────────── */
export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const { unreadCount }  = useNotifications();
  const navigate         = useNavigate();
  const location         = useLocation();

  const [showNotif, setShowNotif] = useState(false);
  const [showUser,  setShowUser]  = useState(false);

  const notifRef = useRef(null);
  const userRef  = useRef(null);

  const [breadParent, breadPage] = BREADCRUMB_MAP[location.pathname] || ['Operations', 'Dashboard'];

  const initials = (user?.name || user?.email || 'U')
    .split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  const roleLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1).replace('_', ' ')
    : 'HR Admin';

  function handleLogout() { logout(); navigate('/login'); }

  /* ── Render ─────────────────────────────────────────────────────────── */
  return (
    <header style={{
      height: 60, background: '#ffffff',
      borderBottom: '1px solid #e5e7eb',
      display: 'flex', alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      position: 'sticky', top: 0, zIndex: 20, flexShrink: 0,
    }}>

      {/* ── Left: hamburger + breadcrumb ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
        {/* Hamburger — only on mobile, hidden on lg+ via CSS */}
        <button onClick={onMenuClick}
          className="dlv-hamburger"
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#6b7280', flexShrink: 0 }}
          aria-label="Open sidebar">
          <Ico d={IC.menu} size={20} sw={2} />
        </button>

        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
          <span className="dlv-breadcrumb-parent" style={{ fontSize: 14, color: '#9ca3af', fontWeight: 500, whiteSpace: 'nowrap' }}>{breadParent}</span>
          <span className="dlv-breadcrumb-sep" style={{ color: '#e5e7eb', fontSize: 14, flexShrink: 0 }}>/</span>
          <span style={{ fontSize: 14, color: '#111827', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{breadPage}</span>
        </div>
      </div>

      {/* ── Right: active pulse + notif bell + user ── */}
      <div className="dlv-topbar-right" style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>

        {/* ── Active pulse indicator — hidden on xs via CSS ── */}
        <div className="dlv-active-pill" style={{
          display: 'flex', alignItems: 'center', gap: 7,
          padding: '5px 12px', borderRadius: 20,
          background: '#f0fdf4', border: '1px solid #bbf7d0',
          marginRight: 4,
        }}>
          <span style={{ position: 'relative', display: 'inline-flex', width: 8, height: 8 }}>
            <span style={{
              position: 'absolute', inset: 0,
              borderRadius: '50%', background: '#16a34a',
              opacity: 0.5,
              animation: 'activePulse 2s ease-in-out infinite',
            }} />
            <span style={{
              width: 8, height: 8, borderRadius: '50%',
              background: '#16a34a', display: 'inline-block', flexShrink: 0,
            }} />
          </span>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#16a34a', whiteSpace: 'nowrap' }}>
            Active
          </span>
          <style>{`
            @keyframes activePulse {
              0%, 100% { transform: scale(1);   opacity: 0.5; }
              50%       { transform: scale(2.2); opacity: 0;   }
            }
          `}</style>
        </div>

        {/* ── Settings icon link — hidden on xs via CSS ── */}
        <Link to="/settings" title="Settings"
          className="dlv-topbar-settings-link"
          style={{
            width: 36, height: 36, borderRadius: 9,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: location.pathname === '/settings' ? '#d0112b' : '#6b7280',
            background: location.pathname === '/settings' ? '#fff0f1' : 'transparent',
            textDecoration: 'none', transition: 'all 0.15s',
            border: location.pathname === '/settings' ? '1px solid #fecdd3' : '1px solid transparent',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#f9fafb'; e.currentTarget.style.color = '#374151'; }}
          onMouseLeave={e => {
            e.currentTarget.style.background = location.pathname === '/settings' ? '#fff0f1' : 'transparent';
            e.currentTarget.style.color = location.pathname === '/settings' ? '#d0112b' : '#6b7280';
          }}
        >
          <Ico d={IC.settings} size={17} sw={1.8} color="currentColor" />
        </Link>

        {/* ── Profile icon link — hidden on xs via CSS ── */}
        <Link to="/profile" title="Admin Profile"
          className="dlv-topbar-profile-link"
          style={{
            width: 36, height: 36, borderRadius: 9,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: location.pathname === '/profile' ? '#d0112b' : '#6b7280',
            background: location.pathname === '/profile' ? '#fff0f1' : 'transparent',
            textDecoration: 'none', transition: 'all 0.15s',
            border: location.pathname === '/profile' ? '1px solid #fecdd3' : '1px solid transparent',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#f9fafb'; e.currentTarget.style.color = '#374151'; }}
          onMouseLeave={e => {
            e.currentTarget.style.background = location.pathname === '/profile' ? '#fff0f1' : 'transparent';
            e.currentTarget.style.color = location.pathname === '/profile' ? '#d0112b' : '#6b7280';
          }}
        >
          <Ico d={IC.user} size={17} sw={1.8} color="currentColor" />
        </Link>

        {/* ── Notification bell ── */}
        <div ref={notifRef} style={{ position: 'relative' }}>
          <button
            onClick={() => { setShowNotif(v => !v); setShowUser(false); }}
            title="Notifications"
            style={{
              width: 36, height: 36, borderRadius: 9,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: showNotif ? '#fff0f1' : 'transparent',
              border: showNotif ? '1px solid #fecdd3' : '1px solid transparent',
              color: showNotif ? '#d0112b' : '#6b7280',
              cursor: 'pointer', position: 'relative',
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { if (!showNotif) { e.currentTarget.style.background = '#f9fafb'; e.currentTarget.style.color = '#374151'; } }}
            onMouseLeave={e => { if (!showNotif) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6b7280'; } }}
          >
            <Ico d={IC.bell} size={18} sw={1.8} color="currentColor" />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: 4, right: 4,
                minWidth: 16, height: 16, borderRadius: 10,
                background: '#d0112b', color: '#fff',
                fontSize: 9.5, fontWeight: 800,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '2px solid #fff', lineHeight: 1,
                padding: '0 3px',
              }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotif && (
            <NotificationPanel onClose={() => setShowNotif(false)} />
          )}
        </div>

        {/* ── Divider ── */}
        <div style={{ width: 1, height: 24, background: '#e5e7eb', margin: '0 2px', flexShrink: 0 }} />

        {/* ── User button ── */}
        <div ref={userRef} style={{ position: 'relative' }}>
          <button
            onClick={() => { setShowUser(v => !v); setShowNotif(false); }}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'none', border: 'none', cursor: 'pointer',
              padding: '4px 6px', borderRadius: 9,
              transition: 'background 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
            onMouseLeave={e => e.currentTarget.style.background = 'none'}
          >
            {/* Avatar */}
            <div style={{
              width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
              background: 'linear-gradient(135deg,#d0112b,#ff4d6d)',
              color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12.5, fontWeight: 800,
            }}>{initials}</div>

            {/* Name + role — hidden on small screens via CSS class */}
            <div className="dlv-topbar-username" style={{ textAlign: 'left', lineHeight: 1.3 }}>
              <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: '#111827', whiteSpace: 'nowrap' }}>
                {user?.name || 'User'}
              </p>
              <p style={{ margin: 0, fontSize: 12, color: '#9ca3af', whiteSpace: 'nowrap', fontWeight: 500 }}>
                {roleLabel}
              </p>
            </div>

            <Ico d={IC.chevron} size={13} sw={2.5} color="#9ca3af" />
          </button>

          {showUser && (
            <UserDropdown
              user={user}
              initials={initials}
              onClose={() => setShowUser(false)}
              onLogout={handleLogout}
            />
          )}
        </div>
      </div>
    </header>
  );
}
