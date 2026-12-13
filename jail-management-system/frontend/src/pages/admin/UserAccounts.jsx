import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { userAccountApi } from '../../api/userAccountApi';
import { prisonApi } from '../../api/prisonApi';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import {
  UserCog, Search, ShieldCheck, ShieldAlert, KeyRound, Eye, Edit2,
  Send, Lock, Unlock, UserCheck, Plus, X, ChevronLeft,
  ChevronRight, RefreshCw, AlertCircle, CheckCircle2, Building2,
  PauseCircle, Ban, MailCheck, UserPlus
} from 'lucide-react';
import { ROLE_OPTIONS, ROLE_LABELS } from '../../utils/constants';

export default function UserAccounts() {
  const location = useLocation();

  const [accounts, setAccounts] = useState([]);
  const [lockedAccounts, setLockedAccounts] = useState([]);
  const [eligibleStaff, setEligibleStaff] = useState([]);
  const [eligibleSearch, setEligibleSearch] = useState('');
  const [prisons, setPrisons] = useState([]);
  const [summary, setSummary] = useState({
    totalAccounts: 0,
    activeAccounts: 0,
    suspendedAccounts: 0,
    lockedAccounts: 0,
    disabledAccounts: 0,
    eligibleStaffWithoutAccount: 0
  });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState(location.state?.searchUsername || '');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [prisonFilter, setPrisonFilter] = useState('');
  const [activeView, setActiveView] = useState('accounts');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Create Account Modal
  const [showCreateModal, setShowCreateModal] = useState(Boolean(location.state?.selectedStaffId));
  const [newAccountData, setNewAccountData] = useState({
    staffId: location.state?.selectedStaffId || '',
    username: '',
    role: 'PRISON_OFFICER'
  });
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Account Details Modal, Edit Account Modal, & Change Role Modal
  const [viewAccount, setViewAccount] = useState(null);
  const [editAccountModal, setEditAccountModal] = useState(null);
  const [editAccountForm, setEditAccountForm] = useState({ username: '', role: 'PRISON_OFFICER' });
  const [roleModalUser, setRoleModalUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState('');

  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
    variant: 'danger'
  });

  useEffect(() => {
    let ignore = false;
    prisonApi.getAll({ limit: 100 })
      .then((res) => {
        if (!ignore && res.data?.success && Array.isArray(res.data.data)) {
          setPrisons(res.data.data);
        }
      })
      .catch(() => {});
    return () => { ignore = true; };
  }, []);

  const loadEligibleStaff = useCallback(async () => {
    try {
      const res = await userAccountApi.getEligibleStaff({
        search: eligibleSearch.trim() || undefined,
        prison_id: prisonFilter || undefined
      });
      if (res.data?.success) {
        setEligibleStaff(res.data.data || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load eligible active staff');
    }
  }, [eligibleSearch, prisonFilter]);

  const fetchAccounts = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await userAccountApi.getAll({
        search: search.trim() || undefined,
        role: role || undefined,
        status: status || undefined,
        prison_id: prisonFilter || undefined,
        page,
        limit: 10
      });
      if (res.data.success) {
        setAccounts(res.data.data || []);
        if (res.data.summary) setSummary(res.data.summary);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      setError(err.message || 'Failed to load user accounts');
    } finally {
      setLoading(false);
    }
  }, [search, role, status, prisonFilter]);

  const loadLockedAccounts = useCallback(async () => {
    try {
      const res = await userAccountApi.getAll({ status: 'LOCKED', limit: 100 });
      if (res.data?.success) {
        setLockedAccounts(res.data.data || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load locked accounts');
    }
  }, []);

  const handleViewAccount = useCallback(async (userId) => {
    try {
      const res = await userAccountApi.getById(userId);
      if (res.data?.success) {
        setViewAccount(res.data.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load account details');
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) fetchAccounts(1);
    });
    return () => { mounted = false; };
  }, [fetchAccounts]);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (!mounted) return;
      if (activeView === 'eligible' || showCreateModal) {
        loadEligibleStaff();
      }
      if (activeView === 'locked') {
        loadLockedAccounts();
      }
    });
    return () => { mounted = false; };
  }, [activeView, showCreateModal, loadEligibleStaff, loadLockedAccounts]);

  useEffect(() => {
    let mounted = true;
    const manageUserId = location.state?.manageUserId;
    if (manageUserId) {
      Promise.resolve().then(() => {
        if (mounted) handleViewAccount(manageUserId);
      });
    }
    return () => { mounted = false; };
  }, [location.state?.manageUserId, handleViewAccount]);

  const handleOpenCreateModal = (preselectedStaffId = '') => {
    loadEligibleStaff();
    setNewAccountData({
      staffId: preselectedStaffId || '',
      username: '',
      role: 'PRISON_OFFICER'
    });
    setShowCreateModal(true);
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmittingCreate(true);
    try {
      const res = await userAccountApi.create({
        staffId: String(newAccountData.staffId).trim(),
        username: newAccountData.username.trim(),
        role: newAccountData.role
      });
      if (res.data.success) {
        const createdUserId = res.data.data?.userId ? ` (${res.data.data.userId})` : '';
        setSuccess(
          `System account${createdUserId} created for "${newAccountData.username.trim()}" with role ${ROLE_LABELS[newAccountData.role] || newAccountData.role}. Activation invitation queued.`
        );
        setShowCreateModal(false);
        setNewAccountData({ staffId: '', username: '', role: 'PRISON_OFFICER' });
        loadEligibleStaff();
        fetchAccounts(pagination.page);
      }
    } catch (err) {
      setError(err.message || 'Failed to create user account');
    } finally {
      setSubmittingCreate(false);
    }
  };

  const handleOpenEditAccount = (acc) => {
    setEditAccountModal(acc);
    setEditAccountForm({
      username: acc.username || '',
      role: acc.role || 'PRISON_OFFICER'
    });
  };

  const handleSaveEditAccount = async (e) => {
    e.preventDefault();
    if (!editAccountModal) return;
    setError('');
    setSuccess('');
    try {
      const res = await userAccountApi.updateAccount(editAccountModal.user_id, {
        username: editAccountForm.username.trim(),
        role: editAccountForm.role
      });
      if (res.data?.success) {
        setSuccess(`Account "${editAccountForm.username.trim()}" updated successfully.`);
        if (viewAccount?.user_id === editAccountModal.user_id) {
          setViewAccount(res.data.data);
        }
        setEditAccountModal(null);
        fetchAccounts(pagination.page);
      }
    } catch (err) {
      setError(err.message || 'Failed to update account details');
    }
  };

  const handleUpdateRole = async () => {
    if (!roleModalUser || !selectedRole) return;
    setError('');
    setSuccess('');
    try {
      const res = await userAccountApi.updateRole(roleModalUser.user_id, selectedRole);
      setSuccess(`System role updated to ${ROLE_LABELS[selectedRole]} for ${roleModalUser.username}. Active sessions invalidated.`);
      if (viewAccount?.user_id === roleModalUser.user_id && res.data?.data) {
        setViewAccount(res.data.data);
      }
      setRoleModalUser(null);
      fetchAccounts(pagination.page);
    } catch (err) {
      setError(err.message || 'Failed to update role');
    }
  };

  const handleSuspendOrActivate = (acc) => {
    const isStopped = ['SUSPENDED', 'DISABLED'].includes(acc.account_status);
    const nextStatus = isStopped ? (acc.two_factor_enabled ? 'ACTIVE' : 'PENDING_ACTIVATION') : 'SUSPENDED';

    setConfirmDialog({
      isOpen: true,
      title: isStopped ? 'Activate User Account' : 'Suspend User Account',
      message: isStopped
        ? `Explicitly restore system access for '${acc.username}' (${acc.full_name})?`
        : `Temporarily suspend account '${acc.username}'? Active sessions will be terminated and login blocked immediately.`,
      variant: isStopped ? 'primary' : 'warning',
      onConfirm: async () => {
        setConfirmDialog((p) => ({ ...p, isOpen: false }));
        setError('');
        setSuccess('');
        try {
          const res = await userAccountApi.updateStatus(acc.user_id, { account_status: nextStatus });
          setSuccess(`Account '${acc.username}' updated to ${nextStatus}.`);
          if (viewAccount?.user_id === acc.user_id && res.data?.data) {
            setViewAccount(res.data.data);
          }
          fetchAccounts(pagination.page);
        } catch (err) {
          setError(err.message || 'Failed to update account status');
        }
      }
    });
  };

  const handleDeactivateAccount = (acc) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Deactivate User Account & Revoke Access',
      message: `Deactivating '${acc.username}' preserves operational and audit history while revoking login access and terminating active sessions. Proceed?`,
      variant: 'danger',
      onConfirm: async () => {
        setConfirmDialog((p) => ({ ...p, isOpen: false }));
        setError('');
        setSuccess('');
        try {
          const res = await userAccountApi.updateStatus(acc.user_id, { account_status: 'DISABLED' });
          setSuccess(`Account '${acc.username}' deactivated and system access revoked.`);
          if (viewAccount?.user_id === acc.user_id && res.data?.data) {
            setViewAccount(res.data.data);
          }
          fetchAccounts(pagination.page);
        } catch (err) {
          setError(err.message || 'Failed to deactivate account');
        }
      }
    });
  };

  const handleUnlockAccount = (user) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Unlock Locked User Account',
      message: `Account '${user.username}' (${user.full_name}) was temporarily locked due to ${user.failed_login_attempts || 5} failed login attempt(s)${user.locked_until ? ` until ${new Date(user.locked_until).toLocaleString()}` : ''}. Unlocking resets failed login attempts to 0 and clears the temporary lockout while preserving the account's role, password, 2FA enrollment, and staff link. Confirm unlock?`,
      variant: 'warning',
      onConfirm: async () => {
        setConfirmDialog((p) => ({ ...p, isOpen: false }));
        setError('');
        setSuccess('');
        try {
          const res = await userAccountApi.unlockAccount(
            user.user_id,
            'Manual administrative unlock following multiple failed login attempts'
          );
          setSuccess(`Account '${user.username}' unlocked successfully. Failed login counter reset to 0.`);
          if (viewAccount?.user_id === user.user_id && res.data?.data) {
            setViewAccount(res.data.data);
          }
          fetchAccounts(pagination.page);
          loadLockedAccounts();
        } catch (err) {
          setError(err.message || 'Failed to unlock account');
        }
      }
    });
  };

  const handleResendActivation = (user) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Resend Activation Link',
      message: `Send a new single-use password setup invitation to ${user.email || user.username}?`,
      variant: 'primary',
      onConfirm: async () => {
        setConfirmDialog((p) => ({ ...p, isOpen: false }));
        try {
          await userAccountApi.resendActivation(user.user_id);
          setSuccess(`Activation email dispatched to ${user.email}.`);
        } catch (err) {
          setError(err.message || 'Failed to resend activation');
        }
      }
    });
  };

  const handleInitiatePasswordReset = (user) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Initiate Password Reset',
      message: `Send a secure password reset link to ${user.email || user.username}? Plaintext passwords are never transmitted.`,
      variant: 'primary',
      onConfirm: async () => {
        setConfirmDialog((p) => ({ ...p, isOpen: false }));
        try {
          await userAccountApi.initiatePasswordReset(user.user_id);
          setSuccess(`Password reset link initiated for ${user.username}.`);
        } catch (err) {
          setError(err.message || 'Failed to initiate password reset');
        }
      }
    });
  };

  const handleResetMfa = (user) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Reset Two-Factor Authentication',
      message: `Clear Google Authenticator enrollment for '${user.username}'? The user must re-enroll 2FA on next sign-in.`,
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

  const selectedStaffInfo = eligibleStaff.find((s) => String(s.staff_id) === String(newAccountData.staffId));

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#12304A]">User Account Management</h1>
          <p className="text-sm text-[#667085] mt-1">
            Centralized SYSTEM_ADMIN control over system access, user roles, account lifecycle, and 2FA security
          </p>
        </div>
        <button
          onClick={() => handleOpenCreateModal('')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A] transition-colors shadow-sm self-start md:self-auto"
        >
          <Plus size={18} /> Create Account
        </button>
      </div>

      {/* 5 Summary Metric Cards (Section 9.2) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase text-[#667085]">Total User Accounts</div>
          <div className="text-2xl font-bold text-[#12304A] mt-1">{summary.totalAccounts}</div>
        </div>
        <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase text-[#667085]">Active Accounts</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{summary.activeAccounts}</div>
        </div>
        <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase text-[#667085]">Suspended Accounts</div>
          <div className="text-2xl font-bold text-orange-600 mt-1">{summary.suspendedAccounts}</div>
        </div>
        <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase text-[#667085]">Deactivated Accounts</div>
          <div className="text-2xl font-bold text-red-600 mt-1">{summary.disabledAccounts}</div>
        </div>
        <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase text-[#667085]">Locked Accounts</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{summary.lockedAccounts}</div>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-2.5 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm mb-6">
          <div className="flex items-center gap-2"><AlertCircle size={18} className="flex-shrink-0" /><span>{error}</span></div>
          <button onClick={() => setError('')}><X size={16} /></button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between gap-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm mb-6">
          <div className="flex items-center gap-2"><CheckCircle2 size={18} className="flex-shrink-0" /><span>{success}</span></div>
          <button onClick={() => setSuccess('')}><X size={16} /></button>
        </div>
      )}

      {/* View Switcher */}
      <div className="border-b border-[#D9E2EC] mb-6 flex items-center gap-6 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveView('accounts')}
          className={`inline-flex items-center gap-2 py-2.5 border-b-2 text-sm font-semibold whitespace-nowrap transition-colors ${
            activeView === 'accounts'
              ? 'border-[#12304A] text-[#12304A]'
              : 'border-transparent text-[#667085] hover:text-[#12304A]'
          }`}
        >
          <UserCog size={16} /> Registered User Accounts ({summary.totalAccounts})
        </button>
        <button
          type="button"
          onClick={() => setActiveView('locked')}
          className={`inline-flex items-center gap-2 py-2.5 border-b-2 text-sm font-semibold whitespace-nowrap transition-colors ${
            activeView === 'locked'
              ? 'border-[#12304A] text-[#12304A]'
              : 'border-transparent text-[#667085] hover:text-[#12304A]'
          }`}
        >
          <Lock size={16} className={summary.lockedAccounts > 0 ? 'text-red-600' : ''} />
          Locked Accounts ({summary.lockedAccounts})
        </button>
        <button
          type="button"
          onClick={() => setActiveView('eligible')}
          className={`inline-flex items-center gap-2 py-2.5 border-b-2 text-sm font-semibold whitespace-nowrap transition-colors ${
            activeView === 'eligible'
              ? 'border-[#12304A] text-[#12304A]'
              : 'border-transparent text-[#667085] hover:text-[#12304A]'
          }`}
        >
          <UserPlus size={16} /> Eligible Staff Without Accounts ({summary.eligibleStaffWithoutAccount})
        </button>
      </div>

      {activeView === 'accounts' ? (
        <>
          {/* Filter and Search Bar */}
          <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 mb-6 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5 relative">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by username, staff name, or staff number..."
                  className="w-full pl-10 pr-3.5 py-2 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8]"
                />
              </div>

              <div className="md:col-span-2">
                <select
                  value={prisonFilter}
                  onChange={(e) => setPrisonFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933]"
                >
                  <option value="">All Prisons</option>
                  {prisons.map((p) => (
                    <option key={p.prison_id} value={p.prison_id}>{p.prison_name}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933]"
                >
                  <option value="">All Roles</option>
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933]"
                >
                  <option value="">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="SUSPENDED">Suspended</option>
                  <option value="LOCKED">Locked</option>
                  <option value="DISABLED">Deactivated</option>
                  <option value="PENDING_ACTIVATION">Pending Activation</option>
                  <option value="PENDING_MFA_SETUP">Awaiting MFA Setup</option>
                </select>
              </div>

              <div className="md:col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => { setSearch(''); setRole(''); setStatus(''); setPrisonFilter(''); }}
                  className="w-full px-3 py-2 text-[#667085] hover:text-[#12304A] border border-[#D9E2EC] rounded-lg hover:bg-gray-50 flex items-center justify-center"
                  title="Reset filters"
                >
                  <RefreshCw size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Accounts Table (Section 4.1) */}
          <div className="bg-white rounded-xl border border-[#D9E2EC] shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-16"><LoadingSpinner text="Retrieving user accounts..." /></div>
            ) : accounts.length === 0 ? (
              <div className="py-16 text-center text-[#667085]">
                <UserCog size={36} className="mx-auto mb-3 opacity-30 text-[#12304A]" />
                <p className="text-base font-semibold text-[#12304A]">No User Accounts Found</p>
                <p className="text-sm mt-1">Adjust search criteria or create an account for an eligible active staff member.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAFCFD] border-b border-[#D9E2EC] text-xs font-semibold text-[#667085] uppercase tracking-wider">
                      <th className="px-4 py-3.5">Account &amp; Staff</th>
                      <th className="px-4 py-3.5">System Role</th>
                      <th className="px-4 py-3.5">Relevant Prison</th>
                      <th className="px-4 py-3.5">Account Status</th>
                      <th className="px-4 py-3.5">2FA Status</th>
                      <th className="px-4 py-3.5">Last Login / Created</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F7F9] text-sm text-[#1F2933]">
                    {accounts.map((acc) => {
                      const isLocked = Boolean(acc.is_locked ?? (acc.locked_until && new Date(acc.locked_until) > new Date()));
                      const isStopped = ['DISABLED', 'SUSPENDED'].includes(acc.account_status);
                      return (
                        <tr key={acc.user_id} className="hover:bg-[#F9FBFC] transition-colors">
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-bold text-[#12304A]">{acc.username}</span>
                              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#12304A]/10 text-[#12304A] font-semibold">
                                {acc.user_id}
                              </span>
                              {isLocked && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-red-100 text-red-700 px-1.5 py-0.5 rounded">
                                  <Lock size={10} /> Locked
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#667085] mt-0.5">
                              {acc.full_name} · <span className="font-mono text-[#1E5A7A]">{acc.staff_id}</span> ({acc.staff_number})
                            </div>
                            <div className="text-[11px] text-[#667085]">{acc.designation}</div>
                          </td>

                          <td className="px-4 py-3.5">
                            <span className="font-medium text-[#12304A]">{ROLE_LABELS[acc.role] || acc.role}</span>
                            <div className="text-[11px] font-mono text-[#667085] mt-0.5">{acc.role}</div>
                          </td>

                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#12304A]/5 text-[#12304A]">
                              <Building2 size={13} className="text-[#1E5A7A]" />
                              {acc.prison_name || 'Unassigned'}
                            </span>
                          </td>

                          <td className="px-4 py-3.5">
                            <StatusBadge status={acc.account_status} />
                            {acc.employment_status !== 'ACTIVE' && (
                              <div className="text-[10px] text-red-600 mt-1 font-medium">Staff {acc.employment_status}</div>
                            )}
                          </td>

                          <td className="px-4 py-3.5">
                            {acc.two_factor_enabled ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full w-fit">
                                <ShieldCheck size={12} /> Active TOTP
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full w-fit">
                                <ShieldAlert size={12} /> Unenrolled
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-3.5 text-xs text-[#667085]">
                            <div>Last: {acc.last_login ? new Date(acc.last_login).toLocaleString() : 'Never'}</div>
                            <div className="text-[11px] text-gray-400">
                              Created: {acc.created_at ? new Date(acc.created_at).toLocaleDateString() : '—'}
                            </div>
                          </td>

                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleViewAccount(acc.user_id)}
                                className="p-1.5 rounded-lg border border-[#D9E2EC] text-[#12304A] hover:bg-gray-100"
                                title="View Account"
                              >
                                <Eye size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenEditAccount(acc)}
                                className="p-1.5 rounded-lg border border-[#D9E2EC] text-[#12304A] hover:bg-gray-100"
                                title="Edit Account"
                              >
                                <Edit2 size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => { setRoleModalUser(acc); setSelectedRole(acc.role); }}
                                className="p-1.5 rounded-lg border border-[#D9E2EC] text-[#12304A] hover:bg-gray-100"
                                title="Change System Role"
                              >
                                <KeyRound size={14} />
                              </button>

                              {isLocked && (
                                <button
                                  type="button"
                                  onClick={() => handleUnlockAccount(acc)}
                                  className="p-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100"
                                  title="Unlock Account"
                                >
                                  <Unlock size={14} />
                                </button>
                              )}

                              {(acc.account_status === 'PENDING_ACTIVATION' || acc.account_status === 'PENDING_MFA_SETUP') && (
                                <button
                                  type="button"
                                  onClick={() => handleResendActivation(acc)}
                                  className="p-1.5 rounded-lg border border-[#D9E2EC] text-[#1E5A7A] hover:bg-blue-50"
                                  title="Resend Activation Link"
                                >
                                  <Send size={14} />
                                </button>
                              )}

                              {acc.account_status === 'ACTIVE' && (
                                <button
                                  type="button"
                                  onClick={() => handleInitiatePasswordReset(acc)}
                                  className="p-1.5 rounded-lg border border-[#D9E2EC] text-[#1E5A7A] hover:bg-blue-50"
                                  title="Initiate Password Reset"
                                >
                                  <MailCheck size={14} />
                                </button>
                              )}

                              {acc.two_factor_enabled && (
                                <button
                                  type="button"
                                  onClick={() => handleResetMfa(acc)}
                                  className="p-1.5 rounded-lg border border-[#D9E2EC] text-amber-700 hover:bg-amber-50"
                                  title="Reset 2FA"
                                >
                                  <ShieldAlert size={14} />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleSuspendOrActivate(acc)}
                                className={`p-1.5 rounded-lg border transition-colors ${
                                  isStopped
                                    ? 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                                    : 'border-orange-300 text-orange-600 hover:bg-orange-50'
                                }`}
                                title={isStopped ? 'Activate Account' : 'Suspend Account'}
                              >
                                {isStopped ? <UserCheck size={14} /> : <PauseCircle size={14} />}
                              </button>

                              {acc.account_status !== 'DISABLED' && (
                                <button
                                  type="button"
                                  onClick={() => handleDeactivateAccount(acc)}
                                  className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                                  title="Deactivate Account"
                                >
                                  <Ban size={14} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#D9E2EC] bg-[#FAFCFD]">
                <p className="text-xs text-[#667085]">
                  Showing {((pagination.page - 1) * 10) + 1} to {Math.min(pagination.page * 10, pagination.total)} of {pagination.total} accounts
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => fetchAccounts(pagination.page - 1)}
                    disabled={pagination.page <= 1}
                    className="p-1.5 rounded-lg border border-[#D9E2EC] disabled:opacity-40 hover:bg-white text-[#12304A]"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-xs font-medium text-[#12304A] px-2">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    onClick={() => fetchAccounts(pagination.page + 1)}
                    disabled={pagination.page >= pagination.totalPages}
                    className="p-1.5 rounded-lg border border-[#D9E2EC] disabled:opacity-40 hover:bg-white text-[#12304A]"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      ) : activeView === 'locked' ? (
        /* Locked Accounts Recovery View (Section 3) */
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#12304A]">Accounts Temporarily Locked by Failed Login Attempts</h2>
              <p className="text-xs text-[#667085] mt-0.5">
                Unlocking resets failed login attempts and clears lockout timestamps without altering passwords, roles, or 2FA secrets.
              </p>
            </div>
            <button
              type="button"
              onClick={loadLockedAccounts}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D9E2EC] text-xs font-semibold text-[#12304A] hover:bg-gray-50 self-start sm:self-auto"
            >
              <RefreshCw size={14} /> Refresh Locked List
            </button>
          </div>

          <div className="bg-white rounded-xl border border-[#D9E2EC] shadow-sm overflow-hidden">
            {lockedAccounts.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#667085]">
                <ShieldCheck size={34} className="mx-auto mb-2 text-emerald-600" />
                No user accounts are currently locked due to failed login attempts.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#FAFCFD] border-b border-[#D9E2EC] text-xs font-semibold text-[#667085] uppercase tracking-wider">
                      <th className="px-4 py-3">Username</th>
                      <th className="px-4 py-3">Staff Name &amp; Number</th>
                      <th className="px-4 py-3">System Role</th>
                      <th className="px-4 py-3">Relevant Prison</th>
                      <th className="px-4 py-3 text-center">Failed Attempts</th>
                      <th className="px-4 py-3">Lockout Time</th>
                      <th className="px-4 py-3">Account Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F7F9]">
                    {lockedAccounts.map((acc) => (
                      <tr key={acc.user_id} className="hover:bg-[#F9FBFC]">
                        <td className="px-4 py-3 font-mono font-bold text-[#12304A]">
                          {acc.username}
                          <div className="text-[11px] font-normal text-[#667085]">{acc.user_id}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#12304A]">{acc.full_name}</div>
                          <div className="text-xs font-mono text-[#1E5A7A]">{acc.staff_number}</div>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-[#12304A]">
                          {ROLE_LABELS[acc.role] || acc.role}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#12304A]">{acc.prison_name || 'Unassigned'}</td>
                        <td className="px-4 py-3 text-center">
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
                            {acc.failed_login_attempts}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#667085]">
                          {acc.locked_until ? new Date(acc.locked_until).toLocaleString() : '—'}
                        </td>
                        <td className="px-4 py-3"><StatusBadge status={acc.account_status} /></td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleUnlockAccount(acc)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#12304A] text-white hover:bg-[#1E5A7A] text-xs font-semibold transition-colors"
                          >
                            <Unlock size={13} /> Unlock Account
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Eligible Active Staff Without Login Accounts */
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
              <input
                type="text"
                value={eligibleSearch}
                onChange={(e) => setEligibleSearch(e.target.value)}
                placeholder="Search eligible active staff by ID, number, name, designation, or department..."
                className="w-full pl-10 pr-3.5 py-2 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8]"
              />
            </div>
            <button
              type="button"
              onClick={loadEligibleStaff}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D9E2EC] text-xs font-semibold text-[#12304A] hover:bg-gray-50"
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          <div className="bg-white rounded-xl border border-[#D9E2EC] shadow-sm overflow-hidden">
            {eligibleStaff.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#667085]">
                No eligible active staff members without a login account match your search.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#FAFCFD] border-b border-[#D9E2EC] text-xs font-semibold text-[#667085] uppercase tracking-wider">
                      <th className="px-4 py-3">Staff ID &amp; Number</th>
                      <th className="px-4 py-3">Full Name</th>
                      <th className="px-4 py-3">Designation &amp; Dept</th>
                      <th className="px-4 py-3">Relevant Prison</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F7F9]">
                    {eligibleStaff.map((s) => (
                      <tr key={s.staff_id} className="hover:bg-[#F9FBFC]">
                        <td className="px-4 py-3 font-mono text-xs">
                          <div className="font-bold text-[#12304A]">{s.staff_id}</div>
                          <div className="text-[#1E5A7A]">{s.staff_number}</div>
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#12304A]">{s.full_name}</td>
                        <td className="px-4 py-3 text-xs">
                          <div className="font-medium text-[#12304A]">{s.designation}</div>
                          <div className="text-[#667085]">{s.department}</div>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-[#12304A]">{s.prison_name || 'Unassigned'}</td>
                        <td className="px-4 py-3"><StatusBadge status={s.employment_status} /></td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenCreateModal(s.staff_id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#12304A] text-white rounded-lg text-xs font-semibold hover:bg-[#1E5A7A]"
                          >
                            <UserPlus size={14} /> Create System Account
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Account Details View (Section 9.3) */}
      {viewAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setViewAccount(null)} className="absolute right-4 top-4 text-[#667085] hover:text-[#12304A]">
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-[#12304A]">Account Details — {viewAccount.full_name}</h3>
            <p className="text-xs font-mono text-[#667085] mb-5">
              {viewAccount.user_id} · @{viewAccount.username}
            </p>

            {/* Employee Information */}
            <div className="mb-4">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#667085] mb-2">Employee Information</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC] text-xs">
                <div><span className="text-[#667085]">Staff Number:</span><div className="font-mono font-bold text-[#12304A]">{viewAccount.staff_number}</div></div>
                <div><span className="text-[#667085]">Full Name:</span><div className="font-bold text-[#12304A]">{viewAccount.full_name}</div></div>
                <div><span className="text-[#667085]">NIC:</span><div className="font-mono font-semibold text-[#12304A]">{viewAccount.NIC || '—'}</div></div>
                <div><span className="text-[#667085]">Designation:</span><div className="font-semibold text-[#12304A]">{viewAccount.designation}</div></div>
                <div><span className="text-[#667085]">Department:</span><div className="font-semibold text-[#12304A]">{viewAccount.department}</div></div>
                <div><span className="text-[#667085]">Relevant Prison:</span><div className="font-bold text-[#12304A]">{viewAccount.prison_name || 'Unassigned'}</div></div>
              </div>
            </div>

            {/* System Access Information */}
            <div className="mb-5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#667085] mb-2">System Access Information</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-[#FAFCFD] border border-[#D9E2EC] text-xs">
                <div><span className="text-[#667085]">Username:</span><div className="font-mono font-bold text-[#12304A]">{viewAccount.username}</div></div>
                <div><span className="text-[#667085]">User ID:</span><div className="font-mono font-bold text-[#12304A]">{viewAccount.user_id}</div></div>
                <div><span className="text-[#667085]">System Role:</span><div className="font-bold text-[#12304A]">{ROLE_LABELS[viewAccount.role] || viewAccount.role}</div></div>
                <div><span className="text-[#667085]">Account Status:</span><div className="mt-0.5"><StatusBadge status={viewAccount.account_status} /></div></div>
                <div><span className="text-[#667085]">2FA Status:</span><div className="font-bold text-[#12304A]">{viewAccount.two_factor_enabled ? 'Enrolled (TOTP)' : 'Unenrolled'}</div></div>
                <div><span className="text-[#667085]">Last Login:</span><div className="font-semibold text-[#12304A]">{viewAccount.last_login ? new Date(viewAccount.last_login).toLocaleString() : 'Never'}</div></div>
                <div><span className="text-[#667085]">Account Created:</span><div className="font-semibold text-[#12304A]">{viewAccount.created_at ? new Date(viewAccount.created_at).toLocaleString() : '—'}</div></div>
              </div>
            </div>

            {/* Administrative Actions */}
            <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2 text-xs">
              {viewAccount.locked_until && new Date(viewAccount.locked_until) > new Date() && (
                <button
                  type="button"
                  onClick={() => handleUnlockAccount(viewAccount)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 text-white hover:bg-amber-600 font-semibold"
                >
                  <Unlock size={13} /> Unlock Account
                </button>
              )}
              <button
                type="button"
                onClick={() => { setRoleModalUser(viewAccount); setSelectedRole(viewAccount.role); }}
                className="px-3 py-1.5 rounded-lg border border-[#D9E2EC] text-[#12304A] hover:bg-gray-50 font-semibold"
              >
                Change Role
              </button>
              {viewAccount.account_status === 'ACTIVE' && (
                <button
                  type="button"
                  onClick={() => handleInitiatePasswordReset(viewAccount)}
                  className="px-3 py-1.5 rounded-lg border border-[#D9E2EC] text-[#1E5A7A] hover:bg-blue-50 font-semibold"
                >
                  Reset Password
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSuspendOrActivate(viewAccount)}
                className={`px-3 py-1.5 rounded-lg font-semibold ${
                  ['SUSPENDED', 'DISABLED'].includes(viewAccount.account_status)
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-orange-500 text-white hover:bg-orange-600'
                }`}
              >
                {['SUSPENDED', 'DISABLED'].includes(viewAccount.account_status) ? 'Activate Account' : 'Suspend Account'}
              </button>
              {viewAccount.account_status !== 'DISABLED' && (
                <button
                  type="button"
                  onClick={() => handleDeactivateAccount(viewAccount)}
                  className="px-3 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 font-semibold"
                >
                  Deactivate Account
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create System Account for Eligible Staff */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 relative">
            <button onClick={() => setShowCreateModal(false)} className="absolute right-4 top-4 text-[#667085] hover:text-[#12304A]">
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-[#12304A] mb-1">Create System User Account</h3>
            <p className="text-xs text-[#667085] mb-4">
              Grant JMS access to an existing eligible employee and assign their security role.
            </p>

            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">
                  Select Registered Staff Member *
                </label>
                <select
                  value={newAccountData.staffId}
                  onChange={(e) => setNewAccountData((p) => ({ ...p, staffId: e.target.value }))}
                  className="w-full px-3.5 py-2.5 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8]"
                  required
                >
                  <option value="">-- Select active staff without an account --</option>
                  {eligibleStaff.map((s) => (
                    <option key={s.staff_id} value={s.staff_id}>
                      {s.full_name} ({s.staff_number} · {s.designation} · {s.prison_name || 'Unassigned'})
                    </option>
                  ))}
                </select>
              </div>

              {selectedStaffInfo && (
                <div className="p-3.5 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC] text-xs space-y-1">
                  <div className="font-bold text-[#12304A]">{selectedStaffInfo.full_name} ({selectedStaffInfo.staff_id})</div>
                  <div className="text-[#667085]">
                    Staff No: <span className="font-mono text-[#12304A]">{selectedStaffInfo.staff_number}</span> · {selectedStaffInfo.designation} ({selectedStaffInfo.department})
                  </div>
                  <div className="text-[#667085]">
                    Relevant Prison: <strong className="text-[#12304A]">{selectedStaffInfo.prison_name || 'Unassigned'}</strong>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">
                  Username *
                </label>
                <input
                  type="text"
                  value={newAccountData.username}
                  onChange={(e) => setNewAccountData((p) => ({ ...p, username: e.target.value }))}
                  className="w-full px-3.5 py-2.5 border border-[#D9E2EC] rounded-lg text-sm font-mono bg-[#FAFCFD] focus:border-[#6FB8C8]"
                  placeholder="e.g. rwickramasinghe"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">
                  System Role *
                </label>
                <select
                  value={newAccountData.role}
                  onChange={(e) => setNewAccountData((p) => ({ ...p, role: e.target.value }))}
                  className="w-full px-3.5 py-2.5 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8]"
                  required
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label} ({opt.value})</option>
                  ))}
                </select>
              </div>

              <div className="p-3 rounded-lg bg-[#6FB8C8]/10 border border-[#6FB8C8]/30 text-xs text-[#1E5A7A]">
                Initial status: <strong>PENDING_ACTIVATION</strong>. The employee receives a single-use activation link to create their password and complete Google Authenticator 2FA enrollment.
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 text-sm text-[#667085] hover:bg-gray-100 rounded-lg">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCreate}
                  className="px-5 py-2 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A] disabled:opacity-50"
                >
                  {submittingCreate ? 'Creating...' : 'Confirm & Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Account */}
      {editAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 relative">
            <button onClick={() => setEditAccountModal(null)} className="absolute right-4 top-4 text-[#667085] hover:text-[#12304A]">
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-[#12304A] mb-1">Edit User Account</h3>
            <p className="text-xs text-[#667085] mb-4">
              {editAccountModal.full_name} ({editAccountModal.user_id} · Linked Staff: {editAccountModal.staff_id})
            </p>
            <form onSubmit={handleSaveEditAccount} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">Username *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={editAccountForm.username}
                  onChange={(e) => setEditAccountForm((p) => ({ ...p, username: e.target.value }))}
                  className="w-full px-3.5 py-2.5 border border-[#D9E2EC] rounded-lg text-sm font-mono bg-[#FAFCFD]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">System Role *</label>
                <select
                  value={editAccountForm.role}
                  onChange={(e) => setEditAccountForm((p) => ({ ...p, role: e.target.value }))}
                  className="w-full px-3.5 py-2.5 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD]"
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label} ({opt.value})</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setEditAccountModal(null)} className="px-4 py-2 text-sm text-[#667085] hover:bg-gray-100 rounded-lg">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A]">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Change System Role */}
      {roleModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 relative">
            <button onClick={() => setRoleModalUser(null)} className="absolute right-4 top-4 text-[#667085] hover:text-[#12304A]">
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-[#12304A] mb-1">Change System Role</h3>
            <p className="text-xs text-[#667085] mb-4">
              Update `useraccount.role` for <strong>{roleModalUser.username}</strong> ({roleModalUser.full_name}). Existing sessions will be invalidated.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">System Role</label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD]"
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label} ({opt.value})</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => setRoleModalUser(null)} className="px-4 py-2 text-sm text-[#667085] hover:bg-gray-100 rounded-lg">
                  Cancel
                </button>
                <button onClick={handleUpdateRole} className="px-5 py-2 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A]">
                  Save Role Change
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
