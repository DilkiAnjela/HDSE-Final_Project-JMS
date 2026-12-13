import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import InmateSelector from '../../components/medical/InmateSelector';
import { medicalApi } from '../../api/medicalApi';
import reportApi from '../../api/reportApi';
import { toast } from 'sonner';
import {
  Stethoscope, Activity, Pill, Calendar, ClipboardList, History,
  Users, FileText, BarChart3, Search, Plus, CheckCircle2, AlertCircle,
  RefreshCw, X, Shield, AlertTriangle, ArrowUpRight, Eye, Edit3,
  Archive, RotateCcw, ChevronLeft, ChevronRight, Download, Printer,
  Loader2, FileSpreadsheet, FileDown
} from 'lucide-react';

const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
const RECORD_STATUSES = ['ACTIVE', 'MONITORED', 'ARCHIVED'];

const MEDICAL_REPORT_CATEGORIES = [
  { value: 'INDIVIDUAL_INMATE_REPORT', label: 'Individual Inmate Clinical Report', requiresInmate: true },
  { value: 'MEDICAL_HISTORY_REPORT', label: 'Medical History Report', requiresInmate: false },
  { value: 'MEDICAL_CONDITION_REPORT', label: 'Medical Condition Report', requiresInmate: false },
  { value: 'DIAGNOSIS_REPORT', label: 'Diagnosis Report', requiresInmate: false },
  { value: 'TREATMENT_PLANS', label: 'Treatment Report', requiresInmate: false },
  { value: 'MEDICATION_REPORT', label: 'Medication Report', requiresInmate: false },
  { value: 'MEDICAL_CHECKUPS', label: 'Medical Checkup Report', requiresInmate: false },
  { value: 'UPCOMING_CHECKUPS', label: 'Upcoming Checkup Report', requiresInmate: false },
  { value: 'OVERDUE_CHECKUPS', label: 'Overdue Checkup Report', requiresInmate: false },
  { value: 'CLINICAL_REPORT', label: 'Medical Department Summary Report', requiresInmate: false }
];

function todayIso() {
  return new Date().toISOString().split('T')[0];
}

function toDateInput(value) {
  if (!value) return '';
  const str = String(value).trim();
  return str.length >= 10 ? str.slice(0, 10) : str;
}

function createEmptyRecordForm(inmateId = '') {
  return {
    inmate_id: inmateId,
    blood_group: 'O+',
    status: 'ACTIVE',
    allergies: '',
    medical_conditions: '',
    medical_history: '',
    diagnosis: '',
    checkup_details: '',
    treatment_details: '',
    current_medications: '',
    medical_notes: '',
    last_checkup_date: todayIso(),
    next_checkup_date: ''
  };
}

function StatusBadge({ status }) {
  const styles = {
    ACTIVE: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    MONITORED: 'bg-amber-100 text-amber-800 border-amber-200',
    ARCHIVED: 'bg-slate-100 text-slate-600 border-slate-200'
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${styles[status] || styles.ARCHIVED}`}>
      {status}
    </span>
  );
}

export default function MedicalDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const searchParams = new URLSearchParams(location.search);
  const rawTab = searchParams.get('tab') || 'overview';
  const activeTab = ['overview', 'records', 'history', 'reports'].includes(rawTab) ? rawTab : 'overview';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Overview & Statistics (Real MySQL values)
  const [stats, setStats] = useState({
    totalInmates: 0,
    totalMedicalRecords: 0,
    activeMedicalRecords: 0,
    monitoredRecords: 0,
    archivedRecords: 0,
    requiringAttention: 0,
    activeTreatments: 0,
    upcomingReviews: 0
  });

  const [overview, setOverview] = useState({
    profile: null,
    recentRecords: [],
    recentlyUpdatedRecords: [],
    upcomingReviews: [],
    activeTreatmentPlans: [],
    systemDate: todayIso()
  });

  // Inmate Selector State
  const [inmatesList, setInmatesList] = useState([]);
  const [loadingInmates, setLoadingInmates] = useState(true);
  const [inmatesError, setInmatesError] = useState('');
  const inmatesAbortRef = useRef(null);
  const inmatesReqSeqRef = useRef(0);

  // Medical Records Tab State
  const [records, setRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [recordSearch, setRecordSearch] = useState('');
  const [recordStatusFilter, setRecordStatusFilter] = useState('');
  const [recordBloodFilter, setRecordBloodFilter] = useState('');
  const [recordAttentionOnly, setRecordAttentionOnly] = useState(false);
  const [recordPage, setRecordPage] = useState(1);
  const [recordPagination, setRecordPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1
  });

  // Medical History Tab State
  const [historyInmateId, setHistoryInmateId] = useState('');
  const [historyData, setHistoryData] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Reports Tab State
  const [reportType, setReportType] = useState('CLINICAL_REPORT');
  const [reportInmateId, setReportInmateId] = useState('');
  const [reportMedicalRecordId, setReportMedicalRecordId] = useState('');
  const [reportBloodGroup, setReportBloodGroup] = useState('');
  const [reportConditionFilter, setReportConditionFilter] = useState('');
  const [reportInmateRecords, setReportInmateRecords] = useState([]);
  const [loadingReportInmateRecords, setLoadingReportInmateRecords] = useState(false);
  const [reportFormat, setReportFormat] = useState('PDF');
  const [reportStartDate, setReportStartDate] = useState('2026-01-01');
  const [reportEndDate, setReportEndDate] = useState(todayIso());
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  const generateReportLockRef = useRef(false);
  const [generatedClinicalReport, setGeneratedClinicalReport] = useState(null);
  const [clinicalReportHistory, setClinicalReportHistory] = useState([]);
  const [downloadingReportId, setDownloadingReportId] = useState('');
  const [showClinicalPreview, setShowClinicalPreview] = useState(false);

  // Modal & Form State
  const [modalType, setModalType] = useState(null); // 'NEW_RECORD' | 'EDIT_RECORD' | 'VIEW_RECORD'
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [recordForm, setRecordForm] = useState(() => createEmptyRecordForm());
  const [modalError, setModalError] = useState('');
  const [submittingRecord, setSubmittingRecord] = useState(false);

  // Status Change Confirmation Dialog
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    variant: 'danger',
    onConfirm: null
  });

  const switchTab = (tabName) => {
    navigate(tabName === 'overview' ? '/medical/dashboard' : `/medical/dashboard?tab=${tabName}`, { replace: true });
  };

  // Load Authorized Inmates from MySQL
  const loadInmates = useCallback(async (search = '') => {
    const trimmed = String(search || '').trim();
    inmatesAbortRef.current?.abort();
    const controller = new AbortController();
    inmatesAbortRef.current = controller;
    const reqSeq = ++inmatesReqSeqRef.current;

    setLoadingInmates(true);
    setInmatesError('');
    try {
      const res = await medicalApi.getInmates(
        { search: trimmed || undefined, limit: 250 },
        { signal: controller.signal }
      );
      if (reqSeq !== inmatesReqSeqRef.current || controller.signal.aborted) return;

      const rows = Array.isArray(res.data?.data) ? res.data.data : [];
      setInmatesList((prev) => {
        if (!trimmed) return rows;
        // Preserve already-loaded full list items if search returns subset
        const map = new Map(prev.map((i) => [i.inmate_id, i]));
        rows.forEach((i) => map.set(i.inmate_id, i));
        return Array.from(map.values());
      });
    } catch (err) {
      if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError' || err?.name === 'AbortError' || controller.signal.aborted) {
        return;
      }
      if (reqSeq === inmatesReqSeqRef.current) {
        setInmatesError(err.message || 'Failed to load facility inmates.');
      }
    } finally {
      if (reqSeq === inmatesReqSeqRef.current && !controller.signal.aborted) {
        setLoadingInmates(false);
      }
    }
  }, []);

  const handleRetryInmates = useCallback(() => {
    loadInmates('');
  }, [loadInmates]);

  // Load Overview & KPI Statistics
  const loadDashboardData = useCallback(async () => {
    try {
      setError('');
      const [statsRes, overviewRes] = await Promise.all([
        medicalApi.getStatistics(),
        medicalApi.getOverview()
      ]);

      if (statsRes.data?.data) {
        setStats(statsRes.data.data);
      }
      if (overviewRes.data?.data) {
        setOverview(overviewRes.data.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load medical dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Load Paginated Medical Records
  const loadRecords = useCallback(async (targetPage = recordPage) => {
    setLoadingRecords(true);
    try {
      const res = await medicalApi.getMedicalRecords({
        search: recordSearch.trim() || undefined,
        status: recordStatusFilter || undefined,
        bloodGroup: recordBloodFilter || undefined,
        attentionOnly: recordAttentionOnly ? 'true' : undefined,
        page: targetPage,
        limit: 12
      });
      setRecords(Array.isArray(res.data?.data) ? res.data.data : []);
      if (res.data?.pagination) {
        setRecordPagination(res.data.pagination);
      }
    } catch (err) {
      setError(err.message || 'Failed to load medical records.');
    } finally {
      setLoadingRecords(false);
    }
  }, [recordPage, recordSearch, recordStatusFilter, recordBloodFilter, recordAttentionOnly]);

  // Load Clinical Reports live data preview + saved history (all medical categories)
  const loadClinicalHistory = useCallback(async () => {
    try {
      const res = await reportApi.getHistory({ page: 1, limit: 15 });
      setClinicalReportHistory(res.data?.data?.data || []);
    } catch {
      // Non-fatal if history list is temporarily empty
    }
  }, []);

  // Load selected inmate's medical records for report record selector & clinical summary cards
  useEffect(() => {
    if (activeTab !== 'reports' || !reportInmateId) {
      Promise.resolve().then(() => {
        setReportInmateRecords([]);
        setReportMedicalRecordId('');
      });
      return undefined;
    }
    let mounted = true;
    Promise.resolve().then(async () => {
      if (!mounted) return;
      setLoadingReportInmateRecords(true);
      try {
        const res = await medicalApi.getInmateMedicalHistory(reportInmateId);
        if (!mounted) return;
        const recs = Array.isArray(res.data?.data?.records) ? res.data.data.records : [];
        setReportInmateRecords(recs);
        setReportMedicalRecordId('');
      } catch {
        if (mounted) setReportInmateRecords([]);
      } finally {
        if (mounted) setLoadingReportInmateRecords(false);
      }
    });
    return () => { mounted = false; };
  }, [activeTab, reportInmateId]);

  const loadReport = useCallback(async () => {
    setLoadingReport(true);
    try {
      const apiReportType =
        reportType === 'TREATMENT_PLANS' || reportType === 'MEDICATION_REPORT'
          ? 'TREATMENTS'
          : reportType === 'UPCOMING_CHECKUPS' || reportType === 'OVERDUE_CHECKUPS'
            ? 'ATTENTION_REQUIRED'
            : 'RECORDS';
      const res = await medicalApi.getReports({
        reportType: apiReportType,
        startDate: reportStartDate,
        endDate: reportEndDate
      });
      setReportData(res.data?.data || null);
    } catch (err) {
      setError(err.message || 'Failed to load clinical report statistics.');
    } finally {
      setLoadingReport(false);
    }
  }, [reportType, reportStartDate, reportEndDate]);

  const handleGenerateClinicalReport = async () => {
    if (generateReportLockRef.current || generatingReport) return;

    const categoryMeta = MEDICAL_REPORT_CATEGORIES.find((c) => c.value === reportType);
    if (categoryMeta?.requiresInmate && !reportInmateId) {
      const msg = 'Please select an inmate to generate an Individual Inmate Clinical Report.';
      setError(msg);
      toast.error(msg);
      return;
    }
    if (reportStartDate && reportEndDate && reportStartDate > reportEndDate) {
      const msg = 'Report start date cannot be later than end date.';
      setError(msg);
      toast.error(msg);
      return;
    }

    setError('');
    setSuccess('');
    generateReportLockRef.current = true;
    setGeneratingReport(true);
    try {
      const res = await reportApi.generate({
        reportType,
        inmateId: reportInmateId || undefined,
        medicalRecordId: reportMedicalRecordId || undefined,
        bloodGroup: reportBloodGroup || undefined,
        medicalCondition: reportConditionFilter.trim() || undefined,
        dateFrom: reportStartDate || undefined,
        dateTo: reportEndDate || undefined,
        fileType: reportFormat
      });
      const result = res.data?.data;
      if (!result || !result.reportId) {
        throw new Error('Unexpected response received when generating clinical report.');
      }
      setGeneratedClinicalReport(result);
      setShowClinicalPreview(true);
      await Promise.all([loadReport(), loadClinicalHistory()]);
      const msg = `Clinical report "${result.title}" (${result.reportCode}) generated and saved.`;
      setSuccess(msg);
      toast.success(msg);
    } catch (err) {
      const msg = err.message || 'Failed to generate clinical report.';
      setError(msg);
      toast.error(msg);
    } finally {
      setGeneratingReport(false);
      generateReportLockRef.current = false;
    }
  };

  const handleDownloadClinicalAsset = async (reportId, reportCode, format = 'PDF') => {
    const actionKey = `${reportId}-${format}`;
    setDownloadingReportId(actionKey);
    try {
      const res = await reportApi.downloadFile(reportId, format);
      const ext = format === 'XLSX' ? 'xlsx' : format === 'CSV' ? 'csv' : 'pdf';
      const cd = res.headers?.['content-disposition'];
      const match = cd?.match(/filename="?([^"]+)"?/i);
      const fileName = match?.[1] || `CLINICAL_REPORT_${reportCode || reportId}.${ext}`;
      const blob = new Blob([res.data], { type: res.headers?.['content-type'] || 'application/octet-stream' });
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
      toast.error(err.message || 'Failed to download clinical report file.');
    } finally {
      setDownloadingReportId('');
    }
  };

  const handlePrintClinicalAsset = async (reportId) => {
    setDownloadingReportId(`${reportId}-PRINT`);
    try {
      const res = await reportApi.downloadFile(reportId, 'PDF');
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const win = window.open(url, '_blank');
      if (!win) {
        toast.info('Popup blocked — printing current page preview.');
        window.print();
      }
      setTimeout(() => window.URL.revokeObjectURL(url), 60000);
    } catch (err) {
      toast.error(err.message || 'Failed to prepare clinical report for print.');
    } finally {
      setDownloadingReportId('');
    }
  };

  const handleViewClinicalReport = async (reportId) => {
    setDownloadingReportId(`${reportId}-VIEW`);
    try {
      const res = await reportApi.getById(reportId);
      if (res.data?.data) {
        setGeneratedClinicalReport(res.data.data);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load clinical report preview.');
    } finally {
      setDownloadingReportId('');
    }
  };

  // Load Chronological Inmate Medical History
  const loadHistory = useCallback(async (inmateId) => {
    if (!inmateId) {
      setHistoryData(null);
      return;
    }
    setLoadingHistory(true);
    try {
      const res = await medicalApi.getInmateMedicalHistory(inmateId);
      setHistoryData(res.data?.data || null);
    } catch (err) {
      setError(err.message || 'Failed to load inmate medical history.');
      setHistoryData(null);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) {
        loadDashboardData();
        loadInmates('');
      }
    });
    return () => {
      mounted = false;
      inmatesAbortRef.current?.abort();
    };
  }, [loadDashboardData, loadInmates]);

  useEffect(() => {
    let mounted = true;
    if (!loading && activeTab === 'records') {
      Promise.resolve().then(() => {
        if (mounted) loadRecords(recordPage);
      });
    } else if (!loading && activeTab === 'reports') {
      Promise.resolve().then(() => {
        if (mounted) {
          loadReport();
          loadClinicalHistory();
        }
      });
    }
    return () => { mounted = false; };
  }, [activeTab, loading, recordPage, loadRecords, loadReport, loadClinicalHistory]);

  useEffect(() => {
    let mounted = true;
    if (!loading && activeTab === 'history' && historyInmateId) {
      Promise.resolve().then(() => {
        if (mounted) loadHistory(historyInmateId);
      });
    }
    return () => { mounted = false; };
  }, [activeTab, loading, historyInmateId, loadHistory]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
    loadInmates('');
    if (activeTab === 'records') loadRecords(recordPage);
    if (activeTab === 'reports') {
      loadReport();
      loadClinicalHistory();
    }
    if (activeTab === 'history' && historyInmateId) loadHistory(historyInmateId);
  };

  // Modal Openers
  const openCreateRecordModal = (preselectedInmateId = '') => {
    setModalError('');
    setSelectedRecord(null);
    setRecordForm(createEmptyRecordForm(preselectedInmateId));
    setModalType('NEW_RECORD');
  };

  const openViewRecordModal = async (recordId) => {
    setModalError('');
    setLoadingDetail(true);
    setModalType('VIEW_RECORD');
    try {
      const res = await medicalApi.getMedicalRecordById(recordId);
      setSelectedRecord(res.data?.data || null);
    } catch (err) {
      setModalError(err.message || 'Failed to retrieve medical record details.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const openEditRecordModal = async (record) => {
    setModalError('');
    setSelectedRecord(record);
    setRecordForm({
      inmate_id: record.inmate_id || '',
      blood_group: record.blood_group || 'O+',
      status: record.status || 'ACTIVE',
      allergies: record.allergies || '',
      medical_conditions: record.medical_conditions || '',
      medical_history: record.medical_history || '',
      diagnosis: record.diagnosis || '',
      checkup_details: record.checkup_details || '',
      treatment_details: record.treatment_details || '',
      current_medications: record.current_medications || '',
      medical_notes: record.medical_notes || '',
      last_checkup_date: toDateInput(record.last_checkup_date),
      next_checkup_date: toDateInput(record.next_checkup_date)
    });
    setModalType('EDIT_RECORD');
  };

  // Form Validations & Submissions
  const validateRecordForm = (isCreate) => {
    if (isCreate && !recordForm.inmate_id) {
      return 'Please search and select a valid inmate patient before saving.';
    }
    const hasClinical = [
      recordForm.diagnosis,
      recordForm.medical_conditions,
      recordForm.treatment_details,
      recordForm.checkup_details,
      recordForm.current_medications,
      recordForm.medical_history,
      recordForm.allergies,
      recordForm.medical_notes
    ].some((v) => String(v || '').trim() !== '');

    if (!hasClinical) {
      return 'Please enter at least one clinical diagnosis, condition, checkup finding, or treatment detail.';
    }

    if (recordForm.last_checkup_date && recordForm.next_checkup_date && recordForm.next_checkup_date < recordForm.last_checkup_date) {
      return 'Next Scheduled Review date cannot be earlier than Last Examination Date.';
    }
    return '';
  };

  const handleSaveRecord = async (e) => {
    e.preventDefault();
    if (submittingRecord) return;

    const isCreate = modalType === 'NEW_RECORD';
    const validationError = validateRecordForm(isCreate);
    if (validationError) {
      setModalError(validationError);
      return;
    }

    setModalError('');
    setError('');
    setSuccess('');
    setSubmittingRecord(true);

    try {
      const payload = {
        blood_group: recordForm.blood_group || null,
        status: recordForm.status || 'ACTIVE',
        allergies: recordForm.allergies,
        medical_conditions: recordForm.medical_conditions,
        medical_history: recordForm.medical_history,
        diagnosis: recordForm.diagnosis,
        checkup_details: recordForm.checkup_details,
        treatment_details: recordForm.treatment_details,
        current_medications: recordForm.current_medications,
        medical_notes: recordForm.medical_notes,
        last_checkup_date: recordForm.last_checkup_date || null,
        next_checkup_date: recordForm.next_checkup_date || null
      };

      if (isCreate) {
        payload.inmate_id = recordForm.inmate_id;
        const res = await medicalApi.createMedicalRecord(payload);
        const created = res.data?.data;
        const recLabel = created?.medical_record_id ? ` (${created.medical_record_id})` : '';
        setSuccess(`Medical record${recLabel} created and saved to database.`);
      } else {
        const res = await medicalApi.updateMedicalRecord(selectedRecord.medical_record_id, payload);
        const updated = res.data?.data;
        setSuccess(`Medical record ${updated?.record_reference || selectedRecord.medical_record_id} updated successfully.`);
      }

      setModalType(null);
      await Promise.all([
        loadDashboardData(),
        activeTab === 'records' ? loadRecords(recordPage) : Promise.resolve(),
        activeTab === 'history' && historyInmateId ? loadHistory(historyInmateId) : Promise.resolve()
      ]);
    } catch (err) {
      setModalError(err.message || 'Failed to save medical record. Please check all fields.');
    } finally {
      setSubmittingRecord(false);
    }
  };

  const requestStatusChange = (record, targetStatus) => {
    const isArchive = targetStatus === 'ARCHIVED';
    setConfirmState({
      isOpen: true,
      title: isArchive ? 'Archive Medical Record' : 'Reactivate Medical Record',
      message: isArchive
        ? `Are you sure you want to archive medical record ${record.record_reference} for ${record.inmate_name}? Clinical history and audit logs will be preserved.`
        : `Restore medical record ${record.record_reference} (${record.inmate_name}) to ACTIVE clinical status?`,
      confirmText: isArchive ? 'Archive Record' : 'Reactivate Record',
      variant: isArchive ? 'danger' : 'primary',
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, isOpen: false }));
        try {
          setError('');
          setSuccess('');
          await medicalApi.updateMedicalRecordStatus(record.medical_record_id, {
            status: targetStatus,
            reason: isArchive ? 'Archived by Medical Officer' : 'Reactivated by Medical Officer'
          });
          setSuccess(
            isArchive
              ? `Medical record ${record.record_reference} archived safely.`
              : `Medical record ${record.record_reference} restored to ACTIVE status.`
          );
          if (selectedRecord?.medical_record_id === record.medical_record_id) {
            setModalType(null);
          }
          await Promise.all([
            loadDashboardData(),
            activeTab === 'records' ? loadRecords(recordPage) : Promise.resolve(),
            activeTab === 'history' && historyInmateId ? loadHistory(historyInmateId) : Promise.resolve()
          ]);
        } catch (err) {
          setError(err.message || 'Failed to update medical record status.');
        }
      }
    });
  };

  const clearRecordFilters = () => {
    setRecordSearch('');
    setRecordStatusFilter('');
    setRecordBloodFilter('');
    setRecordAttentionOnly(false);
    setRecordPage(1);
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  const doctorProfile = overview.profile || {};
  const displayName = doctorProfile.full_name || user?.fullName || user?.full_name || user?.username || 'Medical Officer';
  const displayStaffNum = doctorProfile.staff_number || doctorProfile.staff_id || 'Assigned Staff';
  const displayFacility = doctorProfile.prison_name || 'Assigned Facility';

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-12">
        {/* Global Feedback Banners */}
        {error && (
          <div className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
            <button type="button" onClick={() => setError('')} className="hover:text-red-900"><X size={16} /></button>
          </div>
        )}
        {success && (
          <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="flex-shrink-0" />
              <span>{success}</span>
            </div>
            <button type="button" onClick={() => setSuccess('')} className="hover:text-emerald-900"><X size={16} /></button>
          </div>
        )}

        {/* Header */}
        <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#12304A]/10 text-[#12304A]">
                  <Stethoscope size={14} className="text-[#12304A]" />
                  INSTITUTIONAL HEALTHCARE SERVICES
                </span>
                {doctorProfile.two_factor_enabled ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                    <Shield size={12} />
                    2FA Active
                  </span>
                ) : null}
              </div>
              <h1 className="text-2xl font-bold text-[#12304A]">
                Medical Officer Dashboard &mdash; {displayName}
              </h1>
              <p className="text-sm text-[#667085] mt-0.5">
                Clinical records, treatments, and inmate health oversight for {displayFacility}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[#1F2933] bg-[#F4F7F9] p-3 rounded-xl border border-[#D9E2EC]">
              <div className="pr-3 border-r border-[#D9E2EC]">
                <span className="text-[#667085] font-medium">Staff No:</span>{' '}
                <strong className="font-mono text-[#12304A]">{displayStaffNum}</strong>
              </div>
              <div className="pr-3 border-r border-[#D9E2EC]">
                <span className="text-[#667085] font-medium">Facility:</span>{' '}
                <strong className="text-[#12304A]">{displayFacility}</strong>
              </div>
              <div className="flex items-center gap-1.5 text-[#12304A] font-medium">
                <Calendar size={14} className="text-[#1E5A7A]" />
                {overview.systemDate || todayIso()}
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                title="Refresh Medical Data"
                className="ml-1 p-1.5 text-[#12304A] hover:bg-white rounded-lg border border-[#D9E2EC] transition"
              >
                <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>
        </div>

        {/* 6 Real Database KPI Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <button
            type="button"
            onClick={() => switchTab('history')}
            className="text-left bg-white p-4 rounded-xl border border-[#D9E2EC] shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">Active Inmates</span>
              <div className="w-8 h-8 rounded-lg bg-[#F4F7F9] text-[#12304A] flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <Users size={17} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-[#12304A]">{stats.totalInmates}</span>
              <p className="text-[11px] text-[#667085]">In assigned facility</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => { clearRecordFilters(); switchTab('records'); }}
            className="text-left bg-white p-4 rounded-xl border border-[#D9E2EC] shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">Total Records</span>
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1E5A7A] flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <FileText size={17} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-[#12304A]">{stats.totalMedicalRecords}</span>
              <p className="text-[11px] text-[#667085]">Medical profiles filed</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              clearRecordFilters();
              setRecordStatusFilter('ACTIVE');
              switchTab('records');
            }}
            className="text-left bg-white p-4 rounded-xl border border-[#D9E2EC] shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">Active Cases</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <Activity size={17} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-[#12304A]">{stats.activeMedicalRecords}</span>
              <p className="text-[11px] text-[#667085]">Ongoing clinical care</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => { clearRecordFilters(); switchTab('records'); }}
            className="text-left bg-white p-4 rounded-xl border border-[#D9E2EC] shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">Treatments &amp; Rx</span>
              <div className="w-8 h-8 rounded-lg bg-cyan-50 text-[#1E5A7A] flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <Pill size={17} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-[#12304A]">{stats.activeTreatments}</span>
              <p className="text-[11px] text-[#667085]">Active treatment plans</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              clearRecordFilters();
              setRecordAttentionOnly(true);
              switchTab('records');
            }}
            className="text-left bg-white p-4 rounded-xl border border-[#D9E2EC] shadow-sm hover:shadow-md hover:border-amber-400 transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">Attention Due</span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition">
                <AlertTriangle size={17} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-amber-600">{stats.requiringAttention}</span>
              <p className="text-[11px] text-[#667085]">Alerts &amp; due reviews</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              clearRecordFilters();
              setRecordStatusFilter('MONITORED');
              switchTab('records');
            }}
            className="text-left bg-white p-4 rounded-xl border border-[#D9E2EC] shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">Monitored</span>
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <ClipboardList size={17} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-[#12304A]">{stats.monitoredRecords}</span>
              <p className="text-[11px] text-[#667085]">Upcoming: {stats.upcomingReviews}</p>
            </div>
          </button>
        </div>

        {/* Quick Actions Bar */}
        <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#12304A]">
            <Activity size={15} className="text-[#6FB8C8]" />
            Quick Clinical Actions
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openCreateRecordModal('')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#1E5A7A] transition shadow-sm"
            >
              <Plus size={15} />
              Register Medical Record
            </button>
            <button
              type="button"
              onClick={() => switchTab('records')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F4F7F9] text-[#12304A] border border-[#D9E2EC] rounded-lg hover:bg-slate-100 transition"
            >
              <FileText size={14} />
              Browse Records
            </button>
            <button
              type="button"
              onClick={() => switchTab('history')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F4F7F9] text-[#12304A] border border-[#D9E2EC] rounded-lg hover:bg-slate-100 transition"
            >
              <History size={14} />
              Patient History
            </button>
            <button
              type="button"
              onClick={() => switchTab('reports')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F4F7F9] text-[#12304A] border border-[#D9E2EC] rounded-lg hover:bg-slate-100 transition"
            >
              <BarChart3 size={14} />
              Clinical Reports
            </button>
          </div>
        </div>

        {/* Tab Navigation Bar */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-[#D9E2EC]">
          {[
            { id: 'overview', label: 'Operations Overview', icon: Activity },
            { id: 'records', label: 'Prisoner Medical Records', icon: Users },
            { id: 'history', label: 'Medical History', icon: History },
            { id: 'reports', label: 'Medical Reports', icon: BarChart3 }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => switchTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-t-lg text-xs font-semibold whitespace-nowrap transition ${
                  isActive
                    ? 'bg-[#12304A] text-white shadow-sm'
                    : 'text-[#667085] hover:text-[#12304A] hover:bg-slate-100'
                }`}
              >
                <Icon size={14} className={isActive ? 'text-[#6FB8C8]' : ''} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* =========================================================================
            TAB 1: OVERVIEW (Real Database Recent Records, Treatments, Attention Queue)
           ========================================================================= */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Recent Medical Records */}
              <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm overflow-hidden">
                <div className="p-4 border-b border-[#D9E2EC] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText size={17} className="text-[#1E5A7A]" />
                    <h3 className="font-bold text-[#12304A] text-sm">Recent Medical Records</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab('records')}
                    className="text-xs text-[#1E5A7A] hover:underline flex items-center gap-1 font-semibold"
                  >
                    View All <ArrowUpRight size={13} />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  {overview.recentRecords?.length > 0 ? (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F4F7F9] text-[#667085] font-semibold border-b border-[#D9E2EC]">
                        <tr>
                          <th className="p-3">Reference</th>
                          <th className="p-3">Inmate</th>
                          <th className="p-3">Diagnosis / Condition</th>
                          <th className="p-3">Exam Date</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {overview.recentRecords.map((rec) => (
                          <tr key={rec.medical_record_id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-semibold text-[#12304A]">{rec.record_reference}</td>
                            <td className="p-3">
                              <div className="font-semibold text-[#1F2933]">{rec.inmate_name}</div>
                              <div className="text-[11px] text-[#667085] font-mono">{rec.inmate_number}</div>
                            </td>
                            <td className="p-3 text-slate-700 max-w-xs truncate" title={rec.diagnosis || rec.medical_conditions}>
                              {rec.diagnosis || rec.medical_conditions || '—'}
                            </td>
                            <td className="p-3 text-[#667085]">{rec.last_checkup_date || rec.record_date || '—'}</td>
                            <td className="p-3"><StatusBadge status={rec.status} /></td>
                            <td className="p-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openViewRecordModal(rec.medical_record_id)}
                                className="px-2.5 py-1 text-[11px] font-medium bg-[#F4F7F9] hover:bg-[#12304A] hover:text-white rounded transition"
                              >
                                Details
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="p-6 text-center text-[#667085] text-xs">
                      No medical records found for your facility yet.
                    </div>
                  )}
                </div>
              </div>

              {/* Active Treatment Plans & Medications */}
              <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm overflow-hidden">
                <div className="p-4 border-b border-[#D9E2EC] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Pill size={17} className="text-[#1E5A7A]" />
                    <h3 className="font-bold text-[#12304A] text-sm">Active Treatments &amp; Medications</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateRecordModal('')}
                    className="text-xs text-[#1E5A7A] hover:underline font-semibold"
                  >
                    + Add Record
                  </button>
                </div>

                <div className="p-4 space-y-3">
                  {overview.activeTreatmentPlans?.length > 0 ? (
                    overview.activeTreatmentPlans.map((plan) => (
                      <div
                        key={plan.medical_record_id}
                        className="p-3 rounded-xl border border-[#D9E2EC] bg-[#F4F7F9]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#12304A]">{plan.record_reference}</span>
                            <StatusBadge status={plan.status} />
                            <span className="text-xs font-semibold text-[#1F2933]">
                              {plan.inmate_name} ({plan.inmate_number})
                            </span>
                          </div>
                          {plan.treatment_details && (
                            <p className="text-xs text-slate-700 mt-1">
                              <strong>Treatment:</strong> {plan.treatment_details}
                            </p>
                          )}
                          {plan.current_medications && (
                            <p className="text-[11px] text-[#667085] mt-0.5">
                              <strong>Medications:</strong> {plan.current_medications}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => openEditRecordModal(plan)}
                          className="self-start sm:self-center px-3 py-1.5 text-xs font-semibold bg-white border border-[#D9E2EC] text-[#12304A] hover:bg-[#12304A] hover:text-white rounded-lg transition whitespace-nowrap"
                        >
                          Update Plan
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-[#667085] text-xs">
                      No ongoing treatment plans or medications recorded.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Clinical Attention Queue & Recently Updated */}
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={16} className="text-amber-600" />
                    <h3 className="font-bold text-[#12304A] text-sm">Clinical Attention &amp; Reviews</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      clearRecordFilters();
                      setRecordAttentionOnly(true);
                      switchTab('records');
                    }}
                    className="text-xs text-[#1E5A7A] hover:underline font-semibold"
                  >
                    View Queue
                  </button>
                </div>

                <div className="mt-3 space-y-2.5">
                  {overview.upcomingReviews?.length > 0 ? (
                    overview.upcomingReviews.map((item) => (
                      <div key={item.medical_record_id} className="p-3 rounded-lg bg-amber-50/50 border border-amber-200 text-xs">
                        <div className="flex items-center justify-between font-semibold text-[#12304A]">
                          <span>{item.inmate_name} ({item.inmate_number})</span>
                          {item.next_checkup_date && (
                            <span className="text-[10px] text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded font-mono">
                              Review: {item.next_checkup_date}
                            </span>
                          )}
                        </div>
                        {item.allergies && (
                          <div className="text-[11px] text-amber-800 mt-1">
                            <strong>Allergies:</strong> {item.allergies}
                          </div>
                        )}
                        {item.medical_conditions && (
                          <div className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                            {item.medical_conditions}
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="py-4 text-center text-[#667085] text-xs">
                      No pending reviews or clinical alerts.
                    </div>
                  )}
                </div>
              </div>

              {/* Confidentiality Notice */}
              <div className="bg-[#12304A] text-white rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-2 text-[#6FB8C8] mb-2 font-bold text-xs uppercase tracking-wider">
                  <Shield size={16} />
                  Medical Privacy Standards
                </div>
                <h4 className="font-semibold text-sm mb-1.5">Facility-Scoped Clinical Access</h4>
                <p className="text-xs text-white/80 leading-relaxed">
                  Clinical diagnoses, allergies, treatments, and checkup notes are scoped strictly to your authorized prison facility ({displayFacility}) and audited automatically.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: PRISONER MEDICAL RECORDS
           ========================================================================= */}
        {activeTab === 'records' && (
          <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#D9E2EC]">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Prisoner Medical Records</h3>
                <p className="text-xs text-[#667085]">
                  Search, register, inspect, update, and manage inmate clinical profiles.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search inmate, ref, diagnosis..."
                    value={recordSearch}
                    onChange={(e) => {
                      setRecordSearch(e.target.value);
                      setRecordPage(1);
                    }}
                    className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-[#D9E2EC] focus:outline-none focus:border-[#12304A] w-56"
                  />
                </div>

                <select
                  value={recordStatusFilter}
                  onChange={(e) => {
                    setRecordStatusFilter(e.target.value);
                    setRecordPage(1);
                  }}
                  className="py-1.5 px-3 text-xs rounded-lg border border-[#D9E2EC] focus:outline-none focus:border-[#12304A] bg-white"
                >
                  <option value="">All Statuses</option>
                  {RECORD_STATUSES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>

                <select
                  value={recordBloodFilter}
                  onChange={(e) => {
                    setRecordBloodFilter(e.target.value);
                    setRecordPage(1);
                  }}
                  className="py-1.5 px-3 text-xs rounded-lg border border-[#D9E2EC] focus:outline-none focus:border-[#12304A] bg-white"
                >
                  <option value="">All Blood Groups</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>

                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D9E2EC] text-xs text-[#1F2933] bg-[#F4F7F9] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={recordAttentionOnly}
                    onChange={(e) => {
                      setRecordAttentionOnly(e.target.checked);
                      setRecordPage(1);
                    }}
                    className="rounded border-slate-300 text-[#12304A]"
                  />
                  <span>Attention Due</span>
                </label>

                {(recordSearch || recordStatusFilter || recordBloodFilter || recordAttentionOnly) && (
                  <button
                    type="button"
                    onClick={clearRecordFilters}
                    className="px-2.5 py-1.5 text-xs font-medium text-[#667085] hover:text-[#12304A] border border-[#D9E2EC] rounded-lg"
                  >
                    Clear
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openCreateRecordModal('')}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#1E5A7A] transition"
                >
                  <Plus size={15} />
                  Register Record
                </button>
              </div>
            </div>

            {loadingRecords ? (
              <div className="py-12 text-center">
                <LoadingSpinner />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F4F7F9] text-[#667085] font-semibold border-b border-[#D9E2EC]">
                      <tr>
                        <th className="p-3">Reference</th>
                        <th className="p-3">Inmate Patient</th>
                        <th className="p-3">Blood</th>
                        <th className="p-3">Diagnosis &amp; Conditions</th>
                        <th className="p-3">Treatment / Medications</th>
                        <th className="p-3">Last Exam</th>
                        <th className="p-3">Next Review</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {records.map((rec) => (
                        <tr key={rec.medical_record_id} className="hover:bg-slate-50">
                          <td className="p-3">
                            <div className="font-mono font-semibold text-[#12304A]">{rec.record_reference}</div>
                            <div className="text-[10px] font-mono text-[#667085]">{rec.medical_record_id}</div>
                          </td>
                          <td className="p-3">
                            <div className="font-semibold text-[#1F2933]">{rec.inmate_name}</div>
                            <div className="text-[11px] text-[#667085] font-mono">
                              {rec.inmate_number}{rec.cell_number ? ` · Cell ${rec.cell_number}` : ''}
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-100">
                              {rec.blood_group || '—'}
                            </span>
                          </td>
                          <td className="p-3 max-w-xs">
                            <div className="text-[#1F2933] font-medium truncate" title={rec.diagnosis}>
                              {rec.diagnosis || rec.medical_conditions || 'No diagnosis entered'}
                            </div>
                            {rec.allergies && (
                              <div className="text-[11px] text-amber-700 truncate" title={rec.allergies}>
                                Allergy: {rec.allergies}
                              </div>
                            )}
                          </td>
                          <td className="p-3 max-w-xs">
                            <div className="text-slate-700 truncate" title={rec.treatment_details}>
                              {rec.treatment_details || '—'}
                            </div>
                            {rec.current_medications && (
                              <div className="text-[11px] text-[#667085] truncate" title={rec.current_medications}>
                                Rx: {rec.current_medications}
                              </div>
                            )}
                          </td>
                          <td className="p-3 text-[#667085] whitespace-nowrap">{rec.last_checkup_date || '—'}</td>
                          <td className="p-3 text-[#667085] whitespace-nowrap">{rec.next_checkup_date || '—'}</td>
                          <td className="p-3"><StatusBadge status={rec.status} /></td>
                          <td className="p-3 text-right whitespace-nowrap space-x-1">
                            <button
                              type="button"
                              title="View Record Details"
                              onClick={() => openViewRecordModal(rec.medical_record_id)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-[#F4F7F9] text-[#12304A] hover:bg-[#12304A] hover:text-white rounded transition"
                            >
                              <Eye size={12} />
                              View
                            </button>
                            <button
                              type="button"
                              title="Edit Record"
                              onClick={() => openEditRecordModal(rec)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-slate-100 text-[#1F2933] hover:bg-[#1E5A7A] hover:text-white rounded transition"
                            >
                              <Edit3 size={12} />
                              Edit
                            </button>
                            {rec.status !== 'ARCHIVED' ? (
                              <button
                                type="button"
                                title="Archive Medical Record"
                                onClick={() => requestStatusChange(rec, 'ARCHIVED')}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-red-50 text-red-700 hover:bg-red-600 hover:text-white rounded transition"
                              >
                                <Archive size={12} />
                                Archive
                              </button>
                            ) : (
                              <button
                                type="button"
                                title="Restore to Active"
                                onClick={() => requestStatusChange(rec, 'ACTIVE')}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white rounded transition"
                              >
                                <RotateCcw size={12} />
                                Restore
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                      {records.length === 0 && (
                        <tr>
                          <td colSpan={9} className="p-8 text-center text-[#667085]">
                            No medical records found matching your search or filter criteria.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#D9E2EC] text-xs text-[#667085]">
                  <div>
                    Showing <strong>{records.length}</strong> of <strong>{recordPagination.total}</strong> records
                    (Page <strong>{recordPagination.page}</strong> of <strong>{recordPagination.totalPages}</strong>)
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={recordPagination.page <= 1}
                      onClick={() => setRecordPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D9E2EC] bg-white text-[#12304A] disabled:opacity-40 hover:bg-slate-50"
                    >
                      <ChevronLeft size={14} />
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={recordPagination.page >= recordPagination.totalPages}
                      onClick={() => setRecordPage((p) => p + 1)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D9E2EC] bg-white text-[#12304A] disabled:opacity-40 hover:bg-slate-50"
                    >
                      Next
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 3: INMATE CLINICAL MEDICAL HISTORY
           ========================================================================= */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-6 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-[#D9E2EC]">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Inmate Medical History &amp; Clinical Timeline</h3>
                <p className="text-xs text-[#667085]">
                  Select any inmate in your prison facility to review complete chronological medical records and treatments.
                </p>
              </div>

              <div className="w-full lg:w-96">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#667085] mb-1">
                  Select Inmate Patient
                </label>
                <InmateSelector
                  inmates={inmatesList}
                  value={historyInmateId}
                  onChange={(id) => setHistoryInmateId(id)}
                  loading={loadingInmates}
                  error={inmatesError}
                  onRetry={() => loadInmates('')}
                  onSearchRemote={loadInmates}
                />
              </div>
            </div>

            {loadingHistory ? (
              <div className="p-8 text-center"><LoadingSpinner /></div>
            ) : historyData ? (
              <div className="space-y-6">
                {/* Patient Summary Banner */}
                <div className="bg-[#F4F7F9] p-4 rounded-xl border border-[#D9E2EC] flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div>
                    <h4 className="font-bold text-base text-[#12304A]">{historyData.inmate.inmate_name}</h4>
                    <p className="text-[#667085] font-mono">
                      {historyData.inmate.inmate_number} &bull; {historyData.inmate.prison_name}
                      {historyData.inmate.cell_number ? ` · Cell ${historyData.inmate.cell_number}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <div><span className="text-[#667085]">Blood Group:</span> <strong className="text-[#12304A]">{historyData.inmate.blood_group || 'Not Recorded'}</strong></div>
                    <div><span className="text-[#667085]">Allergies:</span> <strong className="text-amber-700">{historyData.inmate.allergies || 'None documented'}</strong></div>
                    <div><span className="text-[#667085]">Conditions:</span> <strong className="text-[#1F2933]">{historyData.inmate.medical_conditions || 'None'}</strong></div>
                    <button
                      type="button"
                      onClick={() => openCreateRecordModal(historyData.inmate.inmate_id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#1E5A7A] transition"
                    >
                      <Plus size={13} />
                      Add Medical Record
                    </button>
                  </div>
                </div>

                {/* Chronological Medical Records Stream */}
                {historyData.records?.length > 0 ? (
                  <div className="relative border-l-2 border-[#D9E2EC] ml-4 space-y-5">
                    {historyData.records.map((rec) => (
                      <div key={rec.medical_record_id} className="relative pl-6">
                        <div className="absolute -left-2.5 top-1.5 w-5 h-5 rounded-full bg-[#12304A] text-white flex items-center justify-center">
                          <FileText size={11} />
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-[#D9E2EC] shadow-sm text-xs space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-[#12304A]">{rec.record_reference}</span>
                              <StatusBadge status={rec.status} />
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[#667085] text-[11px]">
                                Examined: {rec.last_checkup_date || rec.record_date}
                              </span>
                              <button
                                type="button"
                                onClick={() => openEditRecordModal(rec)}
                                className="px-2 py-0.5 text-[11px] font-semibold bg-[#F4F7F9] hover:bg-[#12304A] hover:text-white rounded transition"
                              >
                                Edit
                              </button>
                            </div>
                          </div>

                          {rec.diagnosis && (
                            <p className="text-[#1F2933]">
                              <strong className="text-[#12304A]">Diagnosis:</strong> {rec.diagnosis}
                            </p>
                          )}
                          {rec.treatment_details && (
                            <p className="text-slate-700">
                              <strong className="text-[#12304A]">Treatment Plan:</strong> {rec.treatment_details}
                            </p>
                          )}
                          {rec.current_medications && (
                            <p className="text-slate-700">
                              <strong className="text-[#12304A]">Medications:</strong> {rec.current_medications}
                            </p>
                          )}
                          {rec.checkup_details && (
                            <p className="text-[#667085]">
                              <strong>Checkup Notes:</strong> {rec.checkup_details}
                            </p>
                          )}
                          {rec.medical_history && (
                            <p className="text-[#667085]">
                              <strong>Medical History:</strong> {rec.medical_history}
                            </p>
                          )}
                          {rec.medical_notes && (
                            <p className="text-[#667085]">
                              <strong>Additional Notes:</strong> {rec.medical_notes}
                            </p>
                          )}

                          <div className="pt-2 border-t border-slate-100 flex flex-wrap justify-between text-[11px] text-[#667085]">
                            <span>Officer: {rec.assigned_officer_name || 'Medical Officer'}</span>
                            <span>Next Review: {rec.next_checkup_date || 'Not scheduled'}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center rounded-xl border border-dashed border-[#D9E2EC] text-xs text-[#667085] space-y-3">
                    <p>No medical records exist yet for {historyData.inmate.inmate_name}.</p>
                    <button
                      type="button"
                      onClick={() => openCreateRecordModal(historyData.inmate.inmate_id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#12304A] text-white rounded-lg font-semibold hover:bg-[#1E5A7A]"
                    >
                      <Plus size={14} />
                      Register Initial Medical Record
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center text-[#667085] text-xs">
                Use the searchable patient selector above to view an inmate&apos;s complete clinical medical history.
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 4: CLINICAL REPORTS (Medical Officer Only)
           ========================================================================= */}
        {activeTab === 'reports' && (() => {
          const selectedReportInmate = inmatesList.find((i) => i.inmate_id === reportInmateId) || null;
          const uniqueConditions = Array.from(
            new Set(
              reportInmateRecords
                .map((r) => r.medical_conditions)
                .filter((v) => v && String(v).trim())
            )
          );
          const sortedLastCheckups = reportInmateRecords
            .map((r) => r.last_checkup_date)
            .filter(Boolean)
            .sort()
            .reverse();
          const sortedNextCheckups = reportInmateRecords
            .map((r) => r.next_checkup_date)
            .filter(Boolean)
            .sort();
          const latestMedicalStatus = reportInmateRecords[0]?.status || null;
          const selectedCategoryMeta = MEDICAL_REPORT_CATEGORIES.find((c) => c.value === reportType);

          return (
            <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-6 space-y-6">
              {/* Clinical Header */}
              <div className="pb-4 border-b border-[#D9E2EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#12304A]/10 text-[#12304A] text-[10px] font-bold uppercase tracking-wider mb-1">
                    <Shield size={11} /> Confidential Medical Reporting
                  </div>
                  <h3 className="font-bold text-lg text-[#12304A]">Clinical &amp; Medical Record Reports</h3>
                  <p className="text-xs text-[#667085]">
                    Generate inmate clinical dossiers, diagnosis, treatment, medication, checkup, and medical department summary PDF reports for your assigned facility.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { loadReport(); loadClinicalHistory(); }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#D9E2EC] rounded-lg text-[#12304A] hover:bg-[#F4F7F9]"
                >
                  <RefreshCw size={13} /> Refresh
                </button>
              </div>

              {/* Clinical Filter Panel */}
              <div className="bg-[#F4F7F9]/75 p-4 rounded-xl border border-[#D9E2EC] space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">
                      Medical Report Category *
                    </label>
                    <select
                      value={reportType}
                      onChange={(e) => setReportType(e.target.value)}
                      className="w-full py-2 px-3 text-xs rounded-lg border border-[#D9E2EC] focus:outline-none focus:border-[#12304A] font-semibold bg-white"
                    >
                      {MEDICAL_REPORT_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">
                      Inmate Patient {selectedCategoryMeta?.requiresInmate ? '*' : '(Optional)'}
                    </label>
                    <InmateSelector
                      inmates={inmatesList}
                      value={reportInmateId}
                      onChange={(id) => setReportInmateId(id)}
                      loading={loadingInmates}
                      error={inmatesError}
                      onRetry={handleRetryInmates}
                      onSearchRemote={loadInmates}
                      placeholder="Search inmate by inmate number or name..."
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">
                      Specific Medical Record (Optional)
                    </label>
                    <select
                      value={reportMedicalRecordId}
                      onChange={(e) => setReportMedicalRecordId(e.target.value)}
                      disabled={!reportInmateId || loadingReportInmateRecords}
                      className="w-full py-2 px-3 text-xs rounded-lg border border-[#D9E2EC] focus:outline-none focus:border-[#12304A] bg-white disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      <option value="">
                        {!reportInmateId
                          ? 'Select an inmate to filter records'
                          : loadingReportInmateRecords
                            ? 'Loading medical records...'
                            : 'All medical records for selected inmate'}
                      </option>
                      {reportInmateRecords.map((rec) => (
                        <option key={rec.medical_record_id} value={rec.medical_record_id}>
                          {rec.record_reference || rec.medical_record_id} — {rec.diagnosis || rec.medical_conditions || rec.record_date}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">
                      Medical Condition / Diagnosis Filter
                    </label>
                    <input
                      type="text"
                      value={reportConditionFilter}
                      onChange={(e) => setReportConditionFilter(e.target.value)}
                      placeholder="e.g. Hypertension, Asthma, Diabetes..."
                      className="w-full py-2 px-3 text-xs rounded-lg border border-[#D9E2EC] bg-white focus:outline-none focus:border-[#12304A]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">Blood Group</label>
                    <select
                      value={reportBloodGroup}
                      onChange={(e) => setReportBloodGroup(e.target.value)}
                      className="w-full py-2 px-3 text-xs rounded-lg border border-[#D9E2EC] bg-white focus:outline-none focus:border-[#12304A]"
                    >
                      <option value="">All Blood Groups</option>
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">Date Range</label>
                    <div className="flex items-center gap-1 text-xs">
                      <input
                        type="date"
                        value={reportStartDate}
                        onChange={(e) => setReportStartDate(e.target.value)}
                        className="w-full py-2 px-2 border border-[#D9E2EC] rounded-lg text-xs bg-white"
                      />
                      <span className="text-[#667085]">to</span>
                      <input
                        type="date"
                        value={reportEndDate}
                        onChange={(e) => setReportEndDate(e.target.value)}
                        className="w-full py-2 px-2 border border-[#D9E2EC] rounded-lg text-xs bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">Export Format</label>
                    <select
                      value={reportFormat}
                      onChange={(e) => setReportFormat(e.target.value)}
                      className="w-full py-2 px-3 text-xs rounded-lg border border-[#D9E2EC] bg-white font-semibold"
                    >
                      <option value="PDF">PDF Document</option>
                      <option value="XLSX">Excel Spreadsheet</option>
                      <option value="CSV">CSV File</option>
                    </select>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#D9E2EC]/70">
                  {generatedClinicalReport && (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowClinicalPreview((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#D9E2EC] bg-white text-[#12304A] rounded-lg hover:bg-slate-50 transition"
                      >
                        <Eye size={14} /> {showClinicalPreview ? 'Hide Preview' : 'Preview Report'}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(downloadingReportId)}
                        onClick={() => handleDownloadClinicalAsset(generatedClinicalReport.reportId, generatedClinicalReport.reportCode, 'PDF')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#12304A] text-[#12304A] bg-white rounded-lg hover:bg-[#12304A]/5 transition disabled:opacity-50"
                      >
                        <FileDown size={14} /> Download PDF
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={generatingReport}
                    onClick={handleGenerateClinicalReport}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#1E5A7A] transition disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {generatingReport ? (
                      <>
                        <Loader2 size={14} className="animate-spin" /> Generating Clinical Report...
                      </>
                    ) : (
                      <>
                        <FileText size={14} /> Generate Clinical Report
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Selected Inmate Identification & Medical Summary Cards */}
              {selectedReportInmate && (
                <div className="space-y-3">
                  <div className="p-4 rounded-xl border border-[#6FB8C8]/50 bg-[#F4F7F9]/60 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                    {selectedReportInmate.photo ? (
                      <img
                        src={
                          selectedReportInmate.photo.startsWith('http') ||
                          selectedReportInmate.photo.startsWith('/') ||
                          selectedReportInmate.photo.startsWith('data:')
                            ? selectedReportInmate.photo
                            : `/${selectedReportInmate.photo}`
                        }
                        alt={selectedReportInmate.full_name}
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        className="w-16 h-20 object-cover rounded-lg border border-[#D9E2EC] flex-shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-20 rounded-lg bg-[#12304A]/10 border border-[#D9E2EC] flex items-center justify-center text-[#12304A] flex-shrink-0">
                        <Users size={22} />
                      </div>
                    )}
                    <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#667085] block">Inmate Number</span>
                        <strong className="font-mono text-[#12304A]">{selectedReportInmate.inmate_number}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#667085] block">Full Name</span>
                        <strong className="text-[#1F2933]">{selectedReportInmate.full_name}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#667085] block">Current Prison</span>
                        <strong className="text-[#1F2933]">{selectedReportInmate.prison_name || '—'}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#667085] block">Current Cell</span>
                        <strong className="text-[#1F2933]">
                          {selectedReportInmate.cell_number
                            ? `${selectedReportInmate.block ? `${selectedReportInmate.block} - ` : ''}${selectedReportInmate.cell_number}`
                            : 'Unassigned'}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Real Database Medical Summary Cards for Selected Inmate */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    <div className="p-3.5 rounded-xl bg-white border border-[#D9E2EC]">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Total Medical Records</span>
                      <div className="mt-1 text-xl font-bold text-[#12304A]">
                        {loadingReportInmateRecords ? '...' : reportInmateRecords.length}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white border border-[#D9E2EC]">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Recorded Conditions</span>
                      <div className="mt-1 text-sm font-bold text-[#12304A] truncate" title={uniqueConditions.join(', ') || 'None recorded'}>
                        {loadingReportInmateRecords ? '...' : uniqueConditions.length > 0 ? uniqueConditions.join(', ') : 'None recorded'}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white border border-[#D9E2EC]">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Last Checkup Date</span>
                      <div className="mt-1 text-sm font-bold text-[#12304A]">
                        {loadingReportInmateRecords ? '...' : sortedLastCheckups[0] || '—'}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white border border-[#D9E2EC]">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Next Checkup Date</span>
                      <div className="mt-1 text-sm font-bold text-[#12304A]">
                        {loadingReportInmateRecords ? '...' : sortedNextCheckups[0] || '—'}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white border border-[#D9E2EC]">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Current Medical Status</span>
                      <div className="mt-1">
                        {loadingReportInmateRecords ? (
                          <span className="text-xs text-[#667085]">...</span>
                        ) : latestMedicalStatus ? (
                          <StatusBadge status={latestMedicalStatus} />
                        ) : (
                          <span className="text-xs text-[#667085]">No records</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Generated & Saved Clinical Report Preview Panel */}
              {generatedClinicalReport && showClinicalPreview && (
                <div className="rounded-xl border-2 border-[#6FB8C8]/60 bg-[#F4F7F9]/50 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D9E2EC]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          SAVED IN REPORTS ARCHIVE
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#12304A]">
                          {generatedClinicalReport.reportCode}
                        </span>
                      </div>
                      <h4 className="font-bold text-base text-[#12304A] mt-1">{generatedClinicalReport.title}</h4>
                      <p className="text-[11px] text-[#667085]">
                        Facility: {generatedClinicalReport.prisonName || 'Assigned Prison'} &bull; Medical Officer: {generatedClinicalReport.generatedBy} &bull; {generatedClinicalReport.recordCount} record(s)
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={Boolean(downloadingReportId)}
                        onClick={() => handleDownloadClinicalAsset(generatedClinicalReport.reportId, generatedClinicalReport.reportCode, 'PDF')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#1E5A7A] transition disabled:opacity-50"
                      >
                        <FileDown size={13} /> Download PDF
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(downloadingReportId)}
                        onClick={() => handleDownloadClinicalAsset(generatedClinicalReport.reportId, generatedClinicalReport.reportCode, 'XLSX')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#D9E2EC] bg-white text-[#12304A] rounded-lg hover:bg-slate-50 transition disabled:opacity-50"
                      >
                        <FileSpreadsheet size={13} /> Excel
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(downloadingReportId)}
                        onClick={() => handleDownloadClinicalAsset(generatedClinicalReport.reportId, generatedClinicalReport.reportCode, 'CSV')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#D9E2EC] bg-white text-[#12304A] rounded-lg hover:bg-slate-50 transition disabled:opacity-50"
                      >
                        <Download size={13} /> CSV
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(downloadingReportId)}
                        onClick={() => handlePrintClinicalAsset(generatedClinicalReport.reportId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#D9E2EC] bg-white text-[#12304A] rounded-lg hover:bg-slate-50 transition disabled:opacity-50"
                      >
                        <Printer size={13} /> Print
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowClinicalPreview(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#667085] hover:text-[#12304A]"
                      >
                        <X size={14} /> Close
                      </button>
                    </div>
                  </div>

                  {/* Preview Summary Metrics */}
                  {generatedClinicalReport.summary && Object.keys(generatedClinicalReport.summary).length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {Object.entries(generatedClinicalReport.summary).map(([key, val]) => (
                        <div key={key} className="p-3 rounded-lg bg-white border border-[#D9E2EC]">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#667085] block">
                            {key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').trim()}
                          </span>
                          <span className="text-base font-bold text-[#12304A]">{String(val)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Preview Sections (entries or tables) */}
                  {Array.isArray(generatedClinicalReport.sections) && generatedClinicalReport.sections.length > 0 ? (
                    <div className="space-y-3">
                      {generatedClinicalReport.sections.map((section) => (
                        <div key={section.key || section.title} className="bg-white rounded-xl border border-[#D9E2EC] overflow-hidden">
                          <div className="bg-[#12304A]/5 px-4 py-2 border-b border-[#D9E2EC]">
                            <h5 className="text-xs font-bold text-[#12304A]">{section.title}</h5>
                          </div>
                          {Array.isArray(section.entries) && section.entries.length > 0 ? (
                            <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                              {section.entries.map(([label, val], idx) => (
                                <div key={idx} className="bg-[#F4F7F9]/70 rounded-lg px-3 py-2 border border-[#D9E2EC]/60">
                                  <span className="text-[10px] font-semibold text-[#667085] uppercase block">{label}</span>
                                  <span className="text-[#1F2933] font-medium whitespace-pre-wrap">{val}</span>
                                </div>
                              ))}
                            </div>
                          ) : section.columns?.length > 0 && section.rows?.length > 0 ? (
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-[#12304A] text-white">
                                  <tr>
                                    {section.columns.map((col, idx) => (
                                      <th key={idx} className="px-3 py-2 font-semibold whitespace-nowrap">{col}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {section.rows.map((row, rIdx) => (
                                    <tr key={rIdx} className="hover:bg-slate-50">
                                      {section.keys.map((k, cIdx) => (
                                        <td key={cIdx} className="px-3 py-2 whitespace-nowrap max-w-[240px] truncate" title={String(row[k] ?? '')}>
                                          {row[k] ?? '—'}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <p className="px-4 py-3 text-xs text-[#667085] italic">
                              {section.emptyMessage || 'No clinical records available.'}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : generatedClinicalReport.columns?.length > 0 && generatedClinicalReport.rows?.length > 0 ? (
                    <div className="border border-[#D9E2EC] rounded-xl overflow-x-auto bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#12304A] text-white">
                          <tr>
                            <th className="px-3 py-2 font-semibold">#</th>
                            {generatedClinicalReport.columns.map((col, idx) => (
                              <th key={idx} className="px-3 py-2 font-semibold whitespace-nowrap">{col}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {generatedClinicalReport.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-slate-50">
                              <td className="px-3 py-2 font-mono text-[#667085]">{rIdx + 1}</td>
                              {generatedClinicalReport.keys.map((k, cIdx) => (
                                <td key={cIdx} className="px-3 py-2 whitespace-nowrap max-w-[240px] truncate" title={String(row[k] ?? '')}>
                                  {row[k] ?? '—'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-6 text-center bg-white rounded-xl border border-dashed border-[#D9E2EC] text-xs text-[#667085]">
                      No recorded clinical entries matched the selected criteria.
                    </div>
                  )}
                </div>
              )}

              {/* Live Department Medical Statistics Preview */}
              {loadingReport ? (
                <div className="p-8 text-center"><LoadingSpinner /></div>
              ) : reportData ? (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-[#12304A] uppercase tracking-wider">
                    Live Facility Medical Snapshot
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                    {Object.entries(reportData.summary || {}).map(([k, v]) => (
                      <div key={k} className="p-3.5 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC]">
                        <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
                          {k.replace(/([A-Z])/g, ' $1')}
                        </span>
                        <div className="mt-1.5 text-2xl font-bold text-[#12304A]">{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Previously Generated Medical Reports History */}
              <div className="pt-4 border-t border-[#D9E2EC] space-y-3">
                <h4 className="text-xs font-bold text-[#12304A] uppercase tracking-wider">
                  Previously Generated Medical Reports History
                </h4>
                {clinicalReportHistory.length > 0 ? (
                  <div className="border border-[#D9E2EC] rounded-xl overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F4F7F9] text-[#667085] font-semibold border-b border-[#D9E2EC]">
                        <tr>
                          <th className="p-3">Report Code</th>
                          <th className="p-3">Report Title</th>
                          <th className="p-3">Category</th>
                          <th className="p-3">Format</th>
                          <th className="p-3">Generated Date</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {clinicalReportHistory.map((rep) => (
                          <tr key={rep.report_id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-semibold text-[#12304A]">{rep.report_code || rep.report_id}</td>
                            <td className="p-3 text-[#1F2933] font-medium">{rep.report_title}</td>
                            <td className="p-3 font-mono text-[11px] text-[#667085]">{rep.report_type}</td>
                            <td className="p-3 font-mono text-[11px]">{rep.file_type}</td>
                            <td className="p-3 text-[#667085] whitespace-nowrap">
                              {rep.generated_date ? String(rep.generated_date).slice(0, 16).replace('T', ' ') : '—'}
                            </td>
                            <td className="p-3 text-right whitespace-nowrap space-x-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  await handleViewClinicalReport(rep.report_id);
                                  setShowClinicalPreview(true);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#12304A] border border-[#D9E2EC] rounded hover:bg-slate-100"
                              >
                                <Eye size={12} /> Preview
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(downloadingReportId)}
                                onClick={() => handleDownloadClinicalAsset(rep.report_id, rep.report_code, 'PDF')}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-white bg-[#12304A] rounded hover:bg-[#1E5A7A]"
                              >
                                <FileDown size={12} /> PDF
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(downloadingReportId)}
                                onClick={() => handlePrintClinicalAsset(rep.report_id)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#12304A] border border-[#D9E2EC] rounded hover:bg-slate-100"
                              >
                                <Printer size={12} /> Print
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-6 text-center rounded-xl border border-dashed border-[#D9E2EC] text-xs text-[#667085]">
                    No medical reports have been generated yet. Select a category above and click Generate Clinical Report.
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* =========================================================================
            MODAL 1: VIEW MEDICAL RECORD DETAILS
           ========================================================================= */}
        {modalType === 'VIEW_RECORD' && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl border border-[#D9E2EC]">
              <div className="flex items-center justify-between pb-4 border-b border-[#D9E2EC]">
                <div>
                  <h3 className="font-bold text-base text-[#12304A]">Medical Record Dossier</h3>
                  {selectedRecord && (
                    <p className="text-xs text-[#667085] font-mono">
                      {selectedRecord.record_reference} &bull; {selectedRecord.medical_record_id}
                    </p>
                  )}
                </div>
                <button type="button" onClick={() => setModalType(null)} className="text-[#667085] hover:text-[#12304A]">
                  <X size={18} />
                </button>
              </div>

              {loadingDetail ? (
                <div className="py-12 text-center"><LoadingSpinner /></div>
              ) : modalError ? (
                <div className="my-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                  {modalError}
                </div>
              ) : selectedRecord ? (
                <div className="mt-4 space-y-4 text-xs">
                  {/* Linked Inmate Info */}
                  <div className="p-4 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC] grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <span className="text-[#667085] block">Inmate Name</span>
                      <strong className="text-[#12304A]">{selectedRecord.inmate_name}</strong>
                    </div>
                    <div>
                      <span className="text-[#667085] block">Inmate Number</span>
                      <strong className="font-mono text-[#12304A]">{selectedRecord.inmate_number}</strong>
                    </div>
                    <div>
                      <span className="text-[#667085] block">Facility / Cell</span>
                      <strong>{selectedRecord.prison_name} {selectedRecord.cell_number ? `(${selectedRecord.cell_number})` : ''}</strong>
                    </div>
                    <div>
                      <span className="text-[#667085] block">Gender / Blood Group</span>
                      <strong>{selectedRecord.gender} &bull; {selectedRecord.blood_group || 'Unknown'}</strong>
                    </div>
                  </div>

                  {/* Clinical Details Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-3 rounded-xl border border-[#D9E2EC]">
                      <span className="text-[#667085] font-semibold block mb-1">Diagnosis</span>
                      <p className="text-[#1F2933] whitespace-pre-wrap">{selectedRecord.diagnosis || 'None documented'}</p>
                    </div>
                    <div className="p-3 rounded-xl border border-[#D9E2EC]">
                      <span className="text-[#667085] font-semibold block mb-1">Known Allergies</span>
                      <p className="text-amber-800 font-medium whitespace-pre-wrap">{selectedRecord.allergies || 'None documented'}</p>
                    </div>
                    <div className="p-3 rounded-xl border border-[#D9E2EC]">
                      <span className="text-[#667085] font-semibold block mb-1">Medical Conditions</span>
                      <p className="text-[#1F2933] whitespace-pre-wrap">{selectedRecord.medical_conditions || 'None'}</p>
                    </div>
                    <div className="p-3 rounded-xl border border-[#D9E2EC]">
                      <span className="text-[#667085] font-semibold block mb-1">Medical History</span>
                      <p className="text-[#1F2933] whitespace-pre-wrap">{selectedRecord.medical_history || 'None recorded'}</p>
                    </div>
                    <div className="p-3 rounded-xl border border-[#D9E2EC]">
                      <span className="text-[#667085] font-semibold block mb-1">Treatment Plan</span>
                      <p className="text-[#1F2933] whitespace-pre-wrap">{selectedRecord.treatment_details || 'None recorded'}</p>
                    </div>
                    <div className="p-3 rounded-xl border border-[#D9E2EC]">
                      <span className="text-[#667085] font-semibold block mb-1">Current Medications</span>
                      <p className="text-[#1F2933] whitespace-pre-wrap">{selectedRecord.current_medications || 'None recorded'}</p>
                    </div>
                    <div className="p-3 rounded-xl border border-[#D9E2EC]">
                      <span className="text-[#667085] font-semibold block mb-1">Checkup Details</span>
                      <p className="text-[#1F2933] whitespace-pre-wrap">{selectedRecord.checkup_details || 'None recorded'}</p>
                    </div>
                    <div className="p-3 rounded-xl border border-[#D9E2EC]">
                      <span className="text-[#667085] font-semibold block mb-1">Clinical Notes</span>
                      <p className="text-[#1F2933] whitespace-pre-wrap">{selectedRecord.medical_notes || 'None'}</p>
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-[#D9E2EC] flex flex-wrap items-center justify-between gap-3">
                    <div><span className="text-[#667085]">Status:</span> <StatusBadge status={selectedRecord.status} /></div>
                    <div><span className="text-[#667085]">Record Date:</span> <strong>{selectedRecord.record_date || '—'}</strong></div>
                    <div><span className="text-[#667085]">Last Exam:</span> <strong>{selectedRecord.last_checkup_date || '—'}</strong></div>
                    <div><span className="text-[#667085]">Next Review:</span> <strong>{selectedRecord.next_checkup_date || '—'}</strong></div>
                    <div><span className="text-[#667085]">Officer:</span> <strong>{selectedRecord.assigned_officer_name || 'Medical Officer'}</strong></div>
                  </div>
                </div>
              ) : null}

              <div className="pt-4 mt-4 border-t border-[#D9E2EC] flex justify-end gap-2">
                {selectedRecord && (
                  <button
                    type="button"
                    onClick={() => openEditRecordModal(selectedRecord)}
                    className="px-4 py-2 text-xs font-semibold bg-[#1E5A7A] text-white rounded-lg hover:bg-[#12304A]"
                  >
                    Edit Record
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 text-xs font-semibold border border-[#D9E2EC] text-[#1F2933] rounded-lg hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            MODAL 2: REGISTER / EDIT MEDICAL RECORD
           ========================================================================= */}
        {(modalType === 'NEW_RECORD' || modalType === 'EDIT_RECORD') && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-xl border border-[#D9E2EC]">
              <div className="flex items-center justify-between pb-4 border-b border-[#D9E2EC]">
                <h3 className="font-bold text-base text-[#12304A]">
                  {modalType === 'NEW_RECORD'
                    ? 'Register New Prisoner Medical Record'
                    : `Edit Medical Record (${selectedRecord?.record_reference || ''})`}
                </h3>
                <button type="button" onClick={() => setModalType(null)} className="text-[#667085] hover:text-[#12304A]">
                  <X size={18} />
                </button>
              </div>

              {modalError && (
                <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle size={15} className="flex-shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <form onSubmit={handleSaveRecord} className="mt-4 space-y-4 text-xs">
                {modalType === 'NEW_RECORD' ? (
                  <div>
                    <label className="font-semibold text-[#12304A] block mb-1">
                      Select Inmate Patient *
                    </label>
                    <InmateSelector
                      inmates={inmatesList}
                      value={recordForm.inmate_id}
                      onChange={(id) => setRecordForm((prev) => ({ ...prev, inmate_id: id }))}
                      loading={loadingInmates}
                      error={inmatesError}
                      onRetry={() => loadInmates('')}
                      onSearchRemote={loadInmates}
                    />
                  </div>
                ) : selectedRecord ? (
                  <div className="p-3 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[#667085]">Patient: </span>
                      <strong className="text-[#12304A]">{selectedRecord.inmate_name}</strong>
                      <span className="ml-2 font-mono text-[#667085]">({selectedRecord.inmate_number})</span>
                    </div>
                    <div className="text-[#667085] font-mono">{selectedRecord.prison_name}</div>
                  </div>
                ) : null}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="font-semibold text-[#12304A] block mb-1">Blood Group</label>
                    <select
                      value={recordForm.blood_group}
                      onChange={(e) => setRecordForm({ ...recordForm, blood_group: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#12304A] bg-white"
                    >
                      <option value="">Unknown / Not Tested</option>
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-[#12304A] block mb-1">Record Status</label>
                    <select
                      value={recordForm.status}
                      onChange={(e) => setRecordForm({ ...recordForm, status: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#12304A] bg-white"
                    >
                      {RECORD_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-[#12304A] block mb-1">Last Examination Date</label>
                    <input
                      type="date"
                      value={recordForm.last_checkup_date}
                      onChange={(e) => setRecordForm({ ...recordForm, last_checkup_date: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#12304A] block mb-1">Next Scheduled Review</label>
                    <input
                      type="date"
                      value={recordForm.next_checkup_date}
                      onChange={(e) => setRecordForm({ ...recordForm, next_checkup_date: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-[#12304A] block mb-1">Known Allergies (Food / Drugs)</label>
                  <input
                    type="text"
                    value={recordForm.allergies}
                    onChange={(e) => setRecordForm({ ...recordForm, allergies: e.target.value })}
                    placeholder="e.g. Penicillin, NSAIDs, Latex"
                    className="w-full p-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-[#12304A] block mb-1">Medical Conditions (Chronic / Acute)</label>
                    <textarea
                      rows={2}
                      value={recordForm.medical_conditions}
                      onChange={(e) => setRecordForm({ ...recordForm, medical_conditions: e.target.value })}
                      placeholder="e.g. Essential Hypertension, Asthma"
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#12304A] block mb-1">Medical History</label>
                    <textarea
                      rows={2}
                      value={recordForm.medical_history}
                      onChange={(e) => setRecordForm({ ...recordForm, medical_history: e.target.value })}
                      placeholder="Prior surgeries, hospitalizations, or family history"
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-[#12304A] block mb-1">Clinical Diagnosis</label>
                    <textarea
                      rows={2}
                      value={recordForm.diagnosis}
                      onChange={(e) => setRecordForm({ ...recordForm, diagnosis: e.target.value })}
                      placeholder="Primary physician clinical diagnosis"
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#12304A] block mb-1">Checkup Details</label>
                    <textarea
                      rows={2}
                      value={recordForm.checkup_details}
                      onChange={(e) => setRecordForm({ ...recordForm, checkup_details: e.target.value })}
                      placeholder="Vitals, BP, temperature, physical examination findings"
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-[#12304A] block mb-1">Treatment Details</label>
                    <textarea
                      rows={2}
                      value={recordForm.treatment_details}
                      onChange={(e) => setRecordForm({ ...recordForm, treatment_details: e.target.value })}
                      placeholder="Prescribed clinical treatment plan & care directives"
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#12304A] block mb-1">Current Medications</label>
                    <textarea
                      rows={2}
                      value={recordForm.current_medications}
                      onChange={(e) => setRecordForm({ ...recordForm, current_medications: e.target.value })}
                      placeholder="e.g. Amlodipine 5mg OD, Salbutamol inhaler PRN"
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-[#12304A] block mb-1">Additional Medical Notes</label>
                  <textarea
                    rows={2}
                    value={recordForm.medical_notes}
                    onChange={(e) => setRecordForm({ ...recordForm, medical_notes: e.target.value })}
                    placeholder="Follow-up instructions or special custodial housing notes"
                    className="w-full p-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="pt-4 border-t border-[#D9E2EC] flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={submittingRecord}
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-lg border border-[#D9E2EC] text-[#667085] hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingRecord}
                    className="px-5 py-2 rounded-lg bg-[#12304A] text-white hover:bg-[#1E5A7A] font-semibold disabled:opacity-60"
                  >
                    {submittingRecord
                      ? 'Saving...'
                      : modalType === 'NEW_RECORD'
                        ? 'Save Medical Record'
                        : 'Update Medical Record'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <ConfirmDialog
          isOpen={confirmState.isOpen}
          title={confirmState.title}
          message={confirmState.message}
          confirmText={confirmState.confirmText}
          variant={confirmState.variant}
          onConfirm={confirmState.onConfirm}
          onCancel={() => setConfirmState((prev) => ({ ...prev, isOpen: false }))}
        />
      </div>
    </DashboardLayout>
  );
}
