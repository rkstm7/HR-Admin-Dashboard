import StatCard from '../../components/ui/StatCard';
import { usePermission } from '../../hooks/usePermission';
import { PermissionBadge } from '../../components/ui/Badge';

export default function JumboLoaderDashboard({ user }) {
  const { canView, canEdit, canUpdate, canDelete } = usePermission();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-xl border border-orange-100 bg-orange-50 p-4">
        <span className="text-sm font-semibold text-orange-700 mr-2">Your Permissions:</span>
        <PermissionBadge label="View"   granted={canView} />
        <PermissionBadge label="Edit"   granted={canEdit} />
        <PermissionBadge label="Update" granted={canUpdate} />
        <PermissionBadge label="Delete" granted={canDelete} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard icon="📦" label="Assigned Loads"  value="—" sub="Today's schedule" accent="orange" />
        <StatCard icon="✅" label="Loads Completed" value="—" sub="This week"        accent="green"  />
      </div>

      <div className="rounded-xl border border-orange-200 bg-orange-50 p-5">
        <h3 className="font-semibold text-orange-800">Read-Only Access</h3>
        <p className="mt-1 text-sm text-orange-700">
          You can view inventory and your assigned loading tasks. Contact your Supervisor for any changes.
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 font-semibold text-gray-800">Today's Loading Schedule</h3>
        <div className="space-y-3">
          {[
            { load: 'Truck #A101 — Warehouse 1', time: '08:00', status: 'Completed' },
            { load: 'Truck #B202 — Warehouse 2', time: '11:00', status: 'In Progress' },
            { load: 'Truck #C303 — Warehouse 1', time: '14:00', status: 'Pending' },
          ].map((l, i) => (
            <div key={i} className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-gray-700">{l.load}</p>
                <p className="text-xs text-gray-400">Scheduled: {l.time}</p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium border
                ${l.status === 'Completed'   ? 'bg-green-50 text-green-700 border-green-200'     : ''}
                ${l.status === 'In Progress' ? 'bg-blue-50 text-blue-700 border-blue-200'        : ''}
                ${l.status === 'Pending'     ? 'bg-yellow-50 text-yellow-700 border-yellow-200'  : ''}
              `}>
                {l.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
