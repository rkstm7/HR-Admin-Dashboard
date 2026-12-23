/**
 * ROLES CONFIG
 * Single source of truth for all role keys, labels, colors, and permission matrices.
 */

export const ROLES = {
  ADMIN:            'admin',
  EXECUTIVE:        'executive',
  SUPERVISOR:       'supervisor',
  FIELD_EXECUTIVE:  'field_executive',
  JUMBO_LOADER:     'jumbo_loader',
};

export const ROLE_META = {
  admin: {
    label:        'Admin',
    color:        'bg-red-100 text-red-700 border border-red-200',
    sidebarColor: 'bg-red-900',
    description:  'Full system access — manage users, roles, settings, and all operations.',
  },
  executive: {
    label:        'Executive',
    color:        'bg-purple-100 text-purple-700 border border-purple-200',
    sidebarColor: 'bg-purple-900',
    description:  'View, edit, and update operational data. Cannot delete records.',
  },
  supervisor: {
    label:        'Supervisor',
    color:        'bg-blue-100 text-blue-700 border border-blue-200',
    sidebarColor: 'bg-blue-900',
    description:  'View and edit field reports and operations. No delete or update.',
  },
  field_executive: {
    label:        'Field Executive',
    color:        'bg-green-100 text-green-700 border border-green-200',
    sidebarColor: 'bg-green-900',
    description:  'Read-only access to assigned field reports.',
  },
  jumbo_loader: {
    label:        'Jumbo Loader',
    color:        'bg-orange-100 text-orange-700 border border-orange-200',
    sidebarColor: 'bg-orange-900',
    description:  'Read-only access to inventory and assigned tasks.',
  },
};

/**
 * PERMISSIONS MATRIX
 * Defines the four core permissions per role.
 */
export const PERMISSIONS = {
  admin: {
    view:   true,
    edit:   true,
    update: true,
    delete: true,
  },
  executive: {
    view:   true,
    edit:   true,
    update: true,
    delete: false,
  },
  supervisor: {
    view:   true,
    edit:   true,
    update: false,
    delete: false,
  },
  field_executive: {
    view:   true,
    edit:   false,
    update: false,
    delete: false,
  },
  jumbo_loader: {
    view:   true,
    edit:   false,
    update: false,
    delete: false,
  },
};

/**
 * EXTENDED PERMISSIONS MATRIX
 * Includes markAttendance and exportData on top of the core four.
 */
export const EXTENDED_PERMISSIONS = {
  admin:           { view: true,  edit: true,  update: true,  delete: true,  markAttendance: true,  exportData: true  },
  executive:       { view: true,  edit: true,  update: true,  delete: false, markAttendance: true,  exportData: true  },
  supervisor:      { view: true,  edit: true,  update: false, delete: false, markAttendance: true,  exportData: false },
  field_executive: { view: true,  edit: false, update: false, delete: false, markAttendance: true,  exportData: false },
  jumbo_loader:    { view: true,  edit: false, update: false, delete: false, markAttendance: false, exportData: false },
};

/**
 * Human-readable labels and descriptions for each permission key.
 */
export const PERMISSION_LABELS = {
  view:           { label: 'View',             desc: 'Can view all data and reports' },
  edit:           { label: 'Edit',             desc: 'Can create and edit records' },
  update:         { label: 'Update',           desc: 'Can update existing records' },
  delete:         { label: 'Delete',           desc: 'Can delete records permanently' },
  markAttendance: { label: 'Mark Attendance',  desc: 'Can mark and update attendance' },
  exportData:     { label: 'Export Data',      desc: 'Can export data to CSV/Excel' },
};

/** Returns the core permission object for a given role. Falls back to view-only. */
export function getPermissions(role) {
  return PERMISSIONS[role?.toLowerCase()] || { view: true, edit: false, update: false, delete: false };
}

/** Returns the extended permission object for a given role. Falls back to view-only. */
export function getExtendedPermissions(role) {
  return (
    EXTENDED_PERMISSIONS[role?.toLowerCase()] || {
      view: true, edit: false, update: false, delete: false,
      markAttendance: false, exportData: false,
    }
  );
}

/** Returns true if the role has the given core permission. */
export function can(role, permission) {
  return getPermissions(role)[permission] === true;
}
