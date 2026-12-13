import { useState, useEffect, useCallback, useRef } from 'react';
import {
  AlertTriangle, Plus, Search, Eye, Edit3, X, RefreshCw,
  ChevronLeft, ChevronRight, Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { officerApi } from '../../api/officerApi';
import InmateSelector from '../medical/InmateSelector';
import LoadingSpinner from '../common/LoadingSpinner';

const INCIDENT_CATEGORIES = [
  'Altercation',
  'CONTRABAND',
  'Rule Violation',
  'Security Breach',
  'Unauthorized Movement',
  'Other'
];

const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const INCIDENT_STATUSES = ['REPORTED', 'INVESTIGATING', 'UNDER_REVIEW', 'RESOLVED'];

function todayIso() {
  return new Date().toISOString().split('T')[0];
}

function nowTime() {
  return new Date().toTimeString().slice(0, 5);
}

function SeverityBadge({ severity }) {
  const styles = {
    CRITICAL: 'bg-red-100 text-red-800 border-red-200',
    HIGH: 'bg-orange-100 text-orange-800 border-orange-200',
    MEDIUM: 'bg-amber-100 text-amber-800 border-amber-200',
    LOW: 'bg-slate-100 text-slate-700 border-slate-200'
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${styles[severity] || styles.LOW}`}>
      {severity || 'LOW'}
    </span>
  );
}

function StatusBadge({ status }) {
  const styles = {
    RESOLVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    INVESTIGATING: 'bg-amber-100 text-amber-800 border-amber-200',
    UNDER_REVIEW: 'bg-blue-100 text-blue-800 border-blue-200',
    REPORTED: 'bg-slate-100 text-slate-700 border-slate-200'
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${styles[status] || styles.REPORTED}`}>
      {status || 'REPORTED'}
    </span>
  );
}

function createEmptyForm() {
  return {
    inmate_id: '',
    incident_type: 'Altercation',
    incident_date: todayIso(),
    incident_time: nowTime(),
    location: '',
    severity: 'MEDIUM',
    incident_status: 'REPORTED',
    description: '',
    action_taken: '',
    investigation_details: '',
    remarks: ''
  };
}

export default function IncidentManagementPanel({ onChanged }) {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [statistics, setStatistics] = useState({
    total: 0,
    open: 0,
    investigating: 0,
    resolved: 0,
    bySeverity: { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 },
    byCategory: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Inmate lookup
  const [inmates, setInmates] = useState([]);
  const [loadingInmates, setLoadingInmates] = useState(false);
  const [inmatesError, setInmatesError] = useState('');
  const inmatesLoadedRef = useRef(false);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  // Modals
  const [modalMode, setModalMode] = useState(null); // 'CREATE' | 'EDIT' | 'VIEW'
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [form, setForm] = useState(() => createEmptyForm());
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const loadRecords = useCallback(async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await officerApi.getIncidents({
        search: search.trim() || undefined,
        incident_type: categoryFilter || undefined,
        severity: severityFilter || undefined,
        incident_status: statusFilter || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        page: targetPage,
        limit: 12
      });
      setRows(Array.isArray(res.data?.data) ? res.data.data : []);
      if (res.data?.pagination) setPagination(res.data.pagination);
      if (res.data?.statistics) setStatistics(res.data.statistics);
    } catch (err) {
      setError(err.message || 'Failed to load incident records.');
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter, severityFilter, statusFilter, dateFrom, dateTo]);

  const loadInmates = useCallback(async (query = '') => {
    setLoadingInmates(true);
    setInmatesError('');
    try {
      const res = await officerApi.getPrisoners({ search: query.trim() || undefined, page: 1, limit: 200 });
      const data = Array.isArray(res.data?.data) ? res.data.data : [];
      setInmates((prev) => {
        if (!query.trim()) return data;
        const map = new Map(prev.map((i) => [i.inmate_id, i]));
        data.forEach((i) => map.set(i.inmate_id, i));
        return Array.from(map.values());
      });
      inmatesLoadedRef.current = true;
    } catch (err) {
      setInmatesError(err.message || 'Failed to load prison inmates.');
    } finally {
      setLoadingInmates(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) loadRecords(page);
    });
    return () => { mounted = false; };
  }, [loadRecords, page]);

  useEffect(() => {
    if (inmatesLoadedRef.current) return undefined;
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) loadInmates('');
    });
    return () => { mounted = false; };
  }, [loadInmates]);

  const handleRetryInmates = useCallback(() => {
    loadInmates('');
  }, [loadInmates]);

  const openCreateModal = () => {
    setModalError('');
    setSelectedRecord(null);
    setForm(createEmptyForm());
    setModalMode('CREATE');
  };

  const openViewModal = (rec) => {
    setModalError('');
    setSelectedRecord(rec);
    setModalMode('VIEW');
  };

  const openEditModal = (rec) => {
    setModalError('');
    setSelectedRecord(rec);
    setForm({
      inmate_id: rec.inmate_id || '',
      incident_type: rec.incident_type || 'Altercation',
      incident_date: rec.incident_date ? String(rec.incident_date).slice(0, 10) : todayIso(),
      incident_time: rec.incident_time ? String(rec.incident_time).slice(0, 5) : nowTime(),
      location: rec.location || '',
      severity: rec.severity || 'MEDIUM',
      incident_status: rec.incident_status || 'REPORTED',
      description: rec.description || '',
      action_taken: rec.action_taken || '',
      investigation_details: rec.investigation_details || '',
      remarks: rec.remarks || ''
    });
    setModalMode('EDIT');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setModalError('');

    if (!form.incident_type.trim() || !form.location.trim() || !form.description.trim()) {
      setModalError('Category, location, and description are required.');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const payload = {
        inmate_id: form.inmate_id || null,
        incident_type: form.incident_type.trim(),
        incident_date: form.incident_date || undefined,
        incident_time: form.incident_time || undefined,
        location: form.location.trim(),
        severity: form.severity,
        incident_status: form.incident_status,
        description: form.description.trim(),
        action_taken: form.action_taken.trim() || null,
        investigation_details: form.investigation_details.trim() || null,
        remarks: form.remarks.trim() || null
      };

      if (modalMode === 'EDIT' && selectedRecord?.incident_id) {
        await officerApi.updateIncident(selectedRecord.incident_id, payload);
        toast.success(`Incident ${selectedRecord.incident_id} updated.`);
      } else {
        const res = await officerApi.createIncident(payload);
        const createdId = res.data?.data?.incident_id || '';
        toast.success(`Incident ${createdId} saved to database.`);
      }

      setModalMode(null);
      await loadRecords(modalMode === 'EDIT' ? page : 1);
      if (modalMode === 'CREATE') setPage(1);
      if (onChanged) onChanged();
    } catch (err) {
      setModalError(err.message || 'Failed to save incident record.');
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#D9E2EC]">
        <div>
          <h3 className="font-bold text-lg text-[#12304A] flex items-center gap-2">
            <AlertTriangle size={19} className="text-red-600" />
            Incident Management
          </h3>
          <p className="text-xs text-[#667085]">
            Record, search, view, and update security and operational incidents within your assigned prison.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadRecords(page)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#D9E2EC] rounded-lg text-[#12304A] hover:bg-[#F4F7F9]"
          >
            <RefreshCw size={13} /> Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg"
          >
            <Plus size={14} /> Record New Incident
          </button>
        </div>
      </div>

      {/* Real Database Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC]">
          <span className="text-[10px] font-bold text-[#667085] uppercase">Total Incidents</span>
          <div className="mt-1 text-2xl font-bold text-[#12304A]">{statistics.total}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC]">
          <span className="text-[10px] font-bold text-[#667085] uppercase">Open / Ongoing</span>
          <div className="mt-1 text-2xl font-bold text-amber-700">{statistics.open}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC]">
          <span className="text-[10px] font-bold text-[#667085] uppercase">Resolved</span>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{statistics.resolved}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC]">
          <span className="text-[10px] font-bold text-[#667085] uppercase">High / Critical</span>
          <div className="mt-1 text-2xl font-bold text-red-700">
            {(statistics.bySeverity?.HIGH || 0) + (statistics.bySeverity?.CRITICAL || 0)}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC] col-span-2 sm:col-span-4 lg:col-span-1">
          <span className="text-[10px] font-bold text-[#667085] uppercase">Categories</span>
          <div className="mt-1 text-2xl font-bold text-[#1E5A7A]">{statistics.byCategory?.length || 0}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 bg-[#F4F7F9]/70 p-3.5 rounded-xl border border-[#D9E2EC]">
        <div className="relative lg:col-span-2">
          <Search size={14} className="absolute left-2.5 top-2.5 text-[#667085]" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search ID, reference, inmate name/no, location..."
            className="w-full pl-8 pr-3 py-2 text-xs border border-[#D9E2EC] rounded-lg bg-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className="py-2 px-2.5 text-xs border border-[#D9E2EC] rounded-lg bg-white"
        >
          <option value="">All Categories</option>
          {INCIDENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={severityFilter}
          onChange={(e) => { setSeverityFilter(e.target.value); setPage(1); }}
          className="py-2 px-2.5 text-xs border border-[#D9E2EC] rounded-lg bg-white"
        >
          <option value="">All Severities</option>
          {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="py-2 px-2.5 text-xs border border-[#D9E2EC] rounded-lg bg-white"
        >
          <option value="">All Statuses</option>
          {INCIDENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="flex items-center gap-1">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="w-full py-2 px-1.5 text-[11px] border border-[#D9E2EC] rounded-lg bg-white"
            title="From Date"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="w-full py-2 px-1.5 text-[11px] border border-[#D9E2EC] rounded-lg bg-white"
            title="To Date"
          />
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="py-10 flex justify-center"><LoadingSpinner /></div>
      ) : rows.length > 0 ? (
        <div className="border border-[#D9E2EC] rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F7F9] text-[#667085] font-semibold border-b border-[#D9E2EC]">
              <tr>
                <th className="p-3">Reference</th>
                <th className="p-3">Date / Time</th>
                <th className="p-3">Category</th>
                <th className="p-3">Inmate</th>
                <th className="p-3">Location</th>
                <th className="p-3">Severity</th>
                <th className="p-3">Action Taken</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((inc) => (
                <tr key={inc.incident_id} className="hover:bg-slate-50">
                  <td className="p-3 font-mono font-semibold text-[#12304A] whitespace-nowrap">
                    {inc.incident_code || inc.incident_id}
                  </td>
                  <td className="p-3 text-[#667085] whitespace-nowrap">
                    <div>{inc.incident_date}</div>
                    <div className="text-[10px]">{inc.incident_time}</div>
                  </td>
                  <td className="p-3 font-medium text-[#1F2933]">{inc.incident_type}</td>
                  <td className="p-3">
                    {inc.inmate_name ? (
                      <>
                        <div className="font-semibold text-[#1F2933]">{inc.inmate_name}</div>
                        <div className="text-[10px] font-mono text-[#667085]">{inc.inmate_number}</div>
                      </>
                    ) : (
                      <span className="text-[#667085]">General Facility</span>
                    )}
                  </td>
                  <td className="p-3 text-[#667085]">{inc.location || '—'}</td>
                  <td className="p-3"><SeverityBadge severity={inc.severity} /></td>
                  <td className="p-3 max-w-[180px] truncate text-[#1F2933]" title={inc.action_taken || ''}>
                    {inc.action_taken || '—'}
                  </td>
                  <td className="p-3"><StatusBadge status={inc.incident_status} /></td>
                  <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => openViewModal(inc)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold border border-[#D9E2EC] rounded text-[#12304A] hover:bg-slate-100"
                    >
                      <Eye size={12} /> View
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(inc)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-[#12304A] text-white rounded hover:bg-[#1E5A7A]"
                    >
                      <Edit3 size={12} /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-8 text-center rounded-xl border border-dashed border-[#D9E2EC] text-xs text-[#667085]">
          No incident records matched your current filters.
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#667085]">
          <span>Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)</span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 border border-[#D9E2EC] rounded disabled:opacity-40"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              className="px-2.5 py-1 border border-[#D9E2EC] rounded disabled:opacity-40"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {(modalMode === 'CREATE' || modalMode === 'EDIT') && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl border border-[#D9E2EC]">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9E2EC]">
              <h3 className="font-bold text-base text-[#12304A]">
                {modalMode === 'EDIT'
                  ? `Edit Incident (${selectedRecord?.incident_id})`
                  : 'Record New Incident'}
              </h3>
              <button type="button" onClick={() => setModalMode(null)} className="text-[#667085] hover:text-[#12304A]">
                <X size={18} />
              </button>
            </div>

            {modalError && (
              <div className="mt-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Related Inmate (Optional)</label>
                <InmateSelector
                  inmates={inmates}
                  value={form.inmate_id}
                  onChange={(id) => setForm((f) => ({ ...f, inmate_id: id }))}
                  loading={loadingInmates}
                  error={inmatesError}
                  onRetry={handleRetryInmates}
                  onSearchRemote={loadInmates}
                  placeholder="Select inmate involved (leave blank for facility incident)..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Category *</label>
                  <select
                    required
                    value={form.incident_type}
                    onChange={(e) => setForm((f) => ({ ...f, incident_type: e.target.value }))}
                    className="w-full py-2 px-2.5 border border-[#D9E2EC] rounded-lg"
                  >
                    {INCIDENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Severity *</label>
                  <select
                    required
                    value={form.severity}
                    onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value }))}
                    className="w-full py-2 px-2.5 border border-[#D9E2EC] rounded-lg"
                  >
                    {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Status *</label>
                  <select
                    required
                    value={form.incident_status}
                    onChange={(e) => setForm((f) => ({ ...f, incident_status: e.target.value }))}
                    className="w-full py-2 px-2.5 border border-[#D9E2EC] rounded-lg"
                  >
                    {INCIDENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Date</label>
                  <input
                    type="date"
                    value={form.incident_date}
                    onChange={(e) => setForm((f) => ({ ...f, incident_date: e.target.value }))}
                    className="w-full py-2 px-2.5 border border-[#D9E2EC] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Time</label>
                  <input
                    type="time"
                    value={form.incident_time}
                    onChange={(e) => setForm((f) => ({ ...f, incident_time: e.target.value }))}
                    className="w-full py-2 px-2.5 border border-[#D9E2EC] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Location *</label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                    placeholder="e.g., Block B, Cell B-12"
                    className="w-full py-2 px-2.5 border border-[#D9E2EC] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Description *</label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Describe the incident accurately..."
                  className="w-full py-2 px-2.5 border border-[#D9E2EC] rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Action Taken</label>
                <textarea
                  rows={2}
                  value={form.action_taken}
                  onChange={(e) => setForm((f) => ({ ...f, action_taken: e.target.value }))}
                  placeholder="Document immediate action taken..."
                  className="w-full py-2 px-2.5 border border-[#D9E2EC] rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Investigation Details</label>
                <textarea
                  rows={2}
                  value={form.investigation_details}
                  onChange={(e) => setForm((f) => ({ ...f, investigation_details: e.target.value }))}
                  placeholder="Investigation findings, statements, or review notes..."
                  className="w-full py-2 px-2.5 border border-[#D9E2EC] rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Remarks</label>
                <input
                  type="text"
                  value={form.remarks}
                  onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))}
                  placeholder="Additional remarks (optional)"
                  className="w-full py-2 px-2.5 border border-[#D9E2EC] rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E2EC]">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 border border-[#D9E2EC] rounded-lg text-[#12304A] font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-semibold disabled:opacity-50"
                >
                  {submitting && <Loader2 size={13} className="animate-spin" />}
                  {modalMode === 'EDIT' ? 'Save Changes' : 'Submit Incident'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW DETAILS MODAL */}
      {modalMode === 'VIEW' && selectedRecord && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl border border-[#D9E2EC] space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9E2EC]">
              <div>
                <h3 className="font-bold text-base text-[#12304A]">Incident Details</h3>
                <p className="font-mono text-[#667085]">{selectedRecord.incident_code || selectedRecord.incident_id}</p>
              </div>
              <button type="button" onClick={() => setModalMode(null)} className="text-[#667085] hover:text-[#12304A]">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#F4F7F9] p-4 rounded-xl border border-[#D9E2EC]">
              <div><span className="text-[#667085] block">Category</span><strong className="text-[#12304A]">{selectedRecord.incident_type}</strong></div>
              <div><span className="text-[#667085] block">Date / Time</span><strong>{selectedRecord.incident_date} {selectedRecord.incident_time}</strong></div>
              <div><span className="text-[#667085] block">Location</span><strong>{selectedRecord.location || '—'}</strong></div>
              <div><span className="text-[#667085] block">Severity</span><SeverityBadge severity={selectedRecord.severity} /></div>
              <div><span className="text-[#667085] block">Status</span><StatusBadge status={selectedRecord.incident_status} /></div>
              <div>
                <span className="text-[#667085] block">Inmate</span>
                <strong>{selectedRecord.inmate_name ? `${selectedRecord.inmate_name} (${selectedRecord.inmate_number})` : 'General Facility'}</strong>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3 rounded-lg border border-[#D9E2EC]">
                <span className="text-[10px] font-bold uppercase text-[#667085] block mb-1">Description</span>
                <p className="text-[#1F2933] whitespace-pre-wrap">{selectedRecord.description || '—'}</p>
              </div>
              <div className="p-3 rounded-lg border border-[#D9E2EC]">
                <span className="text-[10px] font-bold uppercase text-[#667085] block mb-1">Action Taken</span>
                <p className="text-[#1F2933] whitespace-pre-wrap">{selectedRecord.action_taken || '—'}</p>
              </div>
              <div className="p-3 rounded-lg border border-[#D9E2EC]">
                <span className="text-[10px] font-bold uppercase text-[#667085] block mb-1">Investigation Details</span>
                <p className="text-[#1F2933] whitespace-pre-wrap">{selectedRecord.investigation_details || '—'}</p>
              </div>
              <div className="p-3 rounded-lg border border-[#D9E2EC]">
                <span className="text-[10px] font-bold uppercase text-[#667085] block mb-1">Remarks / Recorder Note</span>
                <p className="text-[#1F2933] whitespace-pre-wrap">{selectedRecord.remarks || '—'}</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E2EC]">
              <button
                type="button"
                onClick={() => openEditModal(selectedRecord)}
                className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold hover:bg-[#1E5A7A]"
              >
                Edit Record
              </button>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-4 py-2 border border-[#D9E2EC] rounded-lg text-[#12304A] font-semibold hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
