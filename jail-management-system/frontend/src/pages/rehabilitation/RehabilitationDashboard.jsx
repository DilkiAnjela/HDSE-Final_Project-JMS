import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import InmateSelector from '../../components/medical/InmateSelector';
import { rehabilitationApi } from '../../api/rehabilitationApi';
import reportApi from '../../api/reportApi';
import { toast } from 'sonner';
import {
  Award, Users, Activity, ClipboardList, BarChart3, Search, Plus,
  Calendar, RefreshCw, X, CheckCircle2, AlertCircle, Shield, Eye, Edit3,
  ChevronLeft, ChevronRight, Printer, Download, ArrowUpRight, BookOpen,
  FileText, FileDown, FileSpreadsheet, Loader2
} from 'lucide-react';

const PROGRAM_TYPES = [
  { value: 'VOCATIONAL', label: 'Vocational' },
  { value: 'EDUCATIONAL', label: 'Educational' },
  { value: 'PSYCHOSOCIAL', label: 'Psychosocial' },
  { value: 'LIFE_SKILLS', label: 'Life Skills' },
  { value: 'BEHAVIOURAL', label: 'Behavioural' }
];

const PROGRAM_STATUSES = ['ACTIVE', 'COMPLETED', 'SUSPENDED', 'INACTIVE'];
const ENROLLMENT_STATUSES = ['ENROLLED', 'IN_PROGRESS', 'COMPLETED', 'WITHDRAWN'];

const REHAB_REPORT_CATEGORIES = [
  { value: 'INDIVIDUAL_INMATE_REPORT', label: 'Individual Inmate Rehabilitation Report', requiresInmate: true },
  { value: 'PROGRAMME_LIST', label: 'Rehabilitation Program Report', requiresInmate: false },
  { value: 'PROGRAMME_ENROLLMENT', label: 'Program Enrollment Report', requiresInmate: false },
  { value: 'REHAB_ATTENDANCE_REPORT', label: 'Inmate Attendance Report', requiresInmate: false },
  { value: 'REHABILITATION_PROGRESS', label: 'Rehabilitation Progress Report', requiresInmate: false },
  { value: 'PROGRAM_PERFORMANCE_REPORT', label: 'Program Performance Report', requiresInmate: false },
  { value: 'PROGRAMME_COMPLETIONS', label: 'Program Completion Report', requiresInmate: false },
  { value: 'SKILLS_ACQUIRED_REPORT', label: 'Skills Acquired Report', requiresInmate: false },
  { value: 'INCOMPLETE_PROGRAMS_REPORT', label: 'Incomplete Program Report', requiresInmate: false },
  { value: 'REHAB_DEPARTMENT_SUMMARY', label: 'Rehabilitation Department Summary Report', requiresInmate: false }
];

function todayIso() {
  return new Date().toISOString().split('T')[0];
}

function toDateInput(value) {
  if (!value) return '';
  const str = String(value).trim();
  return str.length >= 10 ? str.slice(0, 10) : str;
}

function createEmptyProgrammeForm(defaultType = 'VOCATIONAL') {
  return {
    program_name: '',
    program_type: defaultType,
    description: '',
    objectives: '',
    start_date: todayIso(),
    end_date: '',
    duration: '6 Months',
    location: 'Rehabilitation Training Wing',
    capacity: 20,
    status: 'ACTIVE'
  };
}

function createEmptyEnrollmentForm(programId = '', inmateId = '') {
  return {
    program_id: programId,
    inmate_id: inmateId,
    enrollment_date: todayIso(),
    completion_date: '',
    completion_status: 'IN_PROGRESS',
    attendance: '',
    overall_progress: 'Satisfactory',
    performance: 'Active',
    skills_acquired: '',
    rehabilitation_progress: '',
    officer_remarks: ''
  };
}

function StatusBadge({ status }) {
  const styles = {
    ACTIVE: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    IN_PROGRESS: 'bg-blue-100 text-blue-800 border-blue-200',
    ENROLLED: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    COMPLETED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    SUSPENDED: 'bg-amber-100 text-amber-800 border-amber-200',
    INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200',
    WITHDRAWN: 'bg-rose-100 text-rose-700 border-rose-200'
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {status}
    </span>
  );
}

export default function RehabilitationDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const searchParams = new URLSearchParams(location.search);
  const rawTab = searchParams.get('tab') || 'overview';
  const activeTab = ['overview', 'programmes', 'enrollments', 'progress', 'reports'].includes(rawTab)
    ? rawTab
    : ['educational', 'vocational'].includes(rawTab)
      ? 'programmes'
      : 'overview';

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Overview & Real Statistics
  const [stats, setStats] = useState({
    totalProgrammes: 0,
    activeProgrammes: 0,
    completedProgrammes: 0,
    totalUnderRehabilitation: 0,
    totalEnrollments: 0,
    programmeParticipants: 0,
    completedEnrollments: 0,
    withdrawnEnrollments: 0,
    pendingEnrollments: 0,
    totalFacilityInmates: 0
  });

  const [overview, setOverview] = useState({
    profile: null,
    activeProgrammesList: [],
    recentEnrollments: [],
    participationBreakdown: [],
    recentActivities: [],
    systemDate: todayIso()
  });

  // Inmate Selector Data
  const [inmatesList, setInmatesList] = useState([]);
  const [loadingInmates, setLoadingInmates] = useState(true);
  const [inmatesError, setInmatesError] = useState('');

  // Programmes Tab State
  const [programmes, setProgrammes] = useState([]);
  const [allProgrammesLookup, setAllProgrammesLookup] = useState([]);
  const [loadingProgrammes, setLoadingProgrammes] = useState(false);
  const [programmeSearch, setProgrammeSearch] = useState('');
  const [programmeCategoryFilter, setProgrammeCategoryFilter] = useState('');
  const [programmeStatusFilter, setProgrammeStatusFilter] = useState('');
  const [programmePage, setProgrammePage] = useState(1);
  const [programmePagination, setProgrammePagination] = useState({ total: 0, page: 1, limit: 9, totalPages: 1 });

  // Enrollments Tab State
  const [enrollments, setEnrollments] = useState([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);
  const [enrollmentSearch, setEnrollmentSearch] = useState('');
  const [enrollmentProgramFilter, setEnrollmentProgramFilter] = useState('');
  const [enrollmentStatusFilter, setEnrollmentStatusFilter] = useState('');
  const [enrollmentStartDate, setEnrollmentStartDate] = useState('');
  const [enrollmentEndDate, setEnrollmentEndDate] = useState('');
  const [enrollmentPage, setEnrollmentPage] = useState(1);
  const [enrollmentPagination, setEnrollmentPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });

  // Progress Monitoring State
  const [progressInmateId, setProgressInmateId] = useState('');
  const [progressData, setProgressData] = useState(null);
  const [loadingProgress, setLoadingProgress] = useState(false);

  // Reports State
  const [reportType, setReportType] = useState('REHAB_DEPARTMENT_SUMMARY');
  const [reportInmateId, setReportInmateId] = useState('');
  const [reportProgramFilter, setReportProgramFilter] = useState('');
  const [reportEnrollmentId, setReportEnrollmentId] = useState('');
  const [reportProgramTypeFilter, setReportProgramTypeFilter] = useState('');
  const [reportStatusFilter, setReportStatusFilter] = useState('');
  const [reportCompletionFilter, setReportCompletionFilter] = useState('');
  const [reportFormat, setReportFormat] = useState('PDF');
  const [reportStartDate, setReportStartDate] = useState('2026-01-01');
  const [reportEndDate, setReportEndDate] = useState(todayIso());
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportInmateEnrollments, setReportInmateEnrollments] = useState([]);
  const [loadingReportInmateEnrollments, setLoadingReportInmateEnrollments] = useState(false);
  const [reportProgramDetail, setReportProgramDetail] = useState(null);
  const [generatingReport, setGeneratingReport] = useState(false);
  const generateReportLockRef = useRef(false);
  const [generatedRehabReport, setGeneratedRehabReport] = useState(null);
  const [showRehabPreview, setShowRehabPreview] = useState(false);
  const [rehabReportHistory, setRehabReportHistory] = useState([]);
  const [downloadingReportId, setDownloadingReportId] = useState('');

  // Modals & Submitting State
  const [modalType, setModalType] = useState(null); // 'NEW_PROGRAMME' | 'EDIT_PROGRAMME' | 'VIEW_PROGRAMME' | 'NEW_ENROLLMENT' | 'EDIT_ENROLLMENT' | 'VIEW_ENROLLMENT'
  const [selectedProgramme, setSelectedProgramme] = useState(null);
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [programmeForm, setProgrammeForm] = useState(() => createEmptyProgrammeForm());
  const [enrollmentForm, setEnrollmentForm] = useState(() => createEmptyEnrollmentForm());
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    variant: 'danger',
    onConfirm: null
  });

  const switchTab = (tabName) => {
    navigate(tabName === 'overview' ? '/rehabilitation/dashboard' : `/rehabilitation/dashboard?tab=${tabName}`, { replace: true });
  };

  // Load Inmates Lookup from MySQL
  const loadInmates = useCallback(async (search = '') => {
    setLoadingInmates(true);
    setInmatesError('');
    try {
      const res = await rehabilitationApi.getInmates({ search: search.trim() || undefined, limit: 250 });
      const rows = Array.isArray(res.data?.data) ? res.data.data : [];
      setInmatesList((prev) => {
        if (!search.trim()) return rows;
        const map = new Map(prev.map((i) => [i.inmate_id, i]));
        rows.forEach((i) => map.set(i.inmate_id, i));
        return Array.from(map.values());
      });
    } catch (err) {
      setInmatesError(err.message || 'Failed to retrieve facility inmates.');
    } finally {
      setLoadingInmates(false);
    }
  }, []);

  // Load All Programmes Lookup (for Enrollment & Report dropdowns)
  const loadProgrammeLookup = useCallback(async () => {
    try {
      const res = await rehabilitationApi.getProgrammes({ limit: 100 });
      if (res.data?.success) {
        setAllProgrammesLookup(Array.isArray(res.data.data) ? res.data.data : []);
      }
    } catch {
      // Non-fatal lookup failure
    }
  }, []);

  // Load Overview & Statistics
  const loadDashboardData = useCallback(async () => {
    try {
      setError('');
      const [statsRes, overviewRes] = await Promise.all([
        rehabilitationApi.getStatistics(),
        rehabilitationApi.getOverview()
      ]);

      if (statsRes.data?.data) setStats(statsRes.data.data);
      if (overviewRes.data?.data) setOverview(overviewRes.data.data);
    } catch (err) {
      setError(err.message || 'Failed to load rehabilitation dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Load Programmes Tab
  const fetchProgrammes = useCallback(async (targetPage = programmePage) => {
    setLoadingProgrammes(true);
    try {
      const res = await rehabilitationApi.getProgrammes({
        search: programmeSearch.trim() || undefined,
        category: programmeCategoryFilter || undefined,
        status: programmeStatusFilter || undefined,
        page: targetPage,
        limit: 9
      });
      setProgrammes(Array.isArray(res.data?.data) ? res.data.data : []);
      if (res.data?.pagination) setProgrammePagination(res.data.pagination);
    } catch (err) {
      setError(err.message || 'Failed to retrieve rehabilitation programmes.');
    } finally {
      setLoadingProgrammes(false);
    }
  }, [programmePage, programmeSearch, programmeCategoryFilter, programmeStatusFilter]);

  // Load Enrollments Tab
  const fetchEnrollments = useCallback(async (targetPage = enrollmentPage) => {
    setLoadingEnrollments(true);
    try {
      const res = await rehabilitationApi.getEnrollments({
        search: enrollmentSearch.trim() || undefined,
        programId: enrollmentProgramFilter || undefined,
        status: enrollmentStatusFilter || undefined,
        startDate: enrollmentStartDate || undefined,
        endDate: enrollmentEndDate || undefined,
        page: targetPage,
        limit: 12
      });
      setEnrollments(Array.isArray(res.data?.data) ? res.data.data : []);
      if (res.data?.pagination) setEnrollmentPagination(res.data.pagination);
    } catch (err) {
      setError(err.message || 'Failed to retrieve programme enrolments.');
    } finally {
      setLoadingEnrollments(false);
    }
  }, [enrollmentPage, enrollmentSearch, enrollmentProgramFilter, enrollmentStatusFilter, enrollmentStartDate, enrollmentEndDate]);

  // Load Inmate Progress Overview
  const fetchProgress = useCallback(async (inmateId) => {
    if (!inmateId) {
      setProgressData(null);
      return;
    }
    setLoadingProgress(true);
    try {
      const res = await rehabilitationApi.getProgress(inmateId);
      setProgressData(res.data?.data || null);
    } catch (err) {
      setError(err.message || 'Failed to load inmate rehabilitation progress.');
      setProgressData(null);
    } finally {
      setLoadingProgress(false);
    }
  }, []);

  // Load Rehabilitation Reports history + live department snapshot
  const loadRehabReportHistory = useCallback(async () => {
    try {
      const res = await reportApi.getHistory({ page: 1, limit: 15 });
      setRehabReportHistory(res.data?.data?.data || []);
    } catch {
      // Non-fatal if history list is temporarily empty
    }
  }, []);

  const fetchReports = useCallback(async () => {
    setLoadingReport(true);
    try {
      const apiType =
        reportType === 'PROGRAMME_LIST'
          ? 'PROGRAMMES'
          : reportType === 'PROGRAMME_COMPLETIONS'
            ? 'COMPLETIONS'
            : reportType === 'REHAB_DEPARTMENT_SUMMARY'
              ? 'WORKLOAD'
              : 'ENROLMENTS';
      const res = await rehabilitationApi.getReports({
        reportType: apiType,
        programId: reportProgramFilter || undefined,
        status: reportCompletionFilter || reportStatusFilter || undefined,
        startDate: reportStartDate,
        endDate: reportEndDate
      });
      setReportData(res.data?.data || null);
    } catch (err) {
      setError(err.message || 'Failed to load rehabilitation summary statistics.');
    } finally {
      setLoadingReport(false);
    }
  }, [reportType, reportProgramFilter, reportStatusFilter, reportCompletionFilter, reportStartDate, reportEndDate]);

  // Load selected inmate's enrollment history for summary cards & enrollment dropdown
  useEffect(() => {
    if (activeTab !== 'reports' || !reportInmateId) {
      Promise.resolve().then(() => {
        setReportInmateEnrollments([]);
        setReportEnrollmentId('');
      });
      return undefined;
    }
    let mounted = true;
    Promise.resolve().then(async () => {
      if (!mounted) return;
      setLoadingReportInmateEnrollments(true);
      try {
        const res = await rehabilitationApi.getProgress(reportInmateId);
        if (!mounted) return;
        const rows = Array.isArray(res.data?.data?.enrollments) ? res.data.data.enrollments : [];
        setReportInmateEnrollments(rows);
        setReportEnrollmentId('');
      } catch {
        if (mounted) setReportInmateEnrollments([]);
      } finally {
        if (mounted) setLoadingReportInmateEnrollments(false);
      }
    });
    return () => { mounted = false; };
  }, [activeTab, reportInmateId]);

  // Load selected program details for program summary card
  useEffect(() => {
    if (activeTab !== 'reports' || !reportProgramFilter) {
      Promise.resolve().then(() => {
        setReportProgramDetail(null);
      });
      return undefined;
    }
    let mounted = true;
    Promise.resolve().then(async () => {
      try {
        const res = await rehabilitationApi.getProgrammeById(reportProgramFilter);
        if (mounted) setReportProgramDetail(res.data?.data || null);
      } catch {
        if (mounted) setReportProgramDetail(null);
      }
    });
    return () => { mounted = false; };
  }, [activeTab, reportProgramFilter]);

  const handleGenerateRehabReport = async () => {
    if (generateReportLockRef.current || generatingReport) return;
    const categoryMeta = REHAB_REPORT_CATEGORIES.find((c) => c.value === reportType);
    if (categoryMeta?.requiresInmate && !reportInmateId) {
      const msg = 'Please select an inmate to generate an Individual Inmate Rehabilitation Report.';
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
        programId: reportProgramFilter || undefined,
        enrollmentId: reportEnrollmentId || undefined,
        programType: reportProgramTypeFilter || undefined,
        enrollmentStatus: reportStatusFilter || undefined,
        completionStatus: reportCompletionFilter || undefined,
        dateFrom: reportStartDate || undefined,
        dateTo: reportEndDate || undefined,
        fileType: reportFormat
      });
      const result = res.data?.data;
      if (!result || !result.reportId) {
        throw new Error('Unexpected response received when generating rehabilitation report.');
      }
      setGeneratedRehabReport(result);
      setShowRehabPreview(true);
      await Promise.all([fetchReports(), loadRehabReportHistory()]);
      const msg = `Rehabilitation report "${result.title}" (${result.reportCode}) generated and saved.`;
      setSuccess(msg);
      toast.success(msg);
    } catch (err) {
      const msg = err.message || 'Failed to generate rehabilitation report.';
      setError(msg);
      toast.error(msg);
    } finally {
      setGeneratingReport(false);
      generateReportLockRef.current = false;
    }
  };

  const handleDownloadRehabAsset = async (reportId, reportCode, format = 'PDF') => {
    setDownloadingReportId(`${reportId}-${format}`);
    try {
      const res = await reportApi.downloadFile(reportId, format);
      const ext = format === 'XLSX' ? 'xlsx' : format === 'CSV' ? 'csv' : 'pdf';
      const cd = res.headers?.['content-disposition'];
      const match = cd?.match(/filename="?([^"]+)"?/i);
      const fileName = match?.[1] || `REHAB_REPORT_${reportCode || reportId}.${ext}`;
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
      toast.error(err.message || 'Failed to download rehabilitation report.');
    } finally {
      setDownloadingReportId('');
    }
  };

  const handlePrintRehabAsset = async (reportId) => {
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
      toast.error(err.message || 'Failed to prepare rehabilitation report for print.');
    } finally {
      setDownloadingReportId('');
    }
  };

  const handleViewRehabReport = async (reportId) => {
    setDownloadingReportId(`${reportId}-VIEW`);
    try {
      const res = await reportApi.getById(reportId);
      if (res.data?.data) {
        setGeneratedRehabReport(res.data.data);
        setShowRehabPreview(true);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load rehabilitation report preview.');
    } finally {
      setDownloadingReportId('');
    }
  };

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) {
        loadDashboardData();
        loadInmates('');
        loadProgrammeLookup();
      }
    });
    return () => { mounted = false; };
  }, [loadDashboardData, loadInmates, loadProgrammeLookup]);

  useEffect(() => {
    let mounted = true;
    if (!loading) {
      Promise.resolve().then(() => {
        if (!mounted) return;
        if (activeTab === 'programmes') fetchProgrammes(programmePage);
        else if (activeTab === 'enrollments') fetchEnrollments(enrollmentPage);
        else if (activeTab === 'reports') {
          fetchReports();
          loadRehabReportHistory();
        }
      });
    }
    return () => { mounted = false; };
  }, [activeTab, loading, programmePage, enrollmentPage, fetchProgrammes, fetchEnrollments, fetchReports, loadRehabReportHistory]);

  useEffect(() => {
    let mounted = true;
    if (!loading && activeTab === 'progress' && progressInmateId) {
      Promise.resolve().then(() => {
        if (mounted) fetchProgress(progressInmateId);
      });
    }
    return () => { mounted = false; };
  }, [activeTab, loading, progressInmateId, fetchProgress]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
    loadInmates('');
    loadProgrammeLookup();
    if (activeTab === 'programmes') fetchProgrammes(programmePage);
    if (activeTab === 'enrollments') fetchEnrollments(enrollmentPage);
    if (activeTab === 'progress' && progressInmateId) fetchProgress(progressInmateId);
    if (activeTab === 'reports') fetchReports();
  };

  // Selected programme preview for Enrollment Modal
  const selectedProgramForEnroll = useMemo(
    () => allProgrammesLookup.find((p) => p.program_id === enrollmentForm.program_id) || null,
    [allProgrammesLookup, enrollmentForm.program_id]
  );

  // Modal Openers
  const openCreateProgrammeModal = () => {
    setModalError('');
    setSelectedProgramme(null);
    setProgrammeForm(createEmptyProgrammeForm());
    setModalType('NEW_PROGRAMME');
  };

  const openViewProgrammeModal = async (programId) => {
    setModalError('');
    setLoadingDetail(true);
    setModalType('VIEW_PROGRAMME');
    try {
      const res = await rehabilitationApi.getProgrammeById(programId);
      setSelectedProgramme(res.data?.data || null);
    } catch (err) {
      setModalError(err.message || 'Failed to load programme details.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const openEditProgrammeModal = (prog) => {
    setModalError('');
    setSelectedProgramme(prog);
    setProgrammeForm({
      program_name: prog.program_name || '',
      program_type: prog.program_type || 'VOCATIONAL',
      description: prog.description || '',
      objectives: prog.objectives || '',
      start_date: toDateInput(prog.start_date),
      end_date: toDateInput(prog.end_date),
      duration: prog.duration || '',
      location: prog.location || '',
      capacity: prog.capacity || 20,
      status: prog.status || 'ACTIVE'
    });
    setModalType('EDIT_PROGRAMME');
  };

  const openEnrollModal = (programId = '', inmateId = '') => {
    setModalError('');
    setSelectedEnrollment(null);
    setEnrollmentForm(createEmptyEnrollmentForm(programId, inmateId));
    setModalType('NEW_ENROLLMENT');
  };

  const openViewEnrollmentModal = async (enrollmentId) => {
    setModalError('');
    setLoadingDetail(true);
    setModalType('VIEW_ENROLLMENT');
    try {
      const res = await rehabilitationApi.getEnrollmentById(enrollmentId);
      setSelectedEnrollment(res.data?.data || null);
    } catch (err) {
      setModalError(err.message || 'Failed to load enrolment details.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const openEditEnrollmentModal = (enr) => {
    setModalError('');
    setSelectedEnrollment(enr);
    setEnrollmentForm({
      program_id: enr.program_id || '',
      inmate_id: enr.inmate_id || '',
      enrollment_date: toDateInput(enr.enrollment_date),
      completion_date: toDateInput(enr.completion_date),
      completion_status: enr.completion_status || 'IN_PROGRESS',
      attendance: enr.attendance || '',
      overall_progress: enr.overall_progress || 'Satisfactory',
      performance: enr.performance || 'Active',
      skills_acquired: enr.skills_acquired || '',
      rehabilitation_progress: enr.rehabilitation_progress || '',
      officer_remarks: enr.officer_remarks || ''
    });
    setModalType('EDIT_ENROLLMENT');
  };

  // Save Programme (Create / Edit)
  const handleSaveProgramme = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!programmeForm.program_name.trim()) {
      setModalError('Programme name is required.');
      return;
    }
    if (programmeForm.start_date && programmeForm.end_date && programmeForm.end_date < programmeForm.start_date) {
      setModalError('Programme End Date cannot be earlier than Start Date.');
      return;
    }
    const parsedCap = Number(programmeForm.capacity);
    if (!Number.isInteger(parsedCap) || parsedCap < 1) {
      setModalError('Capacity must be a positive whole number of at least 1.');
      return;
    }

    setModalError('');
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const payload = {
        program_name: programmeForm.program_name.trim(),
        program_type: programmeForm.program_type,
        description: programmeForm.description,
        objectives: programmeForm.objectives,
        start_date: programmeForm.start_date || null,
        end_date: programmeForm.end_date || null,
        duration: programmeForm.duration,
        location: programmeForm.location,
        capacity: parsedCap,
        status: programmeForm.status
      };

      if (modalType === 'NEW_PROGRAMME') {
        const res = await rehabilitationApi.createProgramme(payload);
        const progId = res.data?.data?.program_id ? ` (${res.data.data.program_id})` : '';
        setSuccess(`Rehabilitation programme registered successfully${progId}.`);
      } else {
        const res = await rehabilitationApi.updateProgramme(selectedProgramme.program_id, payload);
        setSuccess(`Programme "${res.data?.data?.program_name || selectedProgramme.program_name}" updated successfully.`);
      }

      setModalType(null);
      await Promise.all([
        loadDashboardData(),
        loadProgrammeLookup(),
        activeTab === 'programmes' ? fetchProgrammes(programmePage) : Promise.resolve()
      ]);
    } catch (err) {
      setModalError(err.message || 'Failed to save rehabilitation programme.');
    } finally {
      setSubmitting(false);
    }
  };

  const requestProgrammeStatusChange = (prog, nextStatus) => {
    setConfirmState({
      isOpen: true,
      title: `Set Programme Status to ${nextStatus}`,
      message: `Confirm updating "${prog.program_name}" (${prog.program_code}) status from ${prog.status} to ${nextStatus}? Existing enrolment history will be preserved.`,
      confirmText: `Set ${nextStatus}`,
      variant: nextStatus === 'INACTIVE' || nextStatus === 'SUSPENDED' ? 'danger' : 'primary',
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, isOpen: false }));
        try {
          setError('');
          setSuccess('');
          await rehabilitationApi.updateProgrammeStatus(prog.program_id, { status: nextStatus });
          setSuccess(`Programme "${prog.program_name}" status updated to ${nextStatus}.`);
          if (selectedProgramme?.program_id === prog.program_id) setModalType(null);
          await Promise.all([
            loadDashboardData(),
            loadProgrammeLookup(),
            activeTab === 'programmes' ? fetchProgrammes(programmePage) : Promise.resolve()
          ]);
        } catch (err) {
          setError(err.message || 'Failed to update programme status.');
        }
      }
    });
  };

  // Save Enrolment (Create / Edit)
  const handleSaveEnrollment = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const isCreate = modalType === 'NEW_ENROLLMENT';
    if (isCreate) {
      if (!enrollmentForm.inmate_id) {
        setModalError('Please search and select a valid inmate patient.');
        return;
      }
      if (!enrollmentForm.program_id) {
        setModalError('Please select an active rehabilitation programme.');
        return;
      }
    }

    if (
      enrollmentForm.enrollment_date &&
      enrollmentForm.completion_date &&
      enrollmentForm.completion_date < enrollmentForm.enrollment_date
    ) {
      setModalError('Completion Date cannot be earlier than Enrolment Date.');
      return;
    }

    setModalError('');
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      if (isCreate) {
        const res = await rehabilitationApi.enrollPrisoner({
          program_id: enrollmentForm.program_id,
          inmate_id: enrollmentForm.inmate_id,
          enrollment_date: enrollmentForm.enrollment_date || todayIso(),
          completion_status: enrollmentForm.completion_status || 'IN_PROGRESS',
          attendance: enrollmentForm.attendance,
          overall_progress: enrollmentForm.overall_progress,
          performance: enrollmentForm.performance,
          skills_acquired: enrollmentForm.skills_acquired,
          rehabilitation_progress: enrollmentForm.rehabilitation_progress,
          officer_remarks: enrollmentForm.officer_remarks
        });
        const enrId = res.data?.data?.enrollment_id ? ` (${res.data.data.enrollment_id})` : '';
        setSuccess(`Prisoner enrolled into programme successfully${enrId}.`);
      } else {
        const res = await rehabilitationApi.updateEnrollment(selectedEnrollment.enrollment_id, {
          completion_status: enrollmentForm.completion_status,
          completion_date: enrollmentForm.completion_date || null,
          attendance: enrollmentForm.attendance,
          overall_progress: enrollmentForm.overall_progress,
          performance: enrollmentForm.performance,
          skills_acquired: enrollmentForm.skills_acquired,
          rehabilitation_progress: enrollmentForm.rehabilitation_progress,
          officer_remarks: enrollmentForm.officer_remarks
        });
        setSuccess(`Enrolment ${res.data?.data?.enrollment_id || selectedEnrollment.enrollment_id} updated successfully.`);
      }

      setModalType(null);
      await Promise.all([
        loadDashboardData(),
        loadProgrammeLookup(),
        activeTab === 'programmes' ? fetchProgrammes(programmePage) : Promise.resolve(),
        activeTab === 'enrollments' ? fetchEnrollments(enrollmentPage) : Promise.resolve(),
        activeTab === 'progress' && progressInmateId ? fetchProgress(progressInmateId) : Promise.resolve()
      ]);
    } catch (err) {
      setModalError(err.message || 'Failed to save programme enrolment.');
    } finally {
      setSubmitting(false);
    }
  };

  const requestEnrollmentStatusChange = (enr, targetStatus) => {
    setConfirmState({
      isOpen: true,
      title: targetStatus === 'COMPLETED' ? 'Complete Programme Enrolment' : 'Withdraw Inmate Enrolment',
      message:
        targetStatus === 'COMPLETED'
          ? `Mark ${enr.inmate_name} (${enr.inmate_number}) as having COMPLETED "${enr.program_name}"? Completion date will be recorded and history preserved.`
          : `Mark ${enr.inmate_name} (${enr.inmate_number}) as WITHDRAWN from "${enr.program_name}"? Enrolment history will be preserved.`,
      confirmText: targetStatus === 'COMPLETED' ? 'Mark Completed' : 'Confirm Withdrawal',
      variant: targetStatus === 'WITHDRAWN' ? 'danger' : 'primary',
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, isOpen: false }));
        try {
          setError('');
          setSuccess('');
          await rehabilitationApi.updateEnrollment(enr.enrollment_id, {
            completion_status: targetStatus,
            completion_date: targetStatus === 'COMPLETED' ? todayIso() : null
          });
          setSuccess(`Enrolment ${enr.enrollment_id} updated to ${targetStatus}.`);
          await Promise.all([
            loadDashboardData(),
            loadProgrammeLookup(),
            activeTab === 'enrollments' ? fetchEnrollments(enrollmentPage) : Promise.resolve(),
            activeTab === 'progress' && progressInmateId ? fetchProgress(progressInmateId) : Promise.resolve()
          ]);
        } catch (err) {
          setError(err.message || 'Failed to update enrolment status.');
        }
      }
    });
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  const officerProfile = overview.profile || {};
  const displayName = officerProfile.full_name || user?.fullName || user?.full_name || user?.username || 'Rehabilitation Officer';
  const displayStaffNum = officerProfile.staff_number || officerProfile.staff_id || 'Assigned Staff';
  const displayFacility = officerProfile.prison_name || 'Assigned Facility';

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-12">
        {/* Feedback Alerts */}
        {error && (
          <div className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
            <button type="button" onClick={() => setError('')}><X size={16} /></button>
          </div>
        )}
        {success && (
          <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="flex-shrink-0" />
              <span>{success}</span>
            </div>
            <button type="button" onClick={() => setSuccess('')}><X size={16} /></button>
          </div>
        )}

        {/* Header */}
        <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#12304A]/10 text-[#12304A]">
                  <Award size={14} className="text-[#12304A]" />
                  REHABILITATION &amp; INMATE WELFARE DIRECTORATE
                </span>
                {officerProfile.two_factor_enabled ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                    <Shield size={12} />
                    2FA Active
                  </span>
                ) : null}
              </div>
              <h1 className="text-2xl font-bold text-[#12304A]">
                Rehabilitation Officer Dashboard &mdash; {displayName}
              </h1>
              <p className="text-sm text-[#667085] mt-0.5">
                Vocational, educational, and inmate reform operations for {displayFacility}.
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
                title="Refresh Rehabilitation Data"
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
            onClick={() => { setProgrammeStatusFilter(''); setProgrammePage(1); switchTab('programmes'); }}
            className="text-left bg-white p-4 rounded-xl border border-[#D9E2EC] shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">Total Programmes</span>
              <div className="w-8 h-8 rounded-lg bg-[#F4F7F9] text-[#12304A] flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <BookOpen size={17} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-[#12304A]">{stats.totalProgrammes}</span>
              <p className="text-[11px] text-[#667085]">Registered curricula</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => { setProgrammeStatusFilter('ACTIVE'); setProgrammePage(1); switchTab('programmes'); }}
            className="text-left bg-white p-4 rounded-xl border border-[#D9E2EC] shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">Active Programmes</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <Award size={17} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-[#12304A]">{stats.activeProgrammes}</span>
              <p className="text-[11px] text-[#667085]">Open for enrolment</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => { setEnrollmentStatusFilter(''); setEnrollmentPage(1); switchTab('enrollments'); }}
            className="text-left bg-white p-4 rounded-xl border border-[#D9E2EC] shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">Enrolled Inmates</span>
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1E5A7A] flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <Users size={17} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-[#12304A]">{stats.totalUnderRehabilitation}</span>
              <p className="text-[11px] text-[#667085]">Of {stats.totalFacilityInmates} active</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => { setEnrollmentStatusFilter('IN_PROGRESS'); setEnrollmentPage(1); switchTab('enrollments'); }}
            className="text-left bg-white p-4 rounded-xl border border-[#D9E2EC] shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">Active Enrolments</span>
              <div className="w-8 h-8 rounded-lg bg-cyan-50 text-[#1E5A7A] flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <Activity size={17} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-[#12304A]">{stats.programmeParticipants}</span>
              <p className="text-[11px] text-[#667085]">Currently in progress</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => { setEnrollmentStatusFilter('COMPLETED'); setEnrollmentPage(1); switchTab('enrollments'); }}
            className="text-left bg-white p-4 rounded-xl border border-[#D9E2EC] shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">Completed</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <CheckCircle2 size={17} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-[#12304A]">{stats.completedEnrollments}</span>
              <p className="text-[11px] text-[#667085]">Graduated enrolments</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => { setEnrollmentStatusFilter('WITHDRAWN'); setEnrollmentPage(1); switchTab('enrollments'); }}
            className="text-left bg-white p-4 rounded-xl border border-[#D9E2EC] shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">Withdrawn / Other</span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <ClipboardList size={17} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-[#12304A]">{stats.withdrawnEnrollments}</span>
              <p className="text-[11px] text-[#667085]">Enrolment history kept</p>
            </div>
          </button>
        </div>

        {/* Quick Actions Bar */}
        <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#12304A]">
            <Award size={15} className="text-[#6FB8C8]" />
            Rehabilitation Quick Actions
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreateProgrammeModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#1E5A7A] transition shadow-sm"
            >
              <Plus size={14} />
              Add Programme
            </button>
            <button
              type="button"
              onClick={() => openEnrollModal('', '')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#1E5A7A] text-white rounded-lg hover:bg-[#12304A] transition shadow-sm"
            >
              <Users size={14} />
              Enroll Inmate
            </button>
            <button
              type="button"
              onClick={() => switchTab('progress')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F4F7F9] text-[#12304A] border border-[#D9E2EC] rounded-lg hover:bg-slate-100 transition"
            >
              <Activity size={14} />
              Progress Monitoring
            </button>
            <button
              type="button"
              onClick={() => switchTab('reports')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F4F7F9] text-[#12304A] border border-[#D9E2EC] rounded-lg hover:bg-slate-100 transition"
            >
              <BarChart3 size={14} />
              Reports
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-[#D9E2EC]">
          {[
            { id: 'overview', label: 'Dashboard Overview', icon: Activity },
            { id: 'programmes', label: 'Rehabilitation Programmes', icon: Award },
            { id: 'enrollments', label: 'Programme Enrolments', icon: ClipboardList },
            { id: 'progress', label: 'Progress Monitoring', icon: Users },
            { id: 'reports', label: 'Rehabilitation Reports', icon: BarChart3 }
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
            TAB 1: DASHBOARD OVERVIEW
           ========================================================================= */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Active Programmes */}
              <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm overflow-hidden">
                <div className="p-4 border-b border-[#D9E2EC] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award size={17} className="text-[#1E5A7A]" />
                    <h3 className="font-bold text-[#12304A] text-sm">
                      Active Rehabilitation Programmes ({overview.activeProgrammesList?.length || 0})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab('programmes')}
                    className="text-xs text-[#1E5A7A] hover:underline font-semibold flex items-center gap-1"
                  >
                    Manage All <ArrowUpRight size={13} />
                  </button>
                </div>

                <div className="p-4 space-y-3">
                  {overview.activeProgrammesList?.length > 0 ? (
                    overview.activeProgrammesList.map((prog) => (
                      <div key={prog.program_id} className="p-3.5 rounded-xl border border-[#D9E2EC] bg-[#F4F7F9]/60 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="font-mono text-[11px] font-bold text-[#1E5A7A] mr-2">{prog.program_id}</span>
                            <span className="font-bold text-xs text-[#12304A]">{prog.program_name}</span>
                          </div>
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-white border border-[#D9E2EC] text-[#12304A]">
                            {prog.program_type}
                          </span>
                        </div>
                        {prog.description && (
                          <p className="text-xs text-[#667085] line-clamp-2">{prog.description}</p>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#667085] pt-1 border-t border-[#D9E2EC]">
                          <span>Duration: <strong>{prog.duration || '—'}</strong> &bull; {prog.location || 'Facility'}</span>
                          <span>Active: <strong className="text-[#12304A]">{prog.enrolled_count || 0} / {prog.capacity}</strong></span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center text-[#667085] text-xs">
                      No active rehabilitation programmes registered for this facility.
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Enrolments */}
              <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm overflow-hidden">
                <div className="p-4 border-b border-[#D9E2EC] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ClipboardList size={17} className="text-[#1E5A7A]" />
                    <h3 className="font-bold text-[#12304A] text-sm">Recent Programme Enrolments</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab('enrollments')}
                    className="text-xs text-[#1E5A7A] hover:underline font-semibold flex items-center gap-1"
                  >
                    View All <ArrowUpRight size={13} />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  {overview.recentEnrollments?.length > 0 ? (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F4F7F9] text-[#667085] font-semibold border-b border-[#D9E2EC]">
                        <tr>
                          <th className="p-3">Enrolment ID</th>
                          <th className="p-3">Inmate</th>
                          <th className="p-3">Programme</th>
                          <th className="p-3">Date</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {overview.recentEnrollments.map((enr) => (
                          <tr key={enr.enrollment_id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-semibold text-[#12304A]">{enr.enrollment_id}</td>
                            <td className="p-3">
                              <div className="font-semibold text-[#1F2933]">{enr.inmate_name}</div>
                              <div className="text-[11px] font-mono text-[#667085]">{enr.inmate_number}</div>
                            </td>
                            <td className="p-3 text-slate-700 max-w-[170px] truncate" title={enr.program_name}>
                              {enr.program_name}
                            </td>
                            <td className="p-3 text-[#667085] whitespace-nowrap">{enr.enrollment_date}</td>
                            <td className="p-3"><StatusBadge status={enr.completion_status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="p-6 text-center text-[#667085] text-xs">
                      No programme enrolments recorded yet.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Participation Breakdown & Recent Activities */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-5 space-y-4">
                <h3 className="text-sm font-bold text-[#12304A] border-b border-[#D9E2EC] pb-3">
                  Programme Participation &amp; Completion Overview
                </h3>
                {overview.participationBreakdown?.length > 0 ? (
                  <div className="space-y-3">
                    {overview.participationBreakdown.map((item) => (
                      <div key={item.program_id} className="p-3 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC] text-xs flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-[#12304A]">{item.program_name}</div>
                          <div className="text-[11px] text-[#667085] font-mono">{item.program_id} &bull; {item.program_type}</div>
                        </div>
                        <div className="flex items-center gap-3 text-[11px]">
                          <span>Active: <strong className="text-blue-700">{item.active_count}</strong></span>
                          <span>Completed: <strong className="text-emerald-700">{item.completed_count}</strong></span>
                          <span>Withdrawn: <strong className="text-rose-700">{item.withdrawn_count}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#667085] py-4 text-center">No participation records available.</p>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-5 space-y-4">
                <h3 className="text-sm font-bold text-[#12304A] border-b border-[#D9E2EC] pb-3">
                  Recent Rehabilitation Activities
                </h3>
                {overview.recentActivities?.length > 0 ? (
                  <div className="space-y-2.5">
                    {overview.recentActivities.map((act) => (
                      <div key={act.reference_id} className="p-3 rounded-xl border border-[#D9E2EC] flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-[#1F2933] truncate">{act.title}</div>
                          <div className="text-[11px] text-[#667085] font-mono">
                            {act.reference_id} &bull; {act.activity_date}
                          </div>
                        </div>
                        <StatusBadge status={act.status} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#667085] py-4 text-center">No recent rehabilitation updates.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: REHABILITATION PROGRAMMES
           ========================================================================= */}
        {activeTab === 'programmes' && (
          <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#D9E2EC]">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Rehabilitation Programmes</h3>
                <p className="text-xs text-[#667085]">
                  Create, inspect, update, and manage vocational, educational, and reform programmes.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={programmeSearch}
                    onChange={(e) => {
                      setProgrammeSearch(e.target.value);
                      setProgrammePage(1);
                    }}
                    placeholder="Search ID, code, or name..."
                    className="pl-8 pr-3 py-1.5 text-xs border border-[#D9E2EC] rounded-lg w-56 focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <select
                  value={programmeCategoryFilter}
                  onChange={(e) => {
                    setProgrammeCategoryFilter(e.target.value);
                    setProgrammePage(1);
                  }}
                  className="px-3 py-1.5 text-xs border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:border-[#12304A]"
                >
                  <option value="">All Categories</option>
                  {PROGRAM_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>

                <select
                  value={programmeStatusFilter}
                  onChange={(e) => {
                    setProgrammeStatusFilter(e.target.value);
                    setProgrammePage(1);
                  }}
                  className="px-3 py-1.5 text-xs border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:border-[#12304A]"
                >
                  <option value="">All Statuses</option>
                  {PROGRAM_STATUSES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>

                {(programmeSearch || programmeCategoryFilter || programmeStatusFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setProgrammeSearch('');
                      setProgrammeCategoryFilter('');
                      setProgrammeStatusFilter('');
                      setProgrammePage(1);
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium text-[#667085] border border-[#D9E2EC] rounded-lg hover:text-[#12304A]"
                  >
                    Clear
                  </button>
                )}

                <button
                  type="button"
                  onClick={openCreateProgrammeModal}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold"
                >
                  <Plus size={14} /> Add Programme
                </button>
              </div>
            </div>

            {loadingProgrammes ? (
              <div className="py-12 text-center"><LoadingSpinner /></div>
            ) : programmes.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#667085] border border-dashed border-[#D9E2EC] rounded-xl">
                No rehabilitation programmes matched your search or filter criteria.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {programmes.map((prog) => (
                    <div key={prog.program_id} className="p-4 rounded-xl border border-[#D9E2EC] bg-white shadow-sm flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-[#1E5A7A]">
                            {prog.program_id} &bull; {prog.program_code}
                          </span>
                          <StatusBadge status={prog.status} />
                        </div>
                        <h4 className="font-bold text-sm text-[#12304A]">{prog.program_name}</h4>
                        <p className="text-xs text-[#667085] line-clamp-2">{prog.description || 'No description provided.'}</p>
                      </div>

                      <div className="pt-2 border-t border-slate-100 space-y-1 text-xs text-[#1F2933]">
                        <div className="flex justify-between">
                          <span className="text-[#667085]">Category:</span>
                          <strong>{prog.program_type}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#667085]">Location:</span>
                          <span>{prog.location || '—'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#667085]">Duration:</span>
                          <span>{prog.duration || '—'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#667085]">Dates:</span>
                          <span>{prog.start_date || '—'} {prog.end_date ? `→ ${prog.end_date}` : ''}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#667085]">Active Enrolments:</span>
                          <strong>{prog.participant_count || 0} / {prog.capacity}</strong>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => openViewProgrammeModal(prog.program_id)}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-[#F4F7F9] hover:bg-[#12304A] hover:text-white text-[#12304A] rounded-lg text-xs font-semibold transition"
                        >
                          <Eye size={12} /> View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditProgrammeModal(prog)}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-[#1E5A7A] hover:text-white text-[#1F2933] rounded-lg text-xs font-semibold transition"
                        >
                          <Edit3 size={12} /> Edit
                        </button>
                        {prog.status === 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={() => openEnrollModal(prog.program_id, '')}
                            className="flex-1 py-1.5 text-center bg-[#6FB8C8]/20 hover:bg-[#6FB8C8]/40 text-[#12304A] rounded-lg text-xs font-semibold transition"
                          >
                            + Enroll
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Pagination */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#D9E2EC] text-xs text-[#667085]">
                  <div>
                    Showing <strong>{programmes.length}</strong> of <strong>{programmePagination.total}</strong> programmes
                    (Page <strong>{programmePagination.page}</strong> of <strong>{programmePagination.totalPages}</strong>)
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={programmePagination.page <= 1}
                      onClick={() => setProgrammePage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D9E2EC] bg-white text-[#12304A] disabled:opacity-40"
                    >
                      <ChevronLeft size={14} /> Previous
                    </button>
                    <button
                      type="button"
                      disabled={programmePagination.page >= programmePagination.totalPages}
                      onClick={() => setProgrammePage((p) => p + 1)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D9E2EC] bg-white text-[#12304A] disabled:opacity-40"
                    >
                      Next <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 3: PROGRAMME ENROLMENTS
           ========================================================================= */}
        {activeTab === 'enrollments' && (
          <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#D9E2EC]">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Programme Enrolments</h3>
                <p className="text-xs text-[#667085]">
                  Connect inmates to rehabilitation programmes, monitor attendance/progress, and manage enrolment statuses.
                </p>
              </div>

              <button
                type="button"
                onClick={() => openEnrollModal('', '')}
                className="self-start lg:self-auto flex items-center gap-1.5 px-3.5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold"
              >
                <Plus size={14} /> Enroll Inmate
              </button>
            </div>

            {/* Filters Row */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={enrollmentSearch}
                  onChange={(e) => { setEnrollmentSearch(e.target.value); setEnrollmentPage(1); }}
                  placeholder="Search enrolment ID, inmate, programme..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-[#D9E2EC] rounded-lg w-64 focus:outline-none focus:border-[#12304A]"
                />
              </div>

              <select
                value={enrollmentProgramFilter}
                onChange={(e) => { setEnrollmentProgramFilter(e.target.value); setEnrollmentPage(1); }}
                className="px-3 py-1.5 text-xs border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:border-[#12304A]"
              >
                <option value="">All Programmes</option>
                {allProgrammesLookup.map((p) => (
                  <option key={p.program_id} value={p.program_id}>{p.program_name}</option>
                ))}
              </select>

              <select
                value={enrollmentStatusFilter}
                onChange={(e) => { setEnrollmentStatusFilter(e.target.value); setEnrollmentPage(1); }}
                className="px-3 py-1.5 text-xs border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:border-[#12304A]"
              >
                <option value="">All Enrolment Statuses</option>
                {ENROLLMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>

              <input
                type="date"
                value={enrollmentStartDate}
                onChange={(e) => { setEnrollmentStartDate(e.target.value); setEnrollmentPage(1); }}
                className="px-2.5 py-1.5 text-xs border border-[#D9E2EC] rounded-lg"
                title="Enrolment Date From"
              />
              <input
                type="date"
                value={enrollmentEndDate}
                onChange={(e) => { setEnrollmentEndDate(e.target.value); setEnrollmentPage(1); }}
                className="px-2.5 py-1.5 text-xs border border-[#D9E2EC] rounded-lg"
                title="Enrolment Date To"
              />

              {(enrollmentSearch || enrollmentProgramFilter || enrollmentStatusFilter || enrollmentStartDate || enrollmentEndDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setEnrollmentSearch('');
                    setEnrollmentProgramFilter('');
                    setEnrollmentStatusFilter('');
                    setEnrollmentStartDate('');
                    setEnrollmentEndDate('');
                    setEnrollmentPage(1);
                  }}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#667085] border border-[#D9E2EC] rounded-lg hover:text-[#12304A]"
                >
                  Clear
                </button>
              )}
            </div>

            {loadingEnrollments ? (
              <div className="py-12 text-center"><LoadingSpinner /></div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F4F7F9] text-[#667085] font-semibold border-b border-[#D9E2EC]">
                      <tr>
                        <th className="p-3">Enrolment ID</th>
                        <th className="p-3">Inmate</th>
                        <th className="p-3">Programme</th>
                        <th className="p-3">Enrolled</th>
                        <th className="p-3">Completed</th>
                        <th className="p-3">Progress</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {enrollments.map((enr) => (
                        <tr key={enr.enrollment_id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-semibold text-[#12304A]">{enr.enrollment_id}</td>
                          <td className="p-3">
                            <div className="font-semibold text-[#1F2933]">{enr.inmate_name}</div>
                            <div className="text-[11px] font-mono text-[#667085]">{enr.inmate_number}</div>
                          </td>
                          <td className="p-3">
                            <div className="font-medium text-[#1F2933]">{enr.program_name}</div>
                            <div className="text-[11px] font-mono text-[#667085]">{enr.program_id} &bull; {enr.program_type}</div>
                          </td>
                          <td className="p-3 text-[#667085] whitespace-nowrap">{enr.enrollment_date}</td>
                          <td className="p-3 text-[#667085] whitespace-nowrap">{enr.completion_date || '—'}</td>
                          <td className="p-3">
                            <div className="font-medium text-[#12304A]">{enr.overall_progress || '—'}</div>
                            {enr.attendance && <div className="text-[11px] text-[#667085]">Attendance: {enr.attendance}</div>}
                          </td>
                          <td className="p-3"><StatusBadge status={enr.completion_status} /></td>
                          <td className="p-3 text-right whitespace-nowrap space-x-1">
                            <button
                              type="button"
                              onClick={() => openViewEnrollmentModal(enr.enrollment_id)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-[#F4F7F9] text-[#12304A] hover:bg-[#12304A] hover:text-white rounded transition"
                            >
                              <Eye size={12} /> View
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditEnrollmentModal(enr)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-slate-100 text-[#1F2933] hover:bg-[#1E5A7A] hover:text-white rounded transition"
                            >
                              <Edit3 size={12} /> Edit
                            </button>
                            {['IN_PROGRESS', 'ENROLLED'].includes(enr.completion_status) && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => requestEnrollmentStatusChange(enr, 'COMPLETED')}
                                  className="px-2 py-1 text-[11px] font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white rounded transition"
                                >
                                  Complete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => requestEnrollmentStatusChange(enr, 'WITHDRAWN')}
                                  className="px-2 py-1 text-[11px] font-medium bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white rounded transition"
                                >
                                  Withdraw
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                      {enrollments.length === 0 && (
                        <tr>
                          <td colSpan={8} className="p-8 text-center text-[#667085]">
                            No programme enrolments matched your search or filter criteria.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#D9E2EC] text-xs text-[#667085]">
                  <div>
                    Showing <strong>{enrollments.length}</strong> of <strong>{enrollmentPagination.total}</strong> enrolments
                    (Page <strong>{enrollmentPagination.page}</strong> of <strong>{enrollmentPagination.totalPages}</strong>)
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={enrollmentPagination.page <= 1}
                      onClick={() => setEnrollmentPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D9E2EC] bg-white text-[#12304A] disabled:opacity-40"
                    >
                      <ChevronLeft size={14} /> Previous
                    </button>
                    <button
                      type="button"
                      disabled={enrollmentPagination.page >= enrollmentPagination.totalPages}
                      onClick={() => setEnrollmentPage((p) => p + 1)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D9E2EC] bg-white text-[#12304A] disabled:opacity-40"
                    >
                      Next <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 4: PROGRESS MONITORING
           ========================================================================= */}
        {activeTab === 'progress' && (
          <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-6 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-[#D9E2EC]">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Rehabilitation Progress Monitoring</h3>
                <p className="text-xs text-[#667085]">
                  Review an inmate&apos;s enrolled programmes, completion status, attendance notes, skills acquired, and officer remarks.
                </p>
              </div>

              <div className="w-full lg:w-96">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#667085] mb-1">
                  Select Inmate Patient
                </label>
                <InmateSelector
                  inmates={inmatesList}
                  value={progressInmateId}
                  onChange={(id) => setProgressInmateId(id)}
                  loading={loadingInmates}
                  error={inmatesError}
                  onRetry={() => loadInmates('')}
                  onSearchRemote={loadInmates}
                />
              </div>
            </div>

            {loadingProgress ? (
              <div className="py-12 flex justify-center"><LoadingSpinner /></div>
            ) : progressData ? (
              <div className="space-y-6">
                {/* Summary KPIs (Real DB Counts Only) */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 bg-[#F4F7F9] border border-[#D9E2EC] rounded-xl">
                    <span className="text-xs text-[#667085] font-semibold">Total Enrolments</span>
                    <div className="text-2xl font-bold text-[#12304A] mt-1">{progressData.summary?.totalEnrollments || 0}</div>
                  </div>
                  <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-xl">
                    <span className="text-xs text-blue-700 font-semibold">Active / In Progress</span>
                    <div className="text-2xl font-bold text-blue-950 mt-1">{progressData.summary?.activeEnrollments || 0}</div>
                  </div>
                  <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl">
                    <span className="text-xs text-emerald-700 font-semibold">Completed</span>
                    <div className="text-2xl font-bold text-emerald-950 mt-1">{progressData.summary?.completedEnrollments || 0}</div>
                  </div>
                  <div className="p-4 bg-rose-50/70 border border-rose-200 rounded-xl">
                    <span className="text-xs text-rose-700 font-semibold">Withdrawn</span>
                    <div className="text-2xl font-bold text-rose-950 mt-1">{progressData.summary?.withdrawnEnrollments || 0}</div>
                  </div>
                </div>

                {/* Enrolled Programmes & Supported Progress Fields */}
                {progressData.enrollments?.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#12304A]">
                        Programme Enrolments &amp; Recorded Progress
                      </h4>
                      <button
                        type="button"
                        onClick={() => openEnrollModal('', progressData.inmate.inmate_id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#1E5A7A]"
                      >
                        <Plus size={13} /> Enroll in Another Programme
                      </button>
                    </div>
                    {progressData.enrollments.map((enr) => (
                      <div key={enr.enrollment_id} className="p-4 rounded-xl border border-[#D9E2EC] bg-white space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-mono font-bold text-[#1E5A7A] mr-2">{enr.enrollment_id}</span>
                            <strong className="text-sm text-[#12304A]">{enr.program_name}</strong>
                            <span className="ml-2 text-[11px] text-[#667085]">({enr.program_type})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <StatusBadge status={enr.completion_status} />
                            <button
                              type="button"
                              onClick={() => openEditEnrollmentModal(enr)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F4F7F9] hover:bg-[#12304A] hover:text-white text-[#12304A] rounded font-semibold transition"
                            >
                              <Edit3 size={12} /> Update Progress
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                          <div><span className="text-[#667085]">Enrolled Date:</span> <strong>{enr.enrollment_date}</strong></div>
                          <div><span className="text-[#667085]">Completion Date:</span> <strong>{enr.completion_date || 'Pending'}</strong></div>
                          <div><span className="text-[#667085]">Attendance Note:</span> <strong>{enr.attendance || 'Not recorded'}</strong></div>
                          <div><span className="text-[#667085]">Overall Progress:</span> <strong>{enr.overall_progress || '—'}</strong></div>
                          <div><span className="text-[#667085]">Performance:</span> <strong>{enr.performance || '—'}</strong></div>
                          <div><span className="text-[#667085]">Skills Acquired:</span> <strong>{enr.skills_acquired || 'None yet'}</strong></div>
                        </div>

                        {enr.rehabilitation_progress && (
                          <p className="text-slate-700 pt-1"><strong>Progress Notes:</strong> {enr.rehabilitation_progress}</p>
                        )}
                        {enr.officer_remarks && (
                          <p className="text-[#667085]"><strong>Officer Remarks:</strong> {enr.officer_remarks}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center rounded-xl border border-dashed border-[#D9E2EC] text-xs text-[#667085] space-y-3">
                    <p>This inmate is not currently enrolled in any rehabilitation programme.</p>
                    <button
                      type="button"
                      onClick={() => openEnrollModal('', progressData.inmate.inmate_id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#12304A] text-white rounded-lg font-semibold hover:bg-[#1E5A7A]"
                    >
                      <Plus size={14} /> Enroll Inmate in Programme
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center text-[#667085] text-xs">
                Use the searchable inmate selector above to inspect an inmate&apos;s rehabilitation progress.
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 5: REHABILITATION REPORTS
           ========================================================================= */}
        {/* =========================================================================
            TAB 5: REHABILITATION REPORTS (Rehabilitation Officer Only)
           ========================================================================= */}
        {activeTab === 'reports' && (() => {
          const selectedReportInmate = inmatesList.find((i) => i.inmate_id === reportInmateId) || null;
          const activeCount = reportInmateEnrollments.filter((e) => ['ENROLLED', 'IN_PROGRESS'].includes(e.completion_status)).length;
          const completedCount = reportInmateEnrollments.filter((e) => e.completion_status === 'COMPLETED').length;
          const selectedCategoryMeta = REHAB_REPORT_CATEGORIES.find((c) => c.value === reportType);

          return (
            <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-6 space-y-6">
              {/* Header */}
              <div className="pb-4 border-b border-[#D9E2EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#12304A]/10 text-[#12304A] text-[10px] font-bold uppercase tracking-wider mb-1">
                    <Award size={11} /> Rehabilitation Monitoring &amp; Reporting
                  </div>
                  <h3 className="font-bold text-lg text-[#12304A]">Rehabilitation Program &amp; Progress Reports</h3>
                  <p className="text-xs text-[#667085]">
                    Generate inmate rehabilitation histories, program attendance, progress, performance, completion, and department summary PDF reports for your assigned facility.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { fetchReports(); loadRehabReportHistory(); }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#D9E2EC] rounded-lg text-[#12304A] hover:bg-[#F4F7F9]"
                >
                  <RefreshCw size={13} /> Refresh
                </button>
              </div>

              {/* Filters Panel */}
              <div className="bg-[#F4F7F9]/75 p-4 rounded-xl border border-[#D9E2EC] space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">
                      Rehabilitation Report Category *
                    </label>
                    <select
                      value={reportType}
                      onChange={(e) => setReportType(e.target.value)}
                      className="w-full py-2 px-3 text-xs border border-[#D9E2EC] rounded-lg bg-white font-semibold focus:outline-none focus:border-[#12304A]"
                    >
                      {REHAB_REPORT_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>{cat.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">
                      Inmate Participant {selectedCategoryMeta?.requiresInmate ? '*' : '(Optional)'}
                    </label>
                    <InmateSelector
                      inmates={inmatesList}
                      value={reportInmateId}
                      onChange={(id) => setReportInmateId(id)}
                      loading={loadingInmates}
                      error={inmatesError}
                      onRetry={() => loadInmates('')}
                      onSearchRemote={loadInmates}
                      placeholder="Search inmate by number or name..."
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">
                      Rehabilitation Programme (Optional)
                    </label>
                    <select
                      value={reportProgramFilter}
                      onChange={(e) => setReportProgramFilter(e.target.value)}
                      className="w-full py-2 px-3 text-xs border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:border-[#12304A]"
                    >
                      <option value="">All Programmes</option>
                      {allProgrammesLookup.map((p) => (
                        <option key={p.program_id} value={p.program_id}>
                          {p.program_name} ({p.program_code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">
                      Specific Enrolment (Optional)
                    </label>
                    <select
                      value={reportEnrollmentId}
                      onChange={(e) => setReportEnrollmentId(e.target.value)}
                      disabled={!reportInmateId || loadingReportInmateEnrollments}
                      className="w-full py-2 px-3 text-xs border border-[#D9E2EC] rounded-lg bg-white disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      <option value="">
                        {!reportInmateId
                          ? 'Select inmate first'
                          : loadingReportInmateEnrollments
                            ? 'Loading enrolments...'
                            : 'All enrolments for inmate'}
                      </option>
                      {reportInmateEnrollments.map((enr) => (
                        <option key={enr.enrollment_id} value={enr.enrollment_id}>
                          {enr.enrollment_id} — {enr.program_name} ({enr.completion_status})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">Programme Type</label>
                    <select
                      value={reportProgramTypeFilter}
                      onChange={(e) => setReportProgramTypeFilter(e.target.value)}
                      className="w-full py-2 px-3 text-xs border border-[#D9E2EC] rounded-lg bg-white"
                    >
                      <option value="">All Types</option>
                      {PROGRAM_TYPES.map((pt) => (
                        <option key={pt.value} value={pt.value}>{pt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">Enrolment Status</label>
                    <select
                      value={reportStatusFilter}
                      onChange={(e) => setReportStatusFilter(e.target.value)}
                      className="w-full py-2 px-3 text-xs border border-[#D9E2EC] rounded-lg bg-white"
                    >
                      <option value="">All Statuses</option>
                      {ENROLLMENT_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">Completion Status</label>
                    <select
                      value={reportCompletionFilter}
                      onChange={(e) => setReportCompletionFilter(e.target.value)}
                      className="w-full py-2 px-3 text-xs border border-[#D9E2EC] rounded-lg bg-white"
                    >
                      <option value="">Any Completion</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="ENROLLED">ENROLLED</option>
                      <option value="WITHDRAWN">WITHDRAWN</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#12304A] mb-1">Export Format</label>
                    <select
                      value={reportFormat}
                      onChange={(e) => setReportFormat(e.target.value)}
                      className="w-full py-2 px-3 text-xs border border-[#D9E2EC] rounded-lg bg-white font-semibold"
                    >
                      <option value="PDF">PDF Document</option>
                      <option value="XLSX">Excel Spreadsheet</option>
                      <option value="CSV">CSV File</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-2 border-t border-[#D9E2EC]/70">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#12304A]">Date Range:</span>
                    <input
                      type="date"
                      value={reportStartDate}
                      onChange={(e) => setReportStartDate(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-[#D9E2EC] rounded-lg bg-white"
                    />
                    <span className="text-[#667085]">to</span>
                    <input
                      type="date"
                      value={reportEndDate}
                      onChange={(e) => setReportEndDate(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-[#D9E2EC] rounded-lg bg-white"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {generatedRehabReport && (
                      <>
                        <button
                          type="button"
                          onClick={() => setShowRehabPreview((prev) => !prev)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D9E2EC] bg-white rounded-lg text-xs font-semibold text-[#12304A] hover:bg-slate-50"
                        >
                          <Eye size={14} /> {showRehabPreview ? 'Hide Preview' : 'Preview Report'}
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(downloadingReportId)}
                          onClick={() => handleDownloadRehabAsset(generatedRehabReport.reportId, generatedRehabReport.reportCode, 'PDF')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#12304A] bg-white rounded-lg text-xs font-semibold text-[#12304A] hover:bg-[#12304A]/5 disabled:opacity-50"
                        >
                          <FileDown size={14} /> Download PDF
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={generatingReport}
                      onClick={handleGenerateRehabReport}
                      className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white text-xs font-semibold rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {generatingReport ? (
                        <>
                          <Loader2 size={14} className="animate-spin" /> Generating...
                        </>
                      ) : (
                        <>
                          <FileText size={14} /> Generate Report
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Selected Inmate Rehabilitation Summary Card */}
              {selectedReportInmate && (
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
                  <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#667085] block">Inmate No</span>
                      <strong className="font-mono text-[#12304A]">{selectedReportInmate.inmate_number}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#667085] block">Full Name</span>
                      <strong className="text-[#1F2933]">{selectedReportInmate.full_name}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#667085] block">Prison</span>
                      <strong className="text-[#1F2933]">{selectedReportInmate.prison_name || '—'}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#667085] block">Current Cell</span>
                      <strong className="text-[#1F2933]">
                        {selectedReportInmate.cell_number
                          ? `${selectedReportInmate.block_name ? `${selectedReportInmate.block_name} - ` : ''}${selectedReportInmate.cell_number}`
                          : 'Unassigned'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#667085] block">Enrolled</span>
                      <strong className="text-[#12304A] text-base">{loadingReportInmateEnrollments ? '...' : reportInmateEnrollments.length}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#667085] block">Active</span>
                      <strong className="text-[#1E5A7A] text-base">{loadingReportInmateEnrollments ? '...' : activeCount}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#667085] block">Completed</span>
                      <strong className="text-emerald-700 text-base">{loadingReportInmateEnrollments ? '...' : completedCount}</strong>
                    </div>
                  </div>
                </div>
              )}

              {/* Selected Programme Summary Card */}
              {reportProgramDetail && (
                <div className="p-4 rounded-xl border border-[#D9E2EC] bg-white space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#D9E2EC]">
                    <div>
                      <span className="font-mono text-[11px] font-bold text-[#1E5A7A] mr-2">{reportProgramDetail.program_code}</span>
                      <strong className="text-sm text-[#12304A]">{reportProgramDetail.program_name}</strong>
                    </div>
                    <StatusBadge status={reportProgramDetail.status} />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#667085] block">Type</span>
                      <strong>{reportProgramDetail.program_type}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#667085] block">Start Date</span>
                      <strong>{reportProgramDetail.start_date || '—'}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#667085] block">End Date</span>
                      <strong>{reportProgramDetail.end_date || '—'}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#667085] block">Capacity</span>
                      <strong>{reportProgramDetail.capacity ?? '—'}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#667085] block">Current Enrolled</span>
                      <strong>{reportProgramDetail.enrolled_count ?? reportProgramDetail.active_enrollments ?? 0}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#667085] block">Assigned Officer</span>
                      <strong>{reportProgramDetail.officer_name || '—'}</strong>
                    </div>
                  </div>
                  {reportProgramDetail.objectives && (
                    <p className="text-[#667085] pt-1">
                      <strong className="text-[#12304A]">Objectives:</strong> {reportProgramDetail.objectives}
                    </p>
                  )}
                </div>
              )}

              {/* Generated Report Preview Panel */}
              {generatedRehabReport && showRehabPreview && (
                <div className="rounded-xl border-2 border-[#6FB8C8]/60 bg-[#F4F7F9]/50 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D9E2EC]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          SAVED IN REPORTS ARCHIVE
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#12304A]">
                          {generatedRehabReport.reportCode}
                        </span>
                      </div>
                      <h4 className="font-bold text-base text-[#12304A] mt-1">{generatedRehabReport.title}</h4>
                      <p className="text-[11px] text-[#667085]">
                        Facility: {generatedRehabReport.prisonName || displayFacility} &bull; Officer: {generatedRehabReport.generatedBy} &bull; {generatedRehabReport.recordCount} record(s)
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={Boolean(downloadingReportId)}
                        onClick={() => handleDownloadRehabAsset(generatedRehabReport.reportId, generatedRehabReport.reportCode, 'PDF')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#1E5A7A] disabled:opacity-50"
                      >
                        <FileDown size={13} /> Download PDF
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(downloadingReportId)}
                        onClick={() => handleDownloadRehabAsset(generatedRehabReport.reportId, generatedRehabReport.reportCode, 'XLSX')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#D9E2EC] bg-white text-[#12304A] rounded-lg hover:bg-slate-50 disabled:opacity-50"
                      >
                        <FileSpreadsheet size={13} /> Excel
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(downloadingReportId)}
                        onClick={() => handleDownloadRehabAsset(generatedRehabReport.reportId, generatedRehabReport.reportCode, 'CSV')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#D9E2EC] bg-white text-[#12304A] rounded-lg hover:bg-slate-50 disabled:opacity-50"
                      >
                        <Download size={13} /> CSV
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(downloadingReportId)}
                        onClick={() => handlePrintRehabAsset(generatedRehabReport.reportId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#D9E2EC] bg-white text-[#12304A] rounded-lg hover:bg-slate-50 disabled:opacity-50"
                      >
                        <Printer size={13} /> Print
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRehabPreview(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#667085] hover:text-[#12304A]"
                      >
                        <X size={14} /> Close
                      </button>
                    </div>
                  </div>

                  {generatedRehabReport.summary && Object.keys(generatedRehabReport.summary).length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                      {Object.entries(generatedRehabReport.summary).map(([k, v]) => (
                        <div key={k} className="p-3 bg-white rounded-lg border border-[#D9E2EC]">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#667085] block">
                            {k.replace(/([A-Z])/g, ' $1').trim()}
                          </span>
                          <span className="text-base font-bold text-[#12304A]">{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {Array.isArray(generatedRehabReport.sections) && generatedRehabReport.sections.length > 0 ? (
                    <div className="space-y-3">
                      {generatedRehabReport.sections.map((section) => (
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
                              {section.emptyMessage || 'No records available.'}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : generatedRehabReport.columns?.length > 0 && generatedRehabReport.rows?.length > 0 ? (
                    <div className="border border-[#D9E2EC] rounded-xl overflow-x-auto bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#12304A] text-white">
                          <tr>
                            <th className="px-3 py-2 font-semibold">#</th>
                            {generatedRehabReport.columns.map((col, idx) => (
                              <th key={idx} className="px-3 py-2 font-semibold whitespace-nowrap">{col}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {generatedRehabReport.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-slate-50">
                              <td className="px-3 py-2 font-mono text-[#667085]">{rIdx + 1}</td>
                              {generatedRehabReport.keys.map((k, cIdx) => (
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
                      No rehabilitation records matched the selected report parameters.
                    </div>
                  )}
                </div>
              )}

              {/* Live Department Snapshot */}
              {loadingReport ? (
                <div className="py-6 flex justify-center"><LoadingSpinner /></div>
              ) : reportData?.summary ? (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-[#12304A] uppercase tracking-wider">
                    Live Rehabilitation Department Snapshot
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                    {Object.entries(reportData.summary).map(([k, v]) => (
                      <div key={k} className="p-3.5 bg-[#F4F7F9] rounded-xl border border-[#D9E2EC]">
                        <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
                          {k.replace(/([A-Z])/g, ' $1')}
                        </span>
                        <div className="mt-1.5 text-2xl font-bold text-[#12304A]">{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Previously Generated Rehabilitation Reports History */}
              <div className="pt-4 border-t border-[#D9E2EC] space-y-3">
                <h4 className="text-xs font-bold text-[#12304A] uppercase tracking-wider">
                  Previously Generated Rehabilitation Reports History
                </h4>
                {rehabReportHistory.length > 0 ? (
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
                        {rehabReportHistory.map((rep) => (
                          <tr key={rep.report_id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-semibold text-[#12304A]">{rep.report_code || rep.report_id}</td>
                            <td className="p-3 font-medium text-[#1F2933]">{rep.report_title}</td>
                            <td className="p-3 font-mono text-[11px] text-[#667085]">{rep.report_type}</td>
                            <td className="p-3 font-mono text-[11px]">{rep.file_type}</td>
                            <td className="p-3 text-[#667085] whitespace-nowrap">
                              {rep.generated_date ? String(rep.generated_date).slice(0, 16).replace('T', ' ') : '—'}
                            </td>
                            <td className="p-3 text-right whitespace-nowrap space-x-2">
                              <button
                                type="button"
                                onClick={() => handleViewRehabReport(rep.report_id)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#12304A] border border-[#D9E2EC] rounded hover:bg-slate-100"
                              >
                                <Eye size={12} /> Preview
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(downloadingReportId)}
                                onClick={() => handleDownloadRehabAsset(rep.report_id, rep.report_code, 'PDF')}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-white bg-[#12304A] rounded hover:bg-[#1E5A7A]"
                              >
                                <FileDown size={12} /> PDF
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(downloadingReportId)}
                                onClick={() => handlePrintRehabAsset(rep.report_id)}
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
                    No rehabilitation reports have been generated yet. Select a category above and click Generate Report.
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* =========================================================================
            MODAL 1: VIEW PROGRAMME DETAILS
           ========================================================================= */}
        {modalType === 'VIEW_PROGRAMME' && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl border border-[#D9E2EC] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#D9E2EC]">
                <div>
                  <h3 className="text-base font-bold text-[#12304A]">Rehabilitation Programme Details</h3>
                  {selectedProgramme && (
                    <p className="text-xs font-mono text-[#667085]">
                      {selectedProgramme.program_id} &bull; {selectedProgramme.program_code}
                    </p>
                  )}
                </div>
                <button type="button" onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              {loadingDetail ? (
                <div className="py-10 text-center"><LoadingSpinner /></div>
              ) : modalError ? (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">{modalError}</div>
              ) : selectedProgramme ? (
                <div className="space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-base font-bold text-[#12304A]">{selectedProgramme.program_name}</h4>
                    <StatusBadge status={selectedProgramme.status} />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 bg-[#F4F7F9] rounded-xl border border-[#D9E2EC]">
                    <div><span className="text-[#667085] block">Category</span><strong>{selectedProgramme.program_type}</strong></div>
                    <div><span className="text-[#667085] block">Duration</span><strong>{selectedProgramme.duration || '—'}</strong></div>
                    <div><span className="text-[#667085] block">Location</span><strong>{selectedProgramme.location || '—'}</strong></div>
                    <div><span className="text-[#667085] block">Start Date</span><strong>{selectedProgramme.start_date || '—'}</strong></div>
                    <div><span className="text-[#667085] block">End Date</span><strong>{selectedProgramme.end_date || 'Ongoing'}</strong></div>
                    <div><span className="text-[#667085] block">Enrolments</span><strong>{selectedProgramme.participant_count || 0} active / {selectedProgramme.capacity} cap</strong></div>
                  </div>
                  <div className="p-3 rounded-xl border border-[#D9E2EC]">
                    <span className="font-semibold text-[#667085] block mb-1">Description</span>
                    <p className="text-[#1F2933] whitespace-pre-wrap">{selectedProgramme.description || 'None provided'}</p>
                  </div>
                  <div className="p-3 rounded-xl border border-[#D9E2EC]">
                    <span className="font-semibold text-[#667085] block mb-1">Objectives</span>
                    <p className="text-[#1F2933] whitespace-pre-wrap">{selectedProgramme.objectives || 'None specified'}</p>
                  </div>
                </div>
              ) : null}

              <div className="pt-3 border-t border-[#D9E2EC] flex flex-wrap justify-between gap-2">
                {selectedProgramme && (
                  <div className="flex flex-wrap gap-2">
                    {selectedProgramme.status !== 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => requestProgrammeStatusChange(selectedProgramme, 'ACTIVE')}
                        className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                      >
                        Activate
                      </button>
                    )}
                    {selectedProgramme.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => requestProgrammeStatusChange(selectedProgramme, 'COMPLETED')}
                        className="px-3 py-1.5 text-xs font-semibold bg-[#1E5A7A] text-white rounded-lg hover:bg-[#12304A]"
                      >
                        Mark Completed
                      </button>
                    )}
                    {selectedProgramme.status !== 'INACTIVE' && (
                      <button
                        type="button"
                        onClick={() => requestProgrammeStatusChange(selectedProgramme, 'INACTIVE')}
                        className="px-3 py-1.5 text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-lg hover:bg-rose-600 hover:text-white"
                      >
                        Deactivate
                      </button>
                    )}
                  </div>
                )}
                <div className="flex gap-2 ml-auto">
                  {selectedProgramme && (
                    <button
                      type="button"
                      onClick={() => openEditProgrammeModal(selectedProgramme)}
                      className="px-4 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#1E5A7A]"
                    >
                      Edit Programme
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-1.5 text-xs font-semibold border border-[#D9E2EC] rounded-lg text-[#1F2933] hover:bg-slate-50"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            MODAL 2: CREATE / EDIT PROGRAMME
           ========================================================================= */}
        {(modalType === 'NEW_PROGRAMME' || modalType === 'EDIT_PROGRAMME') && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-xl border border-[#D9E2EC]">
              <div className="flex items-center justify-between border-b border-[#D9E2EC] pb-3">
                <h3 className="text-base font-bold text-[#12304A]">
                  {modalType === 'NEW_PROGRAMME'
                    ? 'Add Rehabilitation Programme'
                    : `Edit Programme (${selectedProgramme?.program_id || ''})`}
                </h3>
                <button type="button" onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              {modalError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle size={15} className="flex-shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <form onSubmit={handleSaveProgramme} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Programme Name *</label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={programmeForm.program_name}
                    onChange={(e) => setProgrammeForm({ ...programmeForm, program_name: e.target.value })}
                    className="w-full p-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#12304A]"
                    placeholder="e.g. Carpentry & Joinery NVQ Level 3"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Category *</label>
                    <select
                      value={programmeForm.program_type}
                      onChange={(e) => setProgrammeForm({ ...programmeForm, program_type: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg bg-white"
                    >
                      {PROGRAM_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Status *</label>
                    <select
                      value={programmeForm.status}
                      onChange={(e) => setProgrammeForm({ ...programmeForm, status: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg bg-white"
                    >
                      {PROGRAM_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Capacity *</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={programmeForm.capacity}
                      onChange={(e) => setProgrammeForm({ ...programmeForm, capacity: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Start Date</label>
                    <input
                      type="date"
                      value={programmeForm.start_date}
                      onChange={(e) => setProgrammeForm({ ...programmeForm, start_date: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">End Date</label>
                    <input
                      type="date"
                      value={programmeForm.end_date}
                      onChange={(e) => setProgrammeForm({ ...programmeForm, end_date: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Duration</label>
                    <input
                      type="text"
                      maxLength={50}
                      value={programmeForm.duration}
                      onChange={(e) => setProgrammeForm({ ...programmeForm, duration: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                      placeholder="e.g. 6 Months"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Location</label>
                    <input
                      type="text"
                      maxLength={150}
                      value={programmeForm.location}
                      onChange={(e) => setProgrammeForm({ ...programmeForm, location: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                      placeholder="e.g. Workshop A"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={programmeForm.description}
                    onChange={(e) => setProgrammeForm({ ...programmeForm, description: e.target.value })}
                    className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                    placeholder="Curriculum summary and vocational/educational scope"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Objectives</label>
                  <textarea
                    rows={2}
                    value={programmeForm.objectives}
                    onChange={(e) => setProgrammeForm({ ...programmeForm, objectives: e.target.value })}
                    className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                    placeholder="Measurable learning and reintegration objectives"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E2EC]">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 border border-[#D9E2EC] rounded-lg text-[#667085] hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-semibold disabled:opacity-60"
                  >
                    {submitting ? 'Saving...' : 'Save Programme'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* =========================================================================
            MODAL 3: VIEW ENROLMENT DETAILS
           ========================================================================= */}
        {modalType === 'VIEW_ENROLLMENT' && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl border border-[#D9E2EC]">
              <div className="flex items-center justify-between pb-3 border-b border-[#D9E2EC]">
                <div>
                  <h3 className="text-base font-bold text-[#12304A]">Programme Enrolment Details</h3>
                  {selectedEnrollment && (
                    <p className="text-xs font-mono text-[#667085]">{selectedEnrollment.enrollment_id}</p>
                  )}
                </div>
                <button type="button" onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              {loadingDetail ? (
                <div className="py-10 text-center"><LoadingSpinner /></div>
              ) : modalError ? (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">{modalError}</div>
              ) : selectedEnrollment ? (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 bg-[#F4F7F9] rounded-xl border border-[#D9E2EC]">
                    <div><span className="text-[#667085] block">Inmate</span><strong className="text-[#12304A]">{selectedEnrollment.inmate_name}</strong></div>
                    <div><span className="text-[#667085] block">Inmate No</span><strong className="font-mono">{selectedEnrollment.inmate_number}</strong></div>
                    <div><span className="text-[#667085] block">Facility / Cell</span><strong>{selectedEnrollment.prison_name} {selectedEnrollment.cell_number ? `(${selectedEnrollment.cell_number})` : ''}</strong></div>
                    <div><span className="text-[#667085] block">Programme</span><strong>{selectedEnrollment.program_name}</strong></div>
                    <div><span className="text-[#667085] block">Programme ID</span><strong className="font-mono">{selectedEnrollment.program_id} ({selectedEnrollment.program_type})</strong></div>
                    <div><span className="text-[#667085] block">Status</span><StatusBadge status={selectedEnrollment.completion_status} /></div>
                    <div><span className="text-[#667085] block">Enrolment Date</span><strong>{selectedEnrollment.enrollment_date}</strong></div>
                    <div><span className="text-[#667085] block">Completion Date</span><strong>{selectedEnrollment.completion_date || 'Pending'}</strong></div>
                    <div><span className="text-[#667085] block">Attendance Note</span><strong>{selectedEnrollment.attendance || 'Not recorded'}</strong></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl border border-[#D9E2EC]">
                      <span className="font-semibold text-[#667085] block mb-1">Overall Progress</span>
                      <p className="text-[#1F2933]">{selectedEnrollment.overall_progress || '—'}</p>
                    </div>
                    <div className="p-3 rounded-xl border border-[#D9E2EC]">
                      <span className="font-semibold text-[#667085] block mb-1">Performance</span>
                      <p className="text-[#1F2933]">{selectedEnrollment.performance || '—'}</p>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-[#D9E2EC]">
                    <span className="font-semibold text-[#667085] block mb-1">Skills Acquired</span>
                    <p className="text-[#1F2933] whitespace-pre-wrap">{selectedEnrollment.skills_acquired || 'None recorded'}</p>
                  </div>
                  <div className="p-3 rounded-xl border border-[#D9E2EC]">
                    <span className="font-semibold text-[#667085] block mb-1">Rehabilitation Progress Notes</span>
                    <p className="text-[#1F2933] whitespace-pre-wrap">{selectedEnrollment.rehabilitation_progress || 'None recorded'}</p>
                  </div>
                  <div className="p-3 rounded-xl border border-[#D9E2EC]">
                    <span className="font-semibold text-[#667085] block mb-1">Officer Remarks</span>
                    <p className="text-[#1F2933] whitespace-pre-wrap">{selectedEnrollment.officer_remarks || 'None recorded'}</p>
                  </div>
                </div>
              ) : null}

              <div className="pt-3 border-t border-[#D9E2EC] flex justify-end gap-2">
                {selectedEnrollment && (
                  <button
                    type="button"
                    onClick={() => openEditEnrollmentModal(selectedEnrollment)}
                    className="px-4 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#1E5A7A]"
                  >
                    Edit Enrolment
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-1.5 text-xs font-semibold border border-[#D9E2EC] rounded-lg text-[#1F2933] hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            MODAL 4: CREATE / EDIT ENROLMENT
           ========================================================================= */}
        {(modalType === 'NEW_ENROLLMENT' || modalType === 'EDIT_ENROLLMENT') && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-xl border border-[#D9E2EC]">
              <div className="flex items-center justify-between border-b border-[#D9E2EC] pb-3">
                <h3 className="text-base font-bold text-[#12304A]">
                  {modalType === 'NEW_ENROLLMENT'
                    ? 'Enroll Inmate into Rehabilitation Programme'
                    : `Update Enrolment & Progress (${selectedEnrollment?.enrollment_id || ''})`}
                </h3>
                <button type="button" onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              {modalError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle size={15} className="flex-shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <form onSubmit={handleSaveEnrollment} className="space-y-4 text-xs">
                {modalType === 'NEW_ENROLLMENT' ? (
                  <>
                    <div>
                      <label className="block font-semibold text-[#12304A] mb-1">Select Inmate Patient *</label>
                      <InmateSelector
                        inmates={inmatesList}
                        value={enrollmentForm.inmate_id}
                        onChange={(id) => setEnrollmentForm((prev) => ({ ...prev, inmate_id: id }))}
                        loading={loadingInmates}
                        error={inmatesError}
                        onRetry={() => loadInmates('')}
                        onSearchRemote={loadInmates}
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-[#12304A] mb-1">Select Active Programme *</label>
                      <select
                        required
                        value={enrollmentForm.program_id}
                        onChange={(e) => setEnrollmentForm({ ...enrollmentForm, program_id: e.target.value })}
                        className="w-full p-2.5 border border-[#D9E2EC] rounded-lg bg-white focus:outline-none focus:border-[#12304A]"
                      >
                        <option value="">-- Choose an Active Rehabilitation Programme --</option>
                        {allProgrammesLookup
                          .filter((p) => p.status === 'ACTIVE')
                          .map((p) => (
                            <option key={p.program_id} value={p.program_id}>
                              {p.program_id} — {p.program_name} ({p.program_type} · {p.participant_count || 0}/{p.capacity})
                            </option>
                          ))}
                      </select>
                      {selectedProgramForEnroll && (
                        <div className="mt-2 p-2.5 rounded-lg bg-[#F4F7F9] border border-[#D9E2EC] grid grid-cols-3 gap-2 text-[11px]">
                          <div><span className="text-[#667085] block">Type / Duration</span><strong>{selectedProgramForEnroll.program_type} · {selectedProgramForEnroll.duration}</strong></div>
                          <div><span className="text-[#667085] block">Location</span><strong>{selectedProgramForEnroll.location}</strong></div>
                          <div><span className="text-[#667085] block">Capacity</span><strong>{selectedProgramForEnroll.participant_count || 0} / {selectedProgramForEnroll.capacity}</strong></div>
                        </div>
                      )}
                    </div>
                  </>
                ) : selectedEnrollment ? (
                  <div className="p-3 rounded-xl bg-[#F4F7F9] border border-[#D9E2EC] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <strong className="text-[#12304A]">{selectedEnrollment.inmate_name}</strong>
                      <span className="ml-2 font-mono text-[#667085]">({selectedEnrollment.inmate_number})</span>
                    </div>
                    <div className="text-[#1E5A7A] font-semibold">
                      {selectedEnrollment.program_name} ({selectedEnrollment.program_id})
                    </div>
                  </div>
                ) : null}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Enrolment Date</label>
                    <input
                      type="date"
                      disabled={modalType === 'EDIT_ENROLLMENT'}
                      value={enrollmentForm.enrollment_date}
                      onChange={(e) => setEnrollmentForm({ ...enrollmentForm, enrollment_date: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Enrolment Status *</label>
                    <select
                      value={enrollmentForm.completion_status}
                      onChange={(e) => setEnrollmentForm({ ...enrollmentForm, completion_status: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg bg-white"
                    >
                      {ENROLLMENT_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Completion Date</label>
                    <input
                      type="date"
                      value={enrollmentForm.completion_date}
                      onChange={(e) => setEnrollmentForm({ ...enrollmentForm, completion_date: e.target.value })}
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Attendance Note</label>
                    <input
                      type="text"
                      maxLength={50}
                      value={enrollmentForm.attendance}
                      onChange={(e) => setEnrollmentForm({ ...enrollmentForm, attendance: e.target.value })}
                      placeholder="e.g. 92% or Regular"
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Overall Progress</label>
                    <input
                      type="text"
                      maxLength={50}
                      value={enrollmentForm.overall_progress}
                      onChange={(e) => setEnrollmentForm({ ...enrollmentForm, overall_progress: e.target.value })}
                      placeholder="e.g. Satisfactory / Good / Excellent"
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#12304A] mb-1">Performance</label>
                    <input
                      type="text"
                      maxLength={50}
                      value={enrollmentForm.performance}
                      onChange={(e) => setEnrollmentForm({ ...enrollmentForm, performance: e.target.value })}
                      placeholder="e.g. Active / Above Average"
                      className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Skills Acquired</label>
                  <textarea
                    rows={2}
                    value={enrollmentForm.skills_acquired}
                    onChange={(e) => setEnrollmentForm({ ...enrollmentForm, skills_acquired: e.target.value })}
                    placeholder="Documented competencies and vocational skills achieved"
                    className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Rehabilitation Progress Summary</label>
                  <textarea
                    rows={2}
                    value={enrollmentForm.rehabilitation_progress}
                    onChange={(e) => setEnrollmentForm({ ...enrollmentForm, rehabilitation_progress: e.target.value })}
                    placeholder="Module progression and syllabus milestones"
                    className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Officer Remarks</label>
                  <textarea
                    rows={2}
                    value={enrollmentForm.officer_remarks}
                    onChange={(e) => setEnrollmentForm({ ...enrollmentForm, officer_remarks: e.target.value })}
                    placeholder="Programme coordination and welfare notes"
                    className="w-full p-2 border border-[#D9E2EC] rounded-lg"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E2EC]">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 border border-[#D9E2EC] rounded-lg text-[#667085] hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-semibold disabled:opacity-60"
                  >
                    {submitting
                      ? 'Saving...'
                      : modalType === 'NEW_ENROLLMENT'
                        ? 'Confirm Enrollment'
                        : 'Save Changes'}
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
