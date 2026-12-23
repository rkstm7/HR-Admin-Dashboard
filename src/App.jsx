import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute  from './components/auth/ProtectedRoute';
import AppLayout       from './components/layout/AppLayout';
import { ROLES }       from './config/roles';

// Pages
import Login            from './pages/auth/Login';
import Dashboard        from './pages/dashboard/index';
import UserManagement   from './pages/users/UserManagement';
import RolesPermissions from './pages/roles/RolesPermissions';
import Operations       from './pages/operations/Operations';
import Settings         from './pages/settings/Settings';
import AdminProfile     from './pages/profile/AdminProfile';
import Unauthorized     from './pages/errors/Unauthorized';
import NotFound         from './pages/errors/NotFound';
import FEAttendance     from './pages/attendance/FEAttendance';
import JLAttendance     from './pages/attendance/JLAttendance';
import CenterName       from './pages/center/CenterName';
import ShiftTime        from './pages/center/ShiftTime';
import ContactDetails   from './pages/center/ContactDetails';
import VendorBill       from './pages/billing/VendorBill';
import OtherExpense     from './pages/billing/OtherExpense';
import AllRequests      from './pages/support/AllRequests';
import FESupport        from './pages/support/FESupport';
import JLSupport        from './pages/support/JLSupport';
import ResolvedRequests from './pages/support/ResolvedRequests';
import PublicLinks      from './pages/support/PublicLinks';
import Reports         from './pages/reports/Reports';
import PublicFEForm    from './pages/support/PublicFEForm';
import PublicJLForm    from './pages/support/PublicJLForm';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
        <Routes>
          {/* ── Public ── */}
          <Route path="/login"               element={<Login />} />
          <Route path="/unauthorized"        element={<Unauthorized />} />
          <Route path="/support/fe-support"  element={<PublicFEForm />} />
          <Route path="/support/jl-support"  element={<PublicJLForm />} />

          {/* ── Protected shell (all logged-in users) ── */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            {/* Dashboard — single route, role-aware content inside */}
            <Route path="/dashboard" element={<Dashboard />} />

            {/* Attendance sub-routes */}
            <Route path="/attendance/fe" element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR, ROLES.FIELD_EXECUTIVE]}><FEAttendance /></ProtectedRoute>} />
            <Route path="/attendance/jl" element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR]}><JLAttendance /></ProtectedRoute>} />

            {/* Center Management sub-routes */}
            <Route path="/center-management/centers"  element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR]}><CenterName /></ProtectedRoute>} />
            <Route path="/center-management/shifts"   element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR]}><ShiftTime /></ProtectedRoute>} />
            <Route path="/center-management/contacts" element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR]}><ContactDetails /></ProtectedRoute>} />

            {/* Billing & Expenses sub-routes */}
            <Route path="/billing/vendor-bill"    element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR]}><VendorBill /></ProtectedRoute>} />
            <Route path="/billing/other-expense"  element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR]}><OtherExpense /></ProtectedRoute>} />

            {/* Support & Helpdesk sub-routes */}
            <Route path="/support/all-requests"    element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR]}><AllRequests /></ProtectedRoute>} />
            <Route path="/support/fe-requests"     element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR, ROLES.FIELD_EXECUTIVE]}><FESupport /></ProtectedRoute>} />
            <Route path="/support/jl-requests"     element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR, ROLES.JUMBO_LOADER]}><JLSupport /></ProtectedRoute>} />
            <Route path="/support/resolved"        element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR]}><ResolvedRequests /></ProtectedRoute>} />
            <Route path="/support/public-links"    element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE]}><PublicLinks /></ProtectedRoute>} />

            {/* Operations — admin, executive, supervisor */}
            <Route
              path="/operations"
              element={
                <ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.SUPERVISOR]}>
                  <Operations />
                </ProtectedRoute>
              }
            />

            {/* Reports & Analytics — admin, executive */}
            <Route
              path="/reports"
              element={
                <ProtectedRoute roles={[ROLES.ADMIN, ROLES.EXECUTIVE]}>
                  <Reports />
                </ProtectedRoute>
              }
            />
            {/* User Management — admin only */}
            <Route
              path="/users"
              element={
                <ProtectedRoute roles={[ROLES.ADMIN]}>
                  <UserManagement />
                </ProtectedRoute>
              }
            />

            {/* Roles & Permissions — admin only */}
            <Route
              path="/roles"
              element={
                <ProtectedRoute roles={[ROLES.ADMIN]}>
                  <RolesPermissions />
                </ProtectedRoute>
              }
            />

            {/* Settings — admin only */}
            <Route
              path="/settings"
              element={
                <ProtectedRoute roles={[ROLES.ADMIN]}>
                  <Settings />
                </ProtectedRoute>
              }
            />

            {/* Admin Profile — admin only */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute roles={[ROLES.ADMIN]}>
                  <AdminProfile />
                </ProtectedRoute>
              }
            />
          </Route>

          {/* ── Fallbacks ── */}
          <Route path="/"   element={<Navigate to="/dashboard" replace />} />
          <Route path="*"   element={<NotFound />} />
        </Routes>
      </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
