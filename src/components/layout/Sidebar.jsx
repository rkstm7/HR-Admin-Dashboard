import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { NAV_ITEMS } from '../../config/navigation';
const delhiveryLogo = '/delhivery-logo.jpg';

const SIDEBAR_FULL      = 256;
const SIDEBAR_COLLAPSED = 68;

function NavIcon({ d }) {
  const paths = d.split(/(?= M)/).filter(Boolean);
  return (
    <svg style={{ width: 19, height: 19, flexShrink: 0 }} fill="none"
      viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      {paths.map((p, i) => (
        <path key={i} strokeLinecap="round" strokeLinejoin="round" d={p.trim()} />
      ))}
    </svg>
  );
}

function ChevronIcon({ direction = 'left' }) {
  return (
    <svg style={{ width: 14, height: 14 }} fill="none"
      viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round"
        d={direction === 'left'  ? 'M15 19l-7-7 7-7'
          : direction === 'right' ? 'M9 5l7 7-7 7'
          : direction === 'down'  ? 'M19 9l-7 7-7-7'
          :                         'M5 15l7-7 7 7'} />
    </svg>
  );
}

export default function Sidebar({ mobileOpen, onMobileClose, collapsed, onToggleCollapse }) {
  const { user, hasRole } = useAuth();
  const location          = useLocation();

  // Track which parent items are expanded (by their `to` path)
  const [expanded, setExpanded] = useState(() => {
    // Auto-expand if current path matches a child
    const init = {};
    NAV_ITEMS.forEach(g => g.items.forEach(item => {
      if (item.children?.some(c => location.pathname.startsWith(c.to))) {
        init[item.to] = true;
      }
    }));
    return init;
  });

  function toggleExpand(to) {
    setExpanded(prev => ({ ...prev, [to]: !prev[to] }));
  }

  const visibleGroups = NAV_ITEMS.map(group => ({
    ...group,
    items: group.items
      .filter(item => hasRole(...item.roles))
      .map(item => ({
        ...item,
        children: item.children
          ? item.children.filter(c => hasRole(...c.roles))
          : undefined,
      })),
  })).filter(g => g.items.length > 0);

  const initials = (user?.name || user?.email || 'U')
    .split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  const w = collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_FULL;

  // Is a nav item "active" (exact or child match)
  function isItemActive(item) {
    if (item.children?.length) {
      return item.children.some(c => location.pathname === c.to || location.pathname.startsWith(c.to + '/'));
    }
    return location.pathname === item.to;
  }

  return (
    <>
      {mobileOpen && (
        <div onClick={onMobileClose} className="dlv-mob-overlay"
          style={{ position:'fixed', inset:0, zIndex:20, background:'rgba(0,0,0,0.45)' }} />
      )}

      <style>{`
        @media (min-width: 1024px) { .dlv-mob-overlay { display:none; } }
        .dlv-sidebar { transition: width 0.25s ease, transform 0.25s ease; }
        @media (max-width: 1023px) {
          .dlv-sidebar {
            width: ${SIDEBAR_FULL}px !important;
            transform: ${mobileOpen ? 'translateX(0)' : 'translateX(-100%)'} !important;
          }
        }
        /* Sidebar itself is scrollable on short screens */
        .dlv-sidebar { overflow-y: auto; overflow-x: hidden; }
        .dlv-nav-item { position: relative; }
        .dlv-tooltip {
          display: none; position: absolute;
          left: calc(100% + 8px); top: 50%; transform: translateY(-50%);
          background: #111827; color: #fff; font-size: 12px; font-weight: 500;
          padding: 4px 10px; border-radius: 6px; white-space: nowrap;
          z-index: 100; pointer-events: none;
        }
        .dlv-tooltip::before {
          content: ''; position: absolute; right: 100%; top: 50%;
          transform: translateY(-50%); border: 5px solid transparent;
          border-right-color: #111827;
        }
        .dlv-nav-item:hover .dlv-tooltip { display: block; }
        .dlv-sub-list {
          overflow: hidden;
          transition: max-height 0.22s ease, opacity 0.22s ease;
        }
        @keyframes dlv-spin { to { transform: rotate(360deg); } }
        /* Bigger touch targets on mobile */
        @media (max-width: 1023px) {
          .dlv-nav-item a,
          .dlv-nav-item button {
            min-height: 44px;
          }
        }
      `}</style>

      <aside className="dlv-sidebar" style={{
        width: w, background: '#ffffff', borderRight: '1px solid #e5e7eb',
        display: 'flex', flexDirection: 'column',
        height: '100vh', position: 'fixed', top: 0, left: 0,
        zIndex: 30, overflowX: 'hidden', overflowY: 'auto',
      }}>

        {/* ── Logo + collapse toggle ── */}
        <div style={{
          padding: collapsed ? '18px 0' : '18px 16px 14px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex', alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          gap: 8, minHeight: 72,
        }}>
          {!collapsed && (
            <div>
              <img src={delhiveryLogo} alt="Delhivery"
                style={{
                  height: 28,
                  width: 'auto',
                  objectFit: 'contain',
                  display: 'block',
                  borderRadius: 4,
                }} />
              <p style={{ margin:'5px 0 0', fontSize:11, color:'#6b7280', fontWeight:500, letterSpacing:'0.02em' }}>
                HR &amp; Operations
              </p>
            </div>
          )}
          <button onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="dlv-sidebar-collapse-btn"
            style={{
              display:'flex', alignItems:'center', justifyContent:'center',
              width:26, height:26, borderRadius:6, border:'1px solid #e5e7eb',
              background:'#f9fafb', cursor:'pointer', color:'#6b7280', flexShrink:0,
              transition:'background 0.15s, color 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background='#fff0f1'; e.currentTarget.style.color='#d0112b'; }}
            onMouseLeave={e => { e.currentTarget.style.background='#f9fafb'; e.currentTarget.style.color='#6b7280'; }}
          >
            <ChevronIcon direction={collapsed ? 'right' : 'left'} />
          </button>
        </div>

        {/* ── Navigation ── */}
        <nav style={{ flex:1, padding:'10px 0', overflowY:'auto', overflowX:'hidden' }}>
          {visibleGroups.map(group => (
            <div key={group.group} style={{ marginBottom:2 }}>

              {!collapsed && (
                <p style={{ padding:'8px 20px 3px', fontSize:11, fontWeight:700,
                  textTransform:'uppercase', letterSpacing:'0.09em', color:'#9ca3af', margin:0 }}>
                  {group.group}
                </p>
              )}
              {collapsed && <div style={{ height:8 }} />}

              <ul style={{ listStyle:'none', margin:0, padding:0 }}>
                {group.items.map(item => {
                  const hasChildren  = item.children && item.children.length > 0;
                  const active       = isItemActive(item);
                  const childActive  = hasChildren && item.children.some(c => location.pathname === c.to);
                  const isOpen       = expanded[item.to];

                  return (
                    <li key={item.to} className="dlv-nav-item">

                      {/* ── Parent item ── */}
                      {hasChildren ? (
                        /* Has children → clicking toggles submenu (don't navigate) */
                        <button
                          onClick={() => !collapsed && toggleExpand(item.to)}
                          title={collapsed ? item.label : ''}
                          style={{
                            width: '100%', display:'flex', alignItems:'center',
                            justifyContent: collapsed ? 'center' : 'space-between',
                            gap: collapsed ? 0 : 10,
                            padding: collapsed ? '10px 0' : '9px 16px',
                            margin: '1px 8px', width: `calc(100% - 16px)`,
                            borderRadius:6, textDecoration:'none', border:'none',
                            background: 'transparent', cursor:'pointer',
                            fontSize:14,
                            fontWeight: active ? 700 : 600,
                            color: active ? '#d0112b' : '#374151',
                            borderLeft: active ? '3px solid #d0112b' : '3px solid transparent',
                            transition:'background 0.15s, color 0.15s',
                            overflow:'hidden', whiteSpace:'nowrap',
                            fontFamily:'inherit',
                          }}
                          onMouseEnter={e => {
                            if (!active) { e.currentTarget.style.background='#f9fafb'; e.currentTarget.style.color='#111827'; }
                          }}
                          onMouseLeave={e => {
                            if (!active) { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#374151'; }
                          }}
                        >
                          <div style={{ display:'flex', alignItems:'center', gap:10, minWidth:0 }}>
                            <span style={{ color: active ? '#d0112b' : '#6b7280', flexShrink:0 }}>
                              <NavIcon d={item.icon} />
                            </span>
                            {!collapsed && (
                              <span style={{ overflow:'hidden', textOverflow:'ellipsis' }}>
                                {item.label}
                              </span>
                            )}
                          </div>
                          {/* Chevron */}
                          {!collapsed && (
                            <span style={{ color:'#9ca3af', flexShrink:0, transition:'transform 0.2s', transform: isOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }}>
                              <ChevronIcon direction="down" />
                            </span>
                          )}
                        </button>
                      ) : (
                        /* No children → normal NavLink */
                        <NavLink
                          to={item.to}
                          onClick={onMobileClose}
                          title={collapsed ? item.label : ''}
                          style={{
                            display:'flex', alignItems:'center',
                            justifyContent: collapsed ? 'center' : 'flex-start',
                            gap: collapsed ? 0 : 10,
                            padding: collapsed ? '10px 0' : '9px 16px',
                            margin:'1px 8px', borderRadius:6, textDecoration:'none',
                            fontSize:14, fontWeight: active ? 700 : 600,
                            color: active ? '#d0112b' : '#374151',
                            background: active ? '#fff0f1' : 'transparent',
                            borderLeft: active ? '3px solid #d0112b' : '3px solid transparent',
                            transition:'background 0.15s, color 0.15s',
                            overflow:'hidden', whiteSpace:'nowrap',
                          }}
                          onMouseEnter={e => { if (!active) { e.currentTarget.style.background='#f9fafb'; e.currentTarget.style.color='#111827'; } }}
                          onMouseLeave={e => { if (!active) { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#374151'; } }}
                        >
                          <span style={{ color: active ? '#d0112b' : '#6b7280', flexShrink:0 }}>
                            <NavIcon d={item.icon} />
                          </span>
                          {!collapsed && (
                            <span style={{ overflow:'hidden', textOverflow:'ellipsis' }}>{item.label}</span>
                          )}
                        </NavLink>
                      )}

                      {/* ── Children submenu ── */}
                      {hasChildren && !collapsed && (
                        <ul className="dlv-sub-list" style={{
                          listStyle:'none', margin:'0', padding:'0',
                          maxHeight: isOpen ? `${item.children.length * 44}px` : '0',
                          opacity: isOpen ? 1 : 0,
                        }}>
                          {item.children.map(child => {
                            const childIsActive = location.pathname === child.to;
                            return (
                              <li key={child.to}>
                                <NavLink
                                  to={child.to}
                                  onClick={onMobileClose}
                                  style={{
                                    display:'flex', alignItems:'center', gap:8,
                                    padding:'8px 16px 8px 36px',
                                    margin:'1px 8px', borderRadius:6, textDecoration:'none',
                                    fontSize:13.5, fontWeight: childIsActive ? 700 : 500,
                                    color: childIsActive ? '#d0112b' : '#6b7280',
                                    background: childIsActive ? '#fff0f1' : 'transparent',
                                    borderLeft: childIsActive ? '3px solid #d0112b' : '3px solid transparent',
                                    transition:'background 0.15s, color 0.15s',
                                    whiteSpace:'nowrap', overflow:'hidden',
                                  }}
                                  onMouseEnter={e => { if (!childIsActive) { e.currentTarget.style.background='#f9fafb'; e.currentTarget.style.color='#374151'; } }}
                                  onMouseLeave={e => { if (!childIsActive) { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='#6b7280'; } }}
                                >
                                  {/* Dot indicator */}
                                  <span style={{
                                    width:6, height:6, borderRadius:'50%', flexShrink:0,
                                    background: childIsActive ? '#d0112b' : '#d1d5db',
                                  }} />
                                  <span style={{ overflow:'hidden', textOverflow:'ellipsis' }}>
                                    {child.label}
                                  </span>
                                </NavLink>
                              </li>
                            );
                          })}
                        </ul>
                      )}

                      {/* Tooltip (collapsed mode only) */}
                      {collapsed && <span className="dlv-tooltip">{item.label}</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* ── User strip ── */}
        <div style={{
          borderTop:'1px solid #e5e7eb',
          padding: collapsed ? '12px 0' : '12px 16px',
          display:'flex', alignItems:'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          gap: collapsed ? 0 : 10, overflow:'hidden',
        }}>
          <div style={{
            width:34, height:34, borderRadius:'50%', background:'#d0112b', color:'#fff',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:13, fontWeight:800, flexShrink:0,
          }}>
            {initials}
          </div>
          {!collapsed && (
            <div style={{ minWidth:0, flex:1 }}>
              <p style={{ fontSize:14, fontWeight:700, color:'#111827',
                overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', margin:0 }}>
                {user?.name || 'User'}
              </p>
              <p style={{ fontSize:12, color:'#6b7280',
                overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', margin:0 }}>
                {user?.role || ''}
              </p>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
