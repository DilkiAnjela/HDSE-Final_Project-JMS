import { useState, useEffect, useCallback } from 'react';
import { dashboardApi } from '../../api/dashboardApi';
import { userAccountApi } from '../../api/userAccountApi';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import {
  Shield, Lock, Unlock, ShieldAlert, ShieldCheck, KeyRound,
  RefreshCw, AlertCircle, CheckCircle2, Ban
} from 'lucide-react';
import { ROLE_LABELS } from '../../utils/constants';

export default function SecurityMonitoring() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [confirmUnlockTarget, setConfirmUnlockTarget] = useState(null);

  const fetchSecurityData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardApi.getSecurityMonitoring();
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load security monitoring status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) fetchSecurityData();
    });
    return () => { mounted = false; };
  }, [fetchSecurityData]);

  const handleConfirmUnlock = async () => {
    if (!confirmUnlockTarget) return;
    const { user_id: userId, username } = confirmUnlockTarget;
    setConfirmUnlockTarget(null);
    setError('');
    setSuccess('');
    try {
      await userAccountApi.unlockAccount(userId, 'Manual administrative unlock from Security Monitoring');
      setSuccess(`Unlocked account "${username}" successfully.`);
      fetchSecurityData();
    } catch (err) {
      setError(err.message || 'Failed to unlock account');
    }
  };

  const summary = data?.summary || {};

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#12304A]">Security Monitoring</h1>
          <p className="text-sm text-[#667085] mt-1">
            Monitor account lockouts, 2FA compliance, suspended/deactivated access, role/access events, and failed logins
          </p>
        </div>
        <button
          type="button"
          onClick={fetchSecurityData}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#D9E2EC] bg-white rounded-lg text-sm font-medium text-[#12304A] hover:bg-gray-50 self-start md:self-auto"
        >
          <RefreshCw size={16} /> Refresh Telemetry
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm mb-6">
          <AlertCircle size={18} /> <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm mb-6">
          <CheckCircle2 size={18} /> <span>{success}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16"><LoadingSpinner text="Loading security telemetry..." /></div>
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
              <div className="text-[11px] uppercase font-semibold text-[#667085]">MFA Enrolled</div>
              <div className="text-2xl font-bold text-emerald-700 mt-1">{summary.mfaEnabled} / {summary.totalAccounts}</div>
            </div>
            <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
              <div className="text-[11px] uppercase font-semibold text-[#667085]">Pending Activation</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">{summary.pendingActivation}</div>
            </div>
            <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
              <div className="text-[11px] uppercase font-semibold text-[#667085]">Awaiting MFA Setup</div>
              <div className="text-2xl font-bold text-[#1E5A7A] mt-1">{summary.pendingMfaSetup}</div>
            </div>
            <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
              <div className="text-[11px] uppercase font-semibold text-[#667085]">Locked Accounts</div>
              <div className="text-2xl font-bold text-red-600 mt-1">{summary.lockedCount}</div>
            </div>
            <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
              <div className="text-[11px] uppercase font-semibold text-[#667085]">Suspended / Deactivated</div>
              <div className="text-2xl font-bold text-orange-600 mt-1">{summary.restrictedCount}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Role & Access Events */}
            <div className="bg-white rounded-xl border border-[#D9E2EC] p-5 shadow-sm">
              <h2 className="text-sm font-bold text-[#12304A] flex items-center gap-2 mb-4">
                <KeyRound size={17} className="text-[#1E5A7A]" /> Recent Role &amp; Access Control Events
              </h2>
              {!data?.recentPrivilegeChanges?.length ? (
                <p className="text-xs text-[#667085] py-4">No recent role or access control changes recorded.</p>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto">
                  {data.recentPrivilegeChanges.map((ev) => (
                    <div key={ev.log_id} className="p-3 rounded-lg border border-[#E2E8F0] bg-[#FAFCFD] text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-[#12304A]">{ev.action_type}</span>
                        <span className="text-[11px] text-[#667085]">{new Date(ev.created_at).toLocaleString()}</span>
                      </div>
                      <div className="text-[#667085] mt-1 font-mono text-[11px] break-words">
                        {ev.username ? `@${ev.username} · ` : ''}{ev.details || '—'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Currently Locked Accounts */}
            <div className="bg-white rounded-xl border border-[#D9E2EC] p-5 shadow-sm">
              <h2 className="text-sm font-bold text-[#12304A] flex items-center gap-2 mb-4">
                <Lock size={17} className="text-red-600" /> Active Lockouts ({data?.lockedAccounts?.length || 0})
              </h2>
              {!data?.lockedAccounts?.length ? (
                <p className="text-xs text-[#667085] py-4 flex items-center gap-2">
                  <ShieldCheck size={16} className="text-emerald-600" /> No accounts are currently locked out.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.lockedAccounts.map((acc) => (
                    <div key={acc.user_id} className="flex items-center justify-between p-3 rounded-lg border border-red-200 bg-red-50/40 text-xs">
                      <div>
                        <div className="font-bold text-[#12304A]">{acc.full_name} (@{acc.username})</div>
                        <div className="text-[#667085]">
                          {acc.staff_number} · {ROLE_LABELS[acc.role] || acc.role} · {acc.prison_name || 'Unassigned'}
                        </div>
                        <div className="text-[#667085]">
                          {acc.failed_login_attempts} failed attempts · Locked until {new Date(acc.locked_until).toLocaleString()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirmUnlockTarget(acc)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-amber-300 text-amber-700 hover:bg-amber-50 font-semibold"
                      >
                        <Unlock size={13} /> Unlock Account
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Suspended & Deactivated Accounts */}
            <div className="bg-white rounded-xl border border-[#D9E2EC] p-5 shadow-sm">
              <h2 className="text-sm font-bold text-[#12304A] flex items-center gap-2 mb-4">
                <Ban size={17} className="text-orange-600" /> Suspended &amp; Deactivated Accounts ({data?.restrictedAccounts?.length || 0})
              </h2>
              {!data?.restrictedAccounts?.length ? (
                <p className="text-xs text-[#667085] py-4">No suspended or deactivated accounts.</p>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto">
                  {data.restrictedAccounts.map((acc) => (
                    <div key={acc.user_id} className="flex items-center justify-between p-3 rounded-lg border border-[#E2E8F0] bg-[#FAFCFD] text-xs">
                      <div>
                        <div className="font-bold text-[#12304A]">{acc.full_name} (@{acc.username})</div>
                        <div className="text-[#667085]">{ROLE_LABELS[acc.role] || acc.role} · {acc.prison_name || 'Unassigned'}</div>
                      </div>
                      <StatusBadge status={acc.account_status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Authentication Failures & Security Alerts */}
            <div className="bg-white rounded-xl border border-[#D9E2EC] p-5 shadow-sm">
              <h2 className="text-sm font-bold text-[#12304A] flex items-center gap-2 mb-4">
                <ShieldAlert size={17} className="text-red-600" /> Recent Auth Failures &amp; Unauthorized Attempts
              </h2>
              {!data?.recentAuthFailures?.length ? (
                <p className="text-xs text-[#667085] py-4 flex items-center gap-2">
                  <Shield size={16} className="text-emerald-600" /> No recent security warnings recorded.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto">
                  {data.recentAuthFailures.map((ev) => (
                    <div key={ev.log_id} className="p-3 rounded-lg border border-[#E2E8F0] bg-[#FAFCFD] text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-red-700">{ev.action_type}</span>
                        <span className="text-[11px] text-[#667085]">{new Date(ev.created_at).toLocaleString()}</span>
                      </div>
                      <div className="text-[#667085] mt-1 font-mono text-[11px] break-words">
                        {ev.username ? `@${ev.username} · ` : ''}{ev.ip_address || 'Unknown IP'} · {ev.details || '—'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmUnlockTarget)}
        title="Unlock Locked User Account"
        message={confirmUnlockTarget ? `Account '${confirmUnlockTarget.username}' was temporarily locked due to ${confirmUnlockTarget.failed_login_attempts || 5} failed login attempts. Confirming will reset failed login attempts to 0 and clear the lockout timestamp while preserving role, password, and 2FA settings.` : ''}
        variant="warning"
        onConfirm={handleConfirmUnlock}
        onCancel={() => setConfirmUnlockTarget(null)}
      />
    </DashboardLayout>
  );
}
