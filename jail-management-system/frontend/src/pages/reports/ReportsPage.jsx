import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import reportApi from '../../api/reportApi';
import { toast } from 'sonner';
import {
  BarChart3, Download, FileText, Printer, Loader2,
  Calendar, Filter, RefreshCw, ChevronLeft, ChevronRight,
  FileSpreadsheet, FileDown, CheckCircle2, XCircle, Clock, AlertTriangle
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
    COMPLETED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    GENERATING: 'bg-amber-100 text-amber-700 border-amber-200',
    FAILED: 'bg-red-100 text-red-700 border-red-200',
    EXPIRED: 'bg-gray-100 text-gray-500 border-gray-200'
  };
  const icons = {
    COMPLETED: <CheckCircle2 size={12} />,
    GENERATING: <Clock size={12} className="animate-spin" />,
    FAILED: <XCircle size={12} />,
    EXPIRED: <AlertTriangle size={12} />
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${styles[status] || styles.EXPIRED}`}>
      {icons[status]} {status}
    </span>
  );
}

export default function ReportsPage() {
  const { user } = useAuth();
  const roleLabel = ROLE_LABELS[user?.role] || 'Reports';

  // Report types state
  const [reportTypes, setReportTypes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingTypes, setLoadingTypes] = useState(true);

  // Form state
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [fileType, setFileType] = useState('PDF');

  // Generation state
  const [generating, setGenerating] = useState(false);
  const [generatedReport, setGeneratedReport] = useState(null);

  // History state
  const [history, setHistory] = useState([]);
  const [historyPagination, setHistoryPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('');

  // Load report types on mount
  useEffect(() => {
    async function fetchTypes() {
      try {
        const res = await reportApi.getTypes();
        const catalog = res.data?.data;
        if (catalog?.types) {
          setReportTypes(catalog.types);
          const cats = [...new Set(catalog.types.map(t => t.category))];
          setCategories(cats);
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load report types.');
      } finally {
        setLoadingTypes(false);
      }
    }
    fetchTypes();
  }, []);

  // Load report history
  const fetchHistory = useCallback(async (page = 1) => {
    setLoadingHistory(true);
    try {
      const params = { page, limit: 10 };
      if (historyFilter) params.reportType = historyFilter;
      const res = await reportApi.getHistory(params);
      const data = res.data?.data;
      if (data) {
        setHistory(data.data || []);
        setHistoryPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load report history.');
    } finally {
      setLoadingHistory(false);
    }
  }, [historyFilter]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  // Filter types by selected category
  const filteredTypes = selectedCategory
    ? reportTypes.filter(t => t.category === selectedCategory)
    : reportTypes;

  // Generate report
  const handleGenerate = async () => {
    if (!selectedType) {
      toast.error('Please select a report type.');
      return;
    }
    setGenerating(true);
    setGeneratedReport(null);
    try {
      const res = await reportApi.generate({
        reportType: selectedType,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        fileType
      });
      const result = res.data?.data;
      if (result) {
        setGeneratedReport(result);
        toast.success(`Report generated successfully — ${result.recordCount} records.`);
        fetchHistory();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to generate report.');
    } finally {
      setGenerating(false);
    }
  };

  // Clear filters
  const handleClear = () => {
    setSelectedCategory('');
    setSelectedType('');
    setDateFrom('');
    setDateTo('');
    setFileType('PDF');
    setGeneratedReport(null);
  };

  // Apply date preset
  const applyPreset = (preset) => {
    const { from, to } = preset.getValue();
    setDateFrom(from);
    setDateTo(to);
  };

  return (
    <DashboardLayout>
      <div className="p-4 md:p-6 space-y-6 max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-[#12304A] flex items-center gap-2">
              <BarChart3 size={24} className="text-[#6FB8C8]" />
              {roleLabel}
            </h1>
            <p className="text-sm text-gray-500 mt-1">Generate, preview and download institutional reports</p>
          </div>
          <span className="hidden sm:inline-flex px-3 py-1 rounded-full text-xs font-semibold bg-[#12304A] text-white">
            {user?.role?.replace(/_/g, ' ')}
          </span>
        </div>

        {/* Configuration Card */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="bg-[#12304A] rounded-t-xl px-5 py-3">
            <h2 className="text-white font-semibold text-sm flex items-center gap-2">
              <Filter size={16} className="text-[#6FB8C8]" />
              Report Configuration
            </h2>
          </div>
          <div className="p-5 space-y-4">
            {loadingTypes ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="animate-spin text-[#6FB8C8]" size={24} />
                <span className="ml-2 text-gray-500 text-sm">Loading report types...</span>
              </div>
            ) : (
              <>
                {/* Row 1: Category & Type */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Report Category</label>
                    <select
                      value={selectedCategory}
                      onChange={(e) => { setSelectedCategory(e.target.value); setSelectedType(''); }}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#6FB8C8] focus:border-[#6FB8C8] outline-none"
                    >
                      <option value="">All Categories</option>
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Report Type</label>
                    <select
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#6FB8C8] focus:border-[#6FB8C8] outline-none"
                    >
                      <option value="">Select a report type</option>
                      {filteredTypes.map(t => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Row 2: Dates & Presets */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                      <Calendar size={12} className="inline mr-1" /> Date From
                    </label>
                    <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#6FB8C8] focus:border-[#6FB8C8] outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                      <Calendar size={12} className="inline mr-1" /> Date To
                    </label>
                    <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#6FB8C8] focus:border-[#6FB8C8] outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Quick Date Range</label>
                    <div className="flex flex-wrap gap-1.5">
                      {DATE_PRESETS.map(p => (
                        <button key={p.label} onClick={() => applyPreset(p)}
                          className="px-2 py-1 text-[10px] font-medium bg-gray-100 hover:bg-[#6FB8C8]/20 hover:text-[#12304A] rounded-md transition-colors">
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Row 3: File type & Actions */}
                <div className="flex flex-wrap items-end gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Export Format</label>
                    <div className="flex gap-2">
                      {['PDF', 'XLSX', 'CSV'].map(ft => (
                        <button key={ft} onClick={() => setFileType(ft)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            fileType === ft
                              ? 'bg-[#12304A] text-white border-[#12304A]'
                              : 'bg-white text-gray-600 border-gray-300 hover:border-[#6FB8C8]'
                          }`}>
                          {ft === 'XLSX' ? <FileSpreadsheet size={12} className="inline mr-1" /> : <FileText size={12} className="inline mr-1" />}
                          {ft}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2 ml-auto">
                    <button onClick={handleClear}
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-gray-600 border border-gray-300 hover:bg-gray-50 transition-colors flex items-center gap-1.5">
                      <RefreshCw size={14} /> Clear
                    </button>
                    <button onClick={handleGenerate} disabled={generating || !selectedType}
                      className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#6FB8C8] hover:bg-[#5DA8B8] text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 shadow-sm">
                      {generating ? <Loader2 size={14} className="animate-spin" /> : <BarChart3 size={14} />}
                      {generating ? 'Generating...' : 'Generate Report'}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Preview Section */}
        {generatedReport && (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="bg-[#12304A] rounded-t-xl px-5 py-3 flex items-center justify-between">
              <h2 className="text-white font-semibold text-sm flex items-center gap-2">
                <FileText size={16} className="text-[#6FB8C8]" />
                {generatedReport.title}
              </h2>
              <div className="flex items-center gap-2">
                <a href={reportApi.getDownloadPdfUrl(generatedReport.reportId)}
                  target="_blank" rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg text-[10px] font-semibold bg-red-500 hover:bg-red-600 text-white flex items-center gap-1 transition-colors">
                  <Download size={12} /> PDF
                </a>
                <a href={reportApi.getDownloadExcelUrl(generatedReport.reportId)}
                  target="_blank" rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg text-[10px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 transition-colors">
                  <FileSpreadsheet size={12} /> Excel
                </a>
                <a href={reportApi.getPrintUrl(generatedReport.reportId)}
                  target="_blank" rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg text-[10px] font-semibold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1 transition-colors">
                  <Printer size={12} /> Print
                </a>
              </div>
            </div>

            {/* Summary */}
            {generatedReport.summary && Object.keys(generatedReport.summary).length > 0 && (
              <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/50">
                <div className="flex flex-wrap gap-4">
                  {Object.entries(generatedReport.summary).map(([key, val]) => (
                    <div key={key} className="text-center">
                      <p className="text-[10px] text-gray-500 uppercase tracking-wide">
                        {key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').trim()}
                      </p>
                      <p className="text-lg font-bold text-[#12304A]">{val}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Data Preview Table */}
            <div className="overflow-x-auto">
              {generatedReport.preview?.length > 0 ? (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      {generatedReport.columns.map((col, i) => (
                        <th key={i} className="px-3 py-2 text-left font-semibold text-gray-600 whitespace-nowrap">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {generatedReport.preview.map((row, rowIdx) => (
                      <tr key={rowIdx} className={`border-b border-gray-100 ${rowIdx % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                        {generatedReport.keys.map((key, colIdx) => {
                          let val = row[key];
                          if (val === null || val === undefined) val = '—';
                          if (val instanceof Date) val = val.toISOString().split('T')[0];
                          if (typeof val === 'object') val = JSON.stringify(val);
                          return (
                            <td key={colIdx} className="px-3 py-2 text-gray-700 whitespace-nowrap max-w-[200px] truncate">
                              {String(val)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="p-8 text-center text-gray-400 text-sm">No records found for the selected criteria.</div>
              )}
            </div>
            {generatedReport.recordCount > 50 && (
              <div className="px-5 py-2 text-[10px] text-gray-500 border-t border-gray-100 bg-gray-50/50">
                Showing preview of 50 out of {generatedReport.recordCount} total records. Download the full report for all data.
              </div>
            )}
          </div>
        )}

        {/* Report History */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="bg-[#12304A] rounded-t-xl px-5 py-3 flex items-center justify-between">
            <h2 className="text-white font-semibold text-sm flex items-center gap-2">
              <FileDown size={16} className="text-[#6FB8C8]" />
              Report History
              <span className="text-[10px] text-[#6FB8C8] font-normal">({historyPagination.total} reports)</span>
            </h2>
            <div className="flex items-center gap-2">
              <select value={historyFilter} onChange={(e) => setHistoryFilter(e.target.value)}
                className="bg-white/10 text-white text-[10px] border border-white/20 rounded px-2 py-1 outline-none">
                <option value="" className="text-black">All Types</option>
                {reportTypes.map(t => (
                  <option key={t.value} value={t.value} className="text-black">{t.label}</option>
                ))}
              </select>
              <button onClick={() => fetchHistory()} className="text-white/60 hover:text-white">
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {loadingHistory ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="animate-spin text-[#6FB8C8]" size={20} />
                <span className="ml-2 text-gray-500 text-sm">Loading history...</span>
              </div>
            ) : history.length > 0 ? (
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-3 py-2 text-left font-semibold text-gray-600">ID</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-600">Report Title</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-600">Type</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-600">Generated</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-600">Format</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-600">Status</th>
                    <th className="px-3 py-2 text-left font-semibold text-gray-600">By</th>
                    <th className="px-3 py-2 text-center font-semibold text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((r) => (
                    <tr key={r.report_id} className="border-b border-gray-100 hover:bg-gray-50/50">
                      <td className="px-3 py-2 text-[#12304A] font-mono font-semibold">
                        {r.report_code || `REP${String(r.report_id).padStart(3, '0')}`}
                      </td>
                      <td className="px-3 py-2 text-gray-800 font-medium max-w-[200px] truncate">{r.report_title}</td>
                      <td className="px-3 py-2 text-gray-600">{r.report_type}</td>
                      <td className="px-3 py-2 text-gray-600 whitespace-nowrap">
                        {r.generated_date ? new Date(r.generated_date).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                      </td>
                      <td className="px-3 py-2">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-600">{r.file_type || '—'}</span>
                      </td>
                      <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                      <td className="px-3 py-2 text-gray-600">{r.generator_name || r.generated_by || '—'}</td>
                      <td className="px-3 py-2 text-center">
                        {r.status === 'COMPLETED' && r.file_name && (
                          <div className="flex items-center justify-center gap-1">
                            <a href={reportApi.getDownloadPdfUrl(r.report_id)} target="_blank" rel="noopener noreferrer"
                              className="p-1 rounded hover:bg-red-50 text-red-500" title="Download PDF">
                              <Download size={14} />
                            </a>
                            <a href={reportApi.getDownloadExcelUrl(r.report_id)} target="_blank" rel="noopener noreferrer"
                              className="p-1 rounded hover:bg-emerald-50 text-emerald-600" title="Download Excel">
                              <FileSpreadsheet size={14} />
                            </a>
                            <a href={reportApi.getPrintUrl(r.report_id)} target="_blank" rel="noopener noreferrer"
                              className="p-1 rounded hover:bg-blue-50 text-blue-600" title="Print">
                              <Printer size={14} />
                            </a>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-8 text-center text-gray-400 text-sm">No reports generated yet.</div>
            )}
          </div>

          {/* Pagination */}
          {historyPagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
              <span className="text-[10px] text-gray-500">
                Page {historyPagination.page} of {historyPagination.totalPages}
              </span>
              <div className="flex gap-1">
                <button onClick={() => fetchHistory(historyPagination.page - 1)}
                  disabled={historyPagination.page <= 1}
                  className="px-2 py-1 rounded text-xs border border-gray-300 disabled:opacity-40 hover:bg-gray-50">
                  <ChevronLeft size={14} />
                </button>
                <button onClick={() => fetchHistory(historyPagination.page + 1)}
                  disabled={historyPagination.page >= historyPagination.totalPages}
                  className="px-2 py-1 rounded text-xs border border-gray-300 disabled:opacity-40 hover:bg-gray-50">
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
