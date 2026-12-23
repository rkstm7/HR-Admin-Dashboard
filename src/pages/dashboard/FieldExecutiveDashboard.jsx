import StatCard from '../../components/ui/StatCard';
import { usePermission } from '../../hooks/usePermission';
import { PermissionBadge } from '../../components/ui/Badge';

export default function FieldExecutiveDashboard({ user }) {
  const { canView, canEdit, canUpdate, canDelete } = usePermission();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-xl border border-green-100 bg-green-50 p-4">
        <span className="text-sm font-semibold text-green-700 mr-2">Your Permissions:</span>
        <PermissionBadge label="View"   granted={canView} />
        <PermissionBadge label="Edit"   granted={canEdit} />
        <PermissionBadge label="Update" granted={canUpdate} />
        <PermissionBadge label="Delete" granted={canDelete} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard icon="📍" label="Assigned Locations" value="—" sub="Your coverage area" accent="green"  />
        <StatCard icon="📋" label="Reports Submitted"  value="—" sub="This month"         accent="blue"   />
      </div>

      <div className="rounded-xl border border-green-200 bg-green-50 p-5">
        <h3 className="font-semibold text-green-800">Read-Only Access</h3>
        <p className="mt-1 text-sm text-green-700">
          You can view all assigned field reports and task details. Contact your Supervisor to make changes.
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 font-semibold text-gray-800">My Assigned Tasks</h3>
        <div className="space-y-3">
          {[
            { task: 'Site inspection – Zone A', due: 'Today',    status: 'Pending' },
            { task: 'Customer visit – Zone B',  due: 'Tomorrow', status: 'Scheduled' },
            { task: 'Weekly report submission', due: 'Friday',   status: 'Pending' },
          ].map((t, i) => (
            <div key={i} className="flex items-center justify-between rounded-lg border border-gray-100 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-gray-700">{t.task}</p>
                <p className="text-xs text-gray-400">Due: {t.due}</p>
              </div>
              <span className="rounded-full bg-yellow-50 px-2.5 py-0.5 text-xs font-medium text-yellow-700 border border-yellow-200">
                {t.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
