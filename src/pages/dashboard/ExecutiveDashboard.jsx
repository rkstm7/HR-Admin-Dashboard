import StatCard from '../../components/ui/StatCard';
import { usePermission } from '../../hooks/usePermission';
import { PermissionBadge } from '../../components/ui/Badge';

export default function ExecutiveDashboard({ user }) {
  const { canView, canEdit, canUpdate, canDelete } = usePermission();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-xl border border-purple-100 bg-purple-50 p-4">
        <span className="text-sm font-semibold text-purple-700 mr-2">Your Permissions:</span>
        <PermissionBadge label="View"   granted={canView} />
        <PermissionBadge label="Edit"   granted={canEdit} />
        <PermissionBadge label="Update" granted={canUpdate} />
        <PermissionBadge label="Delete" granted={canDelete} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard icon="📊" label="Reports This Month" value="—" sub="All departments"     accent="purple" />
        <StatCard icon="✅" label="Tasks Completed"    value="—" sub="This week"           accent="green"  />
        <StatCard icon="⏳" label="Pending Updates"    value="—" sub="Needs your review"   accent="yellow" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold text-gray-800">Operations Summary</h3>
          <div className="space-y-3">
            {['Field Reports', 'Inventory Status', 'Team Performance', 'Task Completion'].map((item) => (
              <div key={item} className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-2.5">
                <span className="text-sm text-gray-700">{item}</span>
                <div className="flex gap-2">
                  {canEdit && (
                    <button className="rounded px-2 py-0.5 text-xs bg-blue-50 text-blue-600 hover:bg-blue-100 transition">Edit</button>
                  )}
                  {canUpdate && (
                    <button className="rounded px-2 py-0.5 text-xs bg-green-50 text-green-600 hover:bg-green-100 transition">Update</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold text-gray-800">Recent Activity</h3>
          <div className="space-y-3">
            {[
              { action: 'Field report updated',   time: '2 hrs ago',  icon: '📝' },
              { action: 'Inventory reviewed',     time: '5 hrs ago',  icon: '📦' },
              { action: 'Team meeting scheduled', time: 'Yesterday',  icon: '📅' },
              { action: 'Report exported',        time: '2 days ago', icon: '📤' },
            ].map((a, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="text-lg">{a.icon}</span>
                <div>
                  <p className="text-sm text-gray-700">{a.action}</p>
                  <p className="text-xs text-gray-400">{a.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
