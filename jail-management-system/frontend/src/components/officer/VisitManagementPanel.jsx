import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Calendar, Plus, Search, Eye, Pencil, Printer, LogIn, LogOut,
  XCircle, CheckCircle2, X, RefreshCw, AlertCircle, Ticket, UserCheck, ShieldCheck
} from 'lucide-react';
import { officerApi } from '../../api/officerApi';
import LoadingSpinner from '../common/LoadingSpinner';
import VisitorPassModal from './VisitorPassModal';

const ID_TYPE_OPTIONS = [
  { value: 'NIC', label: 'NIC' },
  { value: 'PASSPORT', label: 'Passport' },
  { value: 'DRIVING_LICENCE', label: 'Driving Licence' }
];

const RELATIONSHIP_OPTIONS = [
  'Parent',
  'Spouse',
  'Child',
  'Sibling',
  'Relative',
  'Friend',
  'Other'
];

const VISIT_TYPES = [
  'Family Visit',
  'Legal Consultation',
  'Official Visit',
  'Special / Welfare Visit'
];

const VISIT_STATUS_OPTIONS = [
  'PENDING',
  'APPROVED',
  'CHECKED_IN',
  'COMPLETED',
  'CANCELLED',
  'REJECTED'
];

const VISIT_STATUS_STYLES = {
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CHECKED_IN: 'bg-blue-50 text-blue-700 border-blue-200',
  COMPLETED: 'bg-slate-100 text-slate-700 border-slate-300',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200'
};

function parseApiErrors(err) {
  const resData = err?.response?.data;
  const fieldErrors = {};
  if (Array.isArray(resData?.errors)) {
    for (const e of resData.errors) {
      if (e.field) fieldErrors[e.field] = e.message;
    }
  }
  const message = resData?.message || err?.message || 'Operation failed.';
  return { message, fieldErrors };
}

const VERIFICATION_STATUS_OPTIONS = ['PENDING', 'VERIFIED', 'REJECTED', 'EXPIRED'];

const VERIFICATION_STATUS_STYLES = {
  VERIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  EXPIRED: 'bg-orange-50 text-orange-700 border-orange-200'
};

function VisitStatusBadge({ status }) {
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${VISIT_STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {status}
    </span>
  );
}

function VerificationStatusBadge({ status }) {
  const norm = status || 'PENDING';
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${VERIFICATION_STATUS_STYLES[norm] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {norm}
    </span>
  );
}

function createInitialBookForm(defaultPrisonId = '') {
  return {
    // Section A: Visitor Information (6 fields)
    full_name: '',
    identification_type: 'NIC',
    identification_number: '',
    address: '',
    phone: '',
    relationship_to_inmate: 'Parent',
    // Section B: Visit Information (5 fields)
    prison_id: defaultPrisonId || '',
    inmate_id: '',
    visit_type: 'Family Visit',
    visit_date: new Date().toISOString().split('T')[0],
    visit_time: '10:00'
  };
}

export default function VisitManagementPanel({
  openBookSignal = 0,
  defaultPrisonId = '',
  onDataMutated
}) {
  const [visits, setVisits] = useState([]);
  const [lookups, setLookups] = useState({ prisons: [], inmates: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Search & Filters
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [prisonFilter, setPrisonFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('');

  // Single Unified Book a Visit Modal
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookForm, setBookForm] = useState(() => createInitialBookForm(defaultPrisonId));
  const [inmateSearchTerm, setInmateSearchTerm] = useState('');
  const [bookError, setBookError] = useState('');
  const [bookFieldErrors, setBookFieldErrors] = useState({});
  const [submittingBook, setSubmittingBook] = useState(false);

  // Edit Visit Modal
  const [editingVisit, setEditingVisit] = useState(null);
  const [editForm, setEditForm] = useState({ visit_type: '', visit_date: '', visit_time: '' });
  const [editError, setEditError] = useState('');
  const [editFieldErrors, setEditFieldErrors] = useState({});
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Visit Details & History Modal
  const [detailVisit, setDetailVisit] = useState(null);
  const [visitorHistory, setVisitorHistory] = useState([]);
  const [inmateHistory, setInmateHistory] = useState([]);
  const [historyTab, setHistoryTab] = useState('visitor');
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Visitor Pass Modal & Verify Visitor Modal
  const [activePassData, setActivePassData] = useState(null);
  const [busyVisitId, setBusyVisitId] = useState('');
  const [verifyTargetVisit, setVerifyTargetVisit] = useState(null);
  const [docInspected, setDocInspected] = useState(false);
  const [detailsMatched, setDetailsMatched] = useState(false);
  const [docExpiryDate, setDocExpiryDate] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [submittingVerify, setSubmittingVerify] = useState(false);

  const fetchLookups = useCallback(async () => {
    try {
      const res = await officerApi.getVisitLookups();
      if (res.data?.success) {
        setLookups({
          prisons: res.data.data?.prisons || [],
          inmates: res.data.data?.inmates || []
        });
      }
    } catch (err) {
      console.error('Failed to fetch visit lookups:', err);
    }
  }, []);

  const fetchVisits = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await officerApi.getVisits({
        search: search || undefined,
        visit_date: dateFilter || undefined,
        prison_id: prisonFilter || undefined,
        visit_status: statusFilter || undefined,
        verification_status: verificationFilter || undefined
      });
      if (res.data?.success) {
        setVisits(res.data.data || []);
      }
    } catch (err) {
      setError(parseApiErrors(err).message);
    } finally {
      setLoading(false);
    }
  }, [search, dateFilter, prisonFilter, statusFilter, verificationFilter]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchLookups();
    });
    return () => { active = false; };
  }, [fetchLookups]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchVisits();
    });
    return () => { active = false; };
  }, [fetchVisits]);

  useEffect(() => {
    if (openBookSignal <= 0) return undefined;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      fetchLookups();
      setBookForm(createInitialBookForm(defaultPrisonId));
      setInmateSearchTerm('');
      setBookError('');
      setBookFieldErrors({});
      setShowBookModal(true);
    });
    return () => { active = false; };
  }, [openBookSignal, defaultPrisonId, fetchLookups]);

  const openBookModal = () => {
    fetchLookups();
    setBookForm(createInitialBookForm(defaultPrisonId));
    setInmateSearchTerm('');
    setBookError('');
    setBookFieldErrors({});
    setShowBookModal(true);
  };

  // Inmates dynamically filtered by selected prison and search query
  const filteredInmatesForSelect = useMemo(() => {
    const q = inmateSearchTerm.trim().toLowerCase();
    return (lookups.inmates || []).filter((inm) => {
      if (bookForm.prison_id && inm.current_prison_id !== bookForm.prison_id) {
        return false;
      }
      if (!q) return true;
      return (
        String(inm.full_name).toLowerCase().includes(q) ||
        String(inm.inmate_number).toLowerCase().includes(q)
      );
    });
  }, [lookups.inmates, bookForm.prison_id, inmateSearchTerm]);

  const handlePrisonChangeInForm = (newPrisonId) => {
    setBookForm((prev) => {
      const currentInmate = (lookups.inmates || []).find((i) => i.inmate_id === prev.inmate_id);
      const keepInmate = currentInmate && currentInmate.current_prison_id === newPrisonId;
      return {
        ...prev,
        prison_id: newPrisonId,
        inmate_id: keepInmate ? prev.inmate_id : ''
      };
    });
  };

  const handleSubmitBookVisit = async (e) => {
    e.preventDefault();
    if (submittingBook) return;
    setSubmittingBook(true);
    setBookError('');
    setBookFieldErrors({});
    setSuccess('');

    try {
      const payload = {
        full_name: bookForm.full_name,
        identification_type: bookForm.identification_type,
        identification_number: bookForm.identification_number,
        address: bookForm.address,
        phone: bookForm.phone,
        relationship_to_inmate: bookForm.relationship_to_inmate,
        prison_id: bookForm.prison_id,
        inmate_id: bookForm.inmate_id,
        visit_type: bookForm.visit_type,
        visit_date: bookForm.visit_date,
        visit_time: bookForm.visit_time
      };

      const res = await officerApi.createVisit(payload);
      if (res.data?.success) {
        const created = res.data.data;
        setShowBookModal(false);
        setSuccess(
          `Visit ${created.visit_id} booked successfully (${
            created.visitor_reused ? `returning visitor ${created.visitor_number}` : `new visitor ${created.visitor_number}`
          }). Pass ${created.visitor_pass_number} issued.`
        );
        await fetchVisits();
        if (onDataMutated) onDataMutated();
        if (created.visitor_pass_number) {
          setActivePassData(created);
        }
      }
    } catch (err) {
      const parsed = parseApiErrors(err);
      setBookError(parsed.message);
      setBookFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmittingBook(false);
    }
  };

  const openEditModal = (visit) => {
    setEditingVisit(visit);
    setEditForm({
      visit_type: visit.visit_type || 'Family Visit',
      visit_date: visit.visit_date || '',
      visit_time: String(visit.visit_time || '').slice(0, 5)
    });
    setEditError('');
    setEditFieldErrors({});
  };

  const handleSubmitEditVisit = async (e) => {
    e.preventDefault();
    if (!editingVisit || submittingEdit) return;
    setSubmittingEdit(true);
    setEditError('');
    setEditFieldErrors({});
    setSuccess('');
    try {
      const res = await officerApi.updateVisit(editingVisit.visit_id, editForm);
      if (res.data?.success) {
        setEditingVisit(null);
        setSuccess(`Visit ${editingVisit.visit_id} updated successfully.`);
        await fetchVisits();
        if (onDataMutated) onDataMutated();
      }
    } catch (err) {
      const parsed = parseApiErrors(err);
      setEditError(parsed.message);
      setEditFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleLifecycleAction = async (visitId, actionFn, successMsg) => {
    setBusyVisitId(visitId);
    setError('');
    setSuccess('');
    try {
      const res = await actionFn(visitId);
      if (res.data?.success) {
        setSuccess(successMsg);
        await fetchVisits();
        if (detailVisit?.visit_id === visitId) {
          setDetailVisit(res.data.data);
        }
        if (onDataMutated) onDataMutated();
      }
    } catch (err) {
      setError(parseApiErrors(err).message);
    } finally {
      setBusyVisitId('');
    }
  };

  const handleOpenPass = async (visit) => {
    setBusyVisitId(visit.visit_id);
    setError('');
    try {
      const res = visit.visitor_pass_number
        ? await officerApi.getVisitorPass(visit.visit_id)
        : await officerApi.issueVisitorPass(visit.visit_id);
      if (res.data?.success) {
        setActivePassData(res.data.data);
        if (!visit.visitor_pass_number) {
          await fetchVisits();
        }
      }
    } catch (err) {
      setError(parseApiErrors(err).message);
    } finally {
      setBusyVisitId('');
    }
  };

  const openVisitDetails = async (visit) => {
    setLoadingDetail(true);
    setError('');
    setHistoryTab('visitor');
    try {
      const [visitRes, visHistRes, inmHistRes] = await Promise.all([
        officerApi.getVisitById(visit.visit_id),
        officerApi.getVisitorVisits(visit.visitor_id),
        officerApi.getInmateVisits(visit.inmate_id)
      ]);
      if (visitRes.data?.success) setDetailVisit(visitRes.data.data);
      if (visHistRes.data?.success) setVisitorHistory(visHistRes.data.data || []);
      if (inmHistRes.data?.success) setInmateHistory(inmHistRes.data.data || []);
    } catch (err) {
      setError(parseApiErrors(err).message);
    } finally {
      setLoadingDetail(false);
    }
  };

  const openVerifyModal = (visit) => {
    setVerifyTargetVisit(visit);
    setDocInspected(false);
    setDetailsMatched(false);
    setDocExpiryDate('');
    setVerifyError('');
  };

  const handleSubmitVerification = async (targetStatus) => {
    if (!verifyTargetVisit || submittingVerify) return;
    setSubmittingVerify(true);
    setVerifyError('');
    setError('');
    setSuccess('');

    try {
      const payload = {
        verification_status: targetStatus,
        document_inspected: docInspected,
        details_matched: detailsMatched,
        document_expiry_date: docExpiryDate || null
      };
      const res = await officerApi.updateVisitorVerification(verifyTargetVisit.visitor_id, payload);
      if (res.data?.success) {
        const updatedStatus = res.data.data?.verification_status || targetStatus;
        setSuccess(
          updatedStatus === 'VERIFIED'
            ? `Visitor ${verifyTargetVisit.visitor_number} (${verifyTargetVisit.visitor_name}) verified after document inspection.`
            : updatedStatus === 'REJECTED'
            ? `Visitor ${verifyTargetVisit.visitor_number} verification REJECTED. Check-in is prohibited.`
            : updatedStatus === 'EXPIRED'
            ? `Visitor ${verifyTargetVisit.visitor_number} ID marked EXPIRED. Updated identification required before check-in.`
            : `Visitor ${verifyTargetVisit.visitor_number} verification kept as PENDING (check-in remains blocked).`
        );
        if (detailVisit?.visitor_id === verifyTargetVisit.visitor_id) {
          setDetailVisit((prev) => ({
            ...prev,
            visitor_verification_status: updatedStatus
          }));
        }
        setVerifyTargetVisit(null);
        await fetchVisits();
        if (onDataMutated) onDataMutated();
      }
    } catch (err) {
      setVerifyError(parseApiErrors(err).message);
    } finally {
      setSubmittingVerify(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setDateFilter('');
    setPrisonFilter('');
    setStatusFilter('');
    setVerificationFilter('');
  };

  return (
    <div className="bg-white rounded-2xl border border-[#D9E2EC] p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#12304A] flex items-center gap-2">
            <Calendar size={20} className="text-[#1E5A7A]" /> Visit Management & Visitor Passes
          </h2>
          <p className="text-xs text-[#667085]">
            Book visits directly with visitor and inmate particulars, issue official gate passes, and record check-ins/check-outs in MySQL.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchVisits}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9] rounded-lg text-xs font-semibold transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button
            type="button"
            onClick={openBookModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-bold shadow-sm transition-colors"
          >
            <Plus size={15} /> Book a Visit
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          <AlertCircle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
          <CheckCircle2 size={15} className="shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 bg-[#F4F7F9] p-3.5 rounded-xl border border-[#D9E2EC]">
        <div className="lg:col-span-2 relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by visitor name, visitor #, inmate name, pass #..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933] focus:border-[#1E5A7A]"
          />
        </div>
        <select
          value={prisonFilter}
          onChange={(e) => setPrisonFilter(e.target.value)}
          className="px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933]"
        >
          <option value="">All Prisons</option>
          {(lookups.prisons || []).map((p) => (
            <option key={p.prison_id} value={p.prison_id}>{p.prison_name}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          title="Filter by Visit Date"
          className="px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933]"
        />
        <select
          value={verificationFilter}
          onChange={(e) => setVerificationFilter(e.target.value)}
          className="px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933]"
        >
          <option value="">All ID Verification</option>
          {VERIFICATION_STATUS_OPTIONS.map((vs) => (
            <option key={vs} value={vs}>{vs}</option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933]"
          >
            <option value="">All Visit Statuses</option>
            {VISIT_STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
          {(search || dateFilter || prisonFilter || statusFilter || verificationFilter) && (
            <button
              type="button"
              onClick={clearFilters}
              title="Clear filters"
              className="px-2.5 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#667085] hover:text-[#12304A]"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Visits Table */}
      <div className="overflow-x-auto border border-[#D9E2EC] rounded-xl">
        {loading ? (
          <div className="py-12">
            <LoadingSpinner text="Loading visits from database..." />
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#D9E2EC] text-[#667085] uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">Pass #</th>
                <th className="py-3 px-4">Visitor</th>
                <th className="py-3 px-4">ID Verification</th>
                <th className="py-3 px-4">Inmate</th>
                <th className="py-3 px-4">Prison</th>
                <th className="py-3 px-4">Visit Type</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Visit Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {visits.length === 0 ? (
                <tr>
                  <td colSpan="9" className="py-10 text-center text-[#667085]">
                    No visits found matching your filters. Click &ldquo;Book a Visit&rdquo; to schedule a visit.
                  </td>
                </tr>
              ) : (
                visits.map((v) => {
                  const canEditOrCancel = ['PENDING', 'APPROVED'].includes(v.visit_status) && !v.check_in_time;
                  const canApprove = v.visit_status === 'PENDING';
                  const canCheckIn = v.visit_status === 'APPROVED' && Boolean(v.visitor_pass_number) && !v.check_in_time;
                  const isVisitorVerified = v.visitor_verification_status === 'VERIFIED';
                  const canCheckOut = v.visit_status === 'CHECKED_IN' && Boolean(v.check_in_time) && !v.check_out_time;

                  return (
                    <tr key={v.visit_id} className="hover:bg-[#FAFCFD]">
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleOpenPass(v)}
                          className="font-mono font-bold text-[#1E5A7A] hover:underline flex items-center gap-1"
                        >
                          <Ticket size={13} />
                          {v.visitor_pass_number || v.visit_id}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#12304A]">{v.visitor_name}</div>
                        <div className="text-[10px] text-[#667085] font-mono">
                          {v.visitor_number} • {v.identification_type}: {v.identification_number}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <VerificationStatusBadge status={v.visitor_verification_status} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#1F2933]">{v.inmate_name}</div>
                        <div className="text-[10px] text-[#667085] font-mono">{v.inmate_number}</div>
                      </td>
                      <td className="py-3 px-4 text-[#475569]">{v.prison_name || '—'}</td>
                      <td className="py-3 px-4 text-[#1E5A7A] font-medium">{v.visit_type}</td>
                      <td className="py-3 px-4">
                        <div className="font-mono font-semibold text-[#12304A]">{v.visit_date}</div>
                        <div className="text-[10px] font-mono text-[#667085]">{v.visit_time}</div>
                      </td>
                      <td className="py-3 px-4">
                        <VisitStatusBadge status={v.visit_status} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => openVerifyModal(v)}
                            title="Inspect Original ID & Verify Visitor"
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                              isVisitorVerified
                                ? 'border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9]'
                                : 'bg-amber-600 hover:bg-amber-700 text-white'
                            }`}
                          >
                            <ShieldCheck size={12} /> Verify Visitor
                          </button>
                          <button
                            type="button"
                            onClick={() => openVisitDetails(v)}
                            title="View Details & Previous Visits"
                            className="p-1.5 rounded-lg border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9]"
                          >
                            <Eye size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenPass(v)}
                            disabled={busyVisitId === v.visit_id}
                            title="View / Print Visitor Pass"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9] text-[11px] font-semibold"
                          >
                            <Printer size={12} /> Pass
                          </button>
                          {canApprove && (
                            <button
                              type="button"
                              disabled={busyVisitId === v.visit_id}
                              onClick={() =>
                                handleLifecycleAction(v.visit_id, officerApi.approveVisit, `Visit ${v.visit_id} approved.`)
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                            >
                              <CheckCircle2 size={12} /> Approve
                            </button>
                          )}
                          {canCheckIn && (
                            <button
                              type="button"
                              disabled={busyVisitId === v.visit_id}
                              title={
                                isVisitorVerified
                                  ? 'Check In Visitor'
                                  : `Check-in blocked until visitor ID verification is VERIFIED (currently ${v.visitor_verification_status})`
                              }
                              onClick={() =>
                                handleLifecycleAction(v.visit_id, officerApi.checkInVisit, `Visitor checked in for visit ${v.visit_id}.`)
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                                isVisitorVerified
                                  ? 'bg-[#1E5A7A] hover:bg-[#12304A] text-white'
                                  : 'bg-slate-100 border border-amber-300 text-amber-800 hover:bg-amber-50'
                              }`}
                            >
                              <LogIn size={12} /> Check In
                            </button>
                          )}
                          {canCheckOut && (
                            <button
                              type="button"
                              disabled={busyVisitId === v.visit_id}
                              onClick={() =>
                                handleLifecycleAction(v.visit_id, officerApi.checkOutVisit, `Visitor checked out; visit ${v.visit_id} completed.`)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#12304A] hover:bg-[#1E5A7A] text-white text-[11px] font-semibold"
                            >
                              <LogOut size={12} /> Check Out
                            </button>
                          )}
                          {canEditOrCancel && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(v)}
                                title="Edit Visit"
                                className="p-1.5 rounded-lg border border-[#D9E2EC] text-[#1E5A7A] hover:bg-[#F4F7F9]"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                disabled={busyVisitId === v.visit_id}
                                onClick={() =>
                                  handleLifecycleAction(v.visit_id, officerApi.cancelVisit, `Visit ${v.visit_id} cancelled.`)
                                }
                                title="Cancel Visit"
                                className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                              >
                                <XCircle size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* SINGLE UNIFIED BOOK A VISIT MODAL (Section A: Visitor Info + Section B: Visit Info) */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#D9E2EC] w-full max-w-2xl p-6 shadow-2xl my-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#D9E2EC] pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                  <Calendar size={18} className="text-[#1E5A7A]" /> Book a Visit & Issue Visitor Pass
                </h3>
                <p className="text-[11px] text-[#667085] mt-0.5">
                  Returning visitors are automatically identified and linked by Identification Type & Number.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBookModal(false)}
                className="text-[#667085] hover:text-[#12304A]"
              >
                <X size={20} />
              </button>
            </div>

            {bookError && (
              <div className="mb-4 flex items-center gap-2 px-3 py-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                <AlertCircle size={14} className="shrink-0" />
                <span>{bookError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitBookVisit} className="space-y-5 text-xs">
              {/* SECTION A: VISITOR INFORMATION */}
              <div className="rounded-xl border border-[#D9E2EC] bg-[#F4F7F9]/60 p-4 space-y-3.5">
                <div className="flex items-center gap-2 border-b border-[#D9E2EC] pb-2">
                  <UserCheck size={15} className="text-[#1E5A7A]" />
                  <h4 className="font-bold text-[#12304A] uppercase tracking-wider text-[11px]">
                    Section A — Visitor Information
                  </h4>
                </div>

                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={bookForm.full_name}
                    onChange={(e) => setBookForm({ ...bookForm, full_name: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933] focus:border-[#1E5A7A]"
                    placeholder="e.g. Nimali Silva"
                  />
                  {bookFieldErrors.full_name && (
                    <p className="mt-1 text-[11px] text-[#C0392B]">{bookFieldErrors.full_name}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Identification Type *</label>
                    <select
                      required
                      value={bookForm.identification_type}
                      onChange={(e) => setBookForm({ ...bookForm, identification_type: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933] focus:border-[#1E5A7A]"
                    >
                      {ID_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    {bookFieldErrors.identification_type && (
                      <p className="mt-1 text-[11px] text-[#C0392B]">{bookFieldErrors.identification_type}</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Identification Number *</label>
                    <input
                      type="text"
                      required
                      value={bookForm.identification_number}
                      onChange={(e) => setBookForm({ ...bookForm, identification_number: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs font-mono text-[#1F2933] focus:border-[#1E5A7A]"
                      placeholder={
                        bookForm.identification_type === 'NIC'
                          ? 'e.g. 199452301823 or 901234567V'
                          : bookForm.identification_type === 'PASSPORT'
                          ? 'e.g. N1234567'
                          : 'e.g. B1234567'
                      }
                    />
                    {bookFieldErrors.identification_number && (
                      <p className="mt-1 text-[11px] text-[#C0392B]">{bookFieldErrors.identification_number}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Address</label>
                  <textarea
                    rows={2}
                    value={bookForm.address}
                    onChange={(e) => setBookForm({ ...bookForm, address: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933] focus:border-[#1E5A7A]"
                    placeholder="Residential address"
                  />
                  {bookFieldErrors.address && (
                    <p className="mt-1 text-[11px] text-[#C0392B]">{bookFieldErrors.address}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={bookForm.phone}
                      onChange={(e) => setBookForm({ ...bookForm, phone: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933] focus:border-[#1E5A7A]"
                      placeholder="e.g. +94 71 234 5678"
                    />
                    {bookFieldErrors.phone && (
                      <p className="mt-1 text-[11px] text-[#C0392B]">{bookFieldErrors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Relationship to Inmate *</label>
                    <select
                      required
                      value={bookForm.relationship_to_inmate}
                      onChange={(e) => setBookForm({ ...bookForm, relationship_to_inmate: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933] focus:border-[#1E5A7A]"
                    >
                      {RELATIONSHIP_OPTIONS.map((rel) => (
                        <option key={rel} value={rel}>{rel}</option>
                      ))}
                    </select>
                    {bookFieldErrors.relationship_to_inmate && (
                      <p className="mt-1 text-[11px] text-[#C0392B]">{bookFieldErrors.relationship_to_inmate}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* SECTION B: VISIT INFORMATION */}
              <div className="rounded-xl border border-[#D9E2EC] bg-white p-4 space-y-3.5">
                <div className="flex items-center gap-2 border-b border-[#D9E2EC] pb-2">
                  <Calendar size={15} className="text-[#1E5A7A]" />
                  <h4 className="font-bold text-[#12304A] uppercase tracking-wider text-[11px]">
                    Section B — Visit Information
                  </h4>
                </div>

                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Prison *</label>
                  <select
                    required
                    value={bookForm.prison_id}
                    onChange={(e) => handlePrisonChangeInForm(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933] focus:border-[#1E5A7A]"
                  >
                    <option value="">-- Select Prison --</option>
                    {(lookups.prisons || []).map((p) => (
                      <option key={p.prison_id} value={p.prison_id}>
                        {p.prison_name} ({p.prison_code})
                      </option>
                    ))}
                  </select>
                  {bookFieldErrors.prison_id && (
                    <p className="mt-1 text-[11px] text-[#C0392B]">{bookFieldErrors.prison_id}</p>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Inmate *</label>
                  <input
                    type="text"
                    value={inmateSearchTerm}
                    onChange={(e) => setInmateSearchTerm(e.target.value)}
                    disabled={!bookForm.prison_id}
                    placeholder={
                      bookForm.prison_id
                        ? 'Search inmates at selected prison by name or inmate #...'
                        : 'Select a Prison first to load its inmates...'
                    }
                    className="w-full px-3 py-1.5 mb-1.5 border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933] bg-[#F4F7F9] disabled:opacity-60"
                  />
                  <select
                    required
                    disabled={!bookForm.prison_id}
                    value={bookForm.inmate_id}
                    onChange={(e) => setBookForm({ ...bookForm, inmate_id: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933] focus:border-[#1E5A7A] disabled:bg-slate-50"
                  >
                    <option value="">
                      {!bookForm.prison_id
                        ? '-- Select a Prison First --'
                        : filteredInmatesForSelect.length === 0
                        ? '-- No Active Inmates Found in This Prison --'
                        : '-- Select Inmate --'}
                    </option>
                    {filteredInmatesForSelect.map((i) => (
                      <option key={i.inmate_id} value={i.inmate_id}>
                        {i.inmate_number} — {i.full_name}
                      </option>
                    ))}
                  </select>
                  {bookFieldErrors.inmate_id && (
                    <p className="mt-1 text-[11px] text-[#C0392B]">{bookFieldErrors.inmate_id}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Visit Type *</label>
                    <select
                      required
                      value={bookForm.visit_type}
                      onChange={(e) => setBookForm({ ...bookForm, visit_type: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933] focus:border-[#1E5A7A]"
                    >
                      {VISIT_TYPES.map((vt) => (
                        <option key={vt} value={vt}>{vt}</option>
                      ))}
                    </select>
                    {bookFieldErrors.visit_type && (
                      <p className="mt-1 text-[11px] text-[#C0392B]">{bookFieldErrors.visit_type}</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Visit Date *</label>
                    <input
                      type="date"
                      required
                      value={bookForm.visit_date}
                      onChange={(e) => setBookForm({ ...bookForm, visit_date: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933] focus:border-[#1E5A7A]"
                    />
                    {bookFieldErrors.visit_date && (
                      <p className="mt-1 text-[11px] text-[#C0392B]">{bookFieldErrors.visit_date}</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Visit Time *</label>
                    <input
                      type="time"
                      required
                      value={bookForm.visit_time}
                      onChange={(e) => setBookForm({ ...bookForm, visit_time: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933] focus:border-[#1E5A7A]"
                    />
                    {bookFieldErrors.visit_time && (
                      <p className="mt-1 text-[11px] text-[#C0392B]">{bookFieldErrors.visit_time}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#D9E2EC] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBookModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#D9E2EC] text-[#667085] hover:bg-[#F4F7F9] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingBook}
                  className="px-5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-bold disabled:opacity-50"
                >
                  {submittingBook ? 'Saving Visit & Generating Pass...' : 'Book Visit & Generate Pass'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT VISIT MODAL */}
      {editingVisit && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D9E2EC] w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#D9E2EC] pb-3 mb-4">
              <h3 className="text-base font-bold text-[#12304A]">
                Update Visit ({editingVisit.visit_id})
              </h3>
              <button type="button" onClick={() => setEditingVisit(null)} className="text-[#667085] hover:text-[#12304A]">
                <X size={20} />
              </button>
            </div>
            {editError && (
              <div className="mb-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                <AlertCircle size={14} className="shrink-0" />
                <span>{editError}</span>
              </div>
            )}
            <form onSubmit={handleSubmitEditVisit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Visit Type *</label>
                <select
                  required
                  value={editForm.visit_type}
                  onChange={(e) => setEditForm({ ...editForm, visit_type: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-white text-xs"
                >
                  {VISIT_TYPES.map((vt) => (
                    <option key={vt} value={vt}>{vt}</option>
                  ))}
                </select>
                {editFieldErrors.visit_type && (
                  <p className="mt-1 text-[11px] text-[#C0392B]">{editFieldErrors.visit_type}</p>
                )}
              </div>
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Visit Date *</label>
                <input
                  type="date"
                  required
                  value={editForm.visit_date}
                  onChange={(e) => setEditForm({ ...editForm, visit_date: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg text-xs"
                />
                {editFieldErrors.visit_date && (
                  <p className="mt-1 text-[11px] text-[#C0392B]">{editFieldErrors.visit_date}</p>
                )}
              </div>
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Visit Time *</label>
                <input
                  type="time"
                  required
                  value={editForm.visit_time}
                  onChange={(e) => setEditForm({ ...editForm, visit_time: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg text-xs"
                />
                {editFieldErrors.visit_time && (
                  <p className="mt-1 text-[11px] text-[#C0392B]">{editFieldErrors.visit_time}</p>
                )}
              </div>
              <div className="pt-3 border-t border-[#D9E2EC] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingVisit(null)}
                  className="px-3.5 py-2 rounded-lg border border-[#D9E2EC] text-[#667085] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-bold disabled:opacity-50"
                >
                  {submittingEdit ? 'Saving...' : 'Update Visit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VISIT DETAILS + PREVIOUS VISITS HISTORY MODAL */}
      {(detailVisit || loadingDetail) && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#D9E2EC] w-full max-w-3xl p-6 shadow-2xl my-4 max-h-[90vh] overflow-y-auto">
            {loadingDetail ? (
              <div className="py-12">
                <LoadingSpinner text="Loading visit details & history..." />
              </div>
            ) : detailVisit && (
              <div className="space-y-5 text-xs">
                <div className="flex items-start justify-between border-b border-[#D9E2EC] pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#1E5A7A] bg-[#F4F7F9] px-2 py-0.5 rounded">
                        {detailVisit.visitor_pass_number || detailVisit.visit_id}
                      </span>
                      <VisitStatusBadge status={detailVisit.visit_status} />
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border border-[#D9E2EC] bg-white text-[#12304A]">
                        ID Verification: {detailVisit.visitor_verification_status}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#12304A] mt-1.5">
                      {detailVisit.visitor_name} → {detailVisit.inmate_name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailVisit(null)}
                    className="text-[#667085] hover:text-[#12304A]"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F4F7F9] p-4 rounded-xl border border-[#D9E2EC]">
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Visit ID</span>
                    <span className="font-mono font-bold text-[#12304A]">{detailVisit.visit_id}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Prison</span>
                    <span className="font-semibold text-[#1F2933]">{detailVisit.prison_name}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Visit Date & Time</span>
                    <span className="font-mono font-bold text-[#12304A]">
                      {detailVisit.visit_date} {detailVisit.visit_time}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Booking Timestamp</span>
                    <span className="font-mono text-[#1F2933]">{detailVisit.booking_date || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Visitor # / ID</span>
                    <span className="font-mono text-[#1F2933]">
                      {detailVisit.visitor_number} ({detailVisit.identification_type}: {detailVisit.identification_number})
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Phone / Relationship</span>
                    <span className="text-[#1F2933]">
                      {detailVisit.visitor_phone || '—'} ({detailVisit.relationship_to_inmate || '—'})
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Check-In Time</span>
                    <span className="font-mono text-[#1F2933]">{detailVisit.check_in_time || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Check-Out Time</span>
                    <span className="font-mono text-[#1F2933]">{detailVisit.check_out_time || '—'}</span>
                  </div>
                </div>

                {/* Action Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openVerifyModal(detailVisit)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold"
                    >
                      <ShieldCheck size={14} /> Verify Visitor
                    </button>
                    <VerificationStatusBadge status={detailVisit.visitor_verification_status} />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenPass(detailVisit)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#12304A] hover:bg-[#1E5A7A] text-white font-bold"
                  >
                    <Printer size={13} /> Open & Print Visitor Pass
                  </button>
                </div>

                {/* Previous Visits History Tabs */}
                <div>
                  <div className="flex gap-4 border-b border-[#D9E2EC] mb-3">
                    <button
                      type="button"
                      onClick={() => setHistoryTab('visitor')}
                      className={`pb-2 font-bold border-b-2 ${
                        historyTab === 'visitor'
                          ? 'border-[#12304A] text-[#12304A]'
                          : 'border-transparent text-[#667085]'
                      }`}
                    >
                      Previous Visits by Visitor ({visitorHistory.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryTab('inmate')}
                      className={`pb-2 font-bold border-b-2 ${
                        historyTab === 'inmate'
                          ? 'border-[#12304A] text-[#12304A]'
                          : 'border-transparent text-[#667085]'
                      }`}
                    >
                      Inmate Visit History ({inmateHistory.length})
                    </button>
                  </div>

                  <div className="overflow-x-auto border border-[#D9E2EC] rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8FAFC] border-b border-[#D9E2EC] text-[#667085] uppercase text-[10px]">
                        <tr>
                          <th className="py-2 px-3">Pass #</th>
                          <th className="py-2 px-3">{historyTab === 'visitor' ? 'Inmate' : 'Visitor'}</th>
                          <th className="py-2 px-3">Prison</th>
                          <th className="py-2 px-3">Date & Time</th>
                          <th className="py-2 px-3">Type</th>
                          <th className="py-2 px-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {(historyTab === 'visitor' ? visitorHistory : inmateHistory).map((h) => (
                          <tr key={h.visit_id}>
                            <td className="py-2 px-3 font-mono font-bold text-[#1E5A7A]">
                              {h.visitor_pass_number || h.visit_id}
                            </td>
                            <td className="py-2 px-3 text-[#1F2933]">
                              {historyTab === 'visitor'
                                ? `${h.inmate_name} (${h.inmate_number})`
                                : `${h.visitor_name} (${h.visitor_number})`}
                            </td>
                            <td className="py-2 px-3 text-[#475569]">{h.prison_name || '—'}</td>
                            <td className="py-2 px-3 font-mono text-[#475569]">
                              {h.visit_date} {h.visit_time}
                            </td>
                            <td className="py-2 px-3 text-[#475569]">{h.visit_type}</td>
                            <td className="py-2 px-3">
                              <VisitStatusBadge status={h.visit_status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VERIFY VISITOR IDENTITY MODAL */}
      {verifyTargetVisit && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#D9E2EC] w-full max-w-xl p-6 shadow-2xl my-4">
            <div className="flex items-start justify-between border-b border-[#D9E2EC] pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                  <ShieldCheck size={18} className="text-[#1E5A7A]" /> Verify Visitor Identity
                </h3>
                <p className="text-[11px] text-[#667085] mt-0.5">
                  Physically inspect the visitor&apos;s original identification document before authorizing facility entry.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVerifyTargetVisit(null)}
                className="text-[#667085] hover:text-[#12304A]"
              >
                <X size={20} />
              </button>
            </div>

            {verifyError && (
              <div className="mb-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                <AlertCircle size={14} className="shrink-0" />
                <span>{verifyError}</span>
              </div>
            )}

            <div className="space-y-4 text-xs">
              {/* Visitor & Document Summary */}
              <div className="rounded-xl border border-[#D9E2EC] bg-[#F4F7F9] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] uppercase font-semibold text-[#667085] block">Visitor Name</span>
                  <span className="font-bold text-[#12304A] text-sm">{verifyTargetVisit.visitor_name}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-[#667085] block">Visitor Number & Status</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono font-bold text-[#1E5A7A]">{verifyTargetVisit.visitor_number}</span>
                    <VerificationStatusBadge status={verifyTargetVisit.visitor_verification_status} />
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-[#667085] block">Identification Type</span>
                  <span className="font-semibold text-[#1F2933]">{verifyTargetVisit.identification_type}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-[#667085] block">Identification Number</span>
                  <span className="font-mono font-bold text-[#12304A]">{verifyTargetVisit.identification_number}</span>
                </div>
              </div>

              {/* Booking Summary */}
              <div className="rounded-xl border border-[#D9E2EC] bg-white p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-[10px] uppercase font-semibold text-[#667085] block">Visit / Pass #</span>
                  <span className="font-mono font-bold text-[#1E5A7A]">
                    {verifyTargetVisit.visitor_pass_number || verifyTargetVisit.visit_id}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-[#667085] block">Prison</span>
                  <span className="font-semibold text-[#1F2933]">{verifyTargetVisit.prison_name}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-[#667085] block">Inmate</span>
                  <span className="font-semibold text-[#1F2933]">
                    {verifyTargetVisit.inmate_name} ({verifyTargetVisit.inmate_number})
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-[#667085] block">Visit Type</span>
                  <span className="text-[#1F2933]">{verifyTargetVisit.visit_type}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-[#667085] block">Visit Date & Time</span>
                  <span className="font-mono text-[#12304A]">
                    {verifyTargetVisit.visit_date} {verifyTargetVisit.visit_time}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-[#667085] block">Visit Status</span>
                  <VisitStatusBadge status={verifyTargetVisit.visit_status} />
                </div>
              </div>

              {/* Mandatory Physical Inspection Confirmations */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-2.5">
                <div className="font-bold text-[#12304A] text-[11px] uppercase tracking-wider">
                  Physical Inspection Confirmation (Required to Mark as Verified)
                </div>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={docInspected}
                    onChange={(e) => setDocInspected(e.target.checked)}
                    className="mt-0.5 rounded border-[#D9E2EC]"
                  />
                  <span className="text-[#1F2933]">
                    I confirm that I have physically inspected the visitor&apos;s original{' '}
                    <strong>{verifyTargetVisit.identification_type}</strong> document.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={detailsMatched}
                    onChange={(e) => setDetailsMatched(e.target.checked)}
                    className="mt-0.5 rounded border-[#D9E2EC]"
                  />
                  <span className="text-[#1F2933]">
                    I confirm that the original document details match the registered visitor&apos;s name and ID number.
                  </span>
                </label>
              </div>

              {/* Optional Expiry Verification (to reliably establish EXPIRED status) */}
              <div className="rounded-xl border border-[#D9E2EC] bg-[#FAFCFD] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-[#12304A]">Observed Document Expiry Date (if applicable)</div>
                  <div className="text-[11px] text-[#667085]">
                    Enter a past expiry date observed on the original Passport/Driving Licence to mark ID as EXPIRED.
                  </div>
                </div>
                <input
                  type="date"
                  value={docExpiryDate}
                  onChange={(e) => setDocExpiryDate(e.target.value)}
                  className="px-3 py-1.5 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933]"
                />
              </div>

              {/* Verification Actions */}
              <div className="pt-3 border-t border-[#D9E2EC] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={submittingVerify}
                    onClick={() => handleSubmitVerification('PENDING')}
                    className="px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold disabled:opacity-50"
                  >
                    Keep as Pending
                  </button>
                  <button
                    type="button"
                    disabled={submittingVerify || !docExpiryDate}
                    title={!docExpiryDate ? 'Enter the observed past document expiry date first' : 'Mark document expired'}
                    onClick={() => handleSubmitVerification('EXPIRED')}
                    className="px-3 py-2 rounded-lg border border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-800 font-semibold disabled:opacity-40"
                  >
                    Mark as Expired
                  </button>
                  <button
                    type="button"
                    disabled={submittingVerify}
                    onClick={() => handleSubmitVerification('REJECTED')}
                    className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold disabled:opacity-50"
                  >
                    Reject Verification
                  </button>
                </div>
                <button
                  type="button"
                  disabled={submittingVerify || !docInspected || !detailsMatched}
                  title={!docInspected || !detailsMatched ? 'Check both physical inspection confirmations first' : 'Confirm Verified'}
                  onClick={() => handleSubmitVerification('VERIFIED')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-40"
                >
                  <CheckCircle2 size={14} /> Mark as Verified
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <VisitorPassModal passData={activePassData} onClose={() => setActivePassData(null)} />
    </div>
  );
}
