import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import Footer from './Footer';

const SIDEBAR_FULL      = 256;
const SIDEBAR_COLLAPSED = 68;

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed,  setCollapsed]  = useState(false);
  const location = useLocation();

  const desktopWidth = collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_FULL;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f3f4f8' }}>

      <Sidebar
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(v => !v)}
      />

      {/* Main column */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          minWidth: 0,
          transition: 'margin-left 0.25s ease',
          marginLeft: desktopWidth,
        }}
        className="dlv-main-col"
      >
        <style>{`
          @media (max-width: 1023px) {
            .dlv-main-col { margin-left: 0 !important; }
          }
        `}</style>

        <Topbar
          onMenuClick={() => setMobileOpen(true)}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed(v => !v)}
        />

        <main style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
          <div
            key={location.pathname}
            className="page-transition"
            style={{ maxWidth: 1280, margin: '0 auto', padding: '24px' }}
          >
            <Outlet />
          </div>
        </main>

        <Footer />
      </div>
    </div>
  );
}
