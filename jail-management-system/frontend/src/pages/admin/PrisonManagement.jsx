import { useState, useEffect, useCallback } from 'react';
import { prisonApi } from '../../api/prisonApi';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  Building2, Plus, Search, Edit2, Eye, X,
  AlertCircle, CheckCircle2, MapPin, Phone, Users, ChevronLeft, ChevronRight
} from 'lucide-react';

const PRISON_TYPE_OPTIONS = [
  'Maximum Security',
  'Remand Prison',
  'Closed Prison',
  'General Medium Custody',
  'Open Prison Camp'
];

const PRISON_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE', 'CLOSED'];

function createInitialPrisonForm() {
  return {
    prison_code: '',
    prison_name: '',
    prison_type: 'Maximum Security',
    address: '',
    district: '',
    contact_number: '',
    capacity: 250,
    status: 'ACTIVE'
  };
}

export default function PrisonManagement() {
  const [prisons, setPrisons] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Add / Edit Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingPrisonId, setEditingPrisonId] = useState(null);
  const [formData, setFormData] = useState(createInitialPrisonForm);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Prison Details + Linked Cells Modal State
  const [selectedPrisonDetail, setSelectedPrisonDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const fetchPrisons = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await prisonApi.getAll({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        prison_type: typeFilter || undefined,
        page,
        limit: 10
      });
      if (res.data?.success) {
        setPrisons(res.data.data || []);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      setError(err.message || 'Failed to load prison records.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter]);

  useEffect(() => {
    fetchPrisons(1);
  }, [fetchPrisons]);

  const handleOpenAdd = () => {
    setEditingPrisonId(null);
    setModalError('');
    setFormData(createInitialPrisonForm());
    setShowModal(true);
  };

  const handleOpenEdit = async (prison) => {
    setEditingPrisonId(prison.prison_id);
    setModalError('');
    setFormData({
      prison_code: prison.prison_code || '',
      prison_name: prison.prison_name || '',
      prison_type: prison.prison_type || 'Maximum Security',
      address: prison.address || '',
      district: prison.district || '',
      contact_number: prison.contact_number || '',
      capacity: prison.capacity ?? 1,
      status: prison.status || 'ACTIVE'
    });
    setShowModal(true);

    try {
      const res = await prisonApi.getById(prison.prison_id);
      if (res.data?.success && res.data.data) {
        const p = res.data.data;
        setFormData({
          prison_code: p.prison_code || '',
          prison_name: p.prison_name || '',
          prison_type: p.prison_type || 'Maximum Security',
          address: p.address || '',
          district: p.district || '',
          contact_number: p.contact_number || '',
          capacity: p.capacity ?? 1,
          status: p.status || 'ACTIVE'
        });
      }
    } catch (err) {
      setModalError(err.message || 'Failed to retrieve prison details.');
    }
  };

  const handleOpenDetails = async (prisonId) => {
    setLoadingDetail(true);
    try {
      const res = await prisonApi.getById(prisonId);
      if (res.data?.success) {
        setSelectedPrisonDetail(res.data.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load prison facility details.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    setError('');
    setSuccess('');

    const parsedCapacity = Number(formData.capacity);
    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
      setModalError('Capacity must be a positive whole number of at least 1.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        prison_code: formData.prison_code.trim() || null,
        prison_name: formData.prison_name.trim(),
        prison_type: formData.prison_type.trim(),
        address: formData.address.trim(),
        district: formData.district.trim(),
        contact_number: formData.contact_number.trim() || null,
        capacity: parsedCapacity,
        status: formData.status
      };

      const res = editingPrisonId
        ? await prisonApi.update(editingPrisonId, payload)
        : await prisonApi.create(payload);

      if (res.data?.success) {
        setSuccess(
          editingPrisonId
            ? `Prison facility "${payload.prison_name}" (${editingPrisonId}) updated successfully.`
            : `Prison facility "${payload.prison_name}" (${res.data.data?.prison_id || 'Saved'}) created successfully.`
        );
        setShowModal(false);
        setEditingPrisonId(null);
        await fetchPrisons(pagination.page);
      }
    } catch (err) {
      setModalError(err.message || 'Failed to save prison facility.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#12304A]">Prison Management</h1>
          <p className="text-sm text-[#667085] mt-1">
            Manage correctional facilities, capacity allocations, operational statuses, and linked cell inventories
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A] transition-colors shadow-sm self-start md:self-auto"
        >
          <Plus size={18} /> Add New Prison
        </button>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div className="flex items-center justify-between gap-2 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm mb-6">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')}><X size={16} /></button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl text-sm mb-6">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="flex-shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')}><X size={16} /></button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-xl border border-[#D9E2E8] p-4 mb-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by prison code, name, district, or address..."
              className="w-full pl-10 pr-3.5 py-2 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8] transition-all"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3.5 py-2 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933] focus:border-[#6FB8C8]"
            >
              <option value="">All Prison Types</option>
              {PRISON_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#1F2933] focus:border-[#6FB8C8]"
            >
              <option value="">All Statuses</option>
              {PRISON_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-xl border border-[#D9E2E8] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10"><LoadingSpinner text="Loading prison facilities..." /></div>
        ) : prisons.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#667085]">
            No prison facilities match your current filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F7F9] border-b border-[#D9E2E8] text-xs uppercase text-[#667085] font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Code / ID</th>
                  <th className="py-3.5 px-4">Prison Name &amp; Address</th>
                  <th className="py-3.5 px-4">Type &amp; District</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Occupancy / Capacity</th>
                  <th className="py-3.5 px-4">Cells</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F7F9]">
                {prisons.map((p) => (
                  <tr key={p.prison_id} className="hover:bg-[#FAFCFD] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-xs text-[#12304A]">{p.prison_code}</div>
                      <div className="text-[11px] font-mono text-[#667085]">{p.prison_id}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#12304A]">{p.prison_name}</div>
                      <div className="text-xs text-[#667085] flex items-center gap-1 mt-0.5">
                        <MapPin size={12} className="flex-shrink-0 text-[#6FB8C8]" />
                        <span>{p.address}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <div className="font-medium text-[#12304A]">{p.prison_type}</div>
                      <div className="text-[#667085]">{p.district}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#475569] font-mono">
                      {p.contact_number || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <div className="font-bold text-[#12304A]">
                        {p.currentOccupancy} / {p.capacity}
                      </div>
                      <div className="text-[11px] text-[#667085]">
                        {p.availableCapacity} available
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-[#12304A]">
                        {p.cellCount} cells
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(p.prison_id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D9E2E8] text-xs font-medium text-[#12304A] hover:bg-[#F4F7F9]"
                      >
                        <Eye size={13} /> Details
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#12304A]/5 hover:bg-[#12304A] hover:text-white text-[#12304A] text-xs font-semibold transition-colors"
                      >
                        <Edit2 size={13} /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[#D9E2E8] text-xs text-[#667085]">
            <span>Page {pagination.page} of {pagination.totalPages} ({pagination.total} facilities)</span>
            <div className="flex items-center gap-1">
              <button
                disabled={pagination.page <= 1}
                onClick={() => fetchPrisons(pagination.page - 1)}
                className="p-1.5 rounded border border-[#D9E2E8] disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchPrisons(pagination.page + 1)}
                className="p-1.5 rounded border border-[#D9E2E8] disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Prison Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D9E2E8] w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3 mb-4">
              <h3 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                <Building2 size={18} className="text-[#1E5A7A]" />
                {editingPrisonId ? `Edit Prison Facility (${editingPrisonId})` : 'Add New Prison Facility'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-[#667085] hover:text-[#12304A]">
                <X size={20} />
              </button>
            </div>

            {modalError && (
              <div className="mb-3.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle size={15} className="flex-shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">
                    Prison Code {editingPrisonId ? '*' : '(Auto if blank)'}
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    required={Boolean(editingPrisonId)}
                    value={formData.prison_code}
                    onChange={(e) => setFormData({ ...formData, prison_code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs font-mono"
                    placeholder="e.g. PRIS-GAL-05"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Prison Type *</label>
                  <select
                    required
                    value={formData.prison_type}
                    onChange={(e) => setFormData({ ...formData, prison_type: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs bg-white"
                  >
                    {PRISON_TYPE_OPTIONS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Prison Name *</label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={formData.prison_name}
                  onChange={(e) => setFormData({ ...formData, prison_name: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                  placeholder="e.g. Galle High Security Correctional Facility"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">District *</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                    placeholder="e.g. Colombo"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Contact Number</label>
                  <input
                    type="text"
                    maxLength={20}
                    value={formData.contact_number}
                    onChange={(e) => setFormData({ ...formData, contact_number: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs font-mono"
                    placeholder="e.g. +94 11 269 5211"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Address *</label>
                <input
                  type="text"
                  required
                  maxLength={255}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                  placeholder="Complete institutional street address"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Maximum Capacity *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={50000}
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Operational Status *</label>
                  <select
                    required
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs bg-white"
                  >
                    {PRISON_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-2 rounded-lg border border-[#D9E2E8] text-[#667085] hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-bold disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : (editingPrisonId ? 'Save Changes' : 'Add Prison')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Prison Details & Linked Cells Modal */}
      {selectedPrisonDetail && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D9E2E8] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#12304A]">{selectedPrisonDetail.prison_name}</h3>
                <p className="text-xs text-[#667085] font-mono">
                  {selectedPrisonDetail.prison_code} &middot; {selectedPrisonDetail.prison_id} &middot; {selectedPrisonDetail.prison_type}
                </p>
              </div>
              <button onClick={() => setSelectedPrisonDetail(null)} className="text-[#667085] hover:text-[#12304A]">
                <X size={20} />
              </button>
            </div>

            {loadingDetail ? (
              <LoadingSpinner text="Loading facility cells..." />
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-[#F4F7F9] border border-[#D9E2E8] text-xs mb-5">
                  <div>
                    <span className="text-[#667085]">District:</span>
                    <div className="font-bold text-[#12304A]">{selectedPrisonDetail.district}</div>
                  </div>
                  <div>
                    <span className="text-[#667085]">Contact:</span>
                    <div className="font-bold text-[#12304A]">{selectedPrisonDetail.contact_number || '—'}</div>
                  </div>
                  <div>
                    <span className="text-[#667085]">Occupancy:</span>
                    <div className="font-bold text-[#12304A]">
                      {selectedPrisonDetail.currentOccupancy} / {selectedPrisonDetail.capacity} ({selectedPrisonDetail.availableCapacity} free)
                    </div>
                  </div>
                  <div>
                    <span className="text-[#667085]">Status:</span>
                    <div className="mt-0.5"><StatusBadge status={selectedPrisonDetail.status} /></div>
                  </div>
                </div>

                <h4 className="text-xs font-bold uppercase tracking-wider text-[#667085] mb-2">
                  Linked Cells ({selectedPrisonDetail.cells?.length || 0})
                </h4>
                {!selectedPrisonDetail.cells?.length ? (
                  <p className="text-xs text-[#667085] py-4 text-center border border-dashed border-[#D9E2E8] rounded-xl">
                    No cells currently registered under this prison facility.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto">
                    {selectedPrisonDetail.cells.map((c) => (
                      <div key={c.cell_id} className="p-3 rounded-lg border border-[#E2E8F0] bg-[#FAFCFD] text-xs">
                        <div className="flex items-center justify-between font-bold text-[#12304A]">
                          <span>{c.block} &middot; {c.cell_number}</span>
                          <span className="text-[10px] font-mono text-[#667085]">{c.status}</span>
                        </div>
                        <div className="text-[11px] text-[#667085] mt-1">
                          Floor {c.floor} &middot; {c.cell_type} &middot; {c.currentOccupants || 0}/{c.capacity} occupied
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
