import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { userAccountApi } from '../../api/userAccountApi';
import { staffApi } from '../../api/staffApi';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import {
  UserCog, Search, ShieldCheck, ShieldAlert, KeyRound,
  Send, Lock, Unlock, UserX, UserCheck, Plus, X, ChevronLeft,
  ChevronRight, RefreshCw, AlertCircle, CheckCircle2, Building2
} from 'lucide-react';
import { ROLE_OPTIONS, ROLE_LABELS } from '../../utils/constants';

export default function UserAccounts() {
  const location = useLocation();
  const [accounts, setAccounts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(Boolean(location.state?.selectedStaffId));
  const [availableStaff, setAvailableStaff] = useState([]);
  const [newAccountData, setNewAccountData] = useState({
    staffId: location.state?.selectedStaffId || '',
    username: '',
    role: 'PRISON_OFFICER'
  });

  const [roleModalUser, setRoleModalUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState('');

  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
    variant: 'danger'
  });

  const fetchAccounts = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await userAccountApi.getAll({
        search: search.trim(),
        role,
        status,
        page,
        limit: 10
      });
      if (res.data.success) {
        setAccounts(res.data.data);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      setError(err.message || 'Failed to load user accounts');
    } finally {
      setLoading(false);
    }
  }, [search, role, status]);

  useEffect(() => {
    let ignore = false;
    userAccountApi.getAll({
      search: search.trim(),
      role,
      status,
      page: 1,
      limit: 10
    }).then((res) => {
      if (!ignore && res.data.success) {
        setAccounts(res.data.data);
        setPagination(res.data.pagination);
      }
    }).catch((err) => {
      if (!ignore) setError(err.message || 'Failed to load user accounts');
    }).finally(() => {
      if (!ignore) setLoading(false);
    });

    return () => {
      ignore = true;
    };
  }, [search, role, status]);

  const loadAvailableStaff = async () => {
    try {
      const res = await staffApi.getAll({ limit: 100 });
      if (res.data.success) {
        // Filter staff who do not already have an account
        const withoutAccount = res.data.data.filter((s) => !s.user_id);
        setAvailableStaff(withoutAccount);
      }
    } catch (err) {
      console.error('Failed to load staff list:', err.message);
    }
  };

  const handleOpenCreateModal = () => {
    loadAvailableStaff();
    setShowCreateModal(true);
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await userAccountApi.create({
        staffId: Number(newAccountData.staffId),
        username: newAccountData.username.trim(),
        role: newAccountData.role
      });
      if (res.data.success) {
        setSuccess(`User account created for ${newAccountData.username}! Activation link queued.`);
        setShowCreateModal(false);
        setNewAccountData({ staffId: '', username: '', role: 'PRISON_OFFICER' });
        fetchAccounts(pagination.page);
      }
    } catch (err) {
      setError(err.message || 'Failed to create user account');
    }
  };

  const handleUpdateRole = async () => {
    if (!roleModalUser || !selectedRole) return;
    setError('');
    try {
      await userAccountApi.updateRole(roleModalUser.user_id, selectedRole);
      setSuccess(`Role updated to ${ROLE_LABELS[selectedRole]} for ${roleModalUser.username}`);
      setRoleModalUser(null);
      fetchAccounts(pagination.page);
    } catch (err) {
      setError(err.message || 'Failed to update role');
    }
  };

  const handleToggleStatus = (user) => {
    const isCurrentlyDisabled = user.account_status === 'DISABLED';
    const isPending = user.account_status === 'PENDING_ACTIVATION' || user.account_status === 'PENDING_MFA_SETUP';
    const newStatus = isCurrentlyDisabled ? (user.two_factor_enabled ? 'ACTIVE' : 'PENDING_ACTIVATION') : 'DISABLED';

    setConfirmDialog({
      isOpen: true,
      title: isCurrentlyDisabled ? 'Re-enable Account' : (isPending ? 'Disable Pending Invitation' : 'Disable User Account'),
      message: isCurrentlyDisabled
        ? `Are you sure you want to re-enable access for ${user.username}?`
        : isPending
        ? `Disabling pending account '${user.username}' will invalidate active activation invitations. Proceed?`
        : `Disabling account '${user.username}' will immediately revoke active login sessions. Proceed?`,
      variant: isCurrentlyDisabled ? 'primary' : 'danger',
      onConfirm: async () => {
        setConfirmDialog((p) => ({ ...p, isOpen: false }));
        try {
          await userAccountApi.updateStatus(user.user_id, { account_status: newStatus });
          setSuccess(`Account '${user.username}' set to ${newStatus}`);
          fetchAccounts(pagination.page);
        } catch (err) {
          setError(err.message || 'Failed to update account status');
        }
      }
    });
  };

  const handleUnlockAccount = async (user) => {
    try {
      await userAccountApi.updateStatus(user.user_id, { unlock: true });
      setSuccess(`Account '${user.username}' unlocked successfully`);
      fetchAccounts(pagination.page);
    } catch (err) {
      setError(err.message || 'Failed to unlock account');
    }
  };

  const handleResendActivation = (user) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Resend Activation Link',
      message: `Send a new single-use password creation email to ${user.email || user.username}?`,
      variant: 'primary',
      onConfirm: async () => {
        setConfirmDialog((p) => ({ ...p, isOpen: false }));
        try {
          await userAccountApi.resendActivation(user.user_id);
          setSuccess(`Activation email dispatched to ${user.email}`);
        } catch (err) {
          setError(err.message || 'Failed to resend activation');
        }
      }
    });
  };

  const handleResetMfa = (user) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Reset Two-Factor Authentication',
      message: `This will clear Google Authenticator settings for '${user.username}'. On next sign in, the user will be mandated to re-enroll 2FA. Confirm reset?`,
      variant: 'warning',
      onConfirm: async () => {
        setConfirmDialog((p) => ({ ...p, isOpen: false }));
        try {
          await userAccountApi.resetMfa(user.user_id);
          setSuccess(`MFA reset for '${user.username}'. Re-enrollment required on next sign-in.`);
          fetchAccounts(pagination.page);
        } catch (err) {
          setError(err.message || 'Failed to reset MFA');
        }
      }
    });
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#12304A]">User Account Administration</h1>
          <p className="text-sm text-[#667085] mt-1">
            Manage system login credentials, role-based access control, and 2FA policies
          </p>
        </div>
        <button
          onClick={handleOpenCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A] transition-colors shadow-sm self-start md:self-auto"
        >
          <Plus size={18} /> Provision User Account
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm mb-6">
          <AlertCircle size={18} className="flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm mb-6">
          <CheckCircle2 size={18} className="flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-[#D9E2E8] p-4 mb-6 shadow-sm">
        <form onSubmit={(e) => { e.preventDefault(); fetchAccounts(1); }} className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by username, staff number, name, or email..."
              className="w-full pl-10 pr-3.5 py-2 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 transition-all"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-3">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="px-3.5 py-2 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933] focus:border-[#6FB8C8]"
            >
              <option value="">All Roles</option>
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-3.5 py-2 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933] focus:border-[#6FB8C8]"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING_ACTIVATION">Pending Activation</option>
              <option value="PENDING_MFA_SETUP">Awaiting MFA Setup</option>
              <option value="DISABLED">Disabled</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 bg-[#1E5A7A] text-white rounded-lg text-sm font-medium hover:bg-[#12304A] transition-colors"
            >
              Search
            </button>

            <button
              type="button"
              onClick={() => { setSearch(''); setRole(''); setStatus(''); }}
              className="px-3 py-2 text-[#667085] hover:text-[#12304A] border border-[#D9E2E8] rounded-lg hover:bg-gray-50 text-sm"
              title="Reset filters"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </form>
      </div>

      {/* Accounts Table */}
      <div className="bg-white rounded-xl border border-[#D9E2E8] shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16">
            <LoadingSpinner text="Retrieving user accounts..." />
          </div>
        ) : accounts.length === 0 ? (
          <div className="py-16 text-center text-[#667085]">
            <UserCog size={36} className="mx-auto mb-3 opacity-30 text-[#12304A]" />
            <p className="text-base font-semibold text-[#12304A]">No User Accounts Found</p>
            <p className="text-sm mt-1">Adjust search parameters or provision a new user account.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFCFD] border-b border-[#D9E2E8] text-xs font-semibold text-[#667085] uppercase tracking-wider">
                  <th className="px-5 py-3.5">Account & Staff</th>
                  <th className="px-5 py-3.5">Security Role</th>
                  <th className="px-5 py-3.5">Assigned Prison</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">2FA Protection</th>
                  <th className="px-5 py-3.5">Last Activity</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F7F9] text-sm text-[#1F2933]">
                {accounts.map((acc) => {
                  const isLocked = acc.locked_until && new Date(acc.locked_until) > new Date();
                  return (
                    <tr key={acc.user_id} className="hover:bg-[#F9FBFC] transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#12304A]">{acc.username}</span>
                          <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#12304A]/10 text-[#12304A] font-semibold">
                            {acc.user_code || `UA${String(acc.user_id).padStart(3, '0')}`}
                          </span>
                          {isLocked && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-red-100 text-red-700 px-1.5 py-0.5 rounded">
                              <Lock size={10} /> Locked
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#667085] mt-0.5">
                          {acc.full_name} · <span className="font-mono text-[#1E5A7A]">{acc.staff_number}</span>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="font-medium text-[#12304A]">
                          {ROLE_LABELS[acc.role] || acc.role}
                        </span>
                        <div className="text-[11px] text-[#667085] mt-0.5">{acc.department}</div>
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#12304A]/5 text-[#12304A]">
                          <Building2 size={13} className="text-[#1E5A7A]" />
                          {acc.prison_name || 'Unassigned'}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={acc.account_status} />
                      </td>

                      <td className="px-5 py-4">
                        {acc.two_factor_enabled ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                            <ShieldCheck size={14} /> Active TOTP
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                            <ShieldAlert size={14} /> Unenrolled
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-xs text-[#667085]">
                        {acc.last_login ? (
                          new Date(acc.last_login).toLocaleString()
                        ) : (
                          <span className="text-gray-400">Never</span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {/* Role edit button */}
                          <button
                            onClick={() => { setRoleModalUser(acc); setSelectedRole(acc.role); }}
                            className="p-1.5 rounded-lg border border-[#D9E2E8] text-[#12304A] hover:bg-gray-100 transition-colors"
                            title="Change Role"
                          >
                            <KeyRound size={15} />
                          </button>

                          {/* Unlock button if locked */}
                          {isLocked && (
                            <button
                              onClick={() => handleUnlockAccount(acc)}
                              className="p-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors"
                              title="Unlock account"
                            >
                              <Unlock size={15} />
                            </button>
                          )}

                          {/* Resend activation if pending */}
                          {(acc.account_status === 'PENDING_ACTIVATION' || acc.account_status === 'PENDING_MFA_SETUP') && (
                            <button
                              onClick={() => handleResendActivation(acc)}
                              className="p-1.5 rounded-lg border border-[#D9E2E8] text-[#1E5A7A] hover:bg-blue-50 transition-colors"
                              title="Resend Activation Invitation"
                            >
                              <Send size={15} />
                            </button>
                          )}

                          {/* Reset MFA button */}
                          {acc.two_factor_enabled === 1 && (
                            <button
                              onClick={() => handleResetMfa(acc)}
                              className="p-1.5 rounded-lg border border-[#D9E2E8] text-amber-700 hover:bg-amber-50 transition-colors"
                              title="Reset 2FA / Re-enroll"
                            >
                              <ShieldAlert size={15} />
                            </button>
                          )}

                          {/* Disable / Enable toggle */}
                          <button
                            onClick={() => handleToggleStatus(acc)}
                            className={`p-1.5 rounded-lg border transition-colors ${acc.account_status === 'DISABLED'
                                ? 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                                : 'border-red-200 text-red-600 hover:bg-red-50'
                              }`}
                            title={acc.account_status === 'DISABLED' ? 'Activate Account' : 'Disable Account'}
                          >
                            {acc.account_status === 'DISABLED' ? <UserCheck size={15} /> : <UserX size={15} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#D9E2E8] bg-[#FAFCFD]">
            <p className="text-xs text-[#667085]">
              Showing {((pagination.page - 1) * 10) + 1} to {Math.min(pagination.page * 10, pagination.total)} of {pagination.total} accounts
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchAccounts(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="p-1.5 rounded-lg border border-[#D9E2E8] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white text-[#12304A]"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs font-medium text-[#12304A] px-2">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                onClick={() => fetchAccounts(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="p-1.5 rounded-lg border border-[#D9E2E8] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white text-[#12304A]"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Create User Account for Staff */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 relative">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute right-4 top-4 text-[#667085] hover:text-[#12304A]"
            >
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-[#12304A] mb-1">Provision Staff User Account</h3>
            <p className="text-xs text-[#667085] mb-4">
              Grant institutional system access to an existing staff member.
            </p>

            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">
                  Select Staff Member *
                </label>
                <select
                  value={newAccountData.staffId}
                  onChange={(e) => setNewAccountData((p) => ({ ...p, staffId: e.target.value }))}
                  className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8]"
                  required
                >
                  <option value="">-- Choose unassigned staff member --</option>
                  {availableStaff.map((s) => (
                    <option key={s.staff_id} value={s.staff_id}>
                      {s.full_name} ({s.staff_number} - {s.designation})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">
                  Assigned Username *
                </label>
                <input
                  type="text"
                  value={newAccountData.username}
                  onChange={(e) => setNewAccountData((p) => ({ ...p, username: e.target.value }))}
                  className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm font-mono bg-[#FAFCFD] focus:border-[#6FB8C8]"
                  placeholder="e.g. sbandara"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">
                  Role Assignment *
                </label>
                <select
                  value={newAccountData.role}
                  onChange={(e) => setNewAccountData((p) => ({ ...p, role: e.target.value }))}
                  className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8]"
                  required
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-sm text-[#667085] hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A]"
                >
                  Provision Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Change Role */}
      {roleModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 relative">
            <button
              onClick={() => setRoleModalUser(null)}
              className="absolute right-4 top-4 text-[#667085] hover:text-[#12304A]"
            >
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-[#12304A] mb-1">Change Security Role</h3>
            <p className="text-xs text-[#667085] mb-4">
              Update authorized role for user <strong>{roleModalUser.username}</strong>
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">
                  New Security Role
                </label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8]"
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setRoleModalUser(null)}
                  className="px-4 py-2 text-sm text-[#667085] hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateRole}
                  className="px-5 py-2 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A]"
                >
                  Save Role Change
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        variant={confirmDialog.variant}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((p) => ({ ...p, isOpen: false }))}
      />
    </DashboardLayout>
  );
}
