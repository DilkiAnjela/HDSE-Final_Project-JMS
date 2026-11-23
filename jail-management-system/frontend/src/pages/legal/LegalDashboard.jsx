import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { legalApi } from '../../api/legalApi';
import {
  Scale, FileText, Calendar, ScrollText, Award, FileCheck, CheckSquare,
  BarChart3, Bell, Search, Plus, CheckCircle2, AlertCircle, RefreshCw,
  X, Clock, Building2, User, Shield, ArrowRight, Download, Filter,
  Phone, Mail, Check, AlertTriangle, Eye, Briefcase
} from 'lucide-react';

export default function LegalDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Parse URL search params for active tab and filters
  const searchParams = new URLSearchParams(location.search);
  const tabFromUrl = searchParams.get('tab') || 'overview';
  const docTypeFromUrl = searchParams.get('filter') || '';

  const [activeTab, setActiveTab] = useState(tabFromUrl);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // 1. Statistics State (8 Cards)
  const [stats, setStats] = useState({
    totalActiveCases: 0,
    pendingCourtHearings: 0,
    hearingsToday: 0,
    upcomingCourtHearings: 0,
    pendingCourtOrders: 0,
    casesRequiringReview: 0,
    pendingLegalDocuments: 0,
    recentlyUpdatedCases: 0
  });

  // 2. Overview Data
  const [overview, setOverview] = useState({
    todayHearings: [],
    upcomingHearings: [],
    urgentCases: [],
    recentDocuments: [],
    activeRepresentations: []
  });

  // 3. Legal Cases State
  const [cases, setCases] = useState([]);
  const [casesPagination, setCasesPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [caseSearch, setCaseSearch] = useState('');
  const [caseStatusFilter, setCaseStatusFilter] = useState('');
  const [selectedCase, setSelectedCase] = useState(null);

  // 4. Court Hearings State
  const [hearings, setHearings] = useState([]);
  const [hearingSearch, setHearingSearch] = useState('');
  const [hearingStatusFilter, setHearingStatusFilter] = useState('');
  const [hearingDateFilter, setHearingDateFilter] = useState('');
  const [selectedHearing, setSelectedHearing] = useState(null);

  // 5. Legal Documents State
  const [documents, setDocuments] = useState([]);
  const [docTypeFilter, setDocTypeFilter] = useState(docTypeFromUrl);
  const [docStatusFilter, setDocStatusFilter] = useState('');
  const [docSearch, setDocSearch] = useState('');

  // 6. Sentence & Release Records
  const [sentences, setSentences] = useState([]);
  const [sentenceSearch, setSentenceSearch] = useState('');

  // 7. Legal Representation State
  const [representations, setRepresentations] = useState([]);
  const [repSearch, setRepSearch] = useState('');
  const [repStatusFilter, setRepStatusFilter] = useState('');

  // 8. Tasks & Notifications
  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // 9. Reports State
  const [reportType, setReportType] = useState('CASES_BY_STATUS');
  const [reportData, setReportData] = useState(null);

  // 10. Prisoner Legal Records State
  const [prisonerRecords, setPrisonerRecords] = useState([]);
  const [prisonerSearch, setPrisonerSearch] = useState('');
  const [prisonerStatusFilter, setPrisonerStatusFilter] = useState('');
  const [prisonerPagination, setPrisonerPagination] = useState({ total: 0, page: 1, totalPages: 1 });

  // 11. Case Updates State
  const [caseUpdates, setCaseUpdates] = useState([]);

  // Modals State
  const [showCaseModal, setShowCaseModal] = useState(false);
  const [newCase, setNewCase] = useState({
    inmate_id: '',
    case_number: '',
    court_name: 'High Court of Colombo',
    court_location: 'Hulftsdorp, Colombo 12',
    case_type: 'HIGH_COURT',
    case_category: 'CRIMINAL',
    prosecuting_agency: 'Attorney General Department / Police',
    offence: '',
    case_description: '',
    filing_date: new Date().toISOString().split('T')[0],
    next_hearing_date: '',
    legal_status: 'TRIAL_IN_PROGRESS',
    bail_status: 'NOT_APPLICABLE',
    bail_amount: '',
    case_status: 'OPEN',
    priority: 'MEDIUM',
    remarks: ''
  });

  const [showHearingModal, setShowHearingModal] = useState(false);
  const [newHearing, setNewHearing] = useState({
    case_id: '',
    hearing_date: new Date().toISOString().split('T')[0],
    hearing_time: '09:30',
    court_name: 'High Court of Colombo',
    court_room: 'Court Room 01',
    judge_name: '',
    hearing_type: 'TRIAL',
    escort_required: true,
    attendance_required: 'PHYSICAL',
    remarks: ''
  });

  const [showOutcomeModal, setShowOutcomeModal] = useState(false);
  const [outcomeData, setOutcomeData] = useState({
    hearing_status: 'COMPLETED',
    outcome: '',
    next_hearing_date: '',
    remarks: ''
  });

  const [showDocModal, setShowDocModal] = useState(false);
  const [newDoc, setNewDoc] = useState({
    inmate_id: '',
    case_id: '',
    document_type: 'COURT_ORDER',
    title: '',
    verification_status: 'VERIFIED',
    remarks: ''
  });

  const [showRepModal, setShowRepModal] = useState(false);
  const [newRep, setNewRep] = useState({
    inmate_id: '',
    case_id: '',
    representative_name: '',
    representation_type: 'PRIVATE_COUNSEL',
    firm_organization: '',
    bar_registration_number: '',
    contact_phone: '',
    contact_email: '',
    appointment_date: new Date().toISOString().split('T')[0],
    status: 'ACTIVE',
    consultation_notes: ''
  });

  // Sync tab with URL parameter changes
  useEffect(() => {
    if (tabFromUrl && tabFromUrl !== activeTab) {
      setActiveTab(tabFromUrl);
    }
    if (docTypeFromUrl) {
      setDocTypeFilter(docTypeFromUrl);
    }
  }, [tabFromUrl, docTypeFromUrl]);

  // Load Dashboard Stats & Overview
  const fetchDashboardStats = useCallback(async () => {
    try {
      const [statsRes, overviewRes] = await Promise.all([
        legalApi.getStatistics().catch(() => ({ data: { success: false } })),
        legalApi.getOverview().catch(() => ({ data: { success: false } }))
      ]);

      if (statsRes.data?.success) {
        setStats(statsRes.data.data);
      }
      if (overviewRes.data?.success) {
        setOverview(overviewRes.data.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load legal statistics');
    }
  }, []);

  // Tab Data Fetcher
  const fetchTabData = useCallback(async (tab) => {
    try {
      if (tab === 'cases') {
        const res = await legalApi.getCases({
          search: caseSearch,
          status: caseStatusFilter,
          page: casesPagination.page,
          limit: 10
        });
        if (res.data?.success) {
          setCases(res.data.data);
          setCasesPagination(res.data.pagination);
        }
      } else if (tab === 'hearings') {
        const res = await legalApi.getHearings({
          search: hearingSearch,
          status: hearingStatusFilter,
          date: hearingDateFilter
        });
        if (res.data?.success) setHearings(res.data.data);
      } else if (tab === 'documents') {
        const res = await legalApi.getDocuments({
          type: docTypeFilter,
          status: docStatusFilter,
          search: docSearch
        });
        if (res.data?.success) setDocuments(res.data.data);
      } else if (tab === 'sentences') {
        const res = await legalApi.getSentences({ search: sentenceSearch });
        if (res.data?.success) setSentences(res.data.data);
      } else if (tab === 'legalaid') {
        const res = await legalApi.getRepresentations({ search: repSearch, status: repStatusFilter });
        if (res.data?.success) setRepresentations(res.data.data);
      } else if (tab === 'tasks') {
        const res = await legalApi.getTasks();
        if (res.data?.success) setTasks(res.data.data);
      } else if (tab === 'notifications') {
        const res = await legalApi.getNotifications();
        if (res.data?.success) setNotifications(res.data.data);
      } else if (tab === 'reports') {
        const res = await legalApi.getReports({ type: reportType });
        if (res.data?.success) setReportData(res.data.data);
      } else if (tab === 'records') {
        const res = await legalApi.getPrisonerLegalRecords({
          search: prisonerSearch,
          legal_status: prisonerStatusFilter,
          page: prisonerPagination.page,
          limit: 15
        });
        if (res.data?.success) {
          setPrisonerRecords(res.data.data);
          setPrisonerPagination(res.data.pagination);
        }
      } else if (tab === 'updates') {
        const res = await legalApi.getCaseUpdates({ limit: 30 });
        if (res.data?.success) setCaseUpdates(res.data.data);
      }
    } catch (err) {
      setError(err.message || `Failed to fetch data for ${tab}`);
    }
  }, [
    caseSearch, caseStatusFilter, casesPagination.page,
    hearingSearch, hearingStatusFilter, hearingDateFilter,
    docTypeFilter, docStatusFilter, docSearch,
    sentenceSearch, repSearch, repStatusFilter, reportType,
    prisonerSearch, prisonerStatusFilter, prisonerPagination.page
  ]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchDashboardStats().finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, [fetchDashboardStats]);

  useEffect(() => {
    if (activeTab !== 'overview') {
      fetchTabData(activeTab);
    }
  }, [activeTab, fetchTabData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError('');
    await fetchDashboardStats();
    if (activeTab !== 'overview') {
      await fetchTabData(activeTab);
    }
    setRefreshing(false);
  };

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    navigate(`/legal/dashboard?tab=${newTab}`, { replace: true });
  };

  // Submit Handlers
  const handleCreateCase = async (e) => {
    e.preventDefault();
    try {
      await legalApi.createCase(newCase);
      setSuccess('Legal case successfully registered in correctional case repository.');
      setShowCaseModal(false);
      setNewCase({
        inmate_id: '', case_number: '', court_name: 'High Court of Colombo',
        court_location: 'Hulftsdorp, Colombo 12', case_type: 'HIGH_COURT',
        case_category: 'CRIMINAL', prosecuting_agency: 'Attorney General Department / Police',
        offence: '', case_description: '', filing_date: new Date().toISOString().split('T')[0],
        next_hearing_date: '', legal_status: 'TRIAL_IN_PROGRESS', bail_status: 'NOT_APPLICABLE',
        bail_amount: '', case_status: 'OPEN', priority: 'MEDIUM', remarks: ''
      });
      fetchDashboardStats();
      if (activeTab === 'cases') fetchTabData('cases');
    } catch (err) {
      setError(err.message || 'Failed to register legal case');
    }
  };

  const handleScheduleHearing = async (e) => {
    e.preventDefault();
    try {
      await legalApi.scheduleHearing(newHearing);
      setSuccess('Court hearing scheduled and production notice issued.');
      setShowHearingModal(false);
      setNewHearing({
        case_id: '', hearing_date: new Date().toISOString().split('T')[0],
        hearing_time: '09:30', court_name: 'High Court of Colombo', court_room: 'Court Room 01',
        judge_name: '', hearing_type: 'TRIAL', escort_required: true, attendance_required: 'PHYSICAL', remarks: ''
      });
      fetchDashboardStats();
      if (activeTab === 'hearings') fetchTabData('hearings');
    } catch (err) {
      setError(err.message || 'Failed to schedule hearing');
    }
  };

  const handleRecordOutcome = async (e) => {
    e.preventDefault();
    if (!selectedHearing) return;
    try {
      await legalApi.updateHearing(selectedHearing.hearing_id, outcomeData);
      setSuccess('Hearing proceedings and outcome logged successfully.');
      setShowOutcomeModal(false);
      setSelectedHearing(null);
      fetchDashboardStats();
      fetchTabData('hearings');
    } catch (err) {
      setError(err.message || 'Failed to record outcome');
    }
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    try {
      await legalApi.uploadDocument(newDoc);
      setSuccess('Legal document archived and linked to case record.');
      setShowDocModal(false);
      setNewDoc({ inmate_id: '', case_id: '', document_type: 'COURT_ORDER', title: '', verification_status: 'VERIFIED', remarks: '' });
      fetchDashboardStats();
      if (activeTab === 'documents') fetchTabData('documents');
    } catch (err) {
      setError(err.message || 'Failed to register legal document');
    }
  };

  const handleAssignRepresentation = async (e) => {
    e.preventDefault();
    try {
      await legalApi.assignRepresentation(newRep);
      setSuccess('Legal counsel assignment registered under privileged ledger.');
      setShowRepModal(false);
      setNewRep({
        inmate_id: '', case_id: '', representative_name: '', representation_type: 'PRIVATE_COUNSEL',
        firm_organization: '', bar_registration_number: '', contact_phone: '', contact_email: '',
        appointment_date: new Date().toISOString().split('T')[0], status: 'ACTIVE', consultation_notes: ''
      });
      fetchDashboardStats();
      if (activeTab === 'legalaid') fetchTabData('legalaid');
    } catch (err) {
      setError(err.message || 'Failed to assign legal representative');
    }
  };

  const handleDownloadDoc = async (docId, fileName) => {
    try {
      const res = await legalApi.downloadDocument(docId);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName || `Legal_Document_${docId}.txt`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setError(err.message || 'Document download failed');
    }
  };

  const handleToggleTask = async (taskId, currentStatus) => {
    const nextStatus = currentStatus === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    try {
      await legalApi.updateTaskStatus(taskId, nextStatus);
      setTasks(prev => prev.map(t => t.task_id === taskId ? { ...t, status: nextStatus } : t));
      setSuccess('Task status updated.');
    } catch (err) {
      setError(err.message || 'Failed to update task');
    }
  };

  const handleMarkNotification = async (notifId) => {
    try {
      await legalApi.markNotificationRead(notifId);
      setNotifications(prev => prev.map(n => n.notification_id === notifId ? { ...n, is_read: 1 } : n));
    } catch (err) {
      setError(err.message || 'Failed to update notification');
    }
  };

  return (
    <DashboardLayout>
      {/* SECTION 4: WELCOME SECTION */}
      <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 mb-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#12304A] text-white">
                <Scale size={13} className="text-[#6FB8C8]" />
                LEGAL AFFAIRS & COURT PRODUCTION DIVISION
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                OFFICIAL ACCESS
              </span>
            </div>
            <h1 className="text-2xl font-bold text-[#12304A]">
              Welcome back, {user?.fullName || user?.username}
            </h1>
            <p className="text-sm text-[#667085] mt-1">
              Here is your legal operations overview.
            </p>
            {/* Actual Database Attributes Display */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2.5 text-xs text-[#667085] border-t border-[#F4F7F9] pt-2">
              <span>
                Staff ID: <strong className="text-[#12304A] font-mono">{user?.staffNumber || 'LEG-OFFICER'}</strong>
              </span>
              <span>·</span>
              <span>
                Designation: <strong className="text-[#12304A]">{user?.designation || 'Legal Officer'}</strong>
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[#1E5A7A] font-medium">
                <Building2 size={13} />
                Assigned Institution: <strong className="text-[#12304A]">{user?.prison_name || 'Welikada Maximum Security Prison'}</strong>
              </span>
              <span>·</span>
              <span>
                Department: <strong className="text-[#12304A]">Legal Affairs</strong>
              </span>
              <span>·</span>
              <span>
                Current Date: <strong className="text-[#12304A]">{new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</strong>
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                Account Status: <strong className="text-emerald-800">{user?.accountStatus || 'ACTIVE'}</strong>
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-blue-700 font-semibold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                <Shield size={11} /> 2FA Active (Google Authenticator)
              </span>
            </div>
          </div>

          {/* SECTION 11: QUICK ACTIONS */}
          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setShowCaseModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <Plus size={14} /> Register Legal Case
            </button>
            <button
              onClick={() => setShowHearingModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1E5A7A] hover:bg-[#12304A] text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <Calendar size={14} /> Schedule Court Hearing
            </button>
            <button
              onClick={() => setShowDocModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D9E2E8] bg-white hover:bg-gray-50 text-[#12304A] rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <ScrollText size={14} /> Upload Court Document
            </button>
            <button
              onClick={() => handleTabChange('cases')}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D9E2E8] bg-white hover:bg-gray-50 text-[#12304A] rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <Scale size={14} /> Update Case Status
            </button>
            <button
              onClick={() => handleTabChange('hearings')}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D9E2E8] bg-white hover:bg-gray-50 text-[#12304A] rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <Clock size={14} /> Upcoming Hearings
            </button>
            <button
              onClick={() => handleTabChange('tasks')}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D9E2E8] bg-white hover:bg-gray-50 text-[#12304A] rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <CheckSquare size={14} /> Review Tasks
            </button>
            <button
              onClick={() => handleTabChange('reports')}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#D9E2E8] bg-white hover:bg-gray-50 text-[#12304A] rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              <BarChart3 size={14} /> Generate Report
            </button>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2 border border-[#D9E2E8] rounded-lg text-[#667085] hover:text-[#12304A] hover:bg-gray-50 transition-colors"
              title="Refresh Statistics & Data"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Alert Notices */}
      {error && (
        <div className="flex items-center justify-between gap-2.5 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm mb-6 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-red-500 hover:text-red-700">
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between gap-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm mb-6 shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="flex-shrink-0" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')} className="text-emerald-500 hover:text-emerald-700">
            <X size={16} />
          </button>
        </div>
      )}

      {/* SECTION 5: 8 REAL DATABASE STATISTICS CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Card 1: Total Active Legal Cases */}
        <div 
          onClick={() => handleTabChange('cases')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085] uppercase tracking-wider group-hover:text-[#12304A]">Active Cases</span>
            <div className="w-8 h-8 rounded-lg bg-[#12304A]/10 text-[#12304A] flex items-center justify-center">
              <Scale size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.totalActiveCases}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            Open & pending trial proceedings
          </div>
        </div>

        {/* Card 2: Pending Court Hearings */}
        <div 
          onClick={() => handleTabChange('hearings')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085] uppercase tracking-wider group-hover:text-[#12304A]">Pending Hearings</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <Calendar size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.pendingCourtHearings}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            Scheduled on judicial calendar
          </div>
        </div>

        {/* Card 3: Hearings Scheduled Today */}
        <div 
          onClick={() => handleTabChange('hearings')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085] uppercase tracking-wider group-hover:text-[#12304A]">Hearings Today</span>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              stats.hearingsToday > 0 ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'
            }`}>
              <Clock size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.hearingsToday}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            {stats.hearingsToday > 0 ? 'Prisoner escorts active today' : 'No court production today'}
          </div>
        </div>

        {/* Card 4: Upcoming Court Hearings */}
        <div 
          onClick={() => handleTabChange('hearings')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085] uppercase tracking-wider group-hover:text-[#12304A]">Upcoming Hearings</span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <Calendar size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.upcomingCourtHearings}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            Future scheduled appearances
          </div>
        </div>

        {/* Card 5: Pending Court Orders */}
        <div 
          onClick={() => handleTabChange('documents')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085] uppercase tracking-wider group-hover:text-[#12304A]">Pending Orders</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <ScrollText size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.pendingCourtOrders}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            Orders awaiting review
          </div>
        </div>

        {/* Card 6: Cases Requiring Legal Review */}
        <div 
          onClick={() => handleTabChange('cases')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085] uppercase tracking-wider group-hover:text-[#12304A]">Requiring Review</span>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              stats.casesRequiringReview > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
            }`}>
              <AlertTriangle size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.casesRequiringReview}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            Case files awaiting officer audit
          </div>
        </div>

        {/* Card 7: Pending Legal Documents */}
        <div 
          onClick={() => handleTabChange('documents')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085] uppercase tracking-wider group-hover:text-[#12304A]">Pending Documents</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <FileText size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.pendingLegalDocuments}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            Warrants & filings to be verified
          </div>
        </div>

        {/* Card 8: Recently Updated Cases */}
        <div 
          onClick={() => handleTabChange('cases')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#667085] uppercase tracking-wider group-hover:text-[#12304A]">Updated (7 Days)</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.recentlyUpdatedCases}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            Recent proceedings or entries
          </div>
        </div>
      </div>

      {/* DASHBOARD TABS NAVIGATION */}
      <div className="border-b border-[#D9E2E8] mb-6 flex overflow-x-auto space-x-6">
        {[
          { key: 'overview', label: 'Operations Overview', icon: FileText },
          { key: 'records', label: 'Prisoner Legal Records', icon: Users },
          { key: 'cases', label: 'Legal Case Management', icon: Scale },
          { key: 'hearings', label: 'Court Hearings', icon: Calendar },
          { key: 'documents', label: 'Court Orders & Documents', icon: ScrollText },
          { key: 'sentences', label: 'Sentence Information', icon: Award },
          { key: 'legalaid', label: 'Legal Aid & Representation', icon: FileCheck },
          { key: 'updates', label: 'Case Updates', icon: Clock },
          { key: 'tasks', label: 'Legal Tasks', icon: CheckSquare },
          { key: 'reports', label: 'Legal Reports', icon: BarChart3 },
          { key: 'notifications', label: 'Notifications', icon: Bell }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => handleTabChange(tab.key)}
              className={`inline-flex items-center gap-2 py-3 border-b-2 font-medium text-xs whitespace-nowrap transition-colors ${
                isActive
                  ? 'border-[#12304A] text-[#12304A] font-bold'
                  : 'border-transparent text-[#667085] hover:text-[#12304A] hover:border-gray-300'
              }`}
            >
              <Icon size={15} className={isActive ? 'text-[#1E5A7A]' : 'text-[#667085]'} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT RENDERING */}
      {loading ? (
        <div className="py-20">
          <LoadingSpinner text="Retrieving correctional legal records..." />
        </div>
      ) : (
        <>
          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Today's Court Production & Hearings */}
              <div className="bg-white rounded-xl border border-[#D9E2E8] p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
                    <Clock size={16} className="text-[#1E5A7A]" /> Hearings Scheduled Today
                  </h2>
                  <button onClick={() => handleTabChange('hearings')} className="text-xs font-semibold text-[#1E5A7A] hover:underline">
                    View Calendar
                  </button>
                </div>
                {overview.todayHearings?.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#667085]">
                    <CheckCircle2 size={24} className="mx-auto text-emerald-500 mb-2" />
                    <span>No court hearings scheduled for today. All production escorts clear.</span>
                  </div>
                ) : (
                  <div className="divide-y divide-[#F4F7F9]">
                    {overview.todayHearings.map((h) => (
                      <div key={h.hearing_id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-semibold text-[#12304A]">{h.court_name} · {h.court_room || 'Room 01'}</div>
                          <div className="text-[#667085] mt-0.5">
                            Case: <span className="font-mono font-medium text-[#1E5A7A]">{h.case_number}</span> · Inmate: <span className="font-medium">{h.inmate_name}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-mono text-xs font-bold text-[#12304A] block">{h.hearing_time}</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700">
                            {h.hearing_type}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* High Priority & Urgent Legal Cases */}
              <div className="bg-white rounded-xl border border-[#D9E2E8] p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
                    <Scale size={16} className="text-red-600" /> Active High Priority Cases
                  </h2>
                  <button onClick={() => handleTabChange('cases')} className="text-xs font-semibold text-[#1E5A7A] hover:underline">
                    All Cases
                  </button>
                </div>
                {overview.urgentCases?.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#667085]">No high priority cases currently flagged.</p>
                ) : (
                  <div className="divide-y divide-[#F4F7F9]">
                    {overview.urgentCases.map((c) => (
                      <div key={c.case_id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-semibold text-[#12304A] flex items-center gap-2">
                            <span className="font-mono text-[#1E5A7A]">{c.case_number}</span>
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                              c.priority === 'URGENT' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {c.priority}
                            </span>
                          </div>
                          <div className="text-[#667085] mt-0.5 truncate max-w-sm">
                            {c.offence} · Inmate: {c.inmate_name}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700">
                          {c.case_status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Court Orders & Legal Documents */}
              <div className="bg-white rounded-xl border border-[#D9E2E8] p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
                    <ScrollText size={16} className="text-purple-600" /> Recent Judicial Documents
                  </h2>
                  <button onClick={() => handleTabChange('documents')} className="text-xs font-semibold text-[#1E5A7A] hover:underline">
                    View Archive
                  </button>
                </div>
                {overview.recentDocuments?.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#667085]">No recent judicial documents recorded.</p>
                ) : (
                  <div className="divide-y divide-[#F4F7F9]">
                    {overview.recentDocuments.map((d) => (
                      <div key={d.document_id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-semibold text-[#12304A]">{d.title}</div>
                          <div className="text-[#667085] mt-0.5">
                            Ref: <span className="font-mono">{d.document_reference}</span> · Inmate: {d.inmate_name}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700">
                          {d.verification_status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Active Legal Representation & Legal Aid */}
              <div className="bg-white rounded-xl border border-[#D9E2E8] p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
                    <FileCheck size={16} className="text-teal-600" /> Active Legal Counsel & Representation
                  </h2>
                  <button onClick={() => handleTabChange('legalaid')} className="text-xs font-semibold text-[#1E5A7A] hover:underline">
                    All Counsel
                  </button>
                </div>
                {overview.activeRepresentations?.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#667085]">No active legal counsel records logged.</p>
                ) : (
                  <div className="divide-y divide-[#F4F7F9]">
                    {overview.activeRepresentations.map((r) => (
                      <div key={r.representation_id} className="py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-semibold text-[#12304A]">{r.representative_name}</div>
                          <div className="text-[#667085] mt-0.5">
                            {r.firm_organization || 'Legal Aid Commission'} · Inmate: {r.inmate_name}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700">
                          {r.representation_type}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: PRISONER LEGAL RECORDS */}
          {activeTab === 'records' && (
            <div className="bg-white rounded-xl border border-[#D9E2E8] shadow-sm overflow-hidden">
              <div className="p-4 border-b border-[#D9E2E8] flex flex-col md:flex-row gap-3 justify-between items-center bg-[#FAFCFD]">
                <div className="flex gap-2 w-full md:w-auto flex-1">
                  <div className="relative flex-1 max-w-md">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="text"
                      placeholder="Search prisoner name, inmate #, or NIC..."
                      value={prisonerSearch}
                      onChange={(e) => setPrisonerSearch(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') fetchTabData('records'); }}
                      className="w-full pl-9 pr-3 py-1.5 border border-[#D9E2E8] rounded-lg text-xs bg-white focus:border-[#6FB8C8]"
                    />
                  </div>
                  <select
                    value={prisonerStatusFilter}
                    onChange={(e) => setPrisonerStatusFilter(e.target.value)}
                    className="border border-[#D9E2E8] rounded-lg px-2.5 py-1.5 text-xs bg-white text-[#12304A]"
                  >
                    <option value="">All Legal Classifications</option>
                    <option value="REMAND">Remand Prisoners</option>
                    <option value="CONVICTED">Convicted Inmates</option>
                    <option value="APPEAL_PENDING">Appeals Pending</option>
                  </select>
                  <button
                    onClick={() => fetchTabData('records')}
                    className="px-3 py-1.5 bg-[#12304A] text-white rounded-lg text-xs font-semibold hover:bg-[#1E5A7A] transition-colors"
                  >
                    Filter
                  </button>
                </div>
                <div className="text-xs text-[#667085]">
                  Showing <strong className="text-[#12304A]">{prisonerRecords.length}</strong> inmate legal records
                </div>
              </div>

              {prisonerRecords.length === 0 ? (
                <div className="p-12 text-center text-[#667085] text-xs">
                  <Users size={32} className="mx-auto mb-2 text-[#94A3B8]" />
                  No prisoner legal records found matching the specified search criteria.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-[#667085] uppercase tracking-wider border-b border-[#D9E2E8]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Prisoner Dossier</th>
                        <th className="py-3 px-4 font-semibold">National ID</th>
                        <th className="py-3 px-4 font-semibold">Admission Date</th>
                        <th className="py-3 px-4 font-semibold">Legal Classification</th>
                        <th className="py-3 px-4 font-semibold text-center">Active Cases</th>
                        <th className="py-3 px-4 font-semibold">Next Court Hearing</th>
                        <th className="py-3 px-4 font-semibold">Sentence Release</th>
                        <th className="py-3 px-4 font-semibold text-right">Legal Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] text-[#12304A]">
                      {prisonerRecords.map((p) => (
                        <tr key={p.inmate_id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-bold text-[#12304A]">{p.full_name}</div>
                            <span className="font-mono text-[11px] text-[#1E5A7A]">{p.inmate_number}</span>
                          </td>
                          <td className="py-3 px-4 font-mono text-[#667085]">
                            {p.NIC || p.national_id || 'NOT RECORDED'}
                          </td>
                          <td className="py-3 px-4 text-[#667085]">
                            {p.admission_date ? new Date(p.admission_date).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              p.legal_status === 'REMAND'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : p.legal_status === 'CONVICTED'
                                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}>
                              {p.legal_status || 'REMAND'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-bold">
                            <span className="px-2 py-0.5 rounded-full bg-[#12304A]/10 text-[#12304A]">
                              {p.active_cases || 0} / {p.total_cases || 0}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {p.next_hearing_date ? (
                              <span className="font-medium text-emerald-700 flex items-center gap-1">
                                <Calendar size={12} /> {new Date(p.next_hearing_date).toLocaleDateString()}
                              </span>
                            ) : (
                              <span className="text-[#94A3B8]">No fixture</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {p.sentence_completion_date ? (
                              <span className="font-mono text-[#12304A]">
                                {new Date(p.sentence_completion_date).toLocaleDateString()}
                              </span>
                            ) : (
                              <span className="text-[#94A3B8]">Remand / Unsentenced</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setCaseSearch(p.inmate_number);
                                  handleTabChange('cases');
                                }}
                                className="px-2 py-1 bg-white border border-[#D9E2E8] hover:border-[#12304A] text-[#12304A] rounded text-[11px] font-semibold transition-colors"
                                title="View Cases for this Prisoner"
                              >
                                View Cases
                              </button>
                              <button
                                onClick={() => {
                                  setNewRep(prev => ({ ...prev, inmate_id: p.inmate_id }));
                                  setShowRepModal(true);
                                }}
                                className="px-2 py-1 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded text-[11px] font-semibold transition-colors"
                                title="Assign Legal Counsel"
                              >
                                Counsel
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {prisonerPagination.totalPages > 1 && (
                <div className="p-3 border-t border-[#D9E2E8] flex justify-between items-center text-xs bg-[#FAFCFD]">
                  <span className="text-[#667085]">
                    Page {prisonerPagination.page} of {prisonerPagination.totalPages}
                  </span>
                  <div className="flex gap-1">
                    <button
                      disabled={prisonerPagination.page <= 1}
                      onClick={() => setPrisonerPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                      className="px-2.5 py-1 border rounded disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      disabled={prisonerPagination.page >= prisonerPagination.totalPages}
                      onClick={() => setPrisonerPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                      className="px-2.5 py-1 border rounded disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: LEGAL CASE MANAGEMENT */}
          {activeTab === 'cases' && (
            <div className="bg-white rounded-xl border border-[#D9E2E8] shadow-sm overflow-hidden">
              <div className="p-4 border-b border-[#D9E2E8] flex flex-col md:flex-row gap-3 justify-between items-center bg-[#FAFCFD]">
                <div className="flex gap-2 w-full md:w-auto flex-1">
                  <div className="relative flex-1 max-w-md">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="text"
                      placeholder="Search case #, inmate ID, name, or offence..."
                      value={caseSearch}
                      onChange={(e) => setCaseSearch(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') fetchTabData('cases'); }}
                      className="w-full pl-9 pr-3 py-1.5 border border-[#D9E2E8] rounded-lg text-xs bg-white focus:border-[#6FB8C8]"
                    />
                  </div>
                  <select
                    value={caseStatusFilter}
                    onChange={(e) => setCaseStatusFilter(e.target.value)}
                    className="border border-[#D9E2E8] rounded-lg px-2.5 py-1.5 text-xs bg-white text-[#12304A]"
                  >
                    <option value="">All Statuses</option>
                    <option value="OPEN">Open</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="PENDING_HEARING">Pending Hearing</option>
                    <option value="HEARING_COMPLETED">Hearing Completed</option>
                    <option value="PENDING_ORDER">Pending Order</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                  <button
                    onClick={() => fetchTabData('cases')}
                    className="px-3 py-1.5 bg-[#12304A] text-white rounded-lg text-xs font-semibold hover:bg-[#1E5A7A]"
                  >
                    Filter
                  </button>
                </div>
                <button
                  onClick={() => setShowCaseModal(true)}
                  className="px-3.5 py-1.5 bg-[#1E5A7A] hover:bg-[#12304A] text-white rounded-lg text-xs font-semibold shadow-sm flex items-center gap-1.5 self-end md:self-auto"
                >
                  <Plus size={14} /> Register Case
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FAFCFD] border-b border-[#D9E2E8] font-semibold text-[#667085] uppercase">
                      <th className="px-4 py-3">Case Reference</th>
                      <th className="px-4 py-3">Inmate & ID</th>
                      <th className="px-4 py-3">Court & Location</th>
                      <th className="px-4 py-3">Offence / Charges</th>
                      <th className="px-4 py-3">Next Hearing</th>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F7F9]">
                    {cases.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="text-center py-10 text-[#667085]">
                          No legal cases found matching the criteria.
                        </td>
                      </tr>
                    ) : (
                      cases.map((c) => (
                        <tr key={c.case_id} className="hover:bg-[#FAFCFD]">
                          <td className="px-4 py-3">
                            <span className="font-mono font-bold text-[#12304A]">{c.case_number}</span>
                            <span className="block text-[10px] text-[#667085]">{c.case_type}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#12304A]">{c.inmate_name}</div>
                            <span className="font-mono text-[10px] text-[#1E5A7A]">ID: {c.inmate_number}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-[#12304A]">{c.court_name}</div>
                            <span className="text-[10px] text-[#667085]">{c.court_location || 'Jurisdiction'}</span>
                          </td>
                          <td className="px-4 py-3 max-w-xs truncate" title={c.offence}>
                            {c.offence}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#12304A]">
                            {c.next_hearing_date ? new Date(c.next_hearing_date).toLocaleDateString('en-GB') : '—'}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              c.priority === 'URGENT' ? 'bg-red-100 text-red-700' :
                              c.priority === 'HIGH' ? 'bg-amber-100 text-amber-800' :
                              'bg-gray-100 text-gray-700'
                            }`}>
                              {c.priority}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              c.case_status === 'OPEN' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                              c.case_status === 'UNDER_REVIEW' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                              c.case_status === 'CLOSED' ? 'bg-gray-100 text-gray-600' :
                              'bg-purple-50 text-purple-700'
                            }`}>
                              {c.case_status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              onClick={async () => {
                                const full = await legalApi.getCaseById(c.case_id);
                                setSelectedCase(full.data.data);
                              }}
                              className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-[#12304A] rounded text-[11px] font-medium"
                              title="View Full Case Dossier"
                            >
                              View Dossier
                            </button>
                            <button
                              onClick={() => {
                                setNewHearing(prev => ({ ...prev, case_id: c.case_id, court_name: c.court_name }));
                                setShowHearingModal(true);
                              }}
                              className="px-2 py-1 bg-[#1E5A7A] hover:bg-[#12304A] text-white rounded text-[11px] font-medium"
                              title="Schedule Hearing for Case"
                            >
                              + Hearing
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {casesPagination.totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-[#D9E2E8] bg-[#FAFCFD] text-xs">
                  <span className="text-[#667085]">
                    Showing Page {casesPagination.page} of {casesPagination.totalPages} ({casesPagination.total} total cases)
                  </span>
                  <div className="flex gap-2">
                    <button
                      disabled={casesPagination.page <= 1}
                      onClick={() => {
                        setCasesPagination(p => ({ ...p, page: p.page - 1 }));
                        fetchTabData('cases');
                      }}
                      className="px-2.5 py-1 border border-[#D9E2E8] rounded disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      disabled={casesPagination.page >= casesPagination.totalPages}
                      onClick={() => {
                        setCasesPagination(p => ({ ...p, page: p.page + 1 }));
                        fetchTabData('cases');
                      }}
                      className="px-2.5 py-1 border border-[#D9E2E8] rounded disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: COURT HEARINGS */}
          {activeTab === 'hearings' && (
            <div className="bg-white rounded-xl border border-[#D9E2E8] shadow-sm p-5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6 pb-4 border-b border-[#D9E2E8]">
                <div>
                  <h2 className="text-sm font-bold text-[#12304A]">Court Hearing Calendar & Proceedings</h2>
                  <p className="text-xs text-[#667085]">Manage judicial production, trial schedules, and record hearing outcomes.</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={hearingDateFilter}
                    onChange={(e) => setHearingDateFilter(e.target.value)}
                    className="border border-[#D9E2E8] rounded-lg px-2.5 py-1 text-xs bg-white"
                  />
                  <select
                    value={hearingStatusFilter}
                    onChange={(e) => setHearingStatusFilter(e.target.value)}
                    className="border border-[#D9E2E8] rounded-lg px-2.5 py-1 text-xs bg-white"
                  >
                    <option value="">All Statuses</option>
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="POSTPONED">Postponed</option>
                    <option value="AWAITING_OUTCOME">Awaiting Outcome</option>
                  </select>
                  <button
                    onClick={() => setShowHearingModal(true)}
                    className="px-3 py-1 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold flex items-center gap-1"
                  >
                    <Plus size={13} /> Schedule Hearing
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FAFCFD] border-b border-[#D9E2E8] font-semibold text-[#667085] uppercase">
                      <th className="px-4 py-3">Hearing Date & Time</th>
                      <th className="px-4 py-3">Case Reference</th>
                      <th className="px-4 py-3">Inmate Name</th>
                      <th className="px-4 py-3">Court & Room</th>
                      <th className="px-4 py-3">Judge / Magistrate</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F7F9]">
                    {hearings.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="text-center py-10 text-[#667085]">
                          No court hearings found for selected criteria.
                        </td>
                      </tr>
                    ) : (
                      hearings.map((h) => (
                        <tr key={h.hearing_id} className="hover:bg-[#FAFCFD]">
                          <td className="px-4 py-3">
                            <span className="font-bold text-[#12304A] block">
                              {new Date(h.hearing_date).toLocaleDateString('en-GB')}
                            </span>
                            <span className="font-mono text-[#667085] text-[10px]">{h.hearing_time}</span>
                          </td>
                          <td className="px-4 py-3 font-mono font-medium text-[#1E5A7A]">
                            {h.case_number}
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#12304A]">
                            {h.inmate_name}
                            <span className="block text-[10px] font-mono text-[#667085]">ID: #{h.inmate_id}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-[#12304A]">{h.court_name}</div>
                            <span className="text-[10px] text-[#667085]">{h.court_room || 'Room 01'}</span>
                          </td>
                          <td className="px-4 py-3 text-[#667085]">
                            {h.judge_name || 'Presiding Judicial Officer'}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-700">
                              {h.hearing_type}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              h.hearing_status === 'SCHEDULED' ? 'bg-blue-50 text-blue-700' :
                              h.hearing_status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' :
                              h.hearing_status === 'POSTPONED' ? 'bg-amber-50 text-amber-700' :
                              'bg-gray-100 text-gray-700'
                            }`}>
                              {h.hearing_status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => {
                                setSelectedHearing(h);
                                setOutcomeData({
                                  hearing_status: h.hearing_status === 'SCHEDULED' ? 'COMPLETED' : h.hearing_status,
                                  outcome: h.outcome || '',
                                  next_hearing_date: h.next_hearing_date ? h.next_hearing_date.split('T')[0] : '',
                                  remarks: h.remarks || ''
                                });
                                setShowOutcomeModal(true);
                              }}
                              className="px-2 py-1 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded text-[11px] font-medium"
                            >
                              Log Outcome
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: COURT ORDERS & DOCUMENTS */}
          {activeTab === 'documents' && (
            <div className="bg-white rounded-xl border border-[#D9E2E8] shadow-sm p-5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6 pb-4 border-b border-[#D9E2E8]">
                <div>
                  <h2 className="text-sm font-bold text-[#12304A]">Privileged Court Orders & Document Repository</h2>
                  <p className="text-xs text-[#667085]">Certified warrants, committal directives, bail orders, and appeal petitions.</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={docTypeFilter}
                    onChange={(e) => setDocTypeFilter(e.target.value)}
                    className="border border-[#D9E2E8] rounded-lg px-2.5 py-1 text-xs bg-white"
                  >
                    <option value="">All Document Types</option>
                    <option value="COURT_ORDER">Court Order</option>
                    <option value="BAIL_ORDER">Bail Order</option>
                    <option value="WARRANT">Warrant</option>
                    <option value="APPEAL">Appeal Petition</option>
                    <option value="CHARGE_SHEET">Charge Sheet</option>
                    <option value="VERDICT">Judicial Verdict</option>
                  </select>
                  <button
                    onClick={() => setShowDocModal(true)}
                    className="px-3 py-1 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold flex items-center gap-1"
                  >
                    <Plus size={13} /> Archive Document
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {documents.map((d) => (
                  <div key={d.document_id} className="p-4 rounded-xl border border-[#D9E2E8] bg-[#FAFCFD] hover:border-[#6FB8C8] transition-all">
                    <div className="flex justify-between items-start">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[#12304A]/10 text-[#12304A] flex items-center justify-center flex-shrink-0 mt-0.5">
                          <ScrollText size={18} />
                        </div>
                        <div>
                          <h3 className="font-bold text-xs text-[#12304A]">{d.title}</h3>
                          <div className="text-[11px] text-[#667085] mt-0.5">
                            Ref: <span className="font-mono font-medium text-[#1E5A7A]">{d.document_reference}</span> · Type: <span className="font-semibold">{d.document_type}</span>
                          </div>
                          <div className="text-[11px] text-[#667085] mt-1">
                            Inmate: <strong className="text-[#12304A]">{d.inmate_name}</strong> (ID #{d.inmate_id})
                            {d.case_number && ` · Case: ${d.case_number}`}
                          </div>
                          {d.remarks && (
                            <p className="text-[10px] text-[#64748B] bg-white p-1.5 rounded border border-[#E2E8F0] mt-2">
                              {d.remarks}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        d.verification_status === 'VERIFIED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {d.verification_status}
                      </span>
                    </div>

                    <div className="flex justify-between items-center mt-4 pt-3 border-t border-[#E5E7EB] text-[10px] text-[#667085]">
                      <span>Archived: {new Date(d.created_at).toLocaleDateString()}</span>
                      <button
                        onClick={() => handleDownloadDoc(d.document_id, d.original_name)}
                        className="inline-flex items-center gap-1 text-[#1E5A7A] hover:text-[#12304A] font-semibold text-xs"
                      >
                        <Download size={13} /> Certified Copy
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: SENTENCE & RELEASE INFORMATION */}
          {activeTab === 'sentences' && (
            <div className="bg-white rounded-xl border border-[#D9E2E8] shadow-sm p-5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6 pb-4 border-b border-[#D9E2E8]">
                <div>
                  <h2 className="text-sm font-bold text-[#12304A]">Certified Sentence & Legal Release Ledger</h2>
                  <p className="text-xs text-[#667085]">Verified judicial terms, committal orders, and calculated completion dates.</p>
                </div>
                <div className="relative max-w-xs w-full">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
                  <input
                    type="text"
                    placeholder="Search by inmate # or name..."
                    value={sentenceSearch}
                    onChange={(e) => setSentenceSearch(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') fetchTabData('sentences'); }}
                    className="w-full pl-8 pr-3 py-1 border border-[#D9E2E8] rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FAFCFD] border-b border-[#D9E2E8] font-semibold text-[#667085] uppercase">
                      <th className="px-4 py-3">Inmate</th>
                      <th className="px-4 py-3">Legal Status</th>
                      <th className="px-4 py-3">Sentence Directive</th>
                      <th className="px-4 py-3">Commenced Date</th>
                      <th className="px-4 py-3">Completion Date</th>
                      <th className="px-4 py-3">Court Order Ref</th>
                      <th className="px-4 py-3">Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F7F9]">
                    {sentences.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="text-center py-10 text-[#667085]">
                          No sentence records found.
                        </td>
                      </tr>
                    ) : (
                      sentences.map((s) => (
                        <tr key={s.inmate_id} className="hover:bg-[#FAFCFD]">
                          <td className="px-4 py-3">
                            <span className="font-semibold text-[#12304A] block">{s.full_name}</span>
                            <span className="font-mono text-[10px] text-[#667085]">ID: {s.inmate_number}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              s.legal_status === 'CONVICTED' ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {s.legal_status}
                            </span>
                          </td>
                          <td className="px-4 py-3 max-w-xs truncate" title={s.sentence_details || 'Term pending court verdict'}>
                            {s.sentence_details || 'Pending judicial adjudication'}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#12304A]">
                            {s.sentence_start_date ? new Date(s.sentence_start_date).toLocaleDateString('en-GB') : (s.admission_date ? new Date(s.admission_date).toLocaleDateString('en-GB') : '—')}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#12304A]">
                            {s.sentence_end_date ? new Date(s.sentence_end_date).toLocaleDateString('en-GB') : (s.sentence_completion_date ? new Date(s.sentence_completion_date).toLocaleDateString('en-GB') : 'Under Trial')}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#1E5A7A]">
                            {s.court_order_reference || (s.case_number ? `CASE-${s.case_number}` : 'VERIFIED-WARRANT')}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              <CheckCircle2 size={10} /> Certified
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: LEGAL AID & REPRESENTATION */}
          {activeTab === 'legalaid' && (
            <div className="bg-white rounded-xl border border-[#D9E2E8] shadow-sm p-5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6 pb-4 border-b border-[#D9E2E8]">
                <div>
                  <h2 className="text-sm font-bold text-[#12304A]">Privileged Legal Aid & Representation Ledger</h2>
                  <p className="text-xs text-[#667085]">Official legal counsel records, Legal Aid Commission appointments, and attorney-client privileges.</p>
                </div>
                <button
                  onClick={() => setShowRepModal(true)}
                  className="px-3 py-1 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold flex items-center gap-1"
                >
                  <Plus size={13} /> Assign Legal Counsel
                </button>
              </div>

              <div className="divide-y divide-[#F4F7F9]">
                {representations.map((r) => (
                  <div key={r.representation_id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#12304A] text-sm">{r.representative_name}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700">
                          {r.representation_type}
                        </span>
                        {r.bar_registration_number && (
                          <span className="font-mono text-[10px] text-[#667085] bg-gray-100 px-1.5 py-0.5 rounded">
                            {r.bar_registration_number}
                          </span>
                        )}
                      </div>
                      <div className="text-[#667085] mt-1">
                        Chambers/Org: <strong className="text-[#12304A]">{r.firm_organization || 'Independent Legal Chambers'}</strong>
                      </div>
                      <div className="text-[#667085] mt-0.5 flex flex-wrap gap-3">
                        <span>Representing Inmate: <strong className="text-[#12304A]">{r.inmate_name}</strong> (ID #{r.inmate_id})</span>
                        {r.contact_phone && <span>Phone: <span className="font-mono">{r.contact_phone}</span></span>}
                        {r.contact_email && <span>Email: {r.contact_email}</span>}
                      </div>
                      {r.consultation_notes && (
                        <div className="mt-2 text-[11px] text-[#1E3A8A] bg-blue-50/60 p-2 rounded border border-blue-100 max-w-2xl">
                          <strong className="block text-[10px] uppercase tracking-wider text-[#1E3A8A]">Privileged Consultation Log:</strong>
                          {r.consultation_notes}
                        </div>
                      )}
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className="block text-[10px] text-[#667085]">Appointed: {new Date(r.appointment_date).toLocaleDateString()}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 mt-1 inline-block">
                        {r.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: CASE UPDATES (CHRONOLOGICAL EVENT LOG) */}
          {activeTab === 'updates' && (
            <div className="bg-white rounded-xl border border-[#D9E2E8] shadow-sm p-5">
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#D9E2E8]">
                <div>
                  <h2 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
                    <Clock size={16} className="text-[#1E5A7A]" /> Legal Case Activity & Hearing Proceedings Ledger
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Chronological audit stream of court filings, hearing outcomes, judicial orders, and case entries.
                  </p>
                </div>
                <button
                  onClick={() => fetchTabData('updates')}
                  className="px-3 py-1.5 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw size={13} /> Refresh Ledger
                </button>
              </div>

              {caseUpdates.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#667085]">
                  <Clock size={32} className="mx-auto mb-2 text-[#94A3B8]" />
                  No legal activity events logged yet.
                </div>
              ) : (
                <div className="relative border-l-2 border-[#D9E2E8] ml-4 space-y-6 py-2">
                  {caseUpdates.map((ev, idx) => (
                    <div key={idx} className="relative pl-6">
                      {/* Timeline dot */}
                      <span className={`absolute -left-[9px] top-1.5 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center ${
                        ev.event_type === 'HEARING_OUTCOME'
                          ? 'bg-blue-600'
                          : ev.event_type === 'DOCUMENT_FILED'
                          ? 'bg-indigo-600'
                          : 'bg-emerald-600'
                      }`}></span>
                      <div className="bg-[#FAFCFD] border border-[#D9E2E8] rounded-xl p-4 shadow-sm hover:border-[#6FB8C8] transition-all">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              ev.event_type === 'HEARING_OUTCOME'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : ev.event_type === 'DOCUMENT_FILED'
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}>
                              {ev.event_type ? ev.event_type.replace('_', ' ') : 'EVENT'}
                            </span>
                            <span className="font-mono text-xs font-bold text-[#12304A]">
                              Case: {ev.case_number}
                            </span>
                            <span className="text-xs text-[#667085]">
                              · Inmate: <strong className="text-[#12304A]">{ev.inmate_name}</strong> ({ev.inmate_number})
                            </span>
                          </div>
                          <span className="text-[11px] font-mono text-[#667085]">
                            {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : ev.event_date}
                          </span>
                        </div>
                        <p className="text-xs text-[#12304A] font-medium leading-relaxed">
                          {ev.summary}
                        </p>
                        <div className="mt-2.5 pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-[11px] text-[#667085]">
                          <span>Status: <strong className="text-[#12304A]">{ev.status}</strong></span>
                          <button
                            onClick={() => {
                              setCaseSearch(ev.case_number);
                              handleTabChange('cases');
                            }}
                            className="text-[#1E5A7A] hover:underline font-semibold"
                          >
                            View Case Record →
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: TASKS */}
          {activeTab === 'tasks' && (
            <div className="bg-white rounded-xl border border-[#D9E2E8] shadow-sm p-5">
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#D9E2E8]">
                <div>
                  <h2 className="text-sm font-bold text-[#12304A]">Pending Legal & Production Directives</h2>
                  <p className="text-xs text-[#667085]">Official compliance tasks, court order verifications, and hearing briefs.</p>
                </div>
              </div>

              <div className="space-y-2.5">
                {tasks.map((t) => (
                  <div key={t.task_id} className="p-3 rounded-lg border border-[#D9E2E8] bg-[#FAFCFD] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={t.status === 'COMPLETED'}
                        onChange={() => handleToggleTask(t.task_id, t.status)}
                        className="rounded border-gray-300 text-[#12304A] focus:ring-[#6FB8C8] cursor-pointer"
                      />
                      <div>
                        <div className={`font-semibold ${t.status === 'COMPLETED' ? 'line-through text-gray-400' : 'text-[#12304A]'}`}>
                          {t.title}
                        </div>
                        <div className="text-[#667085] text-[11px] mt-0.5">{t.description}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {t.due_date && (
                        <span className="font-mono text-[10px] text-[#667085]">
                          Due: {new Date(t.due_date).toLocaleDateString()}
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        t.priority === 'HIGH' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {t.priority}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: REPORTS */}
          {activeTab === 'reports' && (
            <div className="bg-white rounded-xl border border-[#D9E2E8] shadow-sm p-5">
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#D9E2E8]">
                <div>
                  <h2 className="text-sm font-bold text-[#12304A]">Correctional Legal Affairs Reports</h2>
                  <p className="text-xs text-[#667085]">Generate official institutional summaries and judicial audit figures.</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={reportType}
                    onChange={(e) => {
                      setReportType(e.target.value);
                      legalApi.getReports({ type: e.target.value }).then(r => setReportData(r.data.data));
                    }}
                    className="border border-[#D9E2E8] rounded-lg px-2.5 py-1 text-xs bg-white"
                  >
                    <option value="CASES_BY_STATUS">Legal Cases by Status</option>
                    <option value="UPCOMING_HEARINGS">Upcoming Court Hearings Schedule</option>
                    <option value="COURT_ORDERS">Court Orders & Warrants Summary</option>
                  </select>
                </div>
              </div>

              {reportData && (
                <div className="p-4 bg-[#FAFCFD] rounded-xl border border-[#D9E2E8]">
                  <h3 className="font-bold text-xs text-[#12304A] mb-3 uppercase tracking-wider">
                    Report Type: {reportData.reportType || reportType}
                  </h3>
                  <div className="text-xs text-[#667085] mb-4">
                    Generated on: {reportData.generatedAt ? new Date(reportData.generatedAt).toLocaleString() : new Date().toLocaleString()}
                  </div>

                  {Array.isArray(reportData.data) ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-white border-b border-[#D9E2E8] text-[#667085] font-semibold">
                            {Object.keys(reportData.data[0] || {}).map(k => (
                              <th key={k} className="px-3 py-2 capitalize">{k.replace(/_/g, ' ')}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E7EB]">
                          {reportData.data.map((row, idx) => (
                            <tr key={idx} className="hover:bg-white">
                              {Object.values(row).map((val, cIdx) => (
                                <td key={cIdx} className="px-3 py-2">{String(val)}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {Object.entries(reportData).map(([k, v]) => (
                        <div key={k} className="p-3 bg-white rounded-lg border border-[#D9E2E8]">
                          <span className="text-[10px] text-[#667085] uppercase tracking-wider block">{k.replace(/([A-Z])/g, ' $1')}</span>
                          <span className="text-lg font-bold text-[#12304A]">{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="bg-white rounded-xl border border-[#D9E2E8] shadow-sm p-5">
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#D9E2E8]">
                <div>
                  <h2 className="text-sm font-bold text-[#12304A]">Legal & Judicial Notifications</h2>
                  <p className="text-xs text-[#667085]">Timely alerts for hearing productions, court orders, and counsel appointments.</p>
                </div>
              </div>

              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.notification_id}
                    className={`p-4 rounded-xl border text-xs transition-colors flex items-start justify-between ${
                      n.is_read ? 'bg-white border-[#E2E8F0] opacity-80' : 'bg-blue-50/40 border-blue-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#12304A]">{n.title}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-700">
                          {n.type}
                        </span>
                      </div>
                      <p className="text-[#667085] mt-1">{n.message}</p>
                      <span className="text-[10px] text-[#94A3B8] font-mono mt-2 block">
                        {new Date(n.created_at).toLocaleString()}
                      </span>
                    </div>
                    {!n.is_read && (
                      <button
                        onClick={() => handleMarkNotification(n.notification_id)}
                        className="text-xs font-semibold text-[#1E5A7A] hover:underline whitespace-nowrap"
                      >
                        Mark as Read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* MODAL 1: REGISTER LEGAL CASE */}
      {showCaseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#D9E2E8]">
              <h3 className="font-bold text-base text-[#12304A] flex items-center gap-2">
                <Scale size={18} className="text-[#1E5A7A]" /> Register New Legal Case
              </h3>
              <button onClick={() => setShowCaseModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateCase} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Inmate ID *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 1"
                    value={newCase.inmate_id}
                    onChange={(e) => setNewCase({ ...newCase, inmate_id: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Case Reference # *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. HC-COL-2026-902"
                    value={newCase.case_number}
                    onChange={(e) => setNewCase({ ...newCase, case_number: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Court Name *</label>
                  <input
                    type="text"
                    required
                    value={newCase.court_name}
                    onChange={(e) => setNewCase({ ...newCase, court_name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Court Location</label>
                  <input
                    type="text"
                    value={newCase.court_location}
                    onChange={(e) => setNewCase({ ...newCase, court_location: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Offence / Legal Indictment *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Charges under Penal Code Sec 380"
                  value={newCase.offence}
                  onChange={(e) => setNewCase({ ...newCase, offence: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Case Status</label>
                  <select
                    value={newCase.case_status}
                    onChange={(e) => setNewCase({ ...newCase, case_status: e.target.value })}
                    className="w-full px-2.5 py-2 border border-[#D9E2E8] rounded-lg"
                  >
                    <option value="OPEN">Open</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="PENDING_HEARING">Pending Hearing</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Priority</label>
                  <select
                    value={newCase.priority}
                    onChange={(e) => setNewCase({ ...newCase, priority: e.target.value })}
                    className="w-full px-2.5 py-2 border border-[#D9E2E8] rounded-lg"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Next Hearing Date</label>
                  <input
                    type="date"
                    value={newCase.next_hearing_date}
                    onChange={(e) => setNewCase({ ...newCase, next_hearing_date: e.target.value })}
                    className="w-full px-2.5 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E2E8]">
                <button
                  type="button"
                  onClick={() => setShowCaseModal(false)}
                  className="px-4 py-2 border border-[#D9E2E8] rounded-lg font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-semibold"
                >
                  Register Case File
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SCHEDULE COURT HEARING */}
      {showHearingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#D9E2E8]">
              <h3 className="font-bold text-base text-[#12304A] flex items-center gap-2">
                <Calendar size={18} className="text-[#1E5A7A]" /> Schedule Court Hearing
              </h3>
              <button onClick={() => setShowHearingModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleScheduleHearing} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Case ID *</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 1"
                  value={newHearing.case_id}
                  onChange={(e) => setNewHearing({ ...newHearing, case_id: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Hearing Date *</label>
                  <input
                    type="date"
                    required
                    value={newHearing.hearing_date}
                    onChange={(e) => setNewHearing({ ...newHearing, hearing_date: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Hearing Time</label>
                  <input
                    type="time"
                    value={newHearing.hearing_time}
                    onChange={(e) => setNewHearing({ ...newHearing, hearing_time: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Court Name *</label>
                  <input
                    type="text"
                    required
                    value={newHearing.court_name}
                    onChange={(e) => setNewHearing({ ...newHearing, court_name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Court Room</label>
                  <input
                    type="text"
                    value={newHearing.court_room}
                    onChange={(e) => setNewHearing({ ...newHearing, court_room: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Hearing Type</label>
                  <select
                    value={newHearing.hearing_type}
                    onChange={(e) => setNewHearing({ ...newHearing, hearing_type: e.target.value })}
                    className="w-full px-2.5 py-2 border border-[#D9E2E8] rounded-lg"
                  >
                    <option value="TRIAL">Trial</option>
                    <option value="BAIL_APPLICATION">Bail Application</option>
                    <option value="APPEAL">Appeal Hearing</option>
                    <option value="REMAND_EXTENSION">Remand Extension</option>
                    <option value="SENTENCING">Sentencing</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Presiding Judge</label>
                  <input
                    type="text"
                    placeholder="e.g. Hon. Justice K. M. Senanayake"
                    value={newHearing.judge_name}
                    onChange={(e) => setNewHearing({ ...newHearing, judge_name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E2E8]">
                <button
                  type="button"
                  onClick={() => setShowHearingModal(false)}
                  className="px-4 py-2 border border-[#D9E2E8] rounded-lg font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-semibold"
                >
                  Confirm Hearing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: LOG HEARING OUTCOME */}
      {showOutcomeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#D9E2E8]">
              <h3 className="font-bold text-base text-[#12304A] flex items-center gap-2">
                <FileCheck size={18} className="text-[#1E5A7A]" /> Log Hearing Outcome
              </h3>
              <button onClick={() => setShowOutcomeModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleRecordOutcome} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Hearing Status</label>
                <select
                  value={outcomeData.hearing_status}
                  onChange={(e) => setOutcomeData({ ...outcomeData, hearing_status: e.target.value })}
                  className="w-full px-2.5 py-2 border border-[#D9E2E8] rounded-lg"
                >
                  <option value="COMPLETED">Completed</option>
                  <option value="POSTPONED">Postponed</option>
                  <option value="AWAITING_OUTCOME">Awaiting Outcome</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Official Judicial Outcome *</label>
                <textarea
                  rows="3"
                  required
                  placeholder="Record summary of evidence, judicial orders, bail verdict, or adjournment directive..."
                  value={outcomeData.outcome}
                  onChange={(e) => setOutcomeData({ ...outcomeData, outcome: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Next Hearing Date (If Adjourned)</label>
                <input
                  type="date"
                  value={outcomeData.next_hearing_date}
                  onChange={(e) => setOutcomeData({ ...outcomeData, next_hearing_date: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E2E8]">
                <button
                  type="button"
                  onClick={() => setShowOutcomeModal(false)}
                  className="px-4 py-2 border border-[#D9E2E8] rounded-lg font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-semibold"
                >
                  Save Proceeding
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: UPLOAD COURT DOCUMENT */}
      {showDocModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#D9E2E8]">
              <h3 className="font-bold text-base text-[#12304A] flex items-center gap-2">
                <ScrollText size={18} className="text-[#1E5A7A]" /> Archive Court Document
              </h3>
              <button onClick={() => setShowDocModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUploadDocument} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Inmate ID *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 1"
                    value={newDoc.inmate_id}
                    onChange={(e) => setNewDoc({ ...newDoc, inmate_id: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Case ID (Optional)</label>
                  <input
                    type="number"
                    placeholder="e.g. 1"
                    value={newDoc.case_id}
                    onChange={(e) => setNewDoc({ ...newDoc, case_id: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Document Type *</label>
                  <select
                    value={newDoc.document_type}
                    onChange={(e) => setNewDoc({ ...newDoc, document_type: e.target.value })}
                    className="w-full px-2.5 py-2 border border-[#D9E2E8] rounded-lg"
                  >
                    <option value="COURT_ORDER">Court Order</option>
                    <option value="BAIL_ORDER">Bail Order</option>
                    <option value="WARRANT">Fiscal / Committal Warrant</option>
                    <option value="APPEAL">Appeal Petition</option>
                    <option value="CHARGE_SHEET">Indictment / Charge Sheet</option>
                    <option value="VERDICT">Judicial Verdict</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Verification Status</label>
                  <select
                    value={newDoc.verification_status}
                    onChange={(e) => setNewDoc({ ...newDoc, verification_status: e.target.value })}
                    className="w-full px-2.5 py-2 border border-[#D9E2E8] rounded-lg"
                  >
                    <option value="VERIFIED">Verified / Certified</option>
                    <option value="PENDING_REVIEW">Pending Legal Review</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Document Title / Headline *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Production Warrant - HC/COL/891"
                  value={newDoc.title}
                  onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Remarks & Registry Notes</label>
                <textarea
                  rows="2"
                  placeholder="Certified copy details, seal verifications..."
                  value={newDoc.remarks}
                  onChange={(e) => setNewDoc({ ...newDoc, remarks: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E2E8]">
                <button
                  type="button"
                  onClick={() => setShowDocModal(false)}
                  className="px-4 py-2 border border-[#D9E2E8] rounded-lg font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-semibold"
                >
                  Archive Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: ASSIGN LEGAL COUNSEL */}
      {showRepModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#D9E2E8]">
              <h3 className="font-bold text-base text-[#12304A] flex items-center gap-2">
                <FileCheck size={18} className="text-[#1E5A7A]" /> Assign Legal Counsel & Aid
              </h3>
              <button onClick={() => setShowRepModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAssignRepresentation} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Inmate ID *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 1"
                    value={newRep.inmate_id}
                    onChange={(e) => setNewRep({ ...newRep, inmate_id: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Case ID (Optional)</label>
                  <input
                    type="number"
                    placeholder="e.g. 1"
                    value={newRep.case_id}
                    onChange={(e) => setNewRep({ ...newRep, case_id: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Representative Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kumari Ratnayake, AAL"
                    value={newRep.representative_name}
                    onChange={(e) => setNewRep({ ...newRep, representative_name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Representation Type</label>
                  <select
                    value={newRep.representation_type}
                    onChange={(e) => setNewRep({ ...newRep, representation_type: e.target.value })}
                    className="w-full px-2.5 py-2 border border-[#D9E2E8] rounded-lg"
                  >
                    <option value="STATE_LEGAL_AID">State Legal Aid Commission</option>
                    <option value="PRIVATE_COUNSEL">Private Retained Counsel</option>
                    <option value="PUBLIC_DEFENDER">Public Defender</option>
                    <option value="DUTY_COUNSEL">Duty Counsel</option>
                    <option value="PRO_BONO">Pro Bono Advocate</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Firm / Organization</label>
                  <input
                    type="text"
                    placeholder="e.g. Legal Aid Commission of Sri Lanka"
                    value={newRep.firm_organization}
                    onChange={(e) => setNewRep({ ...newRep, firm_organization: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Bar Registration #</label>
                  <input
                    type="text"
                    placeholder="e.g. SC/BAR/3421"
                    value={newRep.bar_registration_number}
                    onChange={(e) => setNewRep({ ...newRep, bar_registration_number: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="e.g. 0714567890"
                    value={newRep.contact_phone}
                    onChange={(e) => setNewRep({ ...newRep, contact_phone: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Contact Email</label>
                  <input
                    type="email"
                    placeholder="counsel@legalaid.gov.lk"
                    value={newRep.contact_email}
                    onChange={(e) => setNewRep({ ...newRep, contact_email: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Privileged Consultation Notes</label>
                <textarea
                  rows="2"
                  placeholder="Confidential attorney-client notes..."
                  value={newRep.consultation_notes}
                  onChange={(e) => setNewRep({ ...newRep, consultation_notes: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E2E8]">
                <button
                  type="button"
                  onClick={() => setShowRepModal(false)}
                  className="px-4 py-2 border border-[#D9E2E8] rounded-lg font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-semibold"
                >
                  Establish Representation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: CASE DOSSIER FULL VIEW */}
      {selectedCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-[#D9E2E8]">
              <div>
                <span className="font-mono text-sm font-bold text-[#1E5A7A]">{selectedCase.case_number}</span>
                <h3 className="text-base font-bold text-[#12304A]">{selectedCase.offence}</h3>
              </div>
              <button onClick={() => setSelectedCase(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 bg-[#FAFCFD] p-3 rounded-xl border border-[#D9E2E8] mb-4">
              <div>
                <span className="text-[#667085] block">Inmate Client:</span>
                <strong className="text-[#12304A] text-sm">{selectedCase.inmate_name}</strong>
                <span className="font-mono text-[10px] text-[#667085] block">Inmate #{selectedCase.inmate_number} · NIC: {selectedCase.NIC || 'On Record'}</span>
              </div>
              <div>
                <span className="text-[#667085] block">Court Jurisdiction:</span>
                <strong className="text-[#12304A]">{selectedCase.court_name}</strong>
                <span className="text-[10px] text-[#667085] block">{selectedCase.court_location}</span>
              </div>
              <div>
                <span className="text-[#667085] block">Legal Status / Priority:</span>
                <span className="font-semibold text-[#12304A]">{selectedCase.legal_status}</span> · <span className="font-bold text-red-700">{selectedCase.priority}</span>
              </div>
              <div>
                <span className="text-[#667085] block">Prosecuting Authority:</span>
                <span className="text-[#12304A]">{selectedCase.prosecuting_agency || 'State Police'}</span>
              </div>
            </div>

            {selectedCase.case_description && (
              <div className="mb-4">
                <h4 className="font-bold text-[#12304A] mb-1">Case Particulars:</h4>
                <p className="text-[#64748B] bg-white p-2.5 rounded-lg border border-[#E2E8F0]">{selectedCase.case_description}</p>
              </div>
            )}

            {/* Hearings on Case */}
            <div className="mb-4">
              <h4 className="font-bold text-[#12304A] mb-2 flex items-center gap-1.5">
                <Calendar size={14} className="text-[#1E5A7A]" /> Hearing History & Upcoming Dates ({selectedCase.hearings?.length || 0}):
              </h4>
              <div className="divide-y divide-[#F4F7F9] border border-[#D9E2E8] rounded-xl overflow-hidden">
                {selectedCase.hearings?.map((h) => (
                  <div key={h.hearing_id} className="p-2.5 bg-[#FAFCFD] flex justify-between items-center text-[11px]">
                    <div>
                      <span className="font-mono font-bold text-[#12304A]">{new Date(h.hearing_date).toLocaleDateString()} at {h.hearing_time}</span>
                      <span className="text-[#667085] ml-2">({h.hearing_type})</span>
                      {h.outcome && <p className="text-[#64748B] mt-0.5">Outcome: {h.outcome}</p>}
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700">{h.hearing_status}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-[#D9E2E8]">
              <button
                onClick={() => setSelectedCase(null)}
                className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold text-xs"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
