import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/**
 * ProtectedRoute
 * Props:
 *   roles?: string[]   — if provided, user must have one of these roles
 *   permission?: string — if provided, user must have this permission ('view'|'edit'|'update'|'delete')
 */
export default function ProtectedRoute({ children, roles, permission }) {
  const { user, loading, canDo } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
          <p className="text-sm text-gray-500">Loading…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.map((r) => r.toLowerCase()).includes(user.role?.toLowerCase())) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (permission && !canDo(permission)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
