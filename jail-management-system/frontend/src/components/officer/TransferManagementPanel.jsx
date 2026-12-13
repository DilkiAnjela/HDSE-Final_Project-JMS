import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ArrowRightLeft, Plus, Search, Eye, Calendar, Truck, CheckCircle2,
  XCircle, Clock, AlertCircle, RefreshCw, X, Building2, ShieldAlert,
  ChevronLeft, ChevronRight, ArrowUpRight, ArrowDownLeft
} from 'lucide-react';
import { officerApi } from '../../api/officerApi';
import LoadingSpinner from '../common/LoadingSpinner';

const SRI_LANKAN_TRANSFER_REASONS = [
  'Administrative / Institutional Requirements',
  'Prison Overcrowding / Accommodation Requirements',
  'Security or Safety Reasons',
  'Medical Reasons',
  'Court-Related Requirements',
  'Rehabilitation or Programme Requirements',
  'Prisoner Welfare Reasons',
  'Other Authorized Reasons'
];

const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

const PRIORITY_STYLES = {
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
  MEDIUM: 'bg-sky-50 text-[#1E5A7A] border-sky-200',
  HIGH: 'bg-amber-50 text-amber-800 border-amber-300',
  URGENT: 'bg-red-50 text-[#C0392B] border-red-300'
};

const STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  APPROVED: 'bg-sky-50 text-[#1E5A7A] border-sky-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  SCHEDULED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  IN_TRANSIT: 'bg-purple-50 text-purple-700 border-purple-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-300'
};

const TABS = [
  { key: 'ALL', label: 'All Transfers' },
  { key: 'OUTGOING', label: 'Outgoing Transfers' },
  { key: 'INCOMING', label: 'Incoming Transfers' },
  { key: 'PENDING', label: 'Pending Requests' },
  { key: 'SCHEDULED', label: 'Scheduled Transfers' },
  { key: 'IN_TRANSIT', label: 'In-Transit Transfers' },
  { key: 'COMPLETED', label: 'Completed Transfers' },
  { key: 'CANCELLED_REJECTED', label: 'Cancelled / Rejected' }
];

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

function StatusBadge({ status }) {
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {status}
    </span>
  );
}

function PriorityBadge({ priority }) {
  return (
    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${PRIORITY_STYLES[priority] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {priority}
    </span>
  );
}

function getProgressStages(status) {
  const stages = [
    { key: 'CREATED', label: 'Request Created' },
    { key: 'AUTHORIZATION', label: 'Authorization' },
    { key: 'SCHEDULED', label: 'Scheduled' },
    { key: 'IN_TRANSIT', label: 'Dispatched' },
    { key: 'COMPLETED', label: 'Arrival Confirmed' }
  ];

  let completedIndex = 0;
  if (status === 'APPROVED') completedIndex = 1;
  else if (status === 'SCHEDULED') completedIndex = 2;
  else if (status === 'IN_TRANSIT') completedIndex = 3;
  else if (status === 'COMPLETED') completedIndex = 4;

  return {
    stages,
    completedIndex,
    isTerminatedEarly: status === 'CANCELLED' || status === 'REJECTED'
  };
}

export default function TransferManagementPanel({
  openCreateSignal = 0,
  onDataMutated
}) {
  const [transfers, setTransfers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [stats, setStats] = useState({
    officerPrison: null,
    totalTransfers: 0,
    pendingTransfers: 0,
    approvedTransfers: 0,
    scheduledTransfers: 0,
    inTransitTransfers: 0,
    completedTransfers: 0,
    cancelledOrRejectedTransfers: 0,
    outgoingTransfers: 0,
    incomingTransfers: 0,
    byPriority: { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 }
  });
  const [lookups, setLookups] = useState({
    fromPrison: null,
    destinationPrisons: [],
    allPrisons: [],
    eligibleInmates: []
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Tabs & Search/Filters
  const [activeSubTab, setActiveSubTab] = useState('ALL');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [fromPrisonFilter, setFromPrisonFilter] = useState('');
  const [toPrisonFilter, setToPrisonFilter] = useState('');
  const [reqDateFrom, setReqDateFrom] = useState('');
  const [reqDateTo, setReqDateTo] = useState('');
  const [schedDateFrom, setSchedDateFrom] = useState('');
  const [schedDateTo, setSchedDateTo] = useState('');
  const [page, setPage] = useState(1);

  // New Transfer Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [inmateQuery, setInmateQuery] = useState('');
  const [prisonQuery, setPrisonQuery] = useState('');
  const [selectedReasonOption, setSelectedReasonOption] = useState(SRI_LANKAN_TRANSFER_REASONS[0]);
  const [customReasonText, setCustomReasonText] = useState('');
  const [createForm, setCreateForm] = useState({
    inmate_id: '',
    to_prison_id: '',
    scheduled_date: '',
    priority: 'MEDIUM',
    remarks: ''
  });
  const [createError, setCreateError] = useState('');
  const [createFieldErrors, setCreateFieldErrors] = useState({});
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Action Modals (Schedule / Dispatch / Complete / Cancel) & Details Modal
  const [detailTransfer, setDetailTransfer] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [actionModal, setActionModal] = useState(null); // { type: 'SCHEDULE'|'DISPATCH'|'COMPLETE'|'CANCEL', transfer }
  const [actionDate, setActionDate] = useState('');
  const [actionRemarks, setActionRemarks] = useState('');
  const [actionError, setActionError] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  const serverToday = useMemo(
    () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date()),
    []
  );

  const fetchStatsAndLookups = useCallback(async () => {
    try {
      const [statsRes, lookupRes] = await Promise.all([
        officerApi.getTransferStatistics(),
        officerApi.getTransferLookups()
      ]);
      if (statsRes.data?.success) setStats(statsRes.data.data);
      if (lookupRes.data?.success) setLookups(lookupRes.data.data);
    } catch (err) {
      console.error('Failed to load transfer metadata:', err);
    }
  }, []);

  const fetchTransfers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        limit: 15,
        search: search || undefined,
        priority: priorityFilter || undefined,
        from_prison_id: fromPrisonFilter || undefined,
        to_prison_id: toPrisonFilter || undefined,
        request_date_from: reqDateFrom || undefined,
        request_date_to: reqDateTo || undefined,
        scheduled_date_from: schedDateFrom || undefined,
        scheduled_date_to: schedDateTo || undefined
      };

      if (activeSubTab === 'OUTGOING') params.direction = 'OUTGOING';
      else if (activeSubTab === 'INCOMING') params.direction = 'INCOMING';
      else if (activeSubTab === 'CANCELLED_REJECTED') params.transfer_status = 'CANCELLED,REJECTED';
      else if (activeSubTab !== 'ALL') params.transfer_status = activeSubTab;

      const res = await officerApi.getTransfers(params);
      if (res.data?.success) {
        setTransfers(res.data.data || []);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      setError(parseApiErrors(err).message);
    } finally {
      setLoading(false);
    }
  }, [
    page,
    activeSubTab,
    search,
    priorityFilter,
    fromPrisonFilter,
    toPrisonFilter,
    reqDateFrom,
    reqDateTo,
    schedDateFrom,
    schedDateTo
  ]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchStatsAndLookups();
    });
    return () => { active = false; };
  }, [fetchStatsAndLookups]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchTransfers();
    });
    return () => { active = false; };
  }, [fetchTransfers]);

  useEffect(() => {
    if (openCreateSignal <= 0) return undefined;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      fetchStatsAndLookups();
      setInmateQuery('');
      setPrisonQuery('');
      setSelectedReasonOption(SRI_LANKAN_TRANSFER_REASONS[0]);
      setCustomReasonText('');
      setCreateForm({
        inmate_id: '',
        to_prison_id: '',
        scheduled_date: '',
        priority: 'MEDIUM',
        remarks: ''
      });
      setCreateError('');
      setCreateFieldErrors({});
      setShowCreateModal(true);
    });
    return () => { active = false; };
  }, [openCreateSignal, fetchStatsAndLookups]);

  const openCreateModal = () => {
    fetchStatsAndLookups();
    setInmateQuery('');
    setPrisonQuery('');
    setSelectedReasonOption(SRI_LANKAN_TRANSFER_REASONS[0]);
    setCustomReasonText('');
    setCreateForm({
      inmate_id: '',
      to_prison_id: '',
      scheduled_date: '',
      priority: 'MEDIUM',
      remarks: ''
    });
    setCreateError('');
    setCreateFieldErrors({});
    setShowCreateModal(true);
  };

  const filteredEligibleInmates = useMemo(() => {
    const q = inmateQuery.trim().toLowerCase();
    return (lookups.eligibleInmates || []).filter((i) => {
      if (!q) return true;
      return (
        String(i.inmate_number).toLowerCase().includes(q) ||
        String(i.full_name).toLowerCase().includes(q)
      );
    });
  }, [lookups.eligibleInmates, inmateQuery]);

  const filteredDestinationPrisons = useMemo(() => {
    const q = prisonQuery.trim().toLowerCase();
    return (lookups.destinationPrisons || []).filter((p) => {
      if (!q) return true;
      return (
        String(p.prison_name).toLowerCase().includes(q) ||
        String(p.district).toLowerCase().includes(q) ||
        String(p.prison_code).toLowerCase().includes(q)
      );
    });
  }, [lookups.destinationPrisons, prisonQuery]);

  const handleSubmitCreateTransfer = async (e) => {
    e.preventDefault();
    if (submittingCreate) return;
    setSubmittingCreate(true);
    setCreateError('');
    setCreateFieldErrors({});
    setSuccess('');

    const finalReason =
      selectedReasonOption === 'Other Authorized Reasons'
        ? customReasonText.trim()
        : selectedReasonOption;

    if (!finalReason) {
      setCreateFieldErrors({ transfer_reason: 'Please enter the specific reason for transfer.' });
      setSubmittingCreate(false);
      return;
    }

    try {
      const payload = {
        inmate_id: createForm.inmate_id,
        to_prison_id: createForm.to_prison_id,
        scheduled_date: createForm.scheduled_date || null,
        transfer_reason: finalReason,
        priority: createForm.priority,
        remarks: createForm.remarks
      };

      const res = await officerApi.requestTransfer(payload);
      if (res.data?.success) {
        setShowCreateModal(false);
        const trfId = res.data.data?.transfer_id ? ` (${res.data.data.transfer_id})` : '';
        setSuccess(
          `Transfer request ${res.data.data?.transfer_reference || ''}${trfId} created with status PENDING.`
        );
        await Promise.all([fetchStatsAndLookups(), fetchTransfers()]);
        if (onDataMutated) onDataMutated();
      }
    } catch (err) {
      const parsed = parseApiErrors(err);
      setCreateError(parsed.message);
      setCreateFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmittingCreate(false);
    }
  };

  const openDetails = async (transferId) => {
    setLoadingDetail(true);
    setError('');
    try {
      const res = await officerApi.getTransferById(transferId);
      if (res.data?.success) {
        setDetailTransfer(res.data.data);
      }
    } catch (err) {
      setError(parseApiErrors(err).message);
    } finally {
      setLoadingDetail(false);
    }
  };

  const openWorkflowModal = (type, transfer) => {
    setActionModal({ type, transfer });
    setActionDate(transfer.scheduled_date || serverToday);
    setActionRemarks('');
    setActionError('');
  };

  const handleSubmitWorkflowAction = async (e) => {
    e.preventDefault();
    if (!actionModal || submittingAction) return;
    setSubmittingAction(true);
    setActionError('');
    setSuccess('');
    setError('');

    const { type, transfer } = actionModal;
    try {
      let res;
      if (type === 'SCHEDULE') {
        res = await officerApi.scheduleTransfer(transfer.transfer_id, {
          scheduled_date: actionDate,
          remarks: actionRemarks
        });
      } else if (type === 'DISPATCH') {
        res = await officerApi.dispatchTransfer(transfer.transfer_id, { remarks: actionRemarks });
      } else if (type === 'COMPLETE') {
        res = await officerApi.completeTransfer(transfer.transfer_id, { remarks: actionRemarks });
      } else if (type === 'CANCEL') {
        res = await officerApi.cancelTransfer(transfer.transfer_id, { remarks: actionRemarks });
      }

      if (res?.data?.success) {
        setSuccess(res.data.message || 'Transfer updated successfully.');
        setActionModal(null);
        if (detailTransfer?.transfer_id === transfer.transfer_id) {
          setDetailTransfer(res.data.data);
        }
        await Promise.all([fetchStatsAndLookups(), fetchTransfers()]);
        if (onDataMutated) onDataMutated();
      }
    } catch (err) {
      setActionError(parseApiErrors(err).message);
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleClearFilters = () => {
    setSearch('');
    setPriorityFilter('');
    setFromPrisonFilter('');
    setToPrisonFilter('');
    setReqDateFrom('');
    setReqDateTo('');
    setSchedDateFrom('');
    setSchedDateTo('');
    setPage(1);
  };

  const hasFilters = Boolean(
    search || priorityFilter || fromPrisonFilter || toPrisonFilter || reqDateFrom || reqDateTo || schedDateFrom || schedDateTo
  );

  return (
    <div className="space-y-6">
      {/* 1. HEADER & INSTITUTION CONTEXT */}
      <div className="bg-white rounded-2xl border border-[#D9E2EC] p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-[#12304A] flex items-center gap-2">
                <ArrowRightLeft size={20} className="text-[#1E5A7A]" /> Prison Transfers Management
              </h2>
              {stats.officerPrison && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F4F7F9] text-[#12304A] border border-[#D9E2EC]">
                  <Building2 size={12} /> {stats.officerPrison.prison_name}
                </span>
              )}
            </div>
            <p className="text-xs text-[#667085] mt-1">
              Coordinate outgoing transfer requests, track department authorizations, schedule escorts, dispatch inmates, and confirm incoming arrivals.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => Promise.all([fetchStatsAndLookups(), fetchTransfers()])}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9] rounded-lg text-xs font-semibold transition-colors"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-bold shadow-sm transition-colors"
            >
              <Plus size={15} /> New Transfer Request
            </button>
          </div>
        </div>

        {/* 2. SUMMARY CARDS (6 REAL DB COUNTS) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
          {[
            { label: 'Total Transfers', value: stats.totalTransfers, tab: 'ALL', accent: 'text-[#12304A]' },
            { label: 'Pending Transfers', value: stats.pendingTransfers, tab: 'PENDING', accent: 'text-amber-700' },
            { label: 'Scheduled Transfers', value: stats.scheduledTransfers, tab: 'SCHEDULED', accent: 'text-indigo-700' },
            { label: 'In-Transit Transfers', value: stats.inTransitTransfers, tab: 'IN_TRANSIT', accent: 'text-purple-700' },
            { label: 'Incoming Transfers', value: stats.incomingTransfers, tab: 'INCOMING', accent: 'text-[#1E5A7A]' },
            { label: 'Completed Transfers', value: stats.completedTransfers, tab: 'COMPLETED', accent: 'text-emerald-700' }
          ].map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={() => {
                setActiveSubTab(card.tab);
                setPage(1);
              }}
              className={`text-left p-3.5 rounded-xl border transition-all ${
                activeSubTab === card.tab
                  ? 'border-[#12304A] bg-[#F4F7F9] shadow-sm'
                  : 'border-[#D9E2EC] bg-white hover:border-[#6FB8C8]'
              }`}
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">{card.label}</div>
              <div className={`text-2xl font-bold mt-1 ${card.accent}`}>{card.value ?? 0}</div>
            </button>
          ))}
        </div>

        {/* Priority Breakdown Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC] text-[11px] text-[#667085] mb-5">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              Outgoing: <strong className="text-[#12304A]">{stats.outgoingTransfers}</strong>
            </span>
            <span>
              Approved: <strong className="text-[#1E5A7A]">{stats.approvedTransfers}</strong>
            </span>
            <span>
              Cancelled / Rejected: <strong className="text-[#12304A]">{stats.cancelledOrRejectedTransfers}</strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span>Priority counts:</span>
            {PRIORITY_OPTIONS.map((p) => (
              <span key={p} className="inline-flex items-center gap-1">
                <PriorityBadge priority={p} />
                <strong className="text-[#1F2933]">{stats.byPriority?.[p] ?? 0}</strong>
              </span>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mb-4 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
            <CheckCircle2 size={15} className="shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* 3. TRANSFER NAVIGATION SUB-TABS */}
        <div className="border-b border-[#D9E2EC] mb-4 flex overflow-x-auto space-x-5">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveSubTab(tab.key);
                setPage(1);
              }}
              className={`py-2.5 border-b-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                activeSubTab === tab.key
                  ? 'border-[#12304A] text-[#12304A] font-bold'
                  : 'border-transparent text-[#667085] hover:text-[#12304A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 4. SEARCH & MULTI-FILTERS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 bg-[#F4F7F9] p-3.5 rounded-xl border border-[#D9E2EC] mb-5 text-xs">
          <div className="lg:col-span-2 relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ref, inmate #, inmate name, reason..."
              className="w-full pl-8 pr-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933]"
            />
          </div>
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933]"
          >
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select
            value={fromPrisonFilter}
            onChange={(e) => {
              setFromPrisonFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933]"
          >
            <option value="">From: Any Allowed</option>
            {(lookups.allPrisons || []).map((p) => (
              <option key={p.prison_id} value={p.prison_id}>From: {p.prison_name}</option>
            ))}
          </select>
          <select
            value={toPrisonFilter}
            onChange={(e) => {
              setToPrisonFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs text-[#1F2933]"
          >
            <option value="">To: Any Allowed</option>
            {(lookups.allPrisons || []).map((p) => (
              <option key={p.prison_id} value={p.prison_id}>To: {p.prison_name}</option>
            ))}
          </select>
          <div className="flex items-center gap-1.5">
            {hasFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="w-full px-3 py-2 bg-white border border-[#D9E2EC] rounded-lg text-xs font-semibold text-[#12304A] hover:bg-slate-50"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Date range row */}
          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-[#667085]">Request Date:</span>
            <input
              type="date"
              value={reqDateFrom}
              onChange={(e) => { setReqDateFrom(e.target.value); setPage(1); }}
              className="px-2.5 py-1.5 bg-white border border-[#D9E2EC] rounded-lg text-xs"
            />
            <span className="text-[#667085]">to</span>
            <input
              type="date"
              value={reqDateTo}
              onChange={(e) => { setReqDateTo(e.target.value); setPage(1); }}
              className="px-2.5 py-1.5 bg-white border border-[#D9E2EC] rounded-lg text-xs"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-[#667085]">Scheduled Date:</span>
            <input
              type="date"
              value={schedDateFrom}
              onChange={(e) => { setSchedDateFrom(e.target.value); setPage(1); }}
              className="px-2.5 py-1.5 bg-white border border-[#D9E2EC] rounded-lg text-xs"
            />
            <span className="text-[#667085]">to</span>
            <input
              type="date"
              value={schedDateTo}
              onChange={(e) => { setSchedDateTo(e.target.value); setPage(1); }}
              className="px-2.5 py-1.5 bg-white border border-[#D9E2EC] rounded-lg text-xs"
            />
          </div>
        </div>

        {/* 5. TRANSFERS TABLE */}
        <div className="overflow-x-auto border border-[#D9E2EC] rounded-xl">
          {loading ? (
            <div className="py-12">
              <LoadingSpinner text="Loading prison transfer records..." />
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#D9E2EC] text-[#667085] uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">Transfer Ref</th>
                  <th className="py-3 px-4">Direction</th>
                  <th className="py-3 px-4">Inmate</th>
                  <th className="py-3 px-4">Originating → Destination</th>
                  <th className="py-3 px-4">Request / Scheduled</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {transfers.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="py-10 text-center text-[#667085]">
                      No transfer records found for the current view.
                    </td>
                  </tr>
                ) : (
                  transfers.map((t) => {
                    const isOutgoing = t.direction === 'OUTGOING';
                    const isIncoming = t.direction === 'INCOMING';
                    const isUrgentRow = t.priority === 'URGENT' && !['COMPLETED', 'CANCELLED', 'REJECTED'].includes(t.transfer_status);

                    return (
                      <tr key={t.transfer_id} className={`hover:bg-[#FAFCFD] ${isUrgentRow ? 'bg-red-50/30' : ''}`}>
                        <td className="py-3 px-4 font-mono font-bold text-[#12304A]">
                          {t.transfer_reference}
                        </td>
                        <td className="py-3 px-4">
                          {isOutgoing ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-[#12304A] text-[10px] font-bold">
                              <ArrowUpRight size={11} /> OUTGOING
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-50 text-teal-800 text-[10px] font-bold">
                              <ArrowDownLeft size={11} /> INCOMING
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#12304A]">{t.inmate_name}</div>
                          <div className="text-[10px] font-mono text-[#667085]">{t.inmate_number}</div>
                        </td>
                        <td className="py-3 px-4 text-[#475569]">
                          <div>{t.from_prison}</div>
                          <div className="font-semibold text-[#12304A]">&rarr; {t.to_prison}</div>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-[#475569]">
                          <div>Req: {t.request_date}</div>
                          <div className="text-[#1E5A7A]">Sch: {t.scheduled_date || '—'}</div>
                        </td>
                        <td className="py-3 px-4 max-w-[200px] truncate text-[#1F2933]" title={t.transfer_reason}>
                          {t.transfer_reason}
                        </td>
                        <td className="py-3 px-4">
                          <PriorityBadge priority={t.priority} />
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={t.transfer_status} />
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => openDetails(t.transfer_id)}
                              title="View Transfer Details"
                              className="p-1.5 rounded-lg border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9]"
                            >
                              <Eye size={13} />
                            </button>

                            {t.transfer_status === 'PENDING' && (
                              <span
                                title="Awaiting Department / Approving Authority review"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-50 text-amber-800 text-[10px] font-semibold border border-amber-200"
                              >
                                <Clock size={11} /> Awaiting Auth
                              </span>
                            )}

                            {isOutgoing && t.transfer_status === 'APPROVED' && (
                              <button
                                type="button"
                                onClick={() => openWorkflowModal('SCHEDULE', t)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1E5A7A] hover:bg-[#12304A] text-white text-[11px] font-semibold"
                              >
                                <Calendar size={12} /> Schedule
                              </button>
                            )}

                            {isOutgoing && t.transfer_status === 'SCHEDULED' && (
                              <button
                                type="button"
                                onClick={() => openWorkflowModal('DISPATCH', t)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-[11px] font-semibold"
                              >
                                <Truck size={12} /> Dispatch
                              </button>
                            )}

                            {isOutgoing && ['APPROVED', 'SCHEDULED'].includes(t.transfer_status) && (
                              <button
                                type="button"
                                onClick={() => openWorkflowModal('CANCEL', t)}
                                title="Cancel Transfer"
                                className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                              >
                                <XCircle size={13} />
                              </button>
                            )}

                            {isIncoming && t.transfer_status === 'IN_TRANSIT' && (
                              <button
                                type="button"
                                onClick={() => openWorkflowModal('COMPLETE', t)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                              >
                                <CheckCircle2 size={12} /> Confirm Arrival
                              </button>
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

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between text-xs text-[#667085]">
            <span>
              Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D9E2EC] bg-white disabled:opacity-40"
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D9E2EC] bg-white disabled:opacity-40"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: NEW TRANSFER REQUEST */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#D9E2EC] w-full max-w-xl p-6 shadow-2xl my-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#D9E2EC] pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                  <ArrowRightLeft size={18} className="text-[#1E5A7A]" /> New Inter-Prison Transfer Request
                </h3>
                <p className="text-[11px] text-[#667085] mt-0.5">
                  Submitted requests begin in PENDING status and require formal authorization before scheduling.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-[#667085] hover:text-[#12304A]"
              >
                <X size={20} />
              </button>
            </div>

            {createError && (
              <div className="mb-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                <AlertCircle size={14} className="shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitCreateTransfer} className="space-y-3.5 text-xs">
              {/* 1. Inmate (Searchable dropdown from officer's prison) */}
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Inmate (Eligible in Your Prison) *</label>
                <input
                  type="text"
                  value={inmateQuery}
                  onChange={(e) => setInmateQuery(e.target.value)}
                  placeholder="Search eligible inmates by inmate # or name..."
                  className="w-full px-3 py-1.5 mb-1.5 border border-[#D9E2EC] rounded-lg bg-[#F4F7F9] text-xs"
                />
                <select
                  required
                  value={createForm.inmate_id}
                  onChange={(e) => setCreateForm({ ...createForm, inmate_id: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-white text-xs"
                >
                  <option value="">
                    {filteredEligibleInmates.length === 0
                      ? '-- No Eligible Active Inmates Available --'
                      : '-- Select Eligible Inmate --'}
                  </option>
                  {filteredEligibleInmates.map((i) => (
                    <option key={i.inmate_id} value={i.inmate_id}>
                      {i.inmate_number} — {i.full_name} ({i.legal_status})
                    </option>
                  ))}
                </select>
                {createFieldErrors.inmate_id && (
                  <p className="mt-1 text-[11px] text-[#C0392B]">{createFieldErrors.inmate_id}</p>
                )}
              </div>

              {/* 2. From Prison (Read-only authenticated officer's prison) & 3. To Prison */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">From Prison (Assigned Facility)</label>
                  <input
                    type="text"
                    readOnly
                    value={lookups.fromPrison ? `${lookups.fromPrison.prison_name} (${lookups.fromPrison.prison_code})` : 'Resolving from profile...'}
                    className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-[#F4F7F9] text-[#475569] text-xs font-semibold cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Request Date (Server Date)</label>
                  <input
                    type="date"
                    readOnly
                    value={serverToday}
                    className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-[#F4F7F9] text-[#475569] text-xs font-mono cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">To Prison (Destination Facility) *</label>
                <input
                  type="text"
                  value={prisonQuery}
                  onChange={(e) => setPrisonQuery(e.target.value)}
                  placeholder="Search destination prisons by name or district..."
                  className="w-full px-3 py-1.5 mb-1.5 border border-[#D9E2EC] rounded-lg bg-[#F4F7F9] text-xs"
                />
                <select
                  required
                  value={createForm.to_prison_id}
                  onChange={(e) => setCreateForm({ ...createForm, to_prison_id: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-white text-xs"
                >
                  <option value="">-- Select Destination Prison --</option>
                  {filteredDestinationPrisons.map((p) => (
                    <option key={p.prison_id} value={p.prison_id}>
                      {p.prison_name} — {p.district} ({p.prison_code})
                    </option>
                  ))}
                </select>
                {createFieldErrors.to_prison_id && (
                  <p className="mt-1 text-[11px] text-[#C0392B]">{createFieldErrors.to_prison_id}</p>
                )}
              </div>

              {/* 5. Scheduled Date & 7. Priority */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Proposed Scheduled Date (Optional)</label>
                  <input
                    type="date"
                    min={serverToday}
                    value={createForm.scheduled_date}
                    onChange={(e) => setCreateForm({ ...createForm, scheduled_date: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-white text-xs"
                  />
                  {createFieldErrors.scheduled_date && (
                    <p className="mt-1 text-[11px] text-[#C0392B]">{createFieldErrors.scheduled_date}</p>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Priority *</label>
                  <select
                    required
                    value={createForm.priority}
                    onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-white text-xs"
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                  {createFieldErrors.priority && (
                    <p className="mt-1 text-[11px] text-[#C0392B]">{createFieldErrors.priority}</p>
                  )}
                </div>
              </div>

              {/* 6. Transfer Reason */}
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Transfer Reason *</label>
                <select
                  required
                  value={selectedReasonOption}
                  onChange={(e) => setSelectedReasonOption(e.target.value)}
                  className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-white text-xs"
                >
                  {SRI_LANKAN_TRANSFER_REASONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                {selectedReasonOption === 'Other Authorized Reasons' && (
                  <input
                    type="text"
                    required
                    maxLength={255}
                    value={customReasonText}
                    onChange={(e) => setCustomReasonText(e.target.value)}
                    placeholder="Specify authorized transfer reason..."
                    className="mt-2 w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-white text-xs"
                  />
                )}
                {createFieldErrors.transfer_reason && (
                  <p className="mt-1 text-[11px] text-[#C0392B]">{createFieldErrors.transfer_reason}</p>
                )}
              </div>

              {/* 8. Remarks */}
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">
                  Remarks / Escort & Authorization Notes
                  {(createForm.priority === 'HIGH' || createForm.priority === 'URGENT') && (
                    <span className="text-[#C0392B] ml-1">(Required for {createForm.priority} priority) *</span>
                  )}
                </label>
                <textarea
                  rows={2}
                  required={createForm.priority === 'HIGH' || createForm.priority === 'URGENT'}
                  value={createForm.remarks}
                  onChange={(e) => setCreateForm({ ...createForm, remarks: e.target.value })}
                  placeholder="Operational justification, escort instructions, or department authorization reference..."
                  className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-white text-xs"
                />
                {createFieldErrors.remarks && (
                  <p className="mt-1 text-[11px] text-[#C0392B]">{createFieldErrors.remarks}</p>
                )}
              </div>

              <div className="pt-3 border-t border-[#D9E2EC] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#D9E2EC] text-[#667085] hover:bg-[#F4F7F9] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCreate}
                  className="px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-bold disabled:opacity-50"
                >
                  {submittingCreate ? 'Submitting...' : 'Submit Transfer Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: TRANSFER DETAILS VIEW */}
      {(detailTransfer || loadingDetail) && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#D9E2EC] w-full max-w-3xl p-6 shadow-2xl my-4 max-h-[90vh] overflow-y-auto">
            {loadingDetail ? (
              <div className="py-12">
                <LoadingSpinner text="Loading transfer record details..." />
              </div>
            ) : detailTransfer && (
              <div className="space-y-5 text-xs">
                <div className="flex items-start justify-between border-b border-[#D9E2EC] pb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-[#1E5A7A] bg-[#F4F7F9] px-2.5 py-0.5 rounded">
                        {detailTransfer.transfer_reference}
                      </span>
                      <StatusBadge status={detailTransfer.transfer_status} />
                      <PriorityBadge priority={detailTransfer.priority} />
                    </div>
                    <h3 className="text-lg font-bold text-[#12304A] mt-1.5">
                      {detailTransfer.inmate_name} ({detailTransfer.inmate_number})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailTransfer(null)}
                    className="text-[#667085] hover:text-[#12304A]"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Visual Progression Bar */}
                {(() => {
                  const prog = getProgressStages(detailTransfer.transfer_status);
                  return (
                    <div className="rounded-xl border border-[#D9E2EC] bg-[#FAFCFD] p-4">
                      {prog.isTerminatedEarly ? (
                        <div className="flex items-center gap-2 text-rose-700 font-semibold">
                          <ShieldAlert size={16} />
                          Transfer workflow ended with status: <strong>{detailTransfer.transfer_status}</strong>
                        </div>
                      ) : (
                        <div className="grid grid-cols-5 gap-2">
                          {prog.stages.map((st, idx) => {
                            const done = idx <= prog.completedIndex;
                            return (
                              <div key={st.key} className="text-center">
                                <div
                                  className={`h-2 rounded-full mb-1.5 ${
                                    done ? 'bg-[#1E5A7A]' : 'bg-[#D9E2EC]'
                                  }`}
                                />
                                <div className={`text-[10px] font-bold ${done ? 'text-[#12304A]' : 'text-[#667085]'}`}>
                                  {st.label}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Full Transfer Attributes */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#F4F7F9] p-4 rounded-xl border border-[#D9E2EC]">
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Transfer ID</span>
                    <span className="font-mono font-bold text-[#12304A]">{detailTransfer.transfer_id}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">From Prison</span>
                    <span className="font-semibold text-[#1F2933]">{detailTransfer.from_prison}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">To Prison</span>
                    <span className="font-semibold text-[#12304A]">{detailTransfer.to_prison}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Inmate Current Prison</span>
                    <span className="font-semibold text-[#1E5A7A]">{detailTransfer.current_prison_name || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Request Date</span>
                    <span className="font-mono text-[#1F2933]">{detailTransfer.request_date}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Scheduled Date</span>
                    <span className="font-mono text-[#12304A]">{detailTransfer.scheduled_date || 'Not Scheduled'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Requested By</span>
                    <span className="text-[#1F2933]">
                      {detailTransfer.requested_by_name || detailTransfer.requested_by || '—'}
                      {detailTransfer.requested_by_staff_number ? ` (${detailTransfer.requested_by_staff_number})` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Created At</span>
                    <span className="font-mono text-[#1F2933]">{detailTransfer.created_at || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Updated At</span>
                    <span className="font-mono text-[#1F2933]">{detailTransfer.updated_at || '—'}</span>
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Transfer Reason</span>
                    <span className="text-[#1F2933] font-medium">{detailTransfer.transfer_reason}</span>
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <span className="text-[10px] uppercase font-semibold text-[#667085] block">Remarks</span>
                    <span className="text-[#1F2933] whitespace-pre-line">{detailTransfer.remarks || '—'}</span>
                  </div>
                </div>

                <div className="flex justify-end border-t border-[#D9E2EC] pt-3">
                  <button
                    type="button"
                    onClick={() => setDetailTransfer(null)}
                    className="px-4 py-2 rounded-lg border border-[#D9E2EC] bg-white text-[#12304A] hover:bg-[#F4F7F9] font-semibold"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 3: LIFECYCLE ACTION (SCHEDULE / DISPATCH / CONFIRM ARRIVAL / CANCEL) */}
      {actionModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D9E2EC] w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#D9E2EC] pb-3 mb-4">
              <h3 className="text-base font-bold text-[#12304A]">
                {actionModal.type === 'SCHEDULE' && 'Schedule Approved Transfer'}
                {actionModal.type === 'DISPATCH' && 'Dispatch Inmate (Set IN_TRANSIT)'}
                {actionModal.type === 'COMPLETE' && 'Confirm Arrival & Complete Transfer'}
                {actionModal.type === 'CANCEL' && 'Cancel Transfer'}
              </h3>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="text-[#667085] hover:text-[#12304A]"
              >
                <X size={20} />
              </button>
            </div>

            {actionError && (
              <div className="mb-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                <AlertCircle size={14} className="shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitWorkflowAction} className="space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC] space-y-1">
                <div>
                  <span className="text-[#667085]">Reference:</span>{' '}
                  <strong className="font-mono text-[#12304A]">{actionModal.transfer.transfer_reference}</strong>
                </div>
                <div>
                  <span className="text-[#667085]">Inmate:</span>{' '}
                  <strong className="text-[#12304A]">
                    {actionModal.transfer.inmate_name} ({actionModal.transfer.inmate_number})
                  </strong>
                </div>
                <div>
                  <span className="text-[#667085]">Route:</span>{' '}
                  <span>{actionModal.transfer.from_prison} &rarr; {actionModal.transfer.to_prison}</span>
                </div>
              </div>

              {actionModal.type === 'COMPLETE' && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                  Confirming arrival updates the inmate&apos;s assigned prison to <strong>{actionModal.transfer.to_prison}</strong> and closes active cell assignments at the originating prison.
                </div>
              )}

              {actionModal.type === 'SCHEDULE' && (
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Confirmed Scheduled Date *</label>
                  <input
                    type="date"
                    required
                    min={serverToday}
                    value={actionDate}
                    onChange={(e) => setActionDate(e.target.value)}
                    className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg text-xs"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Operational Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={actionRemarks}
                  onChange={(e) => setActionRemarks(e.target.value)}
                  placeholder="Escort vehicle / officer-in-charge / arrival verification note..."
                  className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg text-xs"
                />
              </div>

              <div className="pt-3 border-t border-[#D9E2EC] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActionModal(null)}
                  className="px-3.5 py-2 rounded-lg border border-[#D9E2EC] text-[#667085] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className={`px-4 py-2 text-white rounded-lg font-bold disabled:opacity-50 ${
                    actionModal.type === 'CANCEL'
                      ? 'bg-[#C0392B] hover:bg-red-700'
                      : actionModal.type === 'COMPLETE'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-[#12304A] hover:bg-[#1E5A7A]'
                  }`}
                >
                  {submittingAction ? 'Processing...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
