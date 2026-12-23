import { ROLE_META } from '../../config/roles';

export function RoleBadge({ role }) {
  const meta = ROLE_META[role?.toLowerCase()];
  if (!meta) return null;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${meta.color}`}>
      {meta.label}
    </span>
  );
}

export function StatusBadge({ active }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium
      ${active !== 'false' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-gray-100 text-gray-500 border border-gray-200'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${active !== 'false' ? 'bg-emerald-500' : 'bg-gray-400'}`} />
      {active !== 'false' ? 'Active' : 'Inactive'}
    </span>
  );
}

export function PermissionBadge({ label, granted }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium
      ${granted ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-400 border border-red-100'}`}>
      {granted ? '✓' : '✕'} {label}
    </span>
  );
}
