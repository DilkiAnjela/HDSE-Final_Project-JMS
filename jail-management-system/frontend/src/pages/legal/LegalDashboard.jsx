import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { legalApi } from '../../api/legalApi';
import reportApi from '../../api/reportApi';
import { toast } from 'sonner';
import {
  Scale, FileText, Calendar, ScrollText, BarChart3, Users,
  Search, Plus, CheckCircle2, AlertCircle, RefreshCw, X, Clock,
  Building2, Shield, Download, Eye,
  Printer, FileSpreadsheet, FileDown, FolderOpen
} from 'lucide-react';
import {
  CASE_STATUS_OPTIONS, CASE_TYPE_OPTIONS, PRIORITY_OPTIONS,
  HEARING_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS,
  LEGAL_REPORT_TYPES, ALLOWED_UPLOAD_EXTENSIONS, ALLOWED_UPLOAD_MIMES, MAX_UPLOAD_BYTES,
  formatDate, formatDateInput, formatFileSize, formatEnumLabel,
  getCaseStatusBadge, getPriorityBadge, getHearingStatusBadge, getDocumentStatusBadge
} from './legalConstants';
import {
  CaseFormModal, CaseDossierModal,
  HearingFormModal, HearingDetailModal,
  DocumentUploadModal, DocumentPreviewModal,
  InmateDossierModal
} from './LegalModals';

const EMPTY_CASE_FORM = {
  inmate_id: '',
  case_number: '',
  court_name: '',
  court_location: '',
  case_type: 'MAGISTRATE_COURT',
  case_category: 'CRIMINAL',
  prosecuting_agency: 'Sri Lanka Police Department',
  offence: '',
  case_description: '',
  filing_date: new Date().toISOString().split('T')[0],
  next_hearing_date: '',
  legal_status: 'PENDING_HEARING',
  bail_status: 'NOT_APPLICABLE',
  bail_amount: '0',
  case_status: 'OPEN',
  priority: 'MEDIUM',
  sentence_details: '',
  remarks: ''
};

const EMPTY_HEARING_FORM = {
  case_id: '',
  hearing_date: new Date().toISOString().split('T')[0],
  hearing_time: '09:30',
  court_name: '',
  court_room: 'Court Room 01',
  judge_name: '',
  hearing_type: 'TRIAL',
  hearing_status: 'SCHEDULED',
  escort_required: true,
  attendance_required: 'PHYSICAL',
  outcome: '',
  next_hearing_date: '',
  remarks: ''
};

const EMPTY_DOC_FORM = {
  inmate_id: '',
  case_id: '',
  document_type: 'COURT_ORDER',
  title: '',
  verification_status: 'VERIFIED',
  remarks: ''
};

export default function LegalDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const searchParams = new URLSearchParams(location.search);
  const rawTab = searchParams.get('tab') || 'overview';
  const activeTab = ['overview', 'records', 'cases', 'hearings', 'documents', 'reports'].includes(rawTab)
    ? rawTab
    : 'overview';
  const statusFromUrl = searchParams.get('status') || '';
  const scopeFromUrl = searchParams.get('scope') || '';
  const filterFromUrl = searchParams.get('filter') || '';

  const [officerProfile, setOfficerProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tabLoading, setTabLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // 6 Real Summary KPIs (+ supplementary metrics)
  const [stats, setStats] = useState({
    totalLegalCases: 0,
    totalActiveCases: 0,
    pendingCourtHearings: 0,
    upcomingCourtHearings: 0,
    completedCases: 0,
    totalLegalDocuments: 0,
    overdueHearings: 0,
    hearingsToday: 0,
    pendingLegalDocuments: 0
  });

  // Overview snapshots
  const [overview, setOverview] = useState({
    todayHearings: [],
    upcomingHearings: [],
    recentCases: [],
    urgentCases: [],
    recentDocuments: []
  });

  // Selector caches for authorized prison inmates & cases
  const [inmatesLookup, setInmatesLookup] = useState([]);
  const [casesLookup, setCasesLookup] = useState([]);

  // Tab 1: Inmate Legal Records
  const [prisonerRecords, setPrisonerRecords] = useState([]);
  const [prisonerSearch, setPrisonerSearch] = useState('');
  const [prisonerStatusFilter, setPrisonerStatusFilter] = useState('');
  const [prisonerPagination, setPrisonerPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [inmateDossier, setInmateDossier] = useState(null);
  const [loadingInmateDossier, setLoadingInmateDossier] = useState(false);

  // Tab 2: Court Cases
  const [cases, setCases] = useState([]);
  const [casesPagination, setCasesPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [caseSearch, setCaseSearch] = useState('');
  const [caseStatusFilter, setCaseStatusFilter] = useState(statusFromUrl);
  const [caseTypeFilter, setCaseTypeFilter] = useState('');
  const [casePriorityFilter, setCasePriorityFilter] = useState('');
  const [selectedCase, setSelectedCase] = useState(null);
  const [loadingCaseDossier, setLoadingCaseDossier] = useState(false);

  // Tab 3: Court Hearings
  const [hearings, setHearings] = useState([]);
  const [hearingsPagination, setHearingsPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [hearingSearch, setHearingSearch] = useState('');
  const [hearingDateFilter, setHearingDateFilter] = useState('');
  const [hearingStatusFilter, setHearingStatusFilter] = useState(activeTab === 'hearings' ? statusFromUrl : '');
  const [hearingScopeFilter, setHearingScopeFilter] = useState(activeTab === 'hearings' ? scopeFromUrl : '');
  const [selectedHearingDetail, setSelectedHearingDetail] = useState(null);
  const [loadingHearingDetail, setLoadingHearingDetail] = useState(false);

  // Tab 4: Legal Documents
  const [documents, setDocuments] = useState([]);
  const [documentsPagination, setDocumentsPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [docSearch, setDocSearch] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState(filterFromUrl);
  const [docStatusFilter, setDocStatusFilter] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewState, setPreviewState] = useState({ loading: false, type: null, url: null, text: '', error: '' });

  // Tab 5: Legal Reports
  const [reportType, setReportType] = useState('LEGAL_CASE_SUMMARY');
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [exportingReport, setExportingReport] = useState(false);

  // Modals
  const [caseModal, setCaseModal] = useState({ open: false, isEdit: false, editId: null });
  const [caseForm, setCaseForm] = useState(EMPTY_CASE_FORM);
  const [submittingCase, setSubmittingCase] = useState(false);

  const [hearingModal, setHearingModal] = useState({ open: false, isEdit: false, editId: null });
  const [hearingForm, setHearingForm] = useState(EMPTY_HEARING_FORM);
  const [submittingHearing, setSubmittingHearing] = useState(false);

  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docForm, setDocForm] = useState(EMPTY_DOC_FORM);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [submittingDoc, setSubmittingDoc] = useState(false);

  // Confirmation Dialog
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    variant: 'primary',
    onConfirm: null
  });

  const navigateToTab = (tabKey, extraQuery = {}) => {
    const qs = new URLSearchParams();
    if (tabKey && tabKey !== 'overview') qs.set('tab', tabKey);
    Object.entries(extraQuery).forEach(([k, v]) => {
      if (v) qs.set(k, v);
    });
    if (tabKey === 'cases') {
      setCaseStatusFilter(extraQuery.status || '');
    } else if (tabKey === 'hearings') {
      setHearingStatusFilter(extraQuery.status || '');
      setHearingScopeFilter(extraQuery.scope || '');
    } else if (tabKey === 'documents') {
      setDocTypeFilter(extraQuery.filter || '');
    }
    const queryStr = qs.toString();
    navigate(queryStr ? `/legal/dashboard?${queryStr}` : '/legal/dashboard', { replace: true });
  };

  // Load main overview, stats, officer profile, and dropdown lookups
  const fetchOverviewAndContext = useCallback(async () => {
    setError('');
    try {
      const [statsRes, overviewRes, profileRes, inmatesRes, casesRes] = await Promise.all([
        legalApi.getStatistics(),
        legalApi.getOverview(),
        legalApi.getProfile().catch(() => ({ data: { success: false } })),
        legalApi.getPrisonerLegalRecords({ page: 1, limit: 100 }).catch(() => ({ data: { success: false } })),
        legalApi.getCases({ page: 1, limit: 100 }).catch(() => ({ data: { success: false } }))
      ]);

      if (statsRes.data?.success) setStats(statsRes.data.data);
      if (overviewRes.data?.success) setOverview(overviewRes.data.data);
      if (profileRes.data?.success) setOfficerProfile(profileRes.data.data);
      if (inmatesRes.data?.success) setInmatesLookup(inmatesRes.data.data || []);
      if (casesRes.data?.success) setCasesLookup(casesRes.data.data || []);
    } catch (err) {
      const msg = err.message || 'Failed to load Legal Officer dashboard data.';
      setError(msg);
      toast.error(msg);
    }
  }, []);

  const fetchRecordsTab = useCallback(async (page = 1) => {
    setTabLoading(true);
    try {
      const res = await legalApi.getPrisonerLegalRecords({
        search: prisonerSearch,
        legal_status: prisonerStatusFilter,
        page,
        limit: 12
      });
      if (res.data?.success) {
        setPrisonerRecords(res.data.data || []);
        setPrisonerPagination(res.data.pagination || { total: 0, page: 1, totalPages: 1 });
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load inmate legal records.');
    } finally {
      setTabLoading(false);
    }
  }, [prisonerSearch, prisonerStatusFilter]);

  const fetchCasesTab = useCallback(async (page = 1) => {
    setTabLoading(true);
    try {
      const res = await legalApi.getCases({
        search: caseSearch,
        status: caseStatusFilter,
        case_type: caseTypeFilter,
        priority: casePriorityFilter,
        page,
        limit: 12
      });
      if (res.data?.success) {
        setCases(res.data.data || []);
        setCasesPagination(res.data.pagination || { total: 0, page: 1, totalPages: 1 });
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load court cases.');
    } finally {
      setTabLoading(false);
    }
  }, [caseSearch, caseStatusFilter, caseTypeFilter, casePriorityFilter]);

  const fetchHearingsTab = useCallback(async (page = 1) => {
    setTabLoading(true);
    try {
      const res = await legalApi.getHearings({
        search: hearingSearch,
        date: hearingDateFilter,
        status: hearingStatusFilter,
        scope: hearingScopeFilter,
        page,
        limit: 12
      });
      if (res.data?.success) {
        setHearings(res.data.data || []);
        setHearingsPagination(res.data.pagination || { total: 0, page: 1, totalPages: 1 });
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load court hearings.');
    } finally {
      setTabLoading(false);
    }
  }, [hearingSearch, hearingDateFilter, hearingStatusFilter, hearingScopeFilter]);

  const fetchDocumentsTab = useCallback(async (page = 1) => {
    setTabLoading(true);
    try {
      const res = await legalApi.getDocuments({
        search: docSearch,
        type: docTypeFilter,
        status: docStatusFilter,
        page,
        limit: 12
      });
      if (res.data?.success) {
        setDocuments(res.data.data || []);
        setDocumentsPagination(res.data.pagination || { total: 0, page: 1, totalPages: 1 });
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load legal documents.');
    } finally {
      setTabLoading(false);
    }
  }, [docSearch, docTypeFilter, docStatusFilter]);

  const fetchReportTab = useCallback(async () => {
    setLoadingReport(true);
    try {
      const res = await legalApi.getReports({
        type: reportType,
        startDate: reportStartDate || undefined,
        endDate: reportEndDate || undefined
      });
      if (res.data?.success) {
        setReportData(res.data.data);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to generate legal report.');
    } finally {
      setLoadingReport(false);
    }
  }, [reportType, reportStartDate, reportEndDate]);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (!mounted) return;
      setLoading(true);
      fetchOverviewAndContext().finally(() => {
        if (mounted) setLoading(false);
      });
    });
    return () => { mounted = false; };
  }, [fetchOverviewAndContext]);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (!mounted) return;
      if (rawTab === 'cases') setCaseStatusFilter(statusFromUrl);
      if (rawTab === 'hearings') {
        setHearingStatusFilter(statusFromUrl);
        setHearingScopeFilter(scopeFromUrl);
      }
      if (rawTab === 'documents') setDocTypeFilter(filterFromUrl);
    });
    return () => { mounted = false; };
  }, [rawTab, statusFromUrl, scopeFromUrl, filterFromUrl]);

  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (!mounted) return;
      if (activeTab === 'records') fetchRecordsTab(1);
      else if (activeTab === 'cases') fetchCasesTab(1);
      else if (activeTab === 'hearings') fetchHearingsTab(1);
      else if (activeTab === 'documents') fetchDocumentsTab(1);
      else if (activeTab === 'reports') fetchReportTab();
    });
    return () => { mounted = false; };
  }, [activeTab, fetchRecordsTab, fetchCasesTab, fetchHearingsTab, fetchDocumentsTab, fetchReportTab]);

  // Clean up object URLs on preview close
  useEffect(() => {
    return () => {
      if (previewState.url) URL.revokeObjectURL(previewState.url);
    };
  }, [previewState.url]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchOverviewAndContext();
    if (activeTab === 'records') await fetchRecordsTab(prisonerPagination.page);
    else if (activeTab === 'cases') await fetchCasesTab(casesPagination.page);
    else if (activeTab === 'hearings') await fetchHearingsTab(hearingsPagination.page);
    else if (activeTab === 'documents') await fetchDocumentsTab(documentsPagination.page);
    else if (activeTab === 'reports') await fetchReportTab();
    setRefreshing(false);
    toast.success('Legal records synchronized.');
  };

  // --- Handlers: Inmate Dossier ---
  const handleOpenInmateDossier = async (inmateId) => {
    setLoadingInmateDossier(true);
    try {
      const res = await legalApi.getPrisonerById(inmateId);
      if (res.data?.success) setInmateDossier(res.data.data);
    } catch (err) {
      toast.error(err.message || 'Failed to retrieve inmate legal dossier.');
    } finally {
      setLoadingInmateDossier(false);
    }
  };

  // --- Handlers: Court Cases ---
  const handleOpenCaseDossier = async (caseId) => {
    setLoadingCaseDossier(true);
    try {
      const res = await legalApi.getCaseById(caseId);
      if (res.data?.success) setSelectedCase(res.data.data);
    } catch (err) {
      toast.error(err.message || 'Failed to load case dossier.');
    } finally {
      setLoadingCaseDossier(false);
    }
  };

  const openCreateCaseModal = (preselectInmateId = '') => {
    setCaseForm({ ...EMPTY_CASE_FORM, inmate_id: preselectInmateId });
    setCaseModal({ open: true, isEdit: false, editId: null });
  };

  const openEditCaseModal = (c) => {
    setCaseForm({
      inmate_id: c.inmate_id,
      inmate_name: c.inmate_name,
      inmate_number: c.inmate_number,
      case_number: c.case_number,
      court_name: c.court_name || '',
      court_location: c.court_location || '',
      case_type: c.case_type || 'MAGISTRATE_COURT',
      case_category: c.case_category || 'CRIMINAL',
      prosecuting_agency: c.prosecuting_agency || '',
      offence: c.offence || '',
      case_description: c.case_description || '',
      filing_date: formatDateInput(c.filing_date),
      next_hearing_date: formatDateInput(c.next_hearing_date),
      legal_status: c.legal_status || 'PENDING_HEARING',
      bail_status: c.bail_status || 'NOT_APPLICABLE',
      bail_amount: c.bail_amount ?? '0',
      case_status: c.case_status || 'OPEN',
      priority: c.priority || 'MEDIUM',
      sentence_details: c.sentence_details || '',
      remarks: c.remarks || ''
    });
    setCaseModal({ open: true, isEdit: true, editId: c.case_id });
  };

  const performSaveCase = async () => {
    setSubmittingCase(true);
    try {
      if (caseModal.isEdit) {
        const payload = {
          court_name: caseForm.court_name,
          court_location: caseForm.court_location || null,
          case_type: caseForm.case_type,
          case_category: caseForm.case_category,
          prosecuting_agency: caseForm.prosecuting_agency || null,
          offence: caseForm.offence,
          case_description: caseForm.case_description || null,
          filing_date: caseForm.filing_date || null,
          next_hearing_date: caseForm.next_hearing_date || null,
          legal_status: caseForm.legal_status,
          bail_status: caseForm.bail_status,
          bail_amount: Number(caseForm.bail_amount || 0),
          case_status: caseForm.case_status,
          priority: caseForm.priority,
          sentence_details: caseForm.sentence_details || null,
          remarks: caseForm.remarks || null
        };
        const res = await legalApi.updateCase(caseModal.editId, payload);
        toast.success(`Case ${caseForm.case_number} updated.`);
        if (selectedCase?.case_id === caseModal.editId && res.data?.data) {
          setSelectedCase(res.data.data);
        }
      } else {
        const res = await legalApi.createCase({
          ...caseForm,
          bail_amount: Number(caseForm.bail_amount || 0)
        });
        const newCaseCode = res.data?.data?.case_id ? ` (${res.data.data.case_id})` : '';
        toast.success(`Legal case ${caseForm.case_number} registered${newCaseCode}.`);
      }
      setCaseModal({ open: false, isEdit: false, editId: null });
      await fetchOverviewAndContext();
      if (activeTab === 'cases') await fetchCasesTab(casesPagination.page);
    } catch (err) {
      toast.error(err.message || 'Failed to save legal case.');
    } finally {
      setSubmittingCase(false);
    }
  };

  const handleSubmitCaseForm = (e) => {
    e.preventDefault();
    if (caseModal.isEdit && ['CLOSED', 'ARCHIVED'].includes(caseForm.case_status)) {
      setConfirmState({
        isOpen: true,
        title: 'Confirm Case Closure',
        message: `Are you sure you want to mark case ${caseForm.case_number} as ${formatEnumLabel(caseForm.case_status)}?`,
        confirmText: 'Update Case Status',
        variant: 'primary',
        onConfirm: () => {
          setConfirmState((prev) => ({ ...prev, isOpen: false }));
          performSaveCase();
        }
      });
      return;
    }
    performSaveCase();
  };

  // --- Handlers: Court Hearings ---
  const handleOpenHearingDetail = async (hearingId) => {
    setLoadingHearingDetail(true);
    try {
      const res = await legalApi.getHearingById(hearingId);
      if (res.data?.success) setSelectedHearingDetail(res.data.data);
    } catch (err) {
      toast.error(err.message || 'Failed to load hearing details.');
    } finally {
      setLoadingHearingDetail(false);
    }
  };

  const openScheduleHearingModal = (preselectCase = null) => {
    setHearingForm({
      ...EMPTY_HEARING_FORM,
      case_id: preselectCase?.case_id || '',
      court_name: preselectCase?.court_name || ''
    });
    setHearingModal({ open: true, isEdit: false, editId: null });
  };

  const openEditHearingModal = (h) => {
    setHearingForm({
      case_id: h.case_id,
      case_number: h.case_number,
      inmate_name: h.inmate_name,
      hearing_code: h.hearing_code,
      hearing_id: h.hearing_id,
      hearing_date: formatDateInput(h.hearing_date),
      hearing_time: (h.hearing_time || '09:30').slice(0, 5),
      court_name: h.court_name || '',
      court_room: h.court_room || '',
      judge_name: h.judge_name || '',
      hearing_type: h.hearing_type || 'TRIAL',
      hearing_status: h.hearing_status || 'SCHEDULED',
      escort_required: Boolean(h.escort_required),
      attendance_required: h.attendance_required || 'PHYSICAL',
      outcome: h.outcome || '',
      next_hearing_date: formatDateInput(h.next_hearing_date),
      remarks: h.remarks || ''
    });
    setHearingModal({ open: true, isEdit: true, editId: h.hearing_id });
  };

  const performSaveHearing = async () => {
    setSubmittingHearing(true);
    try {
      if (hearingModal.isEdit) {
        const res = await legalApi.updateHearing(hearingModal.editId, {
          hearing_date: hearingForm.hearing_date,
          hearing_time: hearingForm.hearing_time,
          court_name: hearingForm.court_name,
          court_room: hearingForm.court_room || null,
          judge_name: hearingForm.judge_name || null,
          hearing_type: hearingForm.hearing_type,
          hearing_status: hearingForm.hearing_status,
          escort_required: hearingForm.escort_required ? 1 : 0,
          attendance_required: hearingForm.attendance_required,
          outcome: hearingForm.outcome || null,
          next_hearing_date: hearingForm.next_hearing_date || null,
          remarks: hearingForm.remarks || null
        });
        toast.success('Court hearing updated.');
        if (selectedHearingDetail?.hearing_id === hearingModal.editId && res.data?.data) {
          setSelectedHearingDetail(res.data.data);
        }
      } else {
        const res = await legalApi.scheduleHearing({
          ...hearingForm,
          escort_required: hearingForm.escort_required ? 1 : 0
        });
        const newHearingCode = res.data?.data?.hearing_id ? ` (${res.data.data.hearing_id})` : '';
        toast.success(`Court hearing scheduled${newHearingCode}.`);
      }
      setHearingModal({ open: false, isEdit: false, editId: null });
      await fetchOverviewAndContext();
      if (activeTab === 'hearings') await fetchHearingsTab(hearingsPagination.page);
    } catch (err) {
      toast.error(err.message || 'Failed to save court hearing.');
    } finally {
      setSubmittingHearing(false);
    }
  };

  const handleSubmitHearingForm = (e) => {
    e.preventDefault();
    if (hearingModal.isEdit && ['COMPLETED', 'CANCELLED'].includes(hearingForm.hearing_status)) {
      setConfirmState({
        isOpen: true,
        title: `Confirm ${formatEnumLabel(hearingForm.hearing_status)} Status`,
        message: `Confirm marking hearing ${hearingForm.hearing_code || hearingForm.hearing_id} as ${formatEnumLabel(hearingForm.hearing_status)}?`,
        confirmText: 'Save Hearing',
        variant: hearingForm.hearing_status === 'CANCELLED' ? 'danger' : 'primary',
        onConfirm: () => {
          setConfirmState((prev) => ({ ...prev, isOpen: false }));
          performSaveHearing();
        }
      });
      return;
    }
    performSaveHearing();
  };

  // --- Handlers: Legal Documents ---
  const openUploadDocModal = (preselectCase = null) => {
    setDocForm({
      ...EMPTY_DOC_FORM,
      inmate_id: preselectCase?.inmate_id || '',
      case_id: preselectCase?.case_id || ''
    });
    setSelectedFile(null);
    setFileError('');
    setDocModalOpen(true);
  };

  const handleDocFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedFile(null);
      setFileError('');
      return;
    }
    const ext = file.name.includes('.') ? `.${file.name.split('.').pop().toLowerCase()}` : '';
    if (!ALLOWED_UPLOAD_EXTENSIONS.includes(ext) && !ALLOWED_UPLOAD_MIMES.includes(file.type)) {
      setSelectedFile(null);
      setFileError('Invalid file type. Allowed formats: PDF, DOC, DOCX, JPG, PNG.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setSelectedFile(null);
      setFileError('File exceeds maximum 10 MB limit.');
      return;
    }
    setFileError('');
    setSelectedFile(file);
  };

  const handleSubmitDocUpload = async (e) => {
    e.preventDefault();
    if (fileError) return;
    setSubmittingDoc(true);
    try {
      const formData = new FormData();
      formData.append('inmate_id', docForm.inmate_id);
      if (docForm.case_id) formData.append('case_id', docForm.case_id);
      formData.append('document_type', docForm.document_type);
      formData.append('title', docForm.title);
      formData.append('verification_status', docForm.verification_status);
      if (docForm.remarks) formData.append('remarks', docForm.remarks);
      if (selectedFile) formData.append('document_file', selectedFile);

      const res = await legalApi.uploadDocument(formData);
      const newDocCode = res.data?.data?.document_id ? ` (${res.data.data.document_id})` : '';
      toast.success(`Legal document archived successfully${newDocCode}.`);
      setDocModalOpen(false);
      await fetchOverviewAndContext();
      if (activeTab === 'documents') await fetchDocumentsTab(1);
    } catch (err) {
      toast.error(err.message || 'Failed to upload legal document.');
    } finally {
      setSubmittingDoc(false);
    }
  };

  const handlePreviewDocument = async (doc) => {
    if (previewState.url) URL.revokeObjectURL(previewState.url);
    setPreviewDoc(doc);
    setPreviewState({ loading: true, type: null, url: null, text: '', error: '' });
    try {
      const res = await legalApi.previewDocument(doc.document_id);
      const blob = res.data;
      const mime = blob?.type || doc.mime_type || '';
      if (mime.includes('pdf')) {
        setPreviewState({ loading: false, type: 'pdf', url: URL.createObjectURL(blob), text: '', error: '' });
      } else if (mime.startsWith('image/')) {
        setPreviewState({ loading: false, type: 'image', url: URL.createObjectURL(blob), text: '', error: '' });
      } else if (mime.startsWith('text/')) {
        const text = await blob.text();
        setPreviewState({ loading: false, type: 'text', url: null, text, error: '' });
      } else {
        setPreviewState({ loading: false, type: 'binary', url: null, text: '', error: '' });
      }
    } catch (err) {
      setPreviewState({ loading: false, type: null, url: null, text: '', error: err.message || 'Unable to preview document.' });
    }
  };

  const handleDownloadDocument = async (doc) => {
    try {
      const res = await legalApi.downloadDocument(doc.document_id);
      const blob = new Blob([res.data], { type: res.data?.type || doc.mime_type || 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', doc.original_name || `${doc.document_reference || doc.document_id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err.message || 'Document download failed.');
    }
  };

  const handleRequestVerifyDoc = (doc, newStatus) => {
    setConfirmState({
      isOpen: true,
      title: `Confirm Document ${formatEnumLabel(newStatus)}`,
      message: `Mark "${doc.title}" (${doc.document_reference}) as ${formatEnumLabel(newStatus)}?`,
      confirmText: formatEnumLabel(newStatus),
      variant: newStatus === 'REJECTED' ? 'danger' : 'primary',
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, isOpen: false }));
        try {
          const res = await legalApi.updateDocumentStatus(doc.document_id, { verification_status: newStatus });
          toast.success(`Document status updated to ${formatEnumLabel(newStatus)}.`);
          if (res.data?.data) setPreviewDoc({ ...doc, ...res.data.data });
          await fetchOverviewAndContext();
          if (activeTab === 'documents') await fetchDocumentsTab(documentsPagination.page);
        } catch (err) {
          toast.error(err.message || 'Failed to update document status.');
        }
      }
    });
  };

  // --- Handlers: Export Report via reportApi ---
  const handleExportReport = async (fileType) => {
    const meta = LEGAL_REPORT_TYPES.find(r => r.value === reportType);
    const exportType = meta?.exportType || 'COURT_CASES';
    setExportingReport(true);
    try {
      const genRes = await reportApi.generate({
        reportType: exportType,
        dateFrom: reportStartDate || undefined,
        dateTo: reportEndDate || undefined,
        fileType
      });
      const created = genRes.data?.data;
      if (created?.reportId) {
        const downloadUrl = fileType === 'EXCEL'
          ? reportApi.getDownloadExcelUrl(created.reportId)
          : reportApi.getDownloadPdfUrl(created.reportId);
        window.open(downloadUrl, '_blank', 'noopener,noreferrer');
        toast.success(`Official ${fileType} report exported.`);
      }
    } catch (err) {
      toast.error(err.message || `Failed to export ${fileType} report.`);
    } finally {
      setExportingReport(false);
    }
  };

  // Resolved authenticated staff identity & prison (no hardcoded fallback prison)
  const displayName = officerProfile?.full_name || user?.fullName || user?.username || 'Legal Officer';
  const displayPrison = officerProfile?.prison_name || user?.prisonName || 'Assigned Prison Scope Unavailable';
  const displayStaffNo = officerProfile?.staff_number || user?.staffNumber || '—';
  const displayDesignation = officerProfile?.designation || user?.designation || 'Legal Officer';
  const todayFormatted = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  const summaryCards = [
    {
      title: 'Total Legal Cases',
      value: stats.totalLegalCases,
      sub: 'All cases in your prison',
      icon: Scale,
      accent: 'bg-[#12304A]/10 text-[#12304A]',
      onClick: () => navigateToTab('cases')
    },
    {
      title: 'Active Cases',
      value: stats.totalActiveCases,
      sub: 'Open & pending proceedings',
      icon: FolderOpen,
      accent: 'bg-[#1E5A7A]/10 text-[#1E5A7A]',
      onClick: () => navigateToTab('cases', { status: 'ACTIVE_GROUP' })
    },
    {
      title: 'Pending Court Hearings',
      value: stats.pendingCourtHearings,
      sub: stats.overdueHearings > 0 ? `${stats.overdueHearings} overdue requiring action` : 'Awaiting completion',
      icon: Clock,
      accent: stats.overdueHearings > 0 ? 'bg-red-100 text-red-700' : 'bg-amber-50 text-amber-700',
      onClick: () => navigateToTab('hearings', { status: 'SCHEDULED' })
    },
    {
      title: 'Upcoming Court Hearings',
      value: stats.upcomingCourtHearings,
      sub: stats.hearingsToday > 0 ? `${stats.hearingsToday} scheduled today` : 'Future court appearances',
      icon: Calendar,
      accent: 'bg-sky-50 text-sky-700',
      onClick: () => navigateToTab('hearings', { scope: 'UPCOMING' })
    },
    {
      title: 'Completed Cases',
      value: stats.completedCases,
      sub: 'Closed & archived files',
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-700',
      onClick: () => navigateToTab('cases', { status: 'COMPLETED_GROUP' })
    },
    {
      title: 'Total Legal Documents',
      value: stats.totalLegalDocuments,
      sub: stats.pendingLegalDocuments > 0 ? `${stats.pendingLegalDocuments} pending verification` : 'Verified judicial archive',
      icon: ScrollText,
      accent: 'bg-indigo-50 text-indigo-700',
      onClick: () => navigateToTab('documents')
    }
  ];

  const tabs = [
    { key: 'overview', label: 'Dashboard Overview', icon: BarChart3 },
    { key: 'records', label: 'Inmate Legal Records', icon: Users },
    { key: 'cases', label: 'Court Cases', icon: Scale },
    { key: 'hearings', label: 'Court Hearings', icon: Calendar },
    { key: 'documents', label: 'Legal Documents', icon: FileText },
    { key: 'reports', label: 'Legal Reports', icon: Printer }
  ];

  return (
    <DashboardLayout>
      {/* Top Institutional Header Banner */}
      <div className="bg-white rounded-2xl border border-[#D9E2EC] p-5 md:p-6 mb-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#12304A] text-white">
                <Scale size={12} className="text-[#6FB8C8]" />
                LEGAL AFFAIRS &amp; JUDICIAL REGISTRY
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#6FB8C8]/15 text-[#12304A] border border-[#6FB8C8]/40">
                <Building2 size={12} className="text-[#1E5A7A]" />
                {displayPrison}
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold text-[#12304A] tracking-tight">
              Legal Officer Dashboard
            </h1>
            <p className="text-xs md:text-sm text-[#667085] mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>Welcome, <strong className="text-[#1F2933]">{displayName}</strong></span>
              <span>·</span>
              <span>Staff ID: <strong className="font-mono text-[#12304A]">{displayStaffNo}</strong></span>
              <span>·</span>
              <span>Role: <strong className="text-[#12304A]">{displayDesignation}</strong></span>
              <span>·</span>
              <span>Date: <strong className="text-[#12304A]">{todayFormatted}</strong></span>
              {(officerProfile?.two_factor_enabled || user?.twoFactorEnabled) && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <Shield size={12} /> 2FA Protected
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => openCreateCaseModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <Plus size={14} /> Register Case
            </button>
            <button
              type="button"
              onClick={() => openScheduleHearingModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1E5A7A] hover:bg-[#12304A] text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <Calendar size={14} /> Schedule Hearing
            </button>
            <button
              type="button"
              onClick={() => openUploadDocModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D9E2EC] bg-white hover:bg-[#F4F7F9] text-[#12304A] rounded-lg text-xs font-semibold transition-colors"
            >
              <ScrollText size={14} /> Upload Document
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              title="Refresh dashboard data"
              className="p-2 border border-[#D9E2EC] rounded-lg text-[#667085] hover:text-[#12304A] hover:bg-[#F4F7F9] transition-colors"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Inline Error Banner */}
      {error && (
        <div className="flex items-center justify-between gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs mb-6">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError('')} className="text-red-500 hover:text-red-700">
            <X size={15} />
          </button>
        </div>
      )}

      {/* 6 Database Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        {loading ? (
          Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm animate-pulse">
              <div className="h-3 w-24 bg-slate-200 rounded mb-3" />
              <div className="h-7 w-12 bg-slate-200 rounded mb-2" />
              <div className="h-2.5 w-28 bg-slate-100 rounded" />
            </div>
          ))
        ) : (
          summaryCards.map((card) => {
            const CardIcon = card.icon;
            return (
              <button
                key={card.title}
                type="button"
                onClick={card.onClick}
                className="bg-white rounded-xl border border-[#D9E2EC] p-4 shadow-sm hover:border-[#6FB8C8] hover:shadow-md transition-all text-left group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider group-hover:text-[#12304A]">
                    {card.title}
                  </span>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${card.accent}`}>
                    <CardIcon size={16} />
                  </div>
                </div>
                <div className="text-2xl font-bold text-[#12304A] mt-2">{card.value}</div>
                <div className={`text-[11px] mt-1 ${card.title === 'Pending Court Hearings' && stats.overdueHearings > 0 ? 'text-red-600 font-semibold' : 'text-[#667085]'}`}>
                  {card.sub}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Tab Navigation Bar */}
      <div className="border-b border-[#D9E2EC] mb-6 flex overflow-x-auto gap-5">
        {tabs.map((t) => {
          const TabIcon = t.icon;
          const isActive = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => navigateToTab(t.key)}
              className={`inline-flex items-center gap-2 py-3 border-b-2 text-xs whitespace-nowrap transition-colors ${
                isActive
                  ? 'border-[#12304A] text-[#12304A] font-bold'
                  : 'border-transparent text-[#667085] font-medium hover:text-[#12304A]'
              }`}
            >
              <TabIcon size={15} className={isActive ? 'text-[#1E5A7A]' : 'text-[#667085]'} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Main Tab Content */}
      {loading ? (
        <div className="py-16">
          <LoadingSpinner text="Loading prison legal records..." />
        </div>
      ) : (
        <>
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Recent Legal Cases Section */}
              <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-[#D9E2EC] flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#F4F7F9]/60">
                  <div>
                    <h2 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
                      <Scale size={16} className="text-[#1E5A7A]" /> Recent Legal Cases
                    </h2>
                    <p className="text-[11px] text-[#667085]">Latest registered &amp; updated cases within {displayPrison}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateToTab('cases')}
                    className="text-xs font-semibold text-[#1E5A7A] hover:underline self-start sm:self-auto"
                  >
                    Manage All Cases &rarr;
                  </button>
                </div>

                {overview.recentCases?.length === 0 ? (
                  <div className="p-10 text-center text-xs text-[#667085]">
                    No legal cases have been registered for this prison yet. Click <strong>Register Case</strong> above to file one.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#F4F7F9] text-[#667085] uppercase text-[11px] border-b border-[#D9E2EC]">
                          <th className="px-4 py-3 font-semibold">Case Reference</th>
                          <th className="px-4 py-3 font-semibold">Inmate Name</th>
                          <th className="px-4 py-3 font-semibold">Court Name</th>
                          <th className="px-4 py-3 font-semibold">Case Type</th>
                          <th className="px-4 py-3 font-semibold">Case Status</th>
                          <th className="px-4 py-3 font-semibold">Next Hearing</th>
                          <th className="px-4 py-3 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D9E2EC]/60 text-[#1F2933]">
                        {overview.recentCases.map((c) => (
                          <tr key={c.case_id} className="hover:bg-[#F4F7F9]/60 transition-colors">
                            <td className="px-4 py-3">
                              <div className="font-mono font-bold text-[#12304A]">{c.case_number}</div>
                              <span className="text-[10px] text-[#667085]">{c.case_id}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-[#12304A]">{c.inmate_name}</div>
                              <span className="font-mono text-[10px] text-[#1E5A7A]">{c.inmate_number}</span>
                            </td>
                            <td className="px-4 py-3 text-[#1F2933]">{c.court_name}</td>
                            <td className="px-4 py-3 text-[#667085]">{formatEnumLabel(c.case_type)}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getCaseStatusBadge(c.case_status)}`}>
                                {formatEnumLabel(c.case_status)}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-mono text-[#12304A]">{formatDate(c.next_hearing_date)}</td>
                            <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenCaseDossier(c.case_id)}
                                className="px-2.5 py-1 rounded border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9] font-semibold text-[11px]"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditCaseModal(c)}
                                className="px-2.5 py-1 rounded bg-[#1E5A7A] hover:bg-[#12304A] text-white font-semibold text-[11px]"
                              >
                                Edit
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Two-column row: Upcoming Court Hearings + Legal Documents Overview */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {/* Upcoming Court Hearings */}
                <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#D9E2EC] flex items-center justify-between bg-[#F4F7F9]/60">
                    <div>
                      <h2 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
                        <Calendar size={16} className="text-[#1E5A7A]" /> Upcoming &amp; Pending Court Hearings
                      </h2>
                      <p className="text-[11px] text-[#667085]">Chronological schedule with overdue highlights</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateToTab('hearings')}
                      className="text-xs font-semibold text-[#1E5A7A] hover:underline"
                    >
                      All Hearings &rarr;
                    </button>
                  </div>

                  {overview.upcomingHearings?.length === 0 ? (
                    <div className="p-10 text-center text-xs text-[#667085]">
                      <CheckCircle2 size={26} className="mx-auto text-emerald-600 mb-2" />
                      No pending or upcoming hearings on calendar.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#D9E2EC]/70">
                      {overview.upcomingHearings.map((h) => {
                        const overdue = Number(h.is_overdue) === 1;
                        return (
                          <div
                            key={h.hearing_id}
                            onClick={() => handleOpenHearingDetail(h.hearing_id)}
                            className={`px-5 py-3.5 flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                              overdue ? 'bg-red-50/50 hover:bg-red-50' : 'hover:bg-[#F4F7F9]/70'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono font-bold text-xs text-[#12304A]">
                                  {formatDate(h.hearing_date)} · {h.hearing_time || '09:30'}
                                </span>
                                <span className="font-mono text-[11px] text-[#1E5A7A] font-semibold">
                                  {h.case_number}
                                </span>
                                {overdue && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 border border-red-200">
                                    OVERDUE
                                  </span>
                                )}
                              </div>
                              <div className="text-xs font-semibold text-[#1F2933] mt-0.5 truncate">
                                {h.inmate_name} · {h.court_name}
                              </div>
                              <div className="text-[11px] text-[#667085]">
                                Ref: {h.hearing_code || h.hearing_id} · {formatEnumLabel(h.hearing_type)}
                              </div>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border flex-shrink-0 ${getHearingStatusBadge(h.hearing_status, overdue)}`}>
                              {overdue ? 'Overdue' : formatEnumLabel(h.hearing_status)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Legal Documents Overview */}
                <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#D9E2EC] flex items-center justify-between bg-[#F4F7F9]/60">
                    <div>
                      <h2 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
                        <ScrollText size={16} className="text-[#1E5A7A]" /> Legal Documents Overview
                      </h2>
                      <p className="text-[11px] text-[#667085]">Authorized warrants, court orders &amp; bail filings</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateToTab('documents')}
                      className="text-xs font-semibold text-[#1E5A7A] hover:underline"
                    >
                      Open Archive &rarr;
                    </button>
                  </div>

                  {overview.recentDocuments?.length === 0 ? (
                    <div className="p-10 text-center text-xs text-[#667085]">
                      No legal documents archived yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#D9E2EC]/70">
                      {overview.recentDocuments.map((d) => (
                        <div key={d.document_id} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F4F7F9]/60">
                          <div className="min-w-0">
                            <div className="font-semibold text-xs text-[#12304A] truncate">{d.title}</div>
                            <div className="text-[11px] text-[#667085] mt-0.5 truncate">
                              <span className="font-mono text-[#1E5A7A]">{d.document_reference}</span> · {formatEnumLabel(d.document_type)} · {d.inmate_name}
                              {d.case_number ? ` · ${d.case_number}` : ''}
                            </div>
                            <div className="text-[10px] text-[#667085]">Uploaded {formatDate(d.created_at)}</div>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getDocumentStatusBadge(d.verification_status)}`}>
                              {formatEnumLabel(d.verification_status)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handlePreviewDocument(d)}
                              className="p-1.5 rounded border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9]"
                              title="Preview Document"
                            >
                              <Eye size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadDocument(d)}
                              className="p-1.5 rounded border border-[#D9E2EC] text-[#1E5A7A] hover:bg-[#F4F7F9]"
                              title="Download Certified Copy"
                            >
                              <Download size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB A: INMATE LEGAL RECORDS */}
          {activeTab === 'records' && (
            <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm overflow-hidden">
              <div className="p-4 border-b border-[#D9E2EC] flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center bg-[#F4F7F9]/60">
                <div className="flex flex-wrap gap-2 flex-1">
                  <div className="relative flex-1 min-w-[220px] max-w-md">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="text"
                      placeholder="Search inmate number, full name, or NIC..."
                      value={prisonerSearch}
                      onChange={(e) => setPrisonerSearch(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') fetchRecordsTab(1); }}
                      className="w-full pl-9 pr-3 py-2 border border-[#D9E2EC] rounded-lg text-xs bg-white focus:outline-none focus:border-[#6FB8C8]"
                    />
                  </div>
                  <select
                    value={prisonerStatusFilter}
                    onChange={(e) => setPrisonerStatusFilter(e.target.value)}
                    className="border border-[#D9E2EC] rounded-lg px-3 py-2 text-xs bg-white text-[#12304A]"
                  >
                    <option value="">All Legal Classifications</option>
                    <option value="REMAND">Remand</option>
                    <option value="CONVICTED">Convicted</option>
                    <option value="APPEAL_PENDING">Appeal Pending</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => fetchRecordsTab(1)}
                    className="px-3.5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold"
                  >
                    Search
                  </button>
                </div>
                <span className="text-xs text-[#667085]">
                  Total: <strong className="text-[#12304A]">{prisonerPagination.total}</strong> authorized inmates
                </span>
              </div>

              {tabLoading ? (
                <div className="py-12"><LoadingSpinner text="Loading inmate legal records..." /></div>
              ) : prisonerRecords.length === 0 ? (
                <div className="p-12 text-center text-xs text-[#667085]">
                  <Users size={32} className="mx-auto mb-2 text-[#667085]/60" />
                  No inmate legal records found for the selected filter in your prison.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F4F7F9] text-[#667085] uppercase text-[11px] border-b border-[#D9E2EC]">
                        <th className="px-4 py-3 font-semibold">Inmate</th>
                        <th className="px-4 py-3 font-semibold">NIC</th>
                        <th className="px-4 py-3 font-semibold">Admission</th>
                        <th className="px-4 py-3 font-semibold">Classification</th>
                        <th className="px-4 py-3 font-semibold text-center">Cases (Active / Total)</th>
                        <th className="px-4 py-3 font-semibold">Next Hearing</th>
                        <th className="px-4 py-3 font-semibold">Sentence Completion</th>
                        <th className="px-4 py-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D9E2EC]/60 text-[#1F2933]">
                      {prisonerRecords.map((p) => (
                        <tr key={p.inmate_id} className="hover:bg-[#F4F7F9]/60">
                          <td className="px-4 py-3">
                            <div className="font-bold text-[#12304A]">{p.full_name}</div>
                            <span className="font-mono text-[11px] text-[#1E5A7A]">{p.inmate_number}</span>
                          </td>
                          <td className="px-4 py-3 font-mono text-[#667085]">{p.NIC || '—'}</td>
                          <td className="px-4 py-3 text-[#667085]">{formatDate(p.admission_date)}</td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border bg-slate-50 text-[#12304A] border-[#D9E2EC]">
                              {formatEnumLabel(p.legal_status)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center font-semibold">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#12304A]/10 text-[#12304A]">
                              {p.active_cases || 0} / {p.total_cases || 0}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-[#1E5A7A]">{formatDate(p.next_hearing_date)}</td>
                          <td className="px-4 py-3 text-[#667085]">
                            {p.sentence_completion_date ? formatDate(p.sentence_completion_date) : 'Remand / Active'}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenInmateDossier(p.inmate_id)}
                              className="px-2.5 py-1 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded font-semibold text-[11px]"
                            >
                              Legal Dossier
                            </button>
                            <button
                              type="button"
                              onClick={() => openCreateCaseModal(p.inmate_id)}
                              className="px-2.5 py-1 border border-[#D9E2EC] hover:bg-[#F4F7F9] text-[#12304A] rounded font-semibold text-[11px]"
                            >
                              + Case
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {prisonerPagination.totalPages > 1 && (
                <PaginationFooter
                  pagination={prisonerPagination}
                  onPageChange={(nextPage) => fetchRecordsTab(nextPage)}
                />
              )}
            </div>
          )}

          {/* TAB B: COURT CASES */}
          {activeTab === 'cases' && (
            <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm overflow-hidden">
              <div className="p-4 border-b border-[#D9E2EC] flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center bg-[#F4F7F9]/60">
                <div className="flex flex-wrap gap-2 flex-1">
                  <div className="relative flex-1 min-w-[210px] max-w-sm">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="text"
                      placeholder="Search case #, inmate, court, offence..."
                      value={caseSearch}
                      onChange={(e) => setCaseSearch(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') fetchCasesTab(1); }}
                      className="w-full pl-9 pr-3 py-2 border border-[#D9E2EC] rounded-lg text-xs bg-white focus:outline-none focus:border-[#6FB8C8]"
                    />
                  </div>
                  <select
                    value={caseStatusFilter}
                    onChange={(e) => setCaseStatusFilter(e.target.value)}
                    className="border border-[#D9E2EC] rounded-lg px-2.5 py-2 text-xs bg-white text-[#12304A]"
                  >
                    <option value="">All Statuses</option>
                    <option value="ACTIVE_GROUP">All Active Cases</option>
                    <option value="COMPLETED_GROUP">Completed / Closed</option>
                    {CASE_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <select
                    value={caseTypeFilter}
                    onChange={(e) => setCaseTypeFilter(e.target.value)}
                    className="border border-[#D9E2EC] rounded-lg px-2.5 py-2 text-xs bg-white text-[#12304A]"
                  >
                    <option value="">All Court Types</option>
                    {CASE_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <select
                    value={casePriorityFilter}
                    onChange={(e) => setCasePriorityFilter(e.target.value)}
                    className="border border-[#D9E2EC] rounded-lg px-2.5 py-2 text-xs bg-white text-[#12304A]"
                  >
                    <option value="">All Priorities</option>
                    {PRIORITY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => fetchCasesTab(1)}
                    className="px-3.5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold"
                  >
                    Filter
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateCaseModal()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#1E5A7A] hover:bg-[#12304A] text-white rounded-lg text-xs font-semibold"
                >
                  <Plus size={14} /> Register Case
                </button>
              </div>

              {tabLoading ? (
                <div className="py-12"><LoadingSpinner text="Loading court cases..." /></div>
              ) : cases.length === 0 ? (
                <div className="p-12 text-center text-xs text-[#667085]">
                  <Scale size={32} className="mx-auto mb-2 text-[#667085]/60" />
                  No court cases match the selected filters.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F4F7F9] text-[#667085] uppercase text-[11px] border-b border-[#D9E2EC]">
                        <th className="px-4 py-3 font-semibold">Case Reference</th>
                        <th className="px-4 py-3 font-semibold">Inmate</th>
                        <th className="px-4 py-3 font-semibold">Court &amp; Type</th>
                        <th className="px-4 py-3 font-semibold">Offence</th>
                        <th className="px-4 py-3 font-semibold">Next Hearing</th>
                        <th className="px-4 py-3 font-semibold">Priority</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D9E2EC]/60 text-[#1F2933]">
                      {cases.map((c) => (
                        <tr key={c.case_id} className="hover:bg-[#F4F7F9]/60">
                          <td className="px-4 py-3">
                            <div className="font-mono font-bold text-[#12304A]">{c.case_number}</div>
                            <span className="text-[10px] text-[#667085]">{c.case_id}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#12304A]">{c.inmate_name}</div>
                            <span className="font-mono text-[10px] text-[#1E5A7A]">{c.inmate_number}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-[#12304A]">{c.court_name}</div>
                            <span className="text-[10px] text-[#667085]">{formatEnumLabel(c.case_type)}</span>
                          </td>
                          <td className="px-4 py-3 max-w-xs truncate" title={c.offence}>{c.offence}</td>
                          <td className="px-4 py-3 font-mono text-[#12304A]">{formatDate(c.next_hearing_date)}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getPriorityBadge(c.priority)}`}>
                              {c.priority}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getCaseStatusBadge(c.case_status)}`}>
                              {formatEnumLabel(c.case_status)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                            <button
                              type="button"
                              onClick={() => handleOpenCaseDossier(c.case_id)}
                              className="px-2 py-1 rounded border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9] font-semibold text-[11px]"
                            >
                              Dossier
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditCaseModal(c)}
                              className="px-2 py-1 rounded border border-[#D9E2EC] text-[#1E5A7A] hover:bg-[#F4F7F9] font-semibold text-[11px]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => openScheduleHearingModal(c)}
                              className="px-2 py-1 rounded bg-[#1E5A7A] hover:bg-[#12304A] text-white font-semibold text-[11px]"
                            >
                              + Hearing
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {casesPagination.totalPages > 1 && (
                <PaginationFooter
                  pagination={casesPagination}
                  onPageChange={(nextPage) => fetchCasesTab(nextPage)}
                />
              )}
            </div>
          )}

          {/* TAB C: COURT HEARINGS */}
          {activeTab === 'hearings' && (
            <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm overflow-hidden">
              <div className="p-4 border-b border-[#D9E2EC] flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center bg-[#F4F7F9]/60">
                <div className="flex flex-wrap gap-2 flex-1">
                  <div className="relative flex-1 min-w-[200px] max-w-xs">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="text"
                      placeholder="Search hearing, case #, inmate, court..."
                      value={hearingSearch}
                      onChange={(e) => setHearingSearch(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') fetchHearingsTab(1); }}
                      className="w-full pl-9 pr-3 py-2 border border-[#D9E2EC] rounded-lg text-xs bg-white focus:outline-none focus:border-[#6FB8C8]"
                    />
                  </div>
                  <input
                    type="date"
                    value={hearingDateFilter}
                    onChange={(e) => setHearingDateFilter(e.target.value)}
                    className="border border-[#D9E2EC] rounded-lg px-2.5 py-2 text-xs bg-white text-[#12304A]"
                  />
                  <select
                    value={hearingStatusFilter}
                    onChange={(e) => setHearingStatusFilter(e.target.value)}
                    className="border border-[#D9E2EC] rounded-lg px-2.5 py-2 text-xs bg-white text-[#12304A]"
                  >
                    <option value="">All Statuses</option>
                    {HEARING_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <select
                    value={hearingScopeFilter}
                    onChange={(e) => setHearingScopeFilter(e.target.value)}
                    className="border border-[#D9E2EC] rounded-lg px-2.5 py-2 text-xs bg-white text-[#12304A]"
                  >
                    <option value="">All Dates</option>
                    <option value="UPCOMING">Upcoming</option>
                    <option value="OVERDUE">Overdue Only</option>
                    <option value="TODAY">Today Only</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => fetchHearingsTab(1)}
                    className="px-3.5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold"
                  >
                    Filter
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => openScheduleHearingModal()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#1E5A7A] hover:bg-[#12304A] text-white rounded-lg text-xs font-semibold"
                >
                  <Plus size={14} /> Schedule Hearing
                </button>
              </div>

              {tabLoading ? (
                <div className="py-12"><LoadingSpinner text="Loading court hearings..." /></div>
              ) : hearings.length === 0 ? (
                <div className="p-12 text-center text-xs text-[#667085]">
                  <Calendar size={32} className="mx-auto mb-2 text-[#667085]/60" />
                  No court hearings found for the selected criteria.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F4F7F9] text-[#667085] uppercase text-[11px] border-b border-[#D9E2EC]">
                        <th className="px-4 py-3 font-semibold">Hearing Ref</th>
                        <th className="px-4 py-3 font-semibold">Date &amp; Time</th>
                        <th className="px-4 py-3 font-semibold">Case &amp; Inmate</th>
                        <th className="px-4 py-3 font-semibold">Court &amp; Room</th>
                        <th className="px-4 py-3 font-semibold">Type</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D9E2EC]/60 text-[#1F2933]">
                      {hearings.map((h) => {
                        const overdue = Number(h.is_overdue) === 1;
                        return (
                          <tr
                            key={h.hearing_id}
                            onClick={() => handleOpenHearingDetail(h.hearing_id)}
                            className={`cursor-pointer transition-colors ${
                              overdue ? 'bg-red-50/40 hover:bg-red-50/80' : 'hover:bg-[#F4F7F9]/60'
                            }`}
                          >
                            <td className="px-4 py-3 font-mono font-bold text-[#12304A]">
                              {h.hearing_code || h.hearing_id}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-[#12304A]">{formatDate(h.hearing_date)}</div>
                              <span className="font-mono text-[10px] text-[#667085]">{h.hearing_time || '09:30:00'}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-mono font-semibold text-[#1E5A7A]">{h.case_number}</div>
                              <div className="text-[11px] text-[#12304A]">{h.inmate_name} ({h.inmate_number})</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-[#12304A]">{h.court_name}</div>
                              <span className="text-[10px] text-[#667085]">{h.court_room || 'Room 01'}</span>
                            </td>
                            <td className="px-4 py-3 text-[#667085]">{formatEnumLabel(h.hearing_type)}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getHearingStatusBadge(h.hearing_status, overdue)}`}>
                                {overdue ? 'Overdue' : formatEnumLabel(h.hearing_status)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => handleOpenHearingDetail(h.hearing_id)}
                                className="px-2.5 py-1 rounded border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9] font-semibold text-[11px]"
                              >
                                Details
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditHearingModal(h)}
                                className="px-2.5 py-1 rounded bg-[#12304A] hover:bg-[#1E5A7A] text-white font-semibold text-[11px]"
                              >
                                Edit / Outcome
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {hearingsPagination.totalPages > 1 && (
                <PaginationFooter
                  pagination={hearingsPagination}
                  onPageChange={(nextPage) => fetchHearingsTab(nextPage)}
                />
              )}
            </div>
          )}

          {/* TAB D: LEGAL DOCUMENTS */}
          {activeTab === 'documents' && (
            <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm overflow-hidden">
              <div className="p-4 border-b border-[#D9E2EC] flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center bg-[#F4F7F9]/60">
                <div className="flex flex-wrap gap-2 flex-1">
                  <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="text"
                      placeholder="Search doc ref, title, case #, inmate..."
                      value={docSearch}
                      onChange={(e) => setDocSearch(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') fetchDocumentsTab(1); }}
                      className="w-full pl-9 pr-3 py-2 border border-[#D9E2EC] rounded-lg text-xs bg-white focus:outline-none focus:border-[#6FB8C8]"
                    />
                  </div>
                  <select
                    value={docTypeFilter}
                    onChange={(e) => setDocTypeFilter(e.target.value)}
                    className="border border-[#D9E2EC] rounded-lg px-2.5 py-2 text-xs bg-white text-[#12304A]"
                  >
                    <option value="">All Document Types</option>
                    {DOCUMENT_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <select
                    value={docStatusFilter}
                    onChange={(e) => setDocStatusFilter(e.target.value)}
                    className="border border-[#D9E2EC] rounded-lg px-2.5 py-2 text-xs bg-white text-[#12304A]"
                  >
                    <option value="">All Verification Statuses</option>
                    {DOCUMENT_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => fetchDocumentsTab(1)}
                    className="px-3.5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold"
                  >
                    Filter
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => openUploadDocModal()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#1E5A7A] hover:bg-[#12304A] text-white rounded-lg text-xs font-semibold"
                >
                  <Plus size={14} /> Upload Document
                </button>
              </div>

              {tabLoading ? (
                <div className="py-12"><LoadingSpinner text="Loading legal documents..." /></div>
              ) : documents.length === 0 ? (
                <div className="p-12 text-center text-xs text-[#667085]">
                  <ScrollText size={32} className="mx-auto mb-2 text-[#667085]/60" />
                  No legal documents found for the selected filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F4F7F9] text-[#667085] uppercase text-[11px] border-b border-[#D9E2EC]">
                        <th className="px-4 py-3 font-semibold">Reference</th>
                        <th className="px-4 py-3 font-semibold">Document Name</th>
                        <th className="px-4 py-3 font-semibold">Related Case</th>
                        <th className="px-4 py-3 font-semibold">Inmate</th>
                        <th className="px-4 py-3 font-semibold">Type &amp; Size</th>
                        <th className="px-4 py-3 font-semibold">Uploaded</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D9E2EC]/60 text-[#1F2933]">
                      {documents.map((d) => (
                        <tr key={d.document_id} className="hover:bg-[#F4F7F9]/60">
                          <td className="px-4 py-3 font-mono font-bold text-[#1E5A7A]">{d.document_reference}</td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#12304A]">{d.title}</div>
                            {d.original_name && (
                              <span className="text-[10px] text-[#667085]">{d.original_name}</span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#12304A]">{d.case_number || 'General File'}</td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-[#12304A]">{d.inmate_name}</div>
                            <span className="font-mono text-[10px] text-[#667085]">{d.inmate_number}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-[#12304A]">{formatEnumLabel(d.document_type)}</div>
                            <span className="text-[10px] text-[#667085]">{formatFileSize(d.file_size)}</span>
                          </td>
                          <td className="px-4 py-3 text-[#667085]">{formatDate(d.created_at)}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getDocumentStatusBadge(d.verification_status)}`}>
                              {formatEnumLabel(d.verification_status)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => handlePreviewDocument(d)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9] font-semibold text-[11px]"
                            >
                              <Eye size={12} /> View
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadDocument(d)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1E5A7A] hover:bg-[#12304A] text-white font-semibold text-[11px]"
                            >
                              <Download size={12} /> Download
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {documentsPagination.totalPages > 1 && (
                <PaginationFooter
                  pagination={documentsPagination}
                  onPageChange={(nextPage) => fetchDocumentsTab(nextPage)}
                />
              )}
            </div>
          )}

          {/* TAB E: LEGAL REPORTS */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#D9E2EC] shadow-sm p-5">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#D9E2EC]">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                    <div>
                      <label className="block text-xs font-semibold text-[#12304A] mb-1">Report Type</label>
                      <select
                        value={reportType}
                        onChange={(e) => setReportType(e.target.value)}
                        className="w-full border border-[#D9E2EC] rounded-lg px-3 py-2 text-xs bg-white text-[#12304A]"
                      >
                        {LEGAL_REPORT_TYPES.map((r) => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#12304A] mb-1">From Date</label>
                      <input
                        type="date"
                        value={reportStartDate}
                        onChange={(e) => setReportStartDate(e.target.value)}
                        className="w-full border border-[#D9E2EC] rounded-lg px-3 py-2 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#12304A] mb-1">To Date</label>
                      <input
                        type="date"
                        value={reportEndDate}
                        onChange={(e) => setReportEndDate(e.target.value)}
                        className="w-full border border-[#D9E2EC] rounded-lg px-3 py-2 text-xs bg-white"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={fetchReportTab}
                      disabled={loadingReport}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold"
                    >
                      <RefreshCw size={13} className={loadingReport ? 'animate-spin' : ''} /> Run Report
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9] rounded-lg text-xs font-semibold"
                    >
                      <Printer size={13} /> Print
                    </button>
                    <button
                      type="button"
                      disabled={exportingReport}
                      onClick={() => handleExportReport('PDF')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1E5A7A] hover:bg-[#12304A] disabled:opacity-60 text-white rounded-lg text-xs font-semibold"
                    >
                      <FileDown size={13} /> Export PDF
                    </button>
                    <button
                      type="button"
                      disabled={exportingReport}
                      onClick={() => handleExportReport('EXCEL')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-60 text-emerald-800 rounded-lg text-xs font-semibold"
                    >
                      <FileSpreadsheet size={13} /> Export Excel
                    </button>
                  </div>
                </div>

                {loadingReport ? (
                  <div className="py-12"><LoadingSpinner text="Compiling prison legal report..." /></div>
                ) : reportData ? (
                  <div className="mt-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#12304A]">{reportData.title || formatEnumLabel(reportType)}</h3>
                        <p className="text-xs text-[#667085]">
                          Institution: <strong>{reportData.prisonName || displayPrison}</strong> · Generated: {reportData.generatedAt ? new Date(reportData.generatedAt).toLocaleString('en-GB') : todayFormatted}
                        </p>
                      </div>
                      {reportData.summary && (
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(reportData.summary).map(([k, v]) => (
                            <div key={k} className="px-3 py-1.5 rounded-lg bg-[#F4F7F9] border border-[#D9E2EC] text-xs">
                              <span className="text-[#667085] mr-1.5 capitalize">{k.replace(/([A-Z])/g, ' $1')}:</span>
                              <strong className="text-[#12304A]">{String(v)}</strong>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {Array.isArray(reportData.data) && reportData.data.length > 0 ? (
                      <div className="overflow-x-auto border border-[#D9E2EC] rounded-xl">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-[#F4F7F9] border-b border-[#D9E2EC] text-[#667085] uppercase text-[11px]">
                              {Object.keys(reportData.data[0]).map((col) => (
                                <th key={col} className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                                  {col.replace(/_/g, ' ')}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#D9E2EC]/60 text-[#1F2933]">
                            {reportData.data.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-[#F4F7F9]/60">
                                {Object.entries(row).map(([col, val]) => (
                                  <td key={col} className="px-3.5 py-2.5 whitespace-nowrap">
                                    {col.includes('date') || col === 'created_at' || col === 'updated_at'
                                      ? formatDate(val)
                                      : (val ?? '—')}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="p-10 text-center text-xs text-[#667085] border border-[#D9E2EC] rounded-xl bg-[#F4F7F9]/40">
                        No matching database records found for this report criteria.
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </>
      )}

      {/* Modals & Confirmation Dialogs */}
      <CaseFormModal
        isOpen={caseModal.open}
        isEdit={caseModal.isEdit}
        formData={caseForm}
        setFormData={setCaseForm}
        inmatesList={inmatesLookup}
        submitting={submittingCase}
        onClose={() => setCaseModal({ open: false, isEdit: false, editId: null })}
        onSubmit={handleSubmitCaseForm}
      />

      <CaseDossierModal
        caseData={selectedCase}
        loading={loadingCaseDossier}
        onClose={() => setSelectedCase(null)}
        onEditCase={(c) => {
          setSelectedCase(null);
          openEditCaseModal(c);
        }}
        onScheduleHearing={(c) => {
          setSelectedCase(null);
          openScheduleHearingModal(c);
        }}
        onUploadDocument={(c) => {
          setSelectedCase(null);
          openUploadDocModal(c);
        }}
        onPreviewDocument={handlePreviewDocument}
        onDownloadDocument={handleDownloadDocument}
      />

      <HearingFormModal
        isOpen={hearingModal.open}
        isEdit={hearingModal.isEdit}
        formData={hearingForm}
        setFormData={setHearingForm}
        casesList={casesLookup}
        submitting={submittingHearing}
        onClose={() => setHearingModal({ open: false, isEdit: false, editId: null })}
        onSubmit={handleSubmitHearingForm}
      />

      <HearingDetailModal
        hearing={selectedHearingDetail}
        loading={loadingHearingDetail}
        onClose={() => setSelectedHearingDetail(null)}
        onEditHearing={(h) => {
          setSelectedHearingDetail(null);
          openEditHearingModal(h);
        }}
        onOpenCase={(caseId) => {
          setSelectedHearingDetail(null);
          handleOpenCaseDossier(caseId);
        }}
      />

      <DocumentUploadModal
        isOpen={docModalOpen}
        formData={docForm}
        setFormData={setDocForm}
        selectedFile={selectedFile}
        onFileChange={handleDocFileChange}
        fileError={fileError}
        inmatesList={inmatesLookup}
        casesList={casesLookup}
        submitting={submittingDoc}
        onClose={() => setDocModalOpen(false)}
        onSubmit={handleSubmitDocUpload}
      />

      <DocumentPreviewModal
        doc={previewDoc}
        previewState={previewState}
        onClose={() => setPreviewDoc(null)}
        onDownload={handleDownloadDocument}
        onRequestVerify={handleRequestVerifyDoc}
      />

      <InmateDossierModal
        dossier={inmateDossier}
        loading={loadingInmateDossier}
        onClose={() => setInmateDossier(null)}
        onOpenCase={handleOpenCaseDossier}
        onPreviewDocument={handlePreviewDocument}
        onDownloadDocument={handleDownloadDocument}
      />

      <ConfirmDialog
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        confirmText={confirmState.confirmText}
        variant={confirmState.variant}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((prev) => ({ ...prev, isOpen: false }))}
      />
    </DashboardLayout>
  );
}

function PaginationFooter({ pagination, onPageChange }) {
  return (
    <div className="px-4 py-3 border-t border-[#D9E2EC] flex items-center justify-between text-xs bg-[#F4F7F9]/50">
      <span className="text-[#667085]">
        Page <strong className="text-[#12304A]">{pagination.page}</strong> of{' '}
        <strong className="text-[#12304A]">{pagination.totalPages}</strong> ({pagination.total} records)
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          className="px-3 py-1 border border-[#D9E2EC] rounded-lg bg-white text-[#12304A] font-medium disabled:opacity-40 hover:bg-[#F4F7F9]"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
          className="px-3 py-1 border border-[#D9E2EC] rounded-lg bg-white text-[#12304A] font-medium disabled:opacity-40 hover:bg-[#F4F7F9]"
        >
          Next
        </button>
      </div>
    </div>
  );
}
