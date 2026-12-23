import StatCard from '../../components/ui/StatCard';
import { usePermission } from '../../hooks/usePermission';
import { PermissionBadge } from '../../components/ui/Badge';

export default function SupervisorDashboard({ user }) {
  const { canView, canEdit, canUpdate, canDelete } = usePermission();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-xl border border-blue-100 bg-blue-50 p-4">
        <span className="text-sm font-semibold text-blue-700 mr-2">Your Permissions:</span>
        <PermissionBadge label="View"   granted={canView} />
        <PermissionBadge label="Edit"   granted={canEdit} />
        <PermissionBadge label="Update" granted={canUpdate} />
        <PermissionBadge label="Delete" granted={canDelete} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard icon="👷" label="Team Members"       value="—" sub="Under your supervision" accent="blue"   />
        <StatCard icon="📋" label="Active Field Tasks" value="—" sub="Ongoing"                accent="yellow" />
        <StatCard icon="📝" label="Reports Submitted"  value="—" sub="This week"              accent="green"  />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold text-gray-800">Field Team Status</h3>
          <div className="space-y-3">
            {[
              { name: 'Field Exec 1',   status: 'On Field', color: 'text-green-600' },
              { name: 'Field Exec 2',   status: 'On Break', color: 'text-yellow-600' },
              { name: 'Jumbo Loader 1', status: 'Loading',  color: 'text-blue-600' },
              { name: 'Jumbo Loader 2', status: 'Standby',  color: 'text-gray-500' },
            ].map((m) => (
              <div key={m.name} className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-2.5">
                <span className="text-sm text-gray-700">{m.name}</span>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium ${m.color}`}>{m.status}</span>
                  {canEdit && (
                    <button className="rounded px-2 py-0.5 text-xs bg-blue-50 text-blue-600 hover:bg-blue-100 transition">Edit</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold text-gray-800">Today's Tasks</h3>
          <div className="space-y-2.5">
            {[
              { task: 'Morning briefing',    done: true },
              { task: 'Field inspection',    done: true },
              { task: 'Submit daily report', done: false },
              { task: 'Evening review',      done: false },
            ].map((t, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className={`h-5 w-5 rounded-full flex-shrink-0 flex items-center justify-center text-xs
                  ${t.done ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}>
                  {t.done ? '✓' : '○'}
                </span>
                <span className={`text-sm ${t.done ? 'line-through text-gray-400' : 'text-gray-700'}`}>{t.task}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
