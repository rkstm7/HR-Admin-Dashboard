import { useAuth } from '../context/AuthContext';

/**
 * usePermission()
 * Returns { canView, canEdit, canUpdate, canDelete } for the current user.
 *
 * Usage:
 *   const { canEdit, canDelete } = usePermission();
 *   {canEdit && <button>Edit</button>}
 */
export function usePermission() {
  const { permissions } = useAuth();
  return {
    canView:   permissions?.view   ?? false,
    canEdit:   permissions?.edit   ?? false,
    canUpdate: permissions?.update ?? false,
    canDelete: permissions?.delete ?? false,
  };
}
