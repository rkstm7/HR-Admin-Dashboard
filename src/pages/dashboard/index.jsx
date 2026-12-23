import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../config/roles';
import AdminDashboard from './AdminDashboard';
import ExecutiveDashboard from './ExecutiveDashboard';
import SupervisorDashboard from './SupervisorDashboard';
import FieldExecutiveDashboard from './FieldExecutiveDashboard';
import JumboLoaderDashboard from './JumboLoaderDashboard';

const DASHBOARD_MAP = {
  [ROLES.ADMIN]:           AdminDashboard,
  [ROLES.EXECUTIVE]:       ExecutiveDashboard,
  [ROLES.SUPERVISOR]:      SupervisorDashboard,
  [ROLES.FIELD_EXECUTIVE]: FieldExecutiveDashboard,
  [ROLES.JUMBO_LOADER]:    JumboLoaderDashboard,
};

export default function Dashboard() {
  const { user } = useAuth();
  const role     = user?.role?.toLowerCase();
  const RoleView = DASHBOARD_MAP[role];

  if (!RoleView) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '80px 24px', textAlign: 'center' }}>
        <p style={{ color: '#6b7280', fontSize: 14 }}>Unknown role. Contact administrator.</p>
      </div>
    );
  }

  return <RoleView user={user} />;
}
