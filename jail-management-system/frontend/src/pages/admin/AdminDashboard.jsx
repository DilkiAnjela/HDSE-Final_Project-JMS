import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { dashboardApi } from '../../api/dashboardApi';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Users, UserCheck, UserPlus, ShieldAlert, Clock, Shield, MonitorCheck, UserX, Plus, Activity, Building2 } from 'lucide-react';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    dashboardApi.getAdminSummary()
      .then((res) => {
        if (!ignore) setData(res.data.data);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const stats = data?.stats || {};

  const summaryCards = [
    { label: 'Total Staff', value: stats.totalStaff, icon: Users, color: 'bg-[#12304A]', iconColor: 'text-[#6FB8C8]' },
    { label: 'Active Staff', value: stats.activeStaff, icon: UserCheck, color: 'bg-emerald-600', iconColor: 'text-emerald-100' },
    { label: 'Total Accounts', value: stats.totalAccounts, icon: MonitorCheck, color: 'bg-[#1E5A7A]', iconColor: 'text-blue-200' },
    { label: 'Pending Activation', value: stats.pendingActivation, icon: Clock, color: 'bg-amber-500', iconColor: 'text-amber-100' },
    { label: 'Active Accounts', value: stats.activeAccounts, icon: Shield, color: 'bg-teal-600', iconColor: 'text-teal-100' },
    { label: 'Disabled Accounts', value: stats.disabledAccounts, icon: UserX, color: 'bg-red-500', iconColor: 'text-red-100' },
    { label: 'Awaiting MFA Setup', value: stats.pendingMfaSetup, icon: ShieldAlert, color: 'bg-purple-600', iconColor: 'text-purple-100' },
  ];

  return (
    <DashboardLayout>
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#12304A]">Welcome back, {user?.fullName}</h1>
        <p className="text-sm text-[#667085] mt-1">System Administrator Dashboard — Overview</p>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading dashboard data..." />
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">{error}</div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
            {summaryCards.map((card, i) => (
              <div key={i} className="bg-white rounded-xl border border-[#D9E2E8] p-4 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-10 h-10 rounded-lg ${card.color} flex items-center justify-center`}>
                    <card.icon size={18} className={card.iconColor} />
                  </div>
                </div>
                <p className="text-2xl font-bold text-[#12304A]">{card.value ?? 0}</p>
                <p className="text-xs text-[#667085] mt-0.5">{card.label}</p>
              </div>
            ))}
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-3 mb-8">
            <Link to="/admin/staff/add" className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#12304A] text-white rounded-lg text-sm font-medium hover:bg-[#1E5A7A] transition-colors">
              <Plus size={16} /> Add Staff
            </Link>
            <Link to="/admin/accounts" className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#6FB8C8] text-white rounded-lg text-sm font-medium hover:bg-[#5AA0B0] transition-colors">
              <UserPlus size={16} /> User Account Management
            </Link>
            <Link to="/admin/prisons" className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1E5A7A] text-white rounded-lg text-sm font-medium hover:bg-[#12304A] transition-colors">
              <Building2 size={16} /> Prison &amp; Cell Monitoring
            </Link>
            <Link to="/admin/audit-logs" className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#D9E2EC] bg-white text-[#12304A] rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
              <Activity size={16} /> Audit Logs
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Staff */}
            <div className="bg-white rounded-xl border border-[#D9E2E8] p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-[#12304A]">Recent Staff Registrations</h2>
                <Link to="/admin/staff" className="text-xs text-[#1E5A7A] hover:underline">View All</Link>
              </div>
              {data?.recentStaff?.length > 0 ? (
                <div className="space-y-3">
                  {data.recentStaff.map((s) => (
                    <div key={s.staff_id} className="flex items-center justify-between py-2 border-b border-[#F4F7F9] last:border-0">
                      <div>
                        <p className="text-sm font-medium text-[#12304A]">{s.full_name}</p>
                        <p className="text-xs text-[#667085]">{s.staff_number} · {s.designation}</p>
                      </div>
                      <StatusBadge status={s.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#667085] py-4 text-center">No staff records yet.</p>
              )}
            </div>

            {/* Recent Accounts */}
            <div className="bg-white rounded-xl border border-[#D9E2E8] p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-[#12304A]">Recently Created Accounts</h2>
                <Link to="/admin/accounts" className="text-xs text-[#1E5A7A] hover:underline">View All</Link>
              </div>
              {data?.recentAccounts?.length > 0 ? (
                <div className="space-y-3">
                  {data.recentAccounts.map((a) => (
                    <div key={a.user_id} className="flex items-center justify-between py-2 border-b border-[#F4F7F9] last:border-0">
                      <div>
                        <p className="text-sm font-medium text-[#12304A]">{a.full_name}</p>
                        <p className="text-xs text-[#667085]">{a.username} · {a.role}</p>
                      </div>
                      <StatusBadge status={a.account_status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#667085] py-4 text-center">No accounts created yet.</p>
              )}
            </div>

            {/* Pending Activations */}
            <div className="bg-white rounded-xl border border-[#D9E2E8] p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-[#12304A]">Pending Account Activations</h2>
              </div>
              {data?.pendingActivations?.length > 0 ? (
                <div className="space-y-3">
                  {data.pendingActivations.map((a) => (
                    <div key={a.user_id} className="flex items-center justify-between py-2 border-b border-[#F4F7F9] last:border-0">
                      <div>
                        <p className="text-sm font-medium text-[#12304A]">{a.full_name}</p>
                        <p className="text-xs text-[#667085]">{a.username} · {a.email || 'No email'}</p>
                      </div>
                      <StatusBadge status="PENDING_ACTIVATION" />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#667085] py-4 text-center">No pending activations.</p>
              )}
            </div>

            {/* Security Events */}
            <div className="bg-white rounded-xl border border-[#D9E2E8] p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-[#12304A]">Recent Security Events</h2>
              </div>
              {data?.recentSecurityEvents?.length > 0 ? (
                <div className="space-y-3 max-h-[280px] overflow-y-auto">
                  {data.recentSecurityEvents.map((e) => (
                    <div key={e.log_id} className="flex items-start gap-2 py-2 border-b border-[#F4F7F9] last:border-0">
                      <Activity size={14} className="text-[#6FB8C8] mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-[#12304A]">{e.action_type.replace(/_/g, ' ')}</p>
                        <p className="text-xs text-[#667085]">{e.username || 'System'} · {new Date(e.created_at).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#667085] py-4 text-center">No security events logged.</p>
              )}
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
