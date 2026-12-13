import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  ArrowRightLeft, Plus, Search, Eye, Edit3, X, RefreshCw,
  ChevronLeft, ChevronRight, ChevronDown, Loader2, Building2,
  UserCheck, RotateCcw, AlertCircle, MapPin
} from 'lucide-react';
import { toast } from 'sonner';
import { officerApi } from '../../api/officerApi';
import LoadingSpinner from '../common/LoadingSpinner';

const TRANSFER_REASONS = [
  'Administrative / Institutional Reasons',
  'Overcrowding / Accommodation',
  'Security and Safety',
  'Medical Reasons',
  'Court-Related Reasons',
  'Rehabilitation / Programme-Related Reasons',
  'Prisoner Welfare',
  'Other'
];

const TRANSFER_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
const BASE_RECORDING_STATUSES = ['PENDING', 'SCHEDULED', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED'];

function todayIso() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date());
}

function StatusBadge({ status }) {
  const styles = {
    COMPLETED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    IN_TRANSIT: 'bg-blue-100 text-blue-800 border-blue-200',
    SCHEDULED: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
    CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
    APPROVED: 'bg-teal-100 text-teal-800 border-teal-200',
    REJECTED: 'bg-red-100 text-red-800 border-red-200'
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${styles[status] || styles.PENDING}`}>
      {status || 'PENDING'}
    </span>
  );
}

function PriorityBadge({ priority }) {
  const styles = {
    URGENT: 'bg-red-100 text-red-800 border-red-200',
    HIGH: 'bg-orange-100 text-orange-800 border-orange-200',
    MEDIUM: 'bg-amber-100 text-amber-800 border-amber-200',
    LOW: 'bg-slate-100 text-slate-700 border-slate-200'
  };
  return (
    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${styles[priority] || styles.MEDIUM}`}>
      {priority || 'MEDIUM'}
    </span>
  );
}

function createEmptyForm() {
  return {
    inmate_id: '',
    to_prison_id: '',
    destination: '',
    request_date: todayIso(),
    scheduled_date: '',
    transfer_reason: TRANSFER_REASONS[0],
    custom_reason: '',
    priority: 'MEDIUM',
    transfer_status: 'PENDING',
    remarks: ''
  };
}

function formatCellLabel(cellBlock, cellNumber, combined) {
  if (combined && combined.trim()) return combined.trim();
  const parts = [cellBlock, cellNumber].filter(Boolean);
  return parts.length > 0 ? parts.join(' - ') : 'Unassigned';
}

function SearchableInmateDropdown({
  inmates,
  value,
  onChange,
  loading,
  error,
  onRetry,
  disabled = false
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selectedInmate = useMemo(
    () => inmates.find((inm) => inm.inmate_id === value) || null,
    [inmates, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return inmates;
    return inmates.filter((inm) => {
      const text = [
        inm.inmate_number,
        inm.full_name,
        inm.prison_name,
        inm.inmate_status
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });
  }, [inmates, query]);

  return (
    <div ref={containerRef} className="relative space-y-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between px-3 py-2.5 text-left text-xs rounded-lg border transition ${
          disabled
            ? 'bg-slate-100 text-slate-500 border-[#D9E2EC] cursor-not-allowed'
            : open
              ? 'bg-white border-[#12304A] ring-2 ring-[#6FB8C8]/25'
              : 'bg-white border-[#D9E2EC] hover:border-[#6FB8C8]'
        }`}
      >
        {loading ? (
          <span className="text-[#667085]">Loading eligible inmates from prison database...</span>
        ) : selectedInmate ? (
          <span className="font-semibold text-[#12304A] truncate">
            {selectedInmate.inmate_number} &mdash; {selectedInmate.full_name}
            {selectedInmate.prison_name ? ` (${selectedInmate.prison_name})` : ''}
          </span>
        ) : (
          <span className="text-[#667085]">-- Select inmate belonging to your assigned prison --</span>
        )}
        <span className="flex items-center gap-1 ml-2 flex-shrink-0">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={0}
              title="Clear inmate"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  onChange('');
                }
              }}
              className="p-0.5 text-[#667085] hover:text-red-600 rounded"
            >
              <X size={13} />
            </span>
          )}
          <ChevronDown size={14} className="text-[#667085]" />
        </span>
      </button>

      {error && (
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          <span className="flex items-center gap-1.5">
            <AlertCircle size={14} /> {error}
          </span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-2 py-1 text-[11px] font-semibold bg-white border border-red-200 rounded hover:bg-red-100"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1 bg-white border border-[#D9E2EC] rounded-xl shadow-lg overflow-hidden">
          <div className="p-2 border-b border-[#D9E2EC] bg-[#F4F7F9]">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-2.5 text-[#667085]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by inmate number or full name..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#D9E2EC] rounded-md focus:outline-none focus:border-[#12304A]"
              />
            </div>
          </div>
          <div className="max-h-52 overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="p-4 text-center text-xs text-[#667085]">Loading inmates...</div>
            ) : filtered.length > 0 ? (
              filtered.map((inm) => {
                const isSelected = inm.inmate_id === value;
                return (
                  <button
                    key={inm.inmate_id}
                    type="button"
                    onClick={() => {
                      onChange(inm.inmate_id);
                      setOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs hover:bg-[#F4F7F9] transition ${
                      isSelected ? 'bg-[#6FB8C8]/15 font-semibold' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#12304A]">
                        {inm.inmate_number} &mdash; {inm.full_name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                        {inm.inmate_status}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#667085] mt-0.5">
                      Prison: {inm.prison_name || inm.prison_id} &bull; Cell: {formatCellLabel(inm.cell_block, inm.cell_number, inm.current_cell)}
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="p-4 text-center text-xs text-[#667085]">
                {inmates.length === 0
                  ? 'No eligible active inmates found in your assigned prison without open transfers.'
                  : 'No eligible inmates match your search.'}
              </div>
            )}
          </div>
        </div>
      )}

      {selectedInmate && (
        <div className="p-3 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC] grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
          <div>
            <span className="text-[#667085] block">Inmate No.</span>
            <strong className="font-mono text-[#12304A]">{selectedInmate.inmate_number}</strong>
          </div>
          <div className="sm:col-span-2">
            <span className="text-[#667085] block">Full Name</span>
            <strong className="text-[#1F2933]">{selectedInmate.full_name}</strong>
          </div>
          <div>
            <span className="text-[#667085] block">Current Prison</span>
            <strong className="text-[#1F2933]">{selectedInmate.prison_name || selectedInmate.prison_id}</strong>
          </div>
          <div>
            <span className="text-[#667085] block">Cell / Status</span>
            <strong className="text-[#1F2933]">
              {formatCellLabel(selectedInmate.cell_block, selectedInmate.cell_number, selectedInmate.current_cell)}
            </strong>{' '}
            <span className="text-[10px] font-semibold text-emerald-700">({selectedInmate.inmate_status})</span>
          </div>
        </div>
      )}
    </div>
  );
}

function SearchablePrisonDropdown({
  prisons,
  value,
  onChange,
  loading,
  disabled = false
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selectedPrison = useMemo(
    () => prisons.find((p) => p.prison_id === value) || null,
    [prisons, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return prisons;
    return prisons.filter((p) => {
      const text = [p.prison_name, p.prison_code, p.district]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });
  }, [prisons, query]);

  return (
    <div ref={containerRef} className="relative space-y-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between px-3 py-2 text-left text-xs rounded-lg border transition ${
          disabled
            ? 'bg-slate-100 text-slate-500 border-[#D9E2EC] cursor-not-allowed'
            : open
              ? 'bg-white border-[#12304A] ring-2 ring-[#6FB8C8]/25'
              : 'bg-white border-[#D9E2EC] hover:border-[#6FB8C8]'
        }`}
      >
        {loading ? (
          <span className="text-[#667085]">Loading active prisons...</span>
        ) : selectedPrison ? (
          <span className="font-semibold text-[#12304A] truncate">
            {selectedPrison.prison_name}
            {selectedPrison.prison_code ? ` (${selectedPrison.prison_code})` : ''}
          </span>
        ) : (
          <span className="text-[#667085]">-- Select destination prison --</span>
        )}
        <ChevronDown size={14} className="text-[#667085] ml-2 flex-shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1 bg-white border border-[#D9E2EC] rounded-xl shadow-lg overflow-hidden">
          <div className="p-2 border-b border-[#D9E2EC] bg-[#F4F7F9]">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-2.5 text-[#667085]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search prison name, code, or district..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#D9E2EC] rounded-md focus:outline-none focus:border-[#12304A]"
              />
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-slate-100">
            {filtered.length > 0 ? (
              filtered.map((p) => (
                <button
                  key={p.prison_id}
                  type="button"
                  onClick={() => {
                    onChange(p.prison_id, p);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs hover:bg-[#F4F7F9] transition ${
                    p.prison_id === value ? 'bg-[#6FB8C8]/15 font-semibold' : ''
                  }`}
                >
                  <div className="font-semibold text-[#12304A]">
                    {p.prison_name} {p.prison_code ? `(${p.prison_code})` : ''}
                  </div>
                  <div className="text-[11px] text-[#667085]">
                    {p.district ? `District: ${p.district}` : ''}
                    {p.address ? ` • ${p.address}` : ''}
                  </div>
                </button>
              ))
            ) : (
              <div className="p-4 text-center text-xs text-[#667085]">
                No matching active destination prisons found.
              </div>
            )}
          </div>
        </div>
      )}

      {selectedPrison && (
        <div className="p-2.5 rounded-lg bg-[#F4F7F9] border border-[#D9E2EC] text-[11px] space-y-1">
          <div className="font-semibold text-[#12304A] flex items-center gap-1">
            <MapPin size={12} className="text-[#1E5A7A]" />
            {selectedPrison.prison_name}
            {selectedPrison.prison_code ? ` (${selectedPrison.prison_code})` : ''}
          </div>
          <div className="text-[#667085]">
            {selectedPrison.district && <span>District: <strong className="text-[#1F2933]">{selectedPrison.district}</strong></span>}
            {selectedPrison.district && selectedPrison.address && <span> &bull; </span>}
            {selectedPrison.address && <span>Address: <strong className="text-[#1F2933]">{selectedPrison.address}</strong></span>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TransferManagementPanel({ openCreateSignal = 0, onDataMutated }) {
  const [transfers, setTransfers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [stats, setStats] = useState({
    totalTransfers: 0,
    pendingTransfers: 0,
    scheduledTransfers: 0,
    inTransitTransfers: 0,
    completedTransfers: 0,
    outgoingTransfers: 0,
    incomingTransfers: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Lookups from backend
  const [fromPrison, setFromPrison] = useState(null);
  const [officerStaff, setOfficerStaff] = useState(null);
  const [eligibleInmates, setEligibleInmates] = useState([]);
  const [allPrisons, setAllPrisons] = useState([]);
  const [destinationPrisons, setDestinationPrisons] = useState([]);
  const [loadingLookups, setLoadingLookups] = useState(false);
  const [lookupsError, setLookupsError] = useState('');

  // Filters & Direction Tab
  const [direction, setDirection] = useState('ALL');
  const [search, setSearch] = useState('');
  const [fromPrisonFilter, setFromPrisonFilter] = useState('');
  const [toPrisonFilter, setToPrisonFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  // Modals
  const [modalMode, setModalMode] = useState(null); // 'CREATE' | 'EDIT' | 'VIEW'
  const [selectedTransfer, setSelectedTransfer] = useState(null);
  const [form, setForm] = useState(createEmptyForm);
  const [initialFormSnapshot, setInitialFormSnapshot] = useState(createEmptyForm);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const lastSignalRef = useRef(openCreateSignal);

  const loadLookups = useCallback(async () => {
    setLoadingLookups(true);
    setLookupsError('');
    try {
      const res = await officerApi.getTransferLookups();
      const d = res.data?.data || {};
      setFromPrison(d.fromPrison || null);
      setOfficerStaff(d.officerStaff || null);
      setEligibleInmates(Array.isArray(d.eligibleInmates) ? d.eligibleInmates : []);
      setAllPrisons(Array.isArray(d.allPrisons) ? d.allPrisons : []);
      setDestinationPrisons(Array.isArray(d.destinationPrisons) ? d.destinationPrisons : []);
    } catch (err) {
      const msg = err.message || 'Failed to load transfer lookup data.';
      setLookupsError(msg);
      setError(msg);
    } finally {
      setLoadingLookups(false);
    }
  }, []);

  const loadTransfers = useCallback(async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const [listRes, statsRes] = await Promise.all([
        officerApi.getTransfers({
          direction,
          search: search.trim() || undefined,
          from_prison_id: fromPrisonFilter || undefined,
          destination: toPrisonFilter || undefined,
          transfer_status: statusFilter || undefined,
          priority: priorityFilter || undefined,
          request_date_from: dateFrom || undefined,
          request_date_to: dateTo || undefined,
          page: targetPage,
          limit: 12
        }),
        officerApi.getTransferStatistics().catch(() => ({ data: { data: null } }))
      ]);
      const rows = Array.isArray(listRes.data?.data) ? listRes.data.data : [];
      setTransfers(rows);
      if (listRes.data?.pagination) setPagination(listRes.data.pagination);

      const s = statsRes.data?.data;
      if (s) {
        setStats({
          totalTransfers: Number(s.totalTransfers ?? 0),
          pendingTransfers: Number(s.pendingTransfers ?? 0),
          scheduledTransfers: Number(s.scheduledTransfers ?? 0),
          inTransitTransfers: Number(s.inTransitTransfers ?? 0),
          completedTransfers: Number(s.completedTransfers ?? 0),
          outgoingTransfers: Number(s.outgoingTransfers ?? 0),
          incomingTransfers: Number(s.incomingTransfers ?? 0)
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to load transfer records.');
    } finally {
      setLoading(false);
    }
  }, [page, direction, search, fromPrisonFilter, toPrisonFilter, statusFilter, priorityFilter, dateFrom, dateTo]);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) loadLookups();
    });
    return () => { mounted = false; };
  }, [loadLookups]);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) loadTransfers(page);
    });
    return () => { mounted = false; };
  }, [loadTransfers, page]);

  const openCreateModal = useCallback(() => {
    const fresh = createEmptyForm();
    setModalError('');
    setConfirmDiscard(false);
    setSelectedTransfer(null);
    setForm(fresh);
    setInitialFormSnapshot(fresh);
    setModalMode('CREATE');
    loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (openCreateSignal > lastSignalRef.current) {
      lastSignalRef.current = openCreateSignal;
      Promise.resolve().then(() => openCreateModal());
    }
  }, [openCreateSignal, openCreateModal]);

  const openViewModal = (tr) => {
    setModalError('');
    setConfirmDiscard(false);
    setSelectedTransfer(tr);
    setModalMode('VIEW');
  };

  const openEditModal = (tr) => {
    const isPresetReason = TRANSFER_REASONS.includes(tr.transfer_reason);
    const editValues = {
      inmate_id: tr.inmate_id || '',
      to_prison_id: tr.to_prison_id || '',
      destination: tr.destination || tr.to_prison || '',
      request_date: tr.request_date ? String(tr.request_date).slice(0, 10) : todayIso(),
      scheduled_date: tr.scheduled_date ? String(tr.scheduled_date).slice(0, 10) : '',
      transfer_reason: isPresetReason ? tr.transfer_reason : 'Other',
      custom_reason: isPresetReason ? '' : (tr.transfer_reason || ''),
      priority: tr.priority || 'MEDIUM',
      transfer_status: tr.transfer_status || 'PENDING',
      remarks: tr.remarks || ''
    };
    setModalError('');
    setConfirmDiscard(false);
    setSelectedTransfer(tr);
    setForm(editValues);
    setInitialFormSnapshot(editValues);
    setModalMode('EDIT');
  };

  const hasFormChanges = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initialFormSnapshot),
    [form, initialFormSnapshot]
  );

  const handleRequestCloseModal = () => {
    if ((modalMode === 'CREATE' || modalMode === 'EDIT') && hasFormChanges && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    setModalMode(null);
  };

  const handleClearForm = () => {
    const cleared = modalMode === 'EDIT'
      ? {
          ...createEmptyForm(),
          inmate_id: form.inmate_id
        }
      : createEmptyForm();
    setForm(cleared);
    setModalError('');
    setConfirmDiscard(false);
  };

  const handleResetFilters = () => {
    setDirection('ALL');
    setSearch('');
    setFromPrisonFilter('');
    setToPrisonFilter('');
    setStatusFilter('');
    setPriorityFilter('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setModalError('');
    setConfirmDiscard(false);

    const finalReason =
      form.transfer_reason === 'Other'
        ? form.custom_reason.trim()
        : form.transfer_reason;

    if (modalMode === 'CREATE' && !form.inmate_id) {
      setModalError('Please select an eligible inmate from your assigned prison.');
      return;
    }
    if (!form.to_prison_id && !form.destination) {
      setModalError('Please select a destination prison.');
      return;
    }
    const sourcePrisonId = modalMode === 'EDIT' ? selectedTransfer?.from_prison_id : fromPrison?.prison_id;
    if (sourcePrisonId && form.to_prison_id === sourcePrisonId) {
      setModalError('Destination prison cannot be the same as the source prison.');
      return;
    }
    if (!form.request_date) {
      setModalError('Transfer Date is required.');
      return;
    }
    if (form.scheduled_date && form.scheduled_date < form.request_date) {
      setModalError('Scheduled Transfer Date cannot be earlier than the Transfer Date.');
      return;
    }
    if (!finalReason || finalReason.length < 3) {
      setModalError('Please provide a valid transfer reason (at least 3 characters).');
      return;
    }
    if (['HIGH', 'URGENT'].includes(form.priority) && form.remarks.trim().length < 8) {
      setModalError('Remarks explanation (at least 8 characters) is required for HIGH or URGENT priority.');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      if (modalMode === 'EDIT' && selectedTransfer?.transfer_id) {
        await officerApi.updateTransfer(selectedTransfer.transfer_id, {
          to_prison_id: form.to_prison_id || undefined,
          destination: form.destination || undefined,
          request_date: form.request_date,
          scheduled_date: form.scheduled_date || null,
          transfer_reason: finalReason,
          priority: form.priority,
          transfer_status: form.transfer_status,
          remarks: form.remarks.trim() || null
        });
        toast.success(`Transfer record ${selectedTransfer.transfer_reference} updated.`);
      } else {
        const res = await officerApi.requestTransfer({
          inmate_id: form.inmate_id,
          to_prison_id: form.to_prison_id || undefined,
          destination: form.destination || undefined,
          request_date: form.request_date,
          scheduled_date: form.scheduled_date || null,
          transfer_reason: finalReason,
          priority: form.priority,
          transfer_status: form.transfer_status,
          remarks: form.remarks.trim() || null
        });
        const ref = res.data?.data?.transferReference || res.data?.data?.transfer_reference || '';
        toast.success(`Transfer record ${ref} saved to database.`);
      }

      setModalMode(null);
      await Promise.all([
        loadTransfers(modalMode === 'EDIT' ? page : 1),
        loadLookups()
      ]);
      if (modalMode === 'CREATE') setPage(1);
      if (onDataMutated) onDataMutated();
    } catch (err) {
      setModalError(err.message || 'Failed to save transfer details.');
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  };

  const availableDestinationPrisonsForModal = useMemo(() => {
    if (modalMode === 'EDIT') {
      return allPrisons.filter(
        (p) => p.status === 'ACTIVE' && p.prison_id !== selectedTransfer?.from_prison_id
      );
    }
    return destinationPrisons;
  }, [modalMode, allPrisons, destinationPrisons, selectedTransfer]);

  const editableStatusOptions = useMemo(() => {
    if (
      modalMode === 'EDIT'
      && selectedTransfer?.transfer_status
      && !BASE_RECORDING_STATUSES.includes(selectedTransfer.transfer_status)
    ) {
      return [selectedTransfer.transfer_status, ...BASE_RECORDING_STATUSES];
    }
    return BASE_RECORDING_STATUSES;
  }, [modalMode, selectedTransfer]);

  const hasActiveFilters = Boolean(
    direction !== 'ALL' || search || fromPrisonFilter || toPrisonFilter || statusFilter || priorityFilter || dateFrom || dateTo
  );

  return (
    <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#D9E2EC]">
        <div>
          <h3 className="font-bold text-lg text-[#12304A] flex items-center gap-2">
            <ArrowRightLeft size={19} className="text-[#1E5A7A]" />
            Prison Transfer Management
          </h3>
          <p className="text-xs text-[#667085]">
            Record and manage inmate transfers between prisons.
            {fromPrison?.prison_name && (
              <span className="ml-1 font-medium text-[#12304A]">
                Assigned Facility: {fromPrison.prison_name}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadTransfers(page)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#D9E2EC] rounded-lg text-[#12304A] hover:bg-[#F4F7F9]"
          >
            <RefreshCw size={13} /> Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg shadow-sm"
          >
            <Plus size={14} /> Record New Transfer
          </button>
        </div>
      </div>

      {/* Summary Cards (Real MySQL Aggregates) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="p-3 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC]">
          <span className="text-[10px] font-bold text-[#667085] uppercase block">Total Recorded</span>
          <div className="mt-1 text-xl font-bold text-[#12304A]">{stats.totalTransfers}</div>
        </div>
        <div className="p-3 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC]">
          <span className="text-[10px] font-bold text-[#667085] uppercase block">Pending</span>
          <div className="mt-1 text-xl font-bold text-amber-700">{stats.pendingTransfers}</div>
        </div>
        <div className="p-3 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC]">
          <span className="text-[10px] font-bold text-[#667085] uppercase block">Scheduled</span>
          <div className="mt-1 text-xl font-bold text-indigo-700">{stats.scheduledTransfers}</div>
        </div>
        <div className="p-3 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC]">
          <span className="text-[10px] font-bold text-[#667085] uppercase block">In-Transit</span>
          <div className="mt-1 text-xl font-bold text-blue-700">{stats.inTransitTransfers}</div>
        </div>
        <div className="p-3 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC]">
          <span className="text-[10px] font-bold text-[#667085] uppercase block">Completed</span>
          <div className="mt-1 text-xl font-bold text-emerald-700">{stats.completedTransfers}</div>
        </div>
        <div className="p-3 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC]">
          <span className="text-[10px] font-bold text-[#667085] uppercase block">Outgoing</span>
          <div className="mt-1 text-xl font-bold text-[#1E5A7A]">{stats.outgoingTransfers}</div>
        </div>
        <div className="p-3 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC]">
          <span className="text-[10px] font-bold text-[#667085] uppercase block">Incoming</span>
          <div className="mt-1 text-xl font-bold text-[#1E5A7A]">{stats.incomingTransfers}</div>
        </div>
      </div>

      {/* Direction Tabs + Count */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#D9E2EC] pb-2">
        <div className="flex items-center gap-2">
          {[
            { key: 'ALL', label: `All Transfers (${stats.totalTransfers})` },
            { key: 'OUTGOING', label: `Outgoing Transfers (${stats.outgoingTransfers})` },
            { key: 'INCOMING', label: `Incoming Transfers (${stats.incomingTransfers})` }
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => { setDirection(item.key); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                direction === item.key
                  ? 'bg-[#12304A] text-white'
                  : 'bg-[#F4F7F9] text-[#667085] hover:text-[#12304A]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-[#667085]">
          Showing <strong>{transfers.length}</strong> of <strong>{pagination.total}</strong> records
        </span>
      </div>

      {/* Search & Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-2.5 bg-[#F4F7F9]/70 p-3.5 rounded-xl border border-[#D9E2EC]">
        <div className="relative lg:col-span-2">
          <Search size={14} className="absolute left-2.5 top-2.5 text-[#667085]" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search reference, inmate no, name..."
            className="w-full pl-8 pr-3 py-2 text-xs border border-[#D9E2EC] rounded-lg bg-white"
          />
        </div>
        <select
          value={fromPrisonFilter}
          onChange={(e) => { setFromPrisonFilter(e.target.value); setPage(1); }}
          className="py-2 px-2.5 text-xs border border-[#D9E2EC] rounded-lg bg-white"
        >
          <option value="">All Source Prisons</option>
          {allPrisons.map((p) => (
            <option key={p.prison_id} value={p.prison_id}>{p.prison_name}</option>
          ))}
        </select>
        <select
          value={toPrisonFilter}
          onChange={(e) => { setToPrisonFilter(e.target.value); setPage(1); }}
          className="py-2 px-2.5 text-xs border border-[#D9E2EC] rounded-lg bg-white"
        >
          <option value="">All Destination Prisons</option>
          {allPrisons.map((p) => (
            <option key={p.prison_id} value={p.prison_id}>{p.prison_name}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="py-2 px-2.5 text-xs border border-[#D9E2EC] rounded-lg bg-white"
        >
          <option value="">All Statuses</option>
          {BASE_RECORDING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
          className="py-2 px-2.5 text-xs border border-[#D9E2EC] rounded-lg bg-white"
        >
          <option value="">All Priorities</option>
          {TRANSFER_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <div className="flex items-center gap-1 lg:col-span-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="w-full py-2 px-1.5 text-[11px] border border-[#D9E2EC] rounded-lg bg-white"
            title="Transfer Date From"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="w-full py-2 px-1.5 text-[11px] border border-[#D9E2EC] rounded-lg bg-white"
            title="Transfer Date To"
          />
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              title="Clear filters"
              className="px-2.5 py-2 text-[11px] font-semibold bg-white border border-[#D9E2EC] rounded-lg text-[#12304A] hover:bg-slate-100 whitespace-nowrap"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
      )}

      {/* Transfer Records Table */}
      {loading ? (
        <div className="py-10 flex justify-center"><LoadingSpinner /></div>
      ) : transfers.length > 0 ? (
        <div className="border border-[#D9E2EC] rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F7F9] text-[#667085] font-semibold border-b border-[#D9E2EC]">
              <tr>
                <th className="p-3">Transfer Reference</th>
                <th className="p-3">Inmate Number</th>
                <th className="p-3">Inmate Name</th>
                <th className="p-3">Source Prison</th>
                <th className="p-3">Destination Prison</th>
                <th className="p-3">Transfer Date</th>
                <th className="p-3">Scheduled Date</th>
                <th className="p-3">Reason</th>
                <th className="p-3">Priority</th>
                <th className="p-3">Status</th>
                <th className="p-3">Recorded By</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transfers.map((tr) => (
                <tr key={tr.transfer_id} className="hover:bg-slate-50">
                  <td className="p-3 font-mono font-semibold text-[#12304A] whitespace-nowrap">{tr.transfer_reference}</td>
                  <td className="p-3 font-mono text-[#667085] whitespace-nowrap">{tr.inmate_number}</td>
                  <td className="p-3 font-semibold text-[#1F2933]">{tr.inmate_name}</td>
                  <td className="p-3 text-[#667085]">{tr.from_prison || tr.from_prison_id}</td>
                  <td className="p-3 font-medium text-[#12304A]">{tr.destination || tr.destination_prison_name || tr.to_prison || tr.to_prison_id || '—'}</td>
                  <td className="p-3 whitespace-nowrap text-[#667085]">{tr.request_date || '—'}</td>
                  <td className="p-3 whitespace-nowrap text-[#667085]">{tr.scheduled_date || '—'}</td>
                  <td className="p-3 max-w-[160px] truncate" title={tr.transfer_reason}>{tr.transfer_reason}</td>
                  <td className="p-3"><PriorityBadge priority={tr.priority} /></td>
                  <td className="p-3"><StatusBadge status={tr.transfer_status} /></td>
                  <td className="p-3 text-[#667085]">{tr.requested_by_name || tr.requested_by || '—'}</td>
                  <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => openViewModal(tr)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold border border-[#D9E2EC] rounded text-[#12304A] hover:bg-slate-100"
                    >
                      <Eye size={12} /> View
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(tr)}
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
          No transfer records match your current filters. Click &ldquo;Record New Transfer&rdquo; to enter transfer details.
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

      {/* RECORD / EDIT TRANSFER MODAL */}
      {(modalMode === 'CREATE' || modalMode === 'EDIT') && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-xl border border-[#D9E2EC]">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9E2EC]">
              <div>
                <h3 className="font-bold text-base text-[#12304A]">
                  {modalMode === 'EDIT'
                    ? `Edit Transfer Details (${selectedTransfer?.transfer_reference})`
                    : 'Record New Transfer Details'}
                </h3>
                <p className="text-[11px] text-[#667085]">
                  Recording a transfer saves directly to the prison transfer register without automatically changing the inmate&apos;s current prison or cell assignment.
                </p>
              </div>
              <button type="button" onClick={handleRequestCloseModal} className="text-[#667085] hover:text-[#12304A]">
                <X size={18} />
              </button>
            </div>

            {modalError && (
              <div className="mt-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {modalError}
              </div>
            )}

            {confirmDiscard && (
              <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
                <span>You have entered unsaved transfer details. Discard changes and close?</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDiscard(false)}
                    className="px-2.5 py-1 bg-white border border-amber-300 rounded font-semibold"
                  >
                    Keep Editing
                  </button>
                  <button
                    type="button"
                    onClick={() => { setConfirmDiscard(false); setModalMode(null); }}
                    className="px-2.5 py-1 bg-amber-700 text-white rounded font-semibold"
                  >
                    Discard & Close
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
              {/* Field 1: Select Inmate */}
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Select Inmate *</label>
                {modalMode === 'CREATE' ? (
                  <SearchableInmateDropdown
                    inmates={eligibleInmates}
                    value={form.inmate_id}
                    onChange={(id) => setForm((f) => ({ ...f, inmate_id: id }))}
                    loading={loadingLookups}
                    error={lookupsError}
                    onRetry={loadLookups}
                  />
                ) : (
                  <div className="p-3 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC] grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div>
                      <span className="text-[#667085] block">Inmate No.</span>
                      <strong className="font-mono text-[#12304A]">{selectedTransfer?.inmate_number}</strong>
                    </div>
                    <div>
                      <span className="text-[#667085] block">Full Name</span>
                      <strong className="text-[#1F2933]">{selectedTransfer?.inmate_name}</strong>
                    </div>
                    <div>
                      <span className="text-[#667085] block">Current Prison</span>
                      <strong className="text-[#1F2933]">{selectedTransfer?.current_prison_name || '—'}</strong>
                    </div>
                    <div>
                      <span className="text-[#667085] block">Current Cell</span>
                      <strong className="text-[#1F2933]">{selectedTransfer?.current_cell || 'Unassigned'}</strong>
                    </div>
                  </div>
                )}
              </div>

              {/* Field 2 & Field 3: From Prison (Read-Only) & To Prison (Searchable) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">
                    <Building2 size={12} className="inline mr-1" /> From Prison (Assigned)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={
                      modalMode === 'EDIT'
                        ? `${selectedTransfer?.from_prison || selectedTransfer?.from_prison_id || ''}${selectedTransfer?.from_prison_code ? ` (${selectedTransfer.from_prison_code})` : ''}`
                        : (fromPrison ? `${fromPrison.prison_name}${fromPrison.prison_code ? ` (${fromPrison.prison_code})` : ''}` : 'Loading assigned prison...')
                    }
                    className="w-full py-2 px-3 border border-[#D9E2EC] rounded-lg bg-slate-100 text-[#1F2933] font-medium cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Destination Prison *</label>
                  <SearchablePrisonDropdown
                    prisons={availableDestinationPrisonsForModal}
                    value={form.to_prison_id}
                    onChange={(id, prisonObj) => setForm((f) => ({
                      ...f,
                      to_prison_id: id,
                      destination: prisonObj?.prison_name || ''
                    }))}
                    loading={loadingLookups}
                  />
                </div>
              </div>

              {/* Field 4 & Field 5: Transfer Date & Scheduled Transfer Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Transfer Date *</label>
                  <input
                    type="date"
                    required
                    value={form.request_date}
                    onChange={(e) => setForm((f) => ({ ...f, request_date: e.target.value }))}
                    className="w-full py-2 px-3 border border-[#D9E2EC] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Scheduled Transfer Date (Optional)</label>
                  <input
                    type="date"
                    min={form.request_date || undefined}
                    value={form.scheduled_date}
                    onChange={(e) => setForm((f) => ({ ...f, scheduled_date: e.target.value }))}
                    className="w-full py-2 px-3 border border-[#D9E2EC] rounded-lg"
                  />
                </div>
              </div>

              {/* Field 6: Transfer Reason */}
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Transfer Reason *</label>
                <select
                  value={form.transfer_reason}
                  onChange={(e) => setForm((f) => ({ ...f, transfer_reason: e.target.value }))}
                  className="w-full py-2 px-3 border border-[#D9E2EC] rounded-lg bg-white"
                >
                  {TRANSFER_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                {form.transfer_reason === 'Other' && (
                  <input
                    type="text"
                    required
                    value={form.custom_reason}
                    onChange={(e) => setForm((f) => ({ ...f, custom_reason: e.target.value }))}
                    placeholder="Enter specific reason for transfer..."
                    className="mt-2 w-full py-2 px-3 border border-[#D9E2EC] rounded-lg"
                  />
                )}
              </div>

              {/* Field 7 & Field 8: Priority & Transfer Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                    className="w-full py-2 px-3 border border-[#D9E2EC] rounded-lg bg-white"
                  >
                    {TRANSFER_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Transfer Status</label>
                  <select
                    value={form.transfer_status}
                    onChange={(e) => setForm((f) => ({ ...f, transfer_status: e.target.value }))}
                    className="w-full py-2 px-3 border border-[#D9E2EC] rounded-lg bg-white"
                  >
                    {editableStatusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              {/* Field 9: Remarks */}
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">
                  Remarks {['HIGH', 'URGENT'].includes(form.priority) ? '* (Required explanation for HIGH / URGENT priority)' : '(Optional)'}
                </label>
                <textarea
                  rows={2}
                  required={['HIGH', 'URGENT'].includes(form.priority)}
                  value={form.remarks}
                  onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))}
                  placeholder={
                    ['HIGH', 'URGENT'].includes(form.priority)
                      ? 'Explain urgent or high priority operational justification (minimum 8 characters)...'
                      : 'Optional additional transfer details...'
                  }
                  className="w-full py-2 px-3 border border-[#D9E2EC] rounded-lg"
                />
              </div>

              {/* Field 10: Recorded By (Read-Only) */}
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">
                  <UserCheck size={12} className="inline mr-1" /> Recorded By
                </label>
                <input
                  type="text"
                  readOnly
                  value={
                    modalMode === 'EDIT'
                      ? `${selectedTransfer?.requested_by_name || 'Officer'}${selectedTransfer?.requested_by_staff_number ? ` (${selectedTransfer.requested_by_staff_number})` : ''}`
                      : (officerStaff ? `${officerStaff.full_name}${officerStaff.staff_number ? ` (${officerStaff.staff_number})` : ''}` : 'Authenticated Prison Officer')
                  }
                  className="w-full py-2 px-3 border border-[#D9E2EC] rounded-lg bg-slate-100 text-[#1F2933] font-medium cursor-not-allowed"
                />
              </div>

              {/* Form Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#D9E2EC]">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleClearForm}
                  className="inline-flex items-center gap-1 px-3 py-2 border border-[#D9E2EC] rounded-lg text-[#667085] hover:bg-slate-50 font-medium"
                >
                  <RotateCcw size={12} /> Clear Form
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleRequestCloseModal}
                    className="px-4 py-2 border border-[#D9E2EC] rounded-lg text-[#667085] hover:bg-slate-50 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white font-semibold rounded-lg disabled:opacity-60"
                  >
                    {submitting && <Loader2 size={13} className="animate-spin" />}
                    {modalMode === 'EDIT' ? 'Save Changes' : 'Save Transfer Details'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW TRANSFER DETAILS MODAL */}
      {modalMode === 'VIEW' && selectedTransfer && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-xl border border-[#D9E2EC] space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9E2EC]">
              <div>
                <h3 className="font-bold text-base text-[#12304A]">Transfer Record Details</h3>
                <p className="font-mono text-[#667085]">{selectedTransfer.transfer_reference} &bull; {selectedTransfer.transfer_id}</p>
              </div>
              <button type="button" onClick={() => setModalMode(null)} className="text-[#667085] hover:text-[#12304A]">
                <X size={18} />
              </button>
            </div>

            {/* Section 1: Transfer Information */}
            <div className="p-4 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC] space-y-3">
              <h4 className="text-[11px] font-bold uppercase text-[#12304A]">Transfer Information</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div><span className="text-[#667085] block">Transfer ID</span><strong className="font-mono text-[#12304A]">{selectedTransfer.transfer_id}</strong></div>
                <div><span className="text-[#667085] block">Transfer Reference</span><strong className="font-mono text-[#12304A]">{selectedTransfer.transfer_reference}</strong></div>
                <div><span className="text-[#667085] block">Status</span><StatusBadge status={selectedTransfer.transfer_status} /></div>
                <div><span className="text-[#667085] block">Transfer Date</span><strong>{selectedTransfer.request_date || '—'}</strong></div>
                <div><span className="text-[#667085] block">Scheduled Date</span><strong>{selectedTransfer.scheduled_date || 'Not scheduled'}</strong></div>
                <div><span className="text-[#667085] block">Priority</span><PriorityBadge priority={selectedTransfer.priority} /></div>
                <div><span className="text-[#667085] block">Created At</span><strong>{selectedTransfer.created_at || '—'}</strong></div>
                <div><span className="text-[#667085] block">Updated At</span><strong>{selectedTransfer.updated_at || '—'}</strong></div>
              </div>
              <div className="pt-2 border-t border-[#D9E2EC] space-y-1.5">
                <div><span className="text-[#667085] block">Transfer Reason</span><p className="font-medium text-[#1F2933]">{selectedTransfer.transfer_reason}</p></div>
                <div><span className="text-[#667085] block">Remarks</span><p className="text-[#1F2933] whitespace-pre-wrap">{selectedTransfer.remarks || '—'}</p></div>
              </div>
            </div>

            {/* Section 2: Inmate Information */}
            <div className="p-4 rounded-xl border border-[#D9E2EC] space-y-2">
              <h4 className="text-[11px] font-bold uppercase text-[#12304A]">Inmate Information</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div><span className="text-[#667085] block">Inmate Number</span><strong className="font-mono">{selectedTransfer.inmate_number}</strong></div>
                <div><span className="text-[#667085] block">Full Name</span><strong>{selectedTransfer.inmate_name}</strong></div>
                <div><span className="text-[#667085] block">Current Prison</span><strong>{selectedTransfer.current_prison_name || '—'}</strong></div>
                <div><span className="text-[#667085] block">Current Cell</span><strong>{selectedTransfer.current_cell || 'Unassigned'}</strong></div>
              </div>
            </div>

            {/* Section 3: Prison Information */}
            <div className="p-4 rounded-xl border border-[#D9E2EC] space-y-2">
              <h4 className="text-[11px] font-bold uppercase text-[#12304A]">Prison Information</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-[#667085] block">Source Prison</span>
                  <strong className="text-[#12304A]">{selectedTransfer.from_prison || selectedTransfer.from_prison_id}</strong>
                  {selectedTransfer.from_prison_code && (
                    <span className="ml-1.5 font-mono text-[11px] text-[#667085]">({selectedTransfer.from_prison_code})</span>
                  )}
                </div>
                <div>
                  <span className="text-[#667085] block">Destination Prison</span>
                  <strong className="text-[#12304A]">
                    {selectedTransfer.destination || selectedTransfer.destination_prison_name || selectedTransfer.to_prison || selectedTransfer.to_prison_id || '—'}
                  </strong>
                  {(selectedTransfer.destination_prison_code || selectedTransfer.to_prison_code) && (
                    <span className="ml-1.5 font-mono text-[11px] text-[#667085]">
                      ({selectedTransfer.destination_prison_code || selectedTransfer.to_prison_code})
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Section 4: Recording Staff Information */}
            <div className="p-4 rounded-xl border border-[#D9E2EC] space-y-2">
              <h4 className="text-[11px] font-bold uppercase text-[#12304A]">Recording Staff Information</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div><span className="text-[#667085] block">Staff Number</span><strong className="font-mono">{selectedTransfer.requested_by_staff_number || selectedTransfer.requested_by || '—'}</strong></div>
                <div><span className="text-[#667085] block">Staff Name</span><strong>{selectedTransfer.requested_by_name || '—'}</strong></div>
                <div><span className="text-[#667085] block">Designation</span><strong>{selectedTransfer.requested_by_designation || '—'}</strong></div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E2EC]">
              <button
                type="button"
                onClick={() => openEditModal(selectedTransfer)}
                className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold hover:bg-[#1E5A7A]"
              >
                Edit Details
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
