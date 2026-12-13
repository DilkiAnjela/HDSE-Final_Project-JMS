import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { staffApi } from '../../api/staffApi';
import { prisonApi } from '../../api/prisonApi';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import {
  Users, Plus, Search, Edit2, Eye, UserPlus, UserX, Building2,
  ChevronLeft, ChevronRight, RefreshCw, Mail, Phone, Shield, X,
  AlertCircle, CheckCircle2, UserCheck, UserMinus
} from 'lucide-react';
import { DEPARTMENT_OPTIONS, DESIGNATION_OPTIONS, ROLE_LABELS } from '../../utils/constants';

export default function StaffList() {
  const [staffList, setStaffList] = useState([]);
  const [prisons, setPrisons] = useState([]);
  const [summary, setSummary] = useState({
    totalStaff: 0,
    activeStaff: 0,
    inactiveStaff: 0,
    suspendedStaff: 0,
    withoutAccountCount: 0,
    withActiveAccountCount: 0
  });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [prisonFilter, setPrisonFilter] = useState('');
  const [department, setDepartment] = useState('');
  const [designation, setDesignation] = useState('');
  const [status, setStatus] = useState('');
  const [accountAvailability, setAccountAvailability] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [selectedStaff, setSelectedStaff] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null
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

  const fetchStaff = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await staffApi.getAll({
        search: search.trim() || undefined,
        prison_id: prisonFilter || undefined,
        department: department || undefined,
        designation: designation || undefined,
        status: status || undefined,
        accountAvailability: accountAvailability || undefined,
        page,
        limit: 10
      });
      if (res.data.success) {
        setStaffList(res.data.data || []);
        if (res.data.summary) setSummary(res.data.summary);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      setError(err.message || 'Failed to load staff directory');
    } finally {
      setLoading(false);
    }
  }, [search, prisonFilter, department, designation, status, accountAvailability]);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) fetchStaff(1);
    });
    return () => { mounted = false; };
  }, [fetchStaff]);

  const handleViewStaff = async (staffId) => {
    try {
      const res = await staffApi.getById(staffId);
      if (res.data?.success) {
        setSelectedStaff(res.data.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to retrieve staff details');
    }
  };

  const handleDeactivateStaff = (staff) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Deactivate Staff Member',
      message: `Deactivating ${staff.full_name} (${staff.staff_number}) will preserve all historical and audit records while changing their employment status to INACTIVE and immediately revoking any linked JMS login access. Continue?`,
      onConfirm: async () => {
        setConfirmDialog((p) => ({ ...p, isOpen: false }));
        setError('');
        setSuccess('');
        try {
          const res = await staffApi.deactivate(staff.staff_id);
          if (res.data?.success) {
            setSuccess(`Staff member "${staff.full_name}" (${staff.staff_id}) deactivated safely.`);
            fetchStaff(pagination.page);
          }
        } catch (err) {
          setError(err.message || 'Failed to deactivate staff member');
        }
      }
    });
  };

  const handleResetFilters = () => {
    setSearch('');
    setPrisonFilter('');
    setDepartment('');
    setDesignation('');
    setStatus('');
    setAccountAvailability('');
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#12304A]">Staff Management</h1>
          <p className="text-sm text-[#667085] mt-1">
            Centralized prison staff registry across all correctional institutions in Sri Lanka
          </p>
        </div>
        <Link
          to="/admin/staff/add"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A] transition-colors shadow-sm self-start md:self-auto"
        >
          <Plus size={18} /> Add Staff
        </Link>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-[#667085]">Total Staff</span>
            <Users size={16} className="text-[#12304A]" />
          </div>
          <p className="text-2xl font-bold text-[#12304A] mt-2">{summary.totalStaff}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-[#667085]">Active Staff</span>
            <UserCheck size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">{summary.activeStaff}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-[#667085]">Inactive Staff</span>
            <UserMinus size={16} className="text-slate-500" />
          </div>
          <p className="text-2xl font-bold text-[#1F2933] mt-2">{summary.inactiveStaff}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-[#667085]">Without System Account</span>
            <UserPlus size={16} className="text-[#1E5A7A]" />
          </div>
          <p className="text-2xl font-bold text-[#1E5A7A] mt-2">{summary.withoutAccountCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-[#667085]">With Active Account</span>
            <Shield size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">{summary.withActiveAccountCount || 0}</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 mb-6 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by staff ID, staff number, name, NIC, or email..."
              className="w-full pl-10 pr-3.5 py-2 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8] transition-all"
            />
          </div>

          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[#667085] hover:text-[#12304A] border border-[#D9E2EC] rounded-lg hover:bg-gray-50 text-sm self-start md:self-auto"
          >
            <RefreshCw size={15} /> Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={prisonFilter}
            onChange={(e) => setPrisonFilter(e.target.value)}
            className="px-3 py-2 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933] focus:border-[#6FB8C8]"
          >
            <option value="">All Prisons</option>
            {prisons.map((p) => (
              <option key={p.prison_id} value={p.prison_id}>
                {p.prison_name}
              </option>
            ))}
            <option value="UNASSIGNED">Unassigned Prison</option>
          </select>

          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="px-3 py-2 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933] focus:border-[#6FB8C8]"
          >
            <option value="">All Departments</option>
            {DEPARTMENT_OPTIONS.map((dept) => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>

          <select
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            className="px-3 py-2 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933] focus:border-[#6FB8C8]"
          >
            <option value="">All Designations</option>
            {DESIGNATION_OPTIONS.map((desig) => (
              <option key={desig} value={desig}>{desig}</option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933] focus:border-[#6FB8C8]"
          >
            <option value="">All Employment Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="SUSPENDED">Suspended</option>
          </select>

          <select
            value={accountAvailability}
            onChange={(e) => setAccountAvailability(e.target.value)}
            className="px-3 py-2 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933] focus:border-[#6FB8C8]"
          >
            <option value="">All JMS Account Statuses</option>
            <option value="NO_ACCOUNT">No System Account</option>
            <option value="ACTIVE">Active Account</option>
            <option value="SUSPENDED">Suspended Account</option>
            <option value="DISABLED">Deactivated Account</option>
            <option value="LOCKED">Locked Account</option>
            <option value="PENDING_ACTIVATION">Pending Activation</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-2 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm mb-6">
          <div className="flex items-center gap-2"><AlertCircle size={17} /><span>{error}</span></div>
          <button onClick={() => setError('')}><X size={16} /></button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm mb-6">
          <div className="flex items-center gap-2"><CheckCircle2 size={17} /><span>{success}</span></div>
          <button onClick={() => setSuccess('')}><X size={16} /></button>
        </div>
      )}

      {/* Staff Table */}
      <div className="bg-white rounded-xl border border-[#D9E2EC] shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16">
            <LoadingSpinner text="Retrieving staff directory..." />
          </div>
        ) : staffList.length === 0 ? (
          <div className="py-16 text-center text-[#667085]">
            <Users size={36} className="mx-auto mb-3 opacity-30 text-[#12304A]" />
            <p className="text-base font-semibold text-[#12304A]">No Staff Members Found</p>
            <p className="text-sm mt-1">Try adjusting your search criteria or register a new staff member.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFCFD] border-b border-[#D9E2EC] text-xs font-semibold text-[#667085] uppercase tracking-wider">
                  <th className="px-4 py-3.5">Staff Identity</th>
                  <th className="px-4 py-3.5">Designation &amp; Dept</th>
                  <th className="px-4 py-3.5">Relevant Prison</th>
                  <th className="px-4 py-3.5">Contact</th>
                  <th className="px-4 py-3.5">Employment</th>
                  <th className="px-4 py-3.5">Login Account</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F7F9] text-sm text-[#1F2933]">
                {staffList.map((s) => (
                  <tr key={s.staff_id} className="hover:bg-[#F9FBFC] transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[#12304A]">{s.full_name}</div>
                      <div className="text-xs text-[#667085] mt-0.5">
                        <span className="font-mono font-semibold text-[#12304A]">{s.staff_id}</span> ·{' '}
                        <span className="font-mono text-[#1E5A7A]">{s.staff_number}</span> · NIC: {s.NIC}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-[#12304A]">{s.designation}</div>
                      <div className="text-xs text-[#667085] mt-0.5">{s.department}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      {s.prison_name ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#12304A]/5 text-[#12304A]">
                          <Building2 size={13} className="text-[#1E5A7A]" />
                          {s.prison_name}
                        </span>
                      ) : (
                        <span className="text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded">Not Assigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {s.email ? (
                        <div className="flex items-center gap-1.5 text-xs text-[#1F2933]">
                          <Mail size={13} className="text-[#6FB8C8]" /> {s.email}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">No email</span>
                      )}
                      {s.phone && (
                        <div className="flex items-center gap-1.5 text-xs text-[#667085] mt-1">
                          <Phone size={13} className="text-[#6FB8C8]" /> {s.phone}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={s.employment_status} />
                    </td>
                    <td className="px-4 py-3.5">
                      {s.user_id ? (
                        <div>
                          <div className="flex items-center gap-1.5">
                            <Shield size={13} className="text-emerald-600" />
                            <span className="font-mono text-xs font-semibold text-[#12304A]">{s.username}</span>
                          </div>
                          <div className="text-[11px] text-[#667085] mt-0.5">
                            {ROLE_LABELS[s.role] || s.role}
                          </div>
                          <div className="mt-1">
                            {(s.lockout_remaining_seconds !== undefined ? Number(s.lockout_remaining_seconds) > 0 : (s.locked_until && new Date(s.locked_until) > new Date())) ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-red-700 border border-red-200">
                                Locked Account
                              </span>
                            ) : (
                              <StatusBadge status={s.account_status} />
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-[#667085] border border-slate-200">
                          No System Account
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleViewStaff(s.staff_id)}
                          className="p-1.5 rounded-lg border border-[#D9E2EC] text-[#12304A] hover:bg-gray-100 transition-colors"
                          title="View Staff Details"
                        >
                          <Eye size={15} />
                        </button>
                        <Link
                          to={`/admin/staff/edit/${s.staff_id}`}
                          className="p-1.5 rounded-lg border border-[#D9E2EC] text-[#12304A] hover:bg-gray-100 transition-colors"
                          title="Edit Staff Details"
                        >
                          <Edit2 size={15} />
                        </Link>
                        {s.employment_status !== 'INACTIVE' && (
                          <button
                            type="button"
                            onClick={() => handleDeactivateStaff(s)}
                            className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                            title="Deactivate Staff Member"
                          >
                            <UserX size={15} />
                          </button>
                        )}
                        {!s.user_id && s.employment_status === 'ACTIVE' && (
                          <Link
                            to="/admin/accounts"
                            state={{ selectedStaffId: s.staff_id }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#12304A] text-white hover:bg-[#1E5A7A] text-xs font-semibold transition-colors"
                            title="Create System Account"
                          >
                            <UserPlus size={14} /> Create System Account
                          </Link>
                        )}
                        {s.user_id && (
                          <Link
                            to="/admin/accounts"
                            state={{ manageUserId: s.user_id, searchUsername: s.username }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#1E5A7A]/30 bg-[#6FB8C8]/15 text-[#12304A] hover:bg-[#6FB8C8]/30 text-xs font-semibold transition-colors"
                            title="Manage User Account"
                          >
                            <Shield size={14} /> Manage Account
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#D9E2EC] bg-[#FAFCFD]">
            <p className="text-xs text-[#667085]">
              Showing {((pagination.page - 1) * 10) + 1} to {Math.min(pagination.page * 10, pagination.total)} of {pagination.total} staff members
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchStaff(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="p-1.5 rounded-lg border border-[#D9E2EC] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white text-[#12304A]"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs font-medium text-[#12304A] px-2">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                onClick={() => fetchStaff(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="p-1.5 rounded-lg border border-[#D9E2EC] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white text-[#12304A]"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Staff Detail Modal */}
      {selectedStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedStaff(null)}
              className="absolute right-4 top-4 text-[#667085] hover:text-[#12304A]"
            >
              <X size={20} />
            </button>
            <h3 className="text-lg font-bold text-[#12304A]">{selectedStaff.full_name}</h3>
            <p className="text-xs text-[#667085] font-mono mb-4">
              {selectedStaff.staff_id} · {selectedStaff.staff_number} · NIC: {selectedStaff.NIC}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC] text-xs mb-4">
              <div><span className="text-[#667085]">Designation:</span><div className="font-bold text-[#12304A]">{selectedStaff.designation}</div></div>
              <div><span className="text-[#667085]">Department:</span><div className="font-bold text-[#12304A]">{selectedStaff.department}</div></div>
              <div><span className="text-[#667085]">Relevant Prison:</span><div className="font-bold text-[#12304A]">{selectedStaff.prison_name || 'Unassigned'} {selectedStaff.prison_code ? `(${selectedStaff.prison_code})` : ''}</div></div>
              <div><span className="text-[#667085]">Employment Status:</span><div className="mt-0.5"><StatusBadge status={selectedStaff.employment_status} /></div></div>
              <div><span className="text-[#667085]">Date of Birth:</span><div className="font-semibold text-[#12304A]">{selectedStaff.date_of_birth ? selectedStaff.date_of_birth.split('T')[0] : '—'}</div></div>
              <div><span className="text-[#667085]">Date Joined:</span><div className="font-semibold text-[#12304A]">{selectedStaff.date_joined ? selectedStaff.date_joined.split('T')[0] : '—'}</div></div>
              <div><span className="text-[#667085]">Email:</span><div className="font-semibold text-[#12304A]">{selectedStaff.email || '—'}</div></div>
              <div><span className="text-[#667085]">Phone:</span><div className="font-semibold text-[#12304A]">{selectedStaff.phone || '—'}</div></div>
            </div>

            <div className="p-4 rounded-xl border border-[#D9E2EC] text-xs">
              <div className="font-bold uppercase tracking-wider text-[#667085] mb-2">Linked Login Account</div>
              {selectedStaff.user_id ? (
                <div className="grid grid-cols-2 gap-3">
                  <div><span className="text-[#667085]">Username:</span><div className="font-mono font-bold text-[#12304A]">{selectedStaff.username}</div></div>
                  <div><span className="text-[#667085]">System Role:</span><div className="font-bold text-[#12304A]">{ROLE_LABELS[selectedStaff.role] || selectedStaff.role}</div></div>
                  <div><span className="text-[#667085]">Account Status:</span><div className="mt-0.5"><StatusBadge status={selectedStaff.account_status} /></div></div>
                </div>
              ) : (
                <p className="text-[#667085]">No login account has been provisioned for this staff member.</p>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        variant="danger"
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((p) => ({ ...p, isOpen: false }))}
      />
    </DashboardLayout>
  );
}
