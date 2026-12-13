import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import reportApi from '../../api/reportApi';
import { prisonApi } from '../../api/prisonApi';
import InmateSelector from '../../components/medical/InmateSelector';
import { toast } from 'sonner';
import {
  BarChart3, Download, FileText, Printer, Loader2, Calendar, Filter,
  RefreshCw, ChevronLeft, ChevronRight, FileSpreadsheet, FileDown,
  CheckCircle2, XCircle, Clock, AlertTriangle, Eye, X, Search, Building2, User
} from 'lucide-react';

const ROLE_LABELS = {
  SYSTEM_ADMIN: 'Administrative Reports',
  PRISON_OFFICER: 'Operational Reports',
  LEGAL_OFFICER: 'Legal Reports',
  MEDICAL_OFFICER: 'Medical Reports',
  REHABILITATION_OFFICER: 'Rehabilitation Reports'
};

const DATE_PRESETS = [
  { label: 'Today', getValue: () => { const d = new Date().toISOString().split('T')[0]; return { from: d, to: d }; } },
  { label: 'Last 7 Days', getValue: () => { const t = new Date(); const f = new Date(t); f.setDate(t.getDate() - 7); return { from: f.toISOString().split('T')[0], to: t.toISOString().split('T')[0] }; } },
  { label: 'This Month', getValue: () => { const t = new Date(); return { from: new Date(t.getFullYear(), t.getMonth(), 1).toISOString().split('T')[0], to: t.toISOString().split('T')[0] }; } },
  { label: 'Last Month', getValue: () => { const t = new Date(); const s = new Date(t.getFullYear(), t.getMonth() - 1, 1); const e = new Date(t.getFullYear(), t.getMonth(), 0); return { from: s.toISOString().split('T')[0], to: e.toISOString().split('T')[0] }; } },
  { label: 'Year to Date', getValue: () => { const t = new Date(); return { from: `${t.getFullYear()}-01-01`, to: t.toISOString().split('T')[0] }; } }
];

function StatusBadge({ status }) {
  const styles = {
    COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    GENERATING: 'bg-amber-50 text-amber-700 border-amber-200',
    FAILED: 'bg-red-50 text-red-700 border-red-200',
    EXPIRED: 'bg-slate-100 text-slate-600 border-slate-200'
  };
  const icons = {
    COMPLETED: <CheckCircle2 size={11} />,
    GENERATING: <Clock size={11} className="animate-spin" />,
    FAILED: <XCircle size={11} />,
    EXPIRED: <AlertTriangle size={11} />
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${styles[status] || styles.EXPIRED}`}>
      {icons[status]} {status}
    </span>
  );
}

function formatDateDisplay(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDateTimeDisplay(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatCellValue(val, key = '') {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'number') return val.toLocaleString();
  if (val instanceof Date) return formatDateDisplay(val);
  if (typeof val === 'string' && (/^\d{4}-\d{2}-\d{2}(T.*Z)?$/.test(val) || key.includes('date') || key === 'created_at' || key === 'last_login')) {
    const parsed = new Date(val);
    if (!Number.isNaN(parsed.getTime())) {
      return val.includes('T') && val.length > 10 && !val.endsWith('T00:00:00.000Z')
        ? formatDateTimeDisplay(parsed)
        : formatDateDisplay(parsed);
    }
  }
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function extractFilenameFromHeaders(headers, fallback) {
  const cd = headers?.['content-disposition'] || headers?.get?.('content-disposition');
  if (!cd) return fallback;
  const match = cd.match(/filename="?([^"]+)"?/i);
  return match?.[1] || fallback;
}

export default function ReportsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'SYSTEM_ADMIN';
  const roleLabel = ROLE_LABELS[user?.role] || 'Reports';

  // Configuration state
  const [reportTypes, setReportTypes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [prisons, setPrisons] = useState([]);

  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedPrisonId, setSelectedPrisonId] = useState('');
  const [selectedInmateId, setSelectedInmateId] = useState('');
  const [inmates, setInmates] = useState([]);
  const [loadingInmates, setLoadingInmates] = useState(false);
  const [inmatesError, setInmatesError] = useState('');
  const inmatesAbortRef = useRef(null);
  const inmatesReqSeqRef = useRef(0);
  const loadedInmateScopeRef = useRef('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [fileType, setFileType] = useState('PDF');
  const [configError, setConfigError] = useState('');

  // Generation lock
  const [generating, setGenerating] = useState(false);
  const generateLockRef = useRef(false);

  // Active Preview Modal State (for newly generated OR historical report)
  const [previewReport, setPreviewReport] = useState(null);
  const [previewPage, setPreviewPage] = useState(1);
  const [isPrinting, setIsPrinting] = useState(false);
  const [busyActionId, setBusyActionId] = useState('');

  // History State & Filters
  const [history, setHistory] = useState([]);
  const [historyPagination, setHistoryPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [historyTypeFilter, setHistoryTypeFilter] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('');
  const [historyDateFrom, setHistoryDateFrom] = useState('');
  const [historyDateTo, setHistoryDateTo] = useState('');

  const PREVIEW_PAGE_SIZE = 50;

  // Load report catalog & prisons (for SYSTEM_ADMIN)
  useEffect(() => {
    let mounted = true;
    async function loadInitialCatalog() {
      try {
        const requests = [reportApi.getTypes()];
        if (isAdmin) {
          requests.push(prisonApi.getAll({ limit: 100 }).catch(() => ({ data: { data: [] } })));
        }
        const [typesRes, prisonsRes] = await Promise.all(requests);
        if (!mounted) return;
        const catalog = typesRes.data?.data;
        if (catalog?.types) {
          setReportTypes(catalog.types);
          setCategories([...new Set(catalog.types.map(t => t.category))]);
        }
        if (prisonsRes?.data?.data && Array.isArray(prisonsRes.data.data)) {
          setPrisons(prisonsRes.data.data);
        }
      } catch (err) {
        if (mounted) toast.error(err.message || 'Failed to load report configuration.');
      } finally {
        if (mounted) setLoadingTypes(false);
      }
    }
    loadInitialCatalog();
    return () => { mounted = false; };
  }, [isAdmin]);

  // Load report history
  const fetchHistory = useCallback(async (page = 1) => {
    setLoadingHistory(true);
    try {
      const params = { page, limit: 12 };
      if (historySearch.trim()) params.search = historySearch.trim();
      if (historyTypeFilter) params.reportType = historyTypeFilter;
      if (historyStatusFilter) params.status = historyStatusFilter;
      if (historyDateFrom) params.dateFrom = historyDateFrom;
      if (historyDateTo) params.dateTo = historyDateTo;

      const res = await reportApi.getHistory(params);
      const payload = res.data?.data;
      if (payload) {
        setHistory(payload.data || []);
        setHistoryPagination(payload.pagination || { page: 1, totalPages: 1, total: 0 });
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load report history.');
    } finally {
      setLoadingHistory(false);
    }
  }, [historySearch, historyTypeFilter, historyStatusFilter, historyDateFrom, historyDateTo]);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) fetchHistory(1);
    });
    return () => { mounted = false; };
  }, [fetchHistory]);

  // Escape key closes preview modal cleanly
  useEffect(() => {
    if (!previewReport) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isPrinting) {
        setPreviewReport(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewReport, isPrinting]);

  // Clean print lifecycle hook
  useEffect(() => {
    const cleanupPrint = () => {
      document.body.classList.remove('jms-printing-report');
      setIsPrinting(false);
    };
    window.addEventListener('afterprint', cleanupPrint);
    return () => {
      window.removeEventListener('afterprint', cleanupPrint);
      document.body.classList.remove('jms-printing-report');
    };
  }, []);

  const loadInmates = useCallback(async (searchTerm = '', { force = false } = {}) => {
    const trimmed = String(searchTerm || '').trim();
    const scopeKey = isAdmin ? (selectedPrisonId || 'ALL') : 'OWN';

    // Avoid redundant backend fetches when full list for this facility scope is already loaded
    if (!trimmed && !force && loadedInmateScopeRef.current === scopeKey) {
      return;
    }

    inmatesAbortRef.current?.abort();
    const controller = new AbortController();
    inmatesAbortRef.current = controller;
    const reqSeq = ++inmatesReqSeqRef.current;

    setLoadingInmates(true);
    setInmatesError('');
    try {
      const params = { limit: 250 };
      if (isAdmin && selectedPrisonId) params.prisonId = selectedPrisonId;
      if (trimmed) params.search = trimmed;
      const res = await reportApi.getInmates(params, { signal: controller.signal });
      if (reqSeq !== inmatesReqSeqRef.current || controller.signal.aborted) return;

      const rows = Array.isArray(res.data?.data?.inmates) ? res.data.data.inmates : [];
      if (!trimmed) {
        loadedInmateScopeRef.current = scopeKey;
        setInmates(rows);
      } else {
        setInmates((prev) => {
          const map = new Map(prev.map((i) => [i.inmate_id, i]));
          rows.forEach((i) => map.set(i.inmate_id, i));
          return Array.from(map.values());
        });
      }
    } catch (err) {
      if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError' || err?.name === 'AbortError' || controller.signal.aborted) {
        return;
      }
      if (reqSeq === inmatesReqSeqRef.current) {
        setInmatesError(err.message || 'Failed to load inmate list.');
      }
    } finally {
      if (reqSeq === inmatesReqSeqRef.current && !controller.signal.aborted) {
        setLoadingInmates(false);
      }
    }
  }, [isAdmin, selectedPrisonId]);

  const handleSearchInmates = useCallback((q) => {
    loadInmates(q);
  }, [loadInmates]);

  const handleRetryInmates = useCallback(() => {
    loadInmates('', { force: true });
  }, [loadInmates]);

  useEffect(() => {
    if (selectedType !== 'INDIVIDUAL_INMATE_REPORT') return undefined;
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) loadInmates();
    });
    return () => {
      mounted = false;
      inmatesAbortRef.current?.abort();
    };
  }, [selectedType, loadInmates]);

  const filteredTypes = selectedCategory
    ? reportTypes.filter(t => t.category === selectedCategory)
    : reportTypes;

  // Generate report
  const handleGenerate = async () => {
    if (generateLockRef.current || generating) return;
    setConfigError('');

    if (!selectedType) {
      const msg = 'Please select a report type before generating.';
      setConfigError(msg);
      toast.error(msg);
      return;
    }
    if (selectedType === 'INDIVIDUAL_INMATE_REPORT' && !selectedInmateId) {
      const msg = 'Please select an inmate to generate an Individual Inmate Report.';
      setConfigError(msg);
      toast.error(msg);
      return;
    }
    if (dateFrom && dateTo && dateFrom > dateTo) {
      const msg = 'Date From cannot be later than Date To.';
      setConfigError(msg);
      toast.error(msg);
      return;
    }

    generateLockRef.current = true;
    setGenerating(true);
    try {
      const res = await reportApi.generate({
        reportType: selectedType,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        prisonId: isAdmin && selectedPrisonId ? selectedPrisonId : undefined,
        inmateId: selectedType === 'INDIVIDUAL_INMATE_REPORT' ? selectedInmateId : undefined,
        fileType
      });
      const result = res.data?.data;
      if (!result || !result.reportId) {
        throw new Error('Unexpected response received from report server.');
      }
      setPreviewPage(1);
      setPreviewReport(result);
      await fetchHistory(1);
      toast.success(`Report "${result.title}" generated and saved to history.`);
    } catch (err) {
      const msg = err.message || 'Failed to generate report.';
      setConfigError(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
      generateLockRef.current = false;
    }
  };

  const handleClearConfig = () => {
    setSelectedCategory('');
    setSelectedType('');
    setSelectedPrisonId('');
    setSelectedInmateId('');
    setDateFrom('');
    setDateTo('');
    setFileType('PDF');
    setConfigError('');
  };

  const applyPreset = (preset) => {
    const { from, to } = preset.getValue();
    setDateFrom(from);
    setDateTo(to);
    setConfigError('');
  };

  // Close Preview Modal cleanly (preserves report, history & filters)
  const handleClosePreview = () => {
    document.body.classList.remove('jms-printing-report');
    setIsPrinting(false);
    setPreviewReport(null);
  };

  // Download report (PDF, XLSX, or CSV) cleanly as a real browser download
  const handleDownloadReport = async (reportId, targetFormat = null, reportMeta = null) => {
    const key = `${reportId}:${targetFormat || 'DEFAULT'}`;
    if (busyActionId === key) return;
    setBusyActionId(key);
    try {
      const res = await reportApi.downloadFile(reportId, targetFormat);
      const formatUsed = (targetFormat || reportMeta?.fileType || reportMeta?.file_type || 'PDF').toUpperCase();
      const ext = formatUsed === 'XLSX' ? 'xlsx' : formatUsed === 'CSV' ? 'csv' : 'pdf';
      const fallbackName = `${reportMeta?.reportType || reportMeta?.report_type || 'JMS_REPORT'}_${new Date().toISOString().split('T')[0]}_${reportId}.${ext}`;
      const fileName = extractFilenameFromHeaders(res.headers, fallbackName);

      const mimeType = res.headers?.['content-type'] || res.data?.type || 'application/octet-stream';
      const blob = new Blob([res.data], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Downloaded ${fileName}`);
    } catch (err) {
      let msg = err.message || 'Failed to download report file.';
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          if (parsed?.error || parsed?.message) msg = parsed.error || parsed.message;
        } catch {
          // keep default error
        }
      }
      toast.error(msg);
    } finally {
      setBusyActionId('');
    }
  };

  // View historical report in full preview modal
  const handleViewHistoricalReport = async (reportId) => {
    const key = `${reportId}:VIEW`;
    setBusyActionId(key);
    try {
      const res = await reportApi.getById(reportId);
      const detail = res.data?.data;
      if (!detail) throw new Error('Report data could not be loaded.');
      setPreviewPage(1);
      setPreviewReport(detail);
    } catch (err) {
      toast.error(err.message || 'Failed to load historical report.');
    } finally {
      setBusyActionId('');
    }
  };

  // Print formatted report (either already open in preview or loaded cleanly from history)
  const triggerPrintSequence = () => {
    setIsPrinting(true);
    document.body.classList.add('jms-printing-report');
    setTimeout(() => {
      window.print();
    }, 120);
  };

  const handlePrintHistoricalReport = async (reportId) => {
    const key = `${reportId}:PRINT`;
    setBusyActionId(key);
    try {
      const res = await reportApi.getById(reportId);
      const detail = res.data?.data;
      if (!detail) throw new Error('Report data could not be loaded for printing.');
      setPreviewPage(1);
      setPreviewReport(detail);
      setTimeout(() => {
        triggerPrintSequence();
      }, 150);
    } catch (err) {
      toast.error(err.message || 'Failed to prepare report for printing.');
    } finally {
      setBusyActionId('');
    }
  };

  // Derived rows for preview display
  const allPreviewRows = previewReport?.rows || previewReport?.preview || [];
  const totalPreviewRows = allPreviewRows.length;
  const totalPreviewPages = Math.max(1, Math.ceil(totalPreviewRows / PREVIEW_PAGE_SIZE));
  const displayedPreviewRows = isPrinting
    ? allPreviewRows
    : allPreviewRows.slice((previewPage - 1) * PREVIEW_PAGE_SIZE, previewPage * PREVIEW_PAGE_SIZE);
  const canExportExcel = Boolean(previewReport?.columns?.length && previewReport?.keys?.length);

  return (
    <DashboardLayout>
      <div className="p-4 md:p-6 space-y-6 max-w-[1440px] mx-auto no-print">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-[#12304A] flex items-center gap-2">
              <BarChart3 size={24} className="text-[#1E5A7A]" />
              {roleLabel}
            </h1>
            <p className="text-xs md:text-sm text-[#667085] mt-1">
              Generate real-time database reports, inspect formatted previews, export Excel workbooks, print, and audit historical reports.
            </p>
          </div>
          <span className="inline-flex self-start sm:self-auto px-3 py-1 rounded-full text-xs font-semibold bg-[#12304A] text-white">
            {user?.role?.replace(/_/g, ' ')}
          </span>
        </div>

        {/* Report Configuration Card */}
        <div className="bg-white rounded-xl border border-[#D9E2EC] shadow-sm overflow-hidden">
          <div className="bg-[#12304A] px-5 py-3 flex items-center justify-between">
            <h2 className="text-white font-semibold text-sm flex items-center gap-2">
              <Filter size={16} className="text-[#6FB8C8]" />
              Generate Administrative Report
            </h2>
          </div>

          <div className="p-5 space-y-4">
            {loadingTypes ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="animate-spin text-[#1E5A7A]" size={22} />
                <span className="ml-2 text-[#667085] text-sm">Loading report catalog...</span>
              </div>
            ) : (
              <>
                {configError && (
                  <div className="flex items-center justify-between gap-2 bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 rounded-lg text-xs">
                    <span className="flex items-center gap-1.5">
                      <AlertTriangle size={14} /> {configError}
                    </span>
                    <button type="button" onClick={() => setConfigError('')} className="text-red-500 hover:text-red-700">
                      <X size={14} />
                    </button>
                  </div>
                )}

                <div className={`grid grid-cols-1 ${isAdmin ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-4`}>
                  <div>
                    <label className="block text-xs font-semibold text-[#12304A] mb-1.5">Report Category</label>
                    <select
                      value={selectedCategory}
                      onChange={(e) => { setSelectedCategory(e.target.value); setSelectedType(''); setConfigError(''); }}
                      className="w-full border border-[#D9E2EC] rounded-lg px-3 py-2 text-sm text-[#1F2933] bg-white focus:ring-2 focus:ring-[#6FB8C8] focus:border-[#6FB8C8]"
                    >
                      <option value="">All Categories</option>
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#12304A] mb-1.5">Report Type *</label>
                    <select
                      value={selectedType}
                      onChange={(e) => { setSelectedType(e.target.value); setConfigError(''); }}
                      className="w-full border border-[#D9E2EC] rounded-lg px-3 py-2 text-sm text-[#1F2933] bg-white focus:ring-2 focus:ring-[#6FB8C8] focus:border-[#6FB8C8]"
                    >
                      <option value="">-- Select Report Type --</option>
                      {filteredTypes.map(t => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>

                  {isAdmin && (
                    <div>
                      <label className="block text-xs font-semibold text-[#12304A] mb-1.5">
                        <Building2 size={12} className="inline mr-1 text-[#1E5A7A]" /> Prison Filter
                      </label>
                      <select
                        value={selectedPrisonId}
                        onChange={(e) => { setSelectedPrisonId(e.target.value); setSelectedInmateId(''); }}
                        className="w-full border border-[#D9E2EC] rounded-lg px-3 py-2 text-sm text-[#1F2933] bg-white focus:ring-2 focus:ring-[#6FB8C8] focus:border-[#6FB8C8]"
                      >
                        <option value="">All Correctional Institutions</option>
                        {prisons.map((p) => (
                          <option key={p.prison_id} value={p.prison_id}>
                            {p.prison_name} ({p.prison_code})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {selectedType === 'INDIVIDUAL_INMATE_REPORT' && (
                  <div className="p-4 rounded-xl border border-[#D9E2EC] bg-[#F4F7F9]/60">
                    <label className="block text-xs font-semibold text-[#12304A] mb-1.5">
                      <User size={12} className="inline mr-1 text-[#1E5A7A]" /> Select Inmate *
                    </label>
                    <InmateSelector
                      inmates={inmates}
                      value={selectedInmateId}
                      onChange={(id) => { setSelectedInmateId(id); setConfigError(''); }}
                      loading={loadingInmates}
                      error={inmatesError}
                      onRetry={handleRetryInmates}
                      onSearchRemote={handleSearchInmates}
                      placeholder="Search inmate by inmate number, full name, or NIC..."
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#12304A] mb-1.5">
                      <Calendar size={12} className="inline mr-1 text-[#1E5A7A]" /> Date From
                    </label>
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => { setDateFrom(e.target.value); setConfigError(''); }}
                      className="w-full border border-[#D9E2EC] rounded-lg px-3 py-2 text-sm text-[#1F2933] bg-white focus:ring-2 focus:ring-[#6FB8C8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#12304A] mb-1.5">
                      <Calendar size={12} className="inline mr-1 text-[#1E5A7A]" /> Date To
                    </label>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => { setDateTo(e.target.value); setConfigError(''); }}
                      className="w-full border border-[#D9E2EC] rounded-lg px-3 py-2 text-sm text-[#1F2933] bg-white focus:ring-2 focus:ring-[#6FB8C8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#12304A] mb-1.5">Quick Date Range</label>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {DATE_PRESETS.map(p => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => applyPreset(p)}
                          className="px-2.5 py-1.5 text-[11px] font-medium bg-[#F4F7F9] border border-[#D9E2EC] text-[#12304A] hover:bg-[#6FB8C8]/20 rounded-md transition-colors"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-4 pt-2 border-t border-[#D9E2EC]/70">
                  <div>
                    <label className="block text-xs font-semibold text-[#12304A] mb-1.5">Primary Export Format</label>
                    <div className="flex gap-2">
                      {['PDF', 'XLSX', 'CSV'].map(ft => (
                        <button
                          key={ft}
                          type="button"
                          onClick={() => setFileType(ft)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            fileType === ft
                              ? 'bg-[#12304A] text-white border-[#12304A]'
                              : 'bg-white text-[#667085] border-[#D9E2EC] hover:border-[#6FB8C8]'
                          }`}
                        >
                          {ft === 'XLSX'
                            ? <FileSpreadsheet size={12} className="inline mr-1" />
                            : <FileText size={12} className="inline mr-1" />}
                          {ft}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={handleClearConfig}
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-[#667085] border border-[#D9E2EC] hover:bg-[#F4F7F9] transition-colors flex items-center gap-1.5"
                    >
                      <RefreshCw size={13} /> Clear Filters
                    </button>
                    <button
                      type="button"
                      onClick={handleGenerate}
                      disabled={generating || !selectedType}
                      className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#12304A] hover:bg-[#1E5A7A] text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 shadow-sm"
                    >
                      {generating ? <Loader2 size={14} className="animate-spin" /> : <BarChart3 size={14} className="text-[#6FB8C8]" />}
                      {generating ? 'Generating Report...' : 'Generate Report'}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Report History Section */}
        <div className="bg-white rounded-xl border border-[#D9E2EC] shadow-sm overflow-hidden">
          <div className="bg-[#12304A] px-5 py-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-white font-semibold text-sm flex items-center gap-2">
              <FileDown size={16} className="text-[#6FB8C8]" />
              Report History
              <span className="text-xs text-[#6FB8C8] font-normal">({historyPagination.total} records)</span>
            </h2>
            <button
              type="button"
              onClick={() => fetchHistory(historyPagination.page)}
              className="inline-flex items-center gap-1 text-xs text-white/80 hover:text-white"
            >
              <RefreshCw size={13} className={loadingHistory ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="p-4 border-b border-[#D9E2EC] bg-[#F4F7F9]/60 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <div className="relative lg:col-span-2">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') fetchHistory(1); }}
                placeholder="Search title, report ID, or generated by..."
                className="w-full pl-8 pr-3 py-1.5 border border-[#D9E2EC] rounded-lg text-xs bg-white text-[#1F2933] focus:border-[#6FB8C8]"
              />
            </div>

            <select
              value={historyTypeFilter}
              onChange={(e) => setHistoryTypeFilter(e.target.value)}
              className="border border-[#D9E2EC] rounded-lg px-2.5 py-1.5 text-xs bg-white text-[#1F2933]"
            >
              <option value="">All Report Types</option>
              {reportTypes.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>

            <select
              value={historyStatusFilter}
              onChange={(e) => setHistoryStatusFilter(e.target.value)}
              className="border border-[#D9E2EC] rounded-lg px-2.5 py-1.5 text-xs bg-white text-[#1F2933]"
            >
              <option value="">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="GENERATING">Generating</option>
              <option value="FAILED">Failed</option>
              <option value="EXPIRED">Expired</option>
            </select>

            <input
              type="date"
              value={historyDateFrom}
              onChange={(e) => setHistoryDateFrom(e.target.value)}
              title="Generated From Date"
              className="border border-[#D9E2EC] rounded-lg px-2.5 py-1.5 text-xs bg-white text-[#1F2933]"
            />

            <div className="flex gap-1.5">
              <input
                type="date"
                value={historyDateTo}
                onChange={(e) => setHistoryDateTo(e.target.value)}
                title="Generated To Date"
                className="flex-1 min-w-0 border border-[#D9E2EC] rounded-lg px-2.5 py-1.5 text-xs bg-white text-[#1F2933]"
              />
              {(historySearch || historyTypeFilter || historyStatusFilter || historyDateFrom || historyDateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setHistorySearch('');
                    setHistoryTypeFilter('');
                    setHistoryStatusFilter('');
                    setHistoryDateFrom('');
                    setHistoryDateTo('');
                  }}
                  title="Clear History Filters"
                  className="px-2.5 py-1.5 border border-[#D9E2EC] rounded-lg bg-white text-xs text-[#667085] hover:text-[#12304A]"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* History Table */}
          <div className="overflow-x-auto">
            {loadingHistory ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="animate-spin text-[#1E5A7A]" size={22} />
                <span className="ml-2 text-[#667085] text-sm">Loading report history...</span>
              </div>
            ) : history.length > 0 ? (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#F4F7F9] border-b border-[#D9E2EC] text-[#667085] uppercase text-[11px]">
                    <th className="px-3.5 py-3 text-left font-semibold">Report ID</th>
                    <th className="px-3.5 py-3 text-left font-semibold">Report Title</th>
                    <th className="px-3.5 py-3 text-left font-semibold">Type</th>
                    <th className="px-3.5 py-3 text-left font-semibold">Generated Date</th>
                    <th className="px-3.5 py-3 text-left font-semibold">Reporting Period</th>
                    <th className="px-3.5 py-3 text-left font-semibold">Generated By</th>
                    <th className="px-3.5 py-3 text-left font-semibold">Status</th>
                    <th className="px-3.5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9E2EC]/60 text-[#1F2933]">
                  {history.map((r) => {
                    const isCompleted = r.status === 'COMPLETED';
                    const idLabel = r.report_code || r.report_id;
                    return (
                      <tr key={r.report_id} className="hover:bg-[#F4F7F9]/60 transition-colors">
                        <td className="px-3.5 py-3 font-mono font-bold text-[#12304A] whitespace-nowrap">
                          {idLabel}
                        </td>
                        <td className="px-3.5 py-3">
                          <div className="font-semibold text-[#12304A]">{r.report_title}</div>
                          <div className="text-[10px] text-[#667085]">
                            {r.prison_name || 'All Prisons'} · Primary: {r.file_type || 'PDF'}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 font-mono text-[11px] text-[#667085] whitespace-nowrap">
                          {r.report_type}
                        </td>
                        <td className="px-3.5 py-3 text-[#667085] whitespace-nowrap">
                          {formatDateTimeDisplay(r.generated_date)}
                        </td>
                        <td className="px-3.5 py-3 text-[#667085] whitespace-nowrap">
                          {r.date_from || r.date_to
                            ? `${formatDateDisplay(r.date_from)} – ${r.date_to ? formatDateDisplay(r.date_to) : 'Present'}`
                            : 'All Dates'}
                        </td>
                        <td className="px-3.5 py-3 text-[#1F2933] whitespace-nowrap">
                          {r.generator_name || r.generated_by || '—'}
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <StatusBadge status={r.status} />
                        </td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          {isCompleted ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={Boolean(busyActionId)}
                                onClick={() => handleViewHistoricalReport(r.report_id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9] font-semibold text-[11px]"
                                title="View Report Preview"
                              >
                                {busyActionId === `${r.report_id}:VIEW` ? <Loader2 size={12} className="animate-spin" /> : <Eye size={12} />}
                                View
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(busyActionId)}
                                onClick={() => handleDownloadReport(r.report_id, r.file_type || 'PDF', r)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D9E2EC] text-[#1E5A7A] hover:bg-[#F4F7F9] font-semibold text-[11px]"
                                title={`Download ${r.file_type || 'PDF'}`}
                              >
                                {busyActionId === `${r.report_id}:${r.file_type || 'PDF'}` ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                                Download
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(busyActionId)}
                                onClick={() => handleDownloadReport(r.report_id, 'XLSX', r)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-[11px]"
                                title="Export Excel (.xlsx)"
                              >
                                {busyActionId === `${r.report_id}:XLSX` ? <Loader2 size={12} className="animate-spin" /> : <FileSpreadsheet size={12} />}
                                Excel
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(busyActionId)}
                                onClick={() => handlePrintHistoricalReport(r.report_id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#12304A] hover:bg-[#1E5A7A] text-white font-semibold text-[11px]"
                                title="Print Report"
                              >
                                {busyActionId === `${r.report_id}:PRINT` ? <Loader2 size={12} className="animate-spin" /> : <Printer size={12} />}
                                Print
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#667085]" title={r.description || ''}>
                              {r.status === 'FAILED' ? 'Generation Failed' : 'Unavailable'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center text-[#667085] text-sm">
                <FileText size={32} className="mx-auto mb-2 text-[#667085]/50" />
                No reports match the current history search or filters.
              </div>
            )}
          </div>

          {historyPagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-[#D9E2EC] bg-[#F4F7F9]/50 text-xs">
              <span className="text-[#667085]">
                Page <strong className="text-[#12304A]">{historyPagination.page}</strong> of{' '}
                <strong className="text-[#12304A]">{historyPagination.totalPages}</strong> ({historyPagination.total} total)
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => fetchHistory(historyPagination.page - 1)}
                  disabled={historyPagination.page <= 1}
                  className="px-2.5 py-1 rounded-lg border border-[#D9E2EC] bg-white text-[#12304A] disabled:opacity-40 hover:bg-[#F4F7F9]"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => fetchHistory(historyPagination.page + 1)}
                  disabled={historyPagination.page >= historyPagination.totalPages}
                  className="px-2.5 py-1 rounded-lg border border-[#D9E2EC] bg-white text-[#12304A] disabled:opacity-40 hover:bg-[#F4F7F9]"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Report Preview Modal & Print Document Sheet */}
      {previewReport && (
        <div
          id="jms-report-preview-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
          onClick={handleClosePreview}
        >
          <div
            id="jms-printable-report"
            className="bg-white rounded-2xl border border-[#D9E2EC] shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Preview Action Bar (hidden when printing) */}
            <div className="bg-[#12304A] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 flex-shrink-0 no-print">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#6FB8C8]">
                    {previewReport.reportCode || previewReport.reportId}
                  </span>
                  <h2 className="text-white font-bold text-sm sm:text-base truncate">
                    {previewReport.title}
                  </h2>
                </div>
                <p className="text-[11px] text-white/75 truncate">
                  {previewReport.reportType} · {previewReport.recordCount ?? totalPreviewRows} records
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(busyActionId)}
                  onClick={() => handleDownloadReport(previewReport.reportId, previewReport.fileType || 'PDF', previewReport)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1E5A7A] hover:bg-[#1E5A7A]/80 text-white transition-colors"
                >
                  <Download size={13} /> Download {previewReport.fileType || 'PDF'}
                </button>

                {previewReport.fileType !== 'PDF' && (
                  <button
                    type="button"
                    disabled={Boolean(busyActionId)}
                    onClick={() => handleDownloadReport(previewReport.reportId, 'PDF', previewReport)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition-colors"
                  >
                    <FileText size={13} /> PDF
                  </button>
                )}

                <button
                  type="button"
                  disabled={!canExportExcel || Boolean(busyActionId)}
                  onClick={() => handleDownloadReport(previewReport.reportId, 'XLSX', previewReport)}
                  title={!canExportExcel ? 'Excel export is unavailable because this report has no tabular dataset.' : 'Export genuine .xlsx workbook'}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white transition-colors"
                >
                  <FileSpreadsheet size={13} /> Excel Export
                </button>

                <button
                  type="button"
                  onClick={triggerPrintSequence}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#6FB8C8] hover:bg-[#6FB8C8]/90 text-[#12304A] transition-colors"
                >
                  <Printer size={13} /> Print
                </button>

                <button
                  type="button"
                  onClick={handleClosePreview}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-[#12304A] hover:bg-slate-100 transition-colors"
                >
                  <X size={14} /> Close
                </button>
              </div>
            </div>

            {/* Scrollable Report Content Body */}
            <div className="p-5 sm:p-7 overflow-y-auto flex-1 space-y-5 print-only-full-table">
              {/* Institutional Report Header */}
              <div className="border-b-2 border-[#12304A] pb-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-widest text-[#1E5A7A]">
                      Smart Jail Management System — Official Administrative Report
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-[#12304A] mt-0.5">
                      {previewReport.title}
                    </h3>
                  </div>
                  <div className="text-left sm:text-right text-xs text-[#667085]">
                    <div>Reference: <strong className="font-mono text-[#12304A]">{previewReport.reportCode || previewReport.reportId}</strong></div>
                    <div>Code: <strong className="font-mono text-[#12304A]">{previewReport.reportType}</strong></div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 bg-[#F4F7F9] p-3.5 rounded-xl border border-[#D9E2EC] text-xs">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#667085] block">Generated Date &amp; Time</span>
                    <strong className="text-[#1F2933]">{formatDateTimeDisplay(previewReport.generatedAt)}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#667085] block">Generated By</span>
                    <strong className="text-[#1F2933]">{previewReport.generatedBy || user?.fullName || 'System Admin'}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#667085] block">Reporting Period</span>
                    <strong className="text-[#1F2933]">
                      {previewReport.dateFrom || previewReport.dateTo
                        ? `${formatDateDisplay(previewReport.dateFrom)} to ${previewReport.dateTo ? formatDateDisplay(previewReport.dateTo) : 'Present'}`
                        : 'All Recorded Dates'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#667085] block">Institution Scope</span>
                    <strong className="text-[#1F2933]">{previewReport.prisonName || 'All Correctional Institutions'}</strong>
                  </div>
                </div>

                {previewReport.isRegenerated && (
                  <div className="mt-3 px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                    <AlertTriangle size={14} className="flex-shrink-0" />
                    <span>
                      Note: This legacy report record was created prior to snapshot archival and has been regenerated using its stored parameters ({previewReport.reportType}).
                    </span>
                  </div>
                )}
              </div>

              {/* Inmate Identity Card for Individual Inmate Reports */}
              {previewReport.inmateProfile && (
                <div className="p-4 rounded-xl border border-[#D9E2EC] bg-white flex flex-col sm:flex-row gap-4 items-start">
                  {previewReport.inmateProfile.photo && (
                    <img
                      src={previewReport.inmateProfile.photo.startsWith('http') || previewReport.inmateProfile.photo.startsWith('/') || previewReport.inmateProfile.photo.startsWith('data:')
                        ? previewReport.inmateProfile.photo
                        : `/${previewReport.inmateProfile.photo}`}
                      alt={previewReport.inmateProfile.fullName}
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      className="w-20 h-24 object-cover rounded-lg border border-[#D9E2EC] flex-shrink-0"
                    />
                  )}
                  <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#667085] block">Inmate Name</span>
                      <strong className="text-[#12304A]">{previewReport.inmateProfile.fullName}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#667085] block">Inmate Number</span>
                      <strong className="font-mono text-[#12304A]">{previewReport.inmateProfile.inmateNumber}</strong>
                    </div>
                    {previewReport.inmateProfile.nic && (
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-[#667085] block">NIC</span>
                        <strong className="text-[#1F2933]">{previewReport.inmateProfile.nic}</strong>
                      </div>
                    )}
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#667085] block">Gender / DOB</span>
                      <strong className="text-[#1F2933]">{previewReport.inmateProfile.gender} · {formatDateDisplay(previewReport.inmateProfile.dateOfBirth)}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#667085] block">Prison</span>
                      <strong className="text-[#1F2933]">{previewReport.inmateProfile.prisonName}</strong>
                    </div>
                    {previewReport.inmateProfile.currentCell && (
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-[#667085] block">Current Cell</span>
                        <strong className="text-[#1F2933]">{previewReport.inmateProfile.currentCell}</strong>
                      </div>
                    )}
                    {previewReport.inmateProfile.legalStatus && (
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-[#667085] block">Legal Status</span>
                        <strong className="text-[#1F2933]">{previewReport.inmateProfile.legalStatus}</strong>
                      </div>
                    )}
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#667085] block">Inmate Status</span>
                      <strong className="text-[#1F2933]">{previewReport.inmateProfile.inmateStatus}</strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Summary Metrics */}
              {previewReport.summary && Object.keys(previewReport.summary).length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Object.entries(previewReport.summary).map(([key, val]) => (
                    <div key={key} className="p-3 rounded-xl border border-[#D9E2EC] bg-[#F4F7F9]/60">
                      <p className="text-[10px] font-semibold text-[#667085] uppercase tracking-wider">
                        {key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').trim()}
                      </p>
                      <p className="text-lg font-bold text-[#12304A] mt-0.5">{String(val)}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Multi-section rendering (Individual Inmate Dossier, Full Report, Clinical Report) */}
              {Array.isArray(previewReport.sections) && previewReport.sections.length > 0 ? (
                <div className="space-y-4">
                  {previewReport.sections.map((section) => (
                    <div key={section.key || section.title} className="border border-[#D9E2EC] rounded-xl overflow-hidden bg-white">
                      <div className="bg-[#12304A]/5 border-b border-[#D9E2EC] px-4 py-2.5 flex items-center justify-between">
                        <h4 className="text-xs font-bold text-[#12304A] uppercase tracking-wide">{section.title}</h4>
                        {!section.restrictedMessage && !section.entries && (
                          <span className="text-[11px] text-[#667085] font-medium">
                            {section.rows?.length || 0} record{(section.rows?.length || 0) === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                      {section.restrictedMessage ? (
                        <div className="px-4 py-3 text-xs text-amber-800 bg-amber-50/70">
                          {section.restrictedMessage}
                        </div>
                      ) : Array.isArray(section.entries) && section.entries.length > 0 ? (
                        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          {section.entries.map(([label, val], eIdx) => (
                            <div key={eIdx} className="bg-[#F4F7F9]/60 rounded-lg px-3 py-2 border border-[#D9E2EC]/60">
                              <span className="text-[10px] font-semibold text-[#667085] uppercase block">{label}</span>
                              <span className="text-[#1F2933] font-medium whitespace-pre-wrap">{val || '—'}</span>
                            </div>
                          ))}
                        </div>
                      ) : section.columns?.length > 0 && section.rows?.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs border-collapse">
                            <thead>
                              <tr className="bg-[#12304A] text-white">
                                <th className="px-3 py-2 text-left font-semibold w-10">#</th>
                                {section.columns.map((col, idx) => (
                                  <th key={idx} className="px-3 py-2 text-left font-semibold whitespace-nowrap">{col}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#D9E2EC] text-[#1F2933]">
                              {section.rows.map((row, rIdx) => (
                                <tr key={rIdx} className={rIdx % 2 === 0 ? 'bg-white' : 'bg-[#F4F7F9]/50'}>
                                  <td className="px-3 py-2 text-[#667085] font-mono">{rIdx + 1}</td>
                                  {section.keys.map((key, cIdx) => (
                                    <td key={cIdx} className="px-3 py-2 whitespace-nowrap max-w-[240px] truncate" title={String(row[key] ?? '')}>
                                      {formatCellValue(row[key], key)}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="px-4 py-4 text-xs text-[#667085] italic bg-[#F4F7F9]/30">
                          {section.emptyMessage || 'No records available.'}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : previewReport.columns?.length > 0 && displayedPreviewRows.length > 0 ? (
                <div className="border border-[#D9E2EC] rounded-xl overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#12304A] text-white">
                        <th className="px-3 py-2.5 text-left font-semibold w-10">#</th>
                        {previewReport.columns.map((col, idx) => (
                          <th key={idx} className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D9E2EC] text-[#1F2933]">
                      {displayedPreviewRows.map((row, rIdx) => {
                        const absoluteIndex = isPrinting
                          ? rIdx + 1
                          : (previewPage - 1) * PREVIEW_PAGE_SIZE + rIdx + 1;
                        return (
                          <tr key={rIdx} className={rIdx % 2 === 0 ? 'bg-white' : 'bg-[#F4F7F9]/50'}>
                            <td className="px-3 py-2 text-[#667085] font-mono">{absoluteIndex}</td>
                            {previewReport.keys.map((key, cIdx) => (
                              <td key={cIdx} className="px-3 py-2 whitespace-nowrap max-w-[240px] truncate" title={String(row[key] ?? '')}>
                                {formatCellValue(row[key], key)}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-10 text-center text-[#667085] text-sm border border-[#D9E2EC] rounded-xl bg-[#F4F7F9]/40">
                  No matching database records were found for this report criteria.
                </div>
              )}

              {/* Preview Table Pagination (hidden in print) */}
              {!previewReport.sections && totalPreviewPages > 1 && !isPrinting && (
                <div className="flex items-center justify-between text-xs text-[#667085] no-print">
                  <span>
                    Showing rows {(previewPage - 1) * PREVIEW_PAGE_SIZE + 1}–{Math.min(previewPage * PREVIEW_PAGE_SIZE, totalPreviewRows)} of {totalPreviewRows} (Screen Page {previewPage} of {totalPreviewPages})
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={previewPage <= 1}
                      onClick={() => setPreviewPage(p => Math.max(1, p - 1))}
                      className="px-3 py-1 rounded border border-[#D9E2EC] bg-white text-[#12304A] disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={previewPage >= totalPreviewPages}
                      onClick={() => setPreviewPage(p => Math.min(totalPreviewPages, p + 1))}
                      className="px-3 py-1 rounded border border-[#D9E2EC] bg-white text-[#12304A] disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}

              {/* Institutional Report Footer */}
              <div className="pt-3 border-t border-[#D9E2EC] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#667085]">
                <span>Smart Jail Management System — Official Administrative &amp; Custodial Report</span>
                <span>Total Records: <strong className="text-[#12304A]">{totalPreviewRows}</strong></span>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
