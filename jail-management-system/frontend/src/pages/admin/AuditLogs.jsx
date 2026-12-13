import { useState, useEffect, useCallback } from 'react';
import { dashboardApi } from '../../api/dashboardApi';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  ClipboardList, Search, RefreshCw, ChevronLeft, ChevronRight, AlertCircle
} from 'lucide-react';
import { ROLE_LABELS } from '../../utils/constants';

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [actionTypes, setActionTypes] = useState([]);
  const [search, setSearch] = useState('');
  const [actionType, setActionType] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLogs = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardApi.getAuditLogs({
        search: search.trim() || undefined,
        actionType: actionType || undefined,
        page,
        limit: 20
      });
      if (res.data?.success) {
        setLogs(res.data.data || []);
        setActionTypes(res.data.actionTypes || []);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      setError(err.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [search, actionType]);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) fetchLogs(1);
    });
    return () => { mounted = false; };
  }, [fetchLogs]);

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#12304A]">System Audit Logs</h1>
        <p className="text-sm text-[#667085] mt-1">
          Centralized tamper-evident history of staff administration, user account lifecycle, authorization, and security events
        </p>
      </div>

      <div className="bg-white rounded-xl border border-[#D9E2EC] p-4 mb-6 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="flex-1 relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by log ID, action, username, staff name, or event metadata..."
            className="w-full pl-10 pr-3.5 py-2 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8]"
          />
        </div>

        <select
          value={actionType}
          onChange={(e) => setActionType(e.target.value)}
          className="px-3.5 py-2 border border-[#D9E2EC] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933]"
        >
          <option value="">All Event Types</option>
          {actionTypes.map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => { setSearch(''); setActionType(''); }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D9E2EC] rounded-lg text-sm text-[#667085] hover:text-[#12304A] hover:bg-gray-50"
        >
          <RefreshCw size={15} /> Reset
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm mb-6">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-[#D9E2EC] shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16"><LoadingSpinner text="Loading audit logs..." /></div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center text-[#667085]">
            <ClipboardList size={36} className="mx-auto mb-3 opacity-30 text-[#12304A]" />
            <p className="text-base font-semibold text-[#12304A]">No Audit Records Found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAFCFD] border-b border-[#D9E2EC] uppercase tracking-wider text-[#667085] font-semibold">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Log ID</th>
                  <th className="px-4 py-3">Action Type</th>
                  <th className="px-4 py-3">Acting User</th>
                  <th className="px-4 py-3">IP Address</th>
                  <th className="px-4 py-3">Metadata Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F7F9] text-[#1F2933]">
                {logs.map((log) => (
                  <tr key={log.log_id} className="hover:bg-[#F9FBFC]">
                    <td className="px-4 py-3 whitespace-nowrap text-[#667085]">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-[#12304A]">{log.log_id}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-[#12304A]/8 text-[#12304A] font-mono font-semibold">
                        {log.action_type}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {log.username ? (
                        <div>
                          <span className="font-semibold text-[#12304A]">{log.full_name || log.username}</span>
                          <div className="text-[11px] text-[#667085]">
                            @{log.username} · {ROLE_LABELS[log.role] || log.role}
                          </div>
                        </div>
                      ) : (
                        <span className="text-gray-400">System / Anonymous</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#667085]">{log.ip_address || '—'}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#475569] max-w-md break-words">
                      {log.details || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#D9E2EC] bg-[#FAFCFD]">
            <p className="text-xs text-[#667085]">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} events)
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchLogs(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="p-1.5 rounded-lg border border-[#D9E2EC] disabled:opacity-40 hover:bg-white text-[#12304A]"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => fetchLogs(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="p-1.5 rounded-lg border border-[#D9E2EC] disabled:opacity-40 hover:bg-white text-[#12304A]"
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
