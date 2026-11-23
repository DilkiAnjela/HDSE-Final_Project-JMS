import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { staffApi } from '../../api/staffApi';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  Users, Plus, Search, Edit2, UserPlus,
  ChevronLeft, ChevronRight, RefreshCw, Mail, Phone, Shield
} from 'lucide-react';
import { DEPARTMENT_OPTIONS, ROLE_LABELS } from '../../utils/constants';

export default function StaffList() {
  const [staffList, setStaffList] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStaff = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await staffApi.getAll({
        search: search.trim(),
        department,
        status,
        page,
        limit: 10
      });
      if (res.data.success) {
        setStaffList(res.data.data);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      setError(err.message || 'Failed to load staff list');
    } finally {
      setLoading(false);
    }
  }, [search, department, status]);

  useEffect(() => {
    let ignore = false;
    staffApi.getAll({
      search: search.trim(),
      department,
      status,
      page: 1,
      limit: 10
    }).then((res) => {
      if (!ignore && res.data.success) {
        setStaffList(res.data.data);
        setPagination(res.data.pagination);
      }
    }).catch((err) => {
      if (!ignore) setError(err.message || 'Failed to load staff list');
    }).finally(() => {
      if (!ignore) setLoading(false);
    });

    return () => {
      ignore = true;
    };
  }, [search, department, status]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchStaff(1);
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#12304A]">Staff Management</h1>
          <p className="text-sm text-[#667085] mt-1">
            Maintain institutional prison personnel records and linked system credentials
          </p>
        </div>
        <Link
          to="/admin/staff/add"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A] transition-colors shadow-sm self-start md:self-auto"
        >
          <Plus size={18} /> Add New Staff
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-[#D9E2E8] p-4 mb-6 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by staff number, name, NIC, or email..."
              className="w-full pl-10 pr-3.5 py-2 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 transition-all"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-3">
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="px-3.5 py-2 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933] focus:border-[#6FB8C8] transition-all"
            >
              <option value="">All Departments</option>
              {DEPARTMENT_OPTIONS.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-3.5 py-2 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933] focus:border-[#6FB8C8] transition-all"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="SUSPENDED">Suspended</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 bg-[#1E5A7A] text-white rounded-lg text-sm font-medium hover:bg-[#12304A] transition-colors"
            >
              Search
            </button>

            <button
              type="button"
              onClick={() => { setSearch(''); setDepartment(''); setStatus(''); }}
              className="px-3 py-2 text-[#667085] hover:text-[#12304A] border border-[#D9E2E8] rounded-lg hover:bg-gray-50 text-sm"
              title="Reset filters"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm mb-6">
          {error}
        </div>
      )}

      {/* Staff Table */}
      <div className="bg-white rounded-xl border border-[#D9E2E8] shadow-sm overflow-hidden">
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
                <tr className="bg-[#FAFCFD] border-b border-[#D9E2E8] text-xs font-semibold text-[#667085] uppercase tracking-wider">
                  <th className="px-5 py-3.5">Staff Details</th>
                  <th className="px-5 py-3.5">Role & Department</th>
                  <th className="px-5 py-3.5">Contact</th>
                  <th className="px-5 py-3.5">Employment</th>
                  <th className="px-5 py-3.5">System Account</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F7F9] text-sm text-[#1F2933]">
                {staffList.map((s) => (
                  <tr key={s.staff_id} className="hover:bg-[#F9FBFC] transition-colors">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-[#12304A]">{s.full_name}</div>
                      <div className="text-xs text-[#667085] mt-0.5">
                        <span className="font-mono font-medium text-[#1E5A7A]">{s.staff_number}</span> · NIC: {s.NIC}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-medium text-[#12304A]">{s.designation}</div>
                      <div className="text-xs text-[#667085] mt-0.5">{s.department}</div>
                    </td>
                    <td className="px-5 py-4">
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
                    <td className="px-5 py-4">
                      <StatusBadge status={s.employment_status} />
                    </td>
                    <td className="px-5 py-4">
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
                            <StatusBadge status={s.account_status} />
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center text-xs text-gray-400">
                          No Account
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/admin/staff/edit/${s.staff_id}`}
                          className="p-1.5 rounded-lg border border-[#D9E2E8] text-[#12304A] hover:bg-gray-100 transition-colors"
                          title="Edit staff details"
                        >
                          <Edit2 size={15} />
                        </Link>
                        {!s.user_id && (
                          <Link
                            to="/admin/accounts"
                            state={{ selectedStaffId: s.staff_id }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#6FB8C8]/15 text-[#1E5A7A] hover:bg-[#6FB8C8]/25 text-xs font-medium transition-colors"
                            title="Create login account"
                          >
                            <UserPlus size={14} /> Add Account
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
          <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#D9E2E8] bg-[#FAFCFD]">
            <p className="text-xs text-[#667085]">
              Showing {((pagination.page - 1) * 10) + 1} to {Math.min(pagination.page * 10, pagination.total)} of {pagination.total} staff members
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchStaff(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="p-1.5 rounded-lg border border-[#D9E2E8] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white text-[#12304A]"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs font-medium text-[#12304A] px-2">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                onClick={() => fetchStaff(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="p-1.5 rounded-lg border border-[#D9E2E8] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white text-[#12304A]"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
