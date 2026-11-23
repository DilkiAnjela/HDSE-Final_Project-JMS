import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../components/layout/DashboardLayout';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { officerApi } from '../api/officerApi';
import {
  Users, Shield, AlertTriangle, UserCheck, Calendar,
  Building2, ArrowRightLeft, Clock, Search, Plus,
  CheckCircle2, RefreshCw, AlertCircle, FileText,
  MapPin, Phone, Lock, Eye, Check, X, ShieldAlert,
  Award, BarChart3, Bell, UserPlus, ClipboardCheck,
  Printer, Download, Filter, ChevronLeft, ChevronRight,
  User as UserIcon, Send, CheckSquare
} from 'lucide-react';

export default function OfficerDashboard() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(tabFromUrl);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Sync tab with URL
  useEffect(() => {
    const t = searchParams.get('tab') || 'overview';
    setActiveTab(t);
  }, [searchParams]);

  const switchTab = (tabKey) => {
    setActiveTab(tabKey);
    setSearchParams(tabKey === 'overview' ? {} : { tab: tabKey });
  };

  // 1. Operational Stats (8 Database Cards)
  const [stats, setStats] = useState({
    totalPrisoners: 0,
    newAdmissionsToday: 0,
    releasesToday: 0,
    availableCells: 0,
    availableCapacity: 0,
    totalCells: 0,
    pendingTransfers: 0,
    todayVisitors: 0,
    activeIncidents: 0,
    pendingTasks: 0
  });

  // 2. Institutional Overview
  const [overview, setOverview] = useState({
    institution: {
      prison_id: 1,
      prison_code: 'PRIS-WEL-01',
      prison_name: 'Welikada Maximum Security Prison',
      prison_type: 'Maximum Security',
      district: 'Colombo'
    },
    currentShift: 'MORNING',
    recentAdmissions: [],
    pendingTransfers: [],
    recentIncidents: [],
    recentVisits: []
  });

  // Prisoners & Records State
  const [prisoners, setPrisoners] = useState([]);
  const [prisonerSearch, setPrisonerSearch] = useState('');
  const [prisonerStatus, setPrisonerStatus] = useState('');
  const [prisonerCategory, setPrisonerCategory] = useState('');
  const [prisonerBlock, setPrisonerBlock] = useState('');
  const [prisonerPagination, setPrisonerPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [selectedPrisonerDossier, setSelectedPrisonerDossier] = useState(null);
  const [loadingDossier, setLoadingDossier] = useState(false);

  // Cells State
  const [cells, setCells] = useState([]);

  // Roll Call State
  const [rollCallRecords, setRollCallRecords] = useState([]);
  const [rollCallDate, setRollCallDate] = useState(new Date().toISOString().split('T')[0]);
  const [rollCallShift, setRollCallShift] = useState('MORNING');
  const [savingRollCall, setSavingRollCall] = useState(false);

  // Incidents State
  const [incidents, setIncidents] = useState([]);

  // Transfers State
  const [transfers, setTransfers] = useState([]);

  // Visitors State
  const [visitors, setVisitors] = useState([]);

  // Tasks & Notifications State
  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Rehabilitation State
  const [rehabData, setRehabData] = useState({ programs: [], enrollments: [] });

  // Operational Reports State
  const [reportType, setReportType] = useState('ROLL_CALL_SUMMARY');
  const [reportData, setReportData] = useState(null);
  const [generatingReport, setGeneratingReport] = useState(false);

  // Modals State
  const [showAdmissionModal, setShowAdmissionModal] = useState(false);
  const [admissionForm, setAdmissionForm] = useState({
    first_name: '',
    last_name: '',
    NIC: '',
    date_of_birth: '1995-01-01',
    gender: 'MALE',
    nationality: 'Sri Lankan',
    admission_date: new Date().toISOString().split('T')[0],
    admission_time: '10:00:00',
    admission_type: 'NEW_COURT_COMMITTAL',
    legal_status: 'REMAND',
    court_name: 'Chief Magistrate Court Colombo',
    case_number: 'MC-COL-2026-900',
    cell_id: '',
    offense: 'Suspected Robbery',
    next_of_kin_name: '',
    next_of_kin_phone: '',
    remarks: 'Admitted under judicial remand committal warrant'
  });
  const [submittingAdmission, setSubmittingAdmission] = useState(false);

  const [showIncidentModal, setShowIncidentModal] = useState(false);
  const [newIncident, setNewIncident] = useState({
    incident_type: 'Physical Altercation',
    severity: 'MEDIUM',
    location: 'Block A Corridor',
    incident_date: new Date().toISOString().split('T')[0],
    incident_time: '14:30:00',
    inmate_id: '',
    description: '',
    action_taken: 'Separated immediately; warning issued.'
  });
  const [submittingIncident, setSubmittingIncident] = useState(false);

  const [showVisitorModal, setShowVisitorModal] = useState(false);
  const [newVisitor, setNewVisitor] = useState({
    visitor_name: '',
    id_type: 'NIC',
    id_number: '',
    phone: '',
    inmate_id: '',
    relationship: 'Family',
    visit_type: 'Family Visit',
    visit_date: new Date().toISOString().split('T')[0],
    visit_time: '11:00:00'
  });
  const [submittingVisitor, setSubmittingVisitor] = useState(false);

  const [showTransferModal, setShowTransferModal] = useState(false);
  const [newTransfer, setNewTransfer] = useState({
    inmate_id: '',
    to_prison_id: 2,
    transfer_reason: 'Court Appearance Production',
    priority: 'HIGH',
    remarks: 'Escort required with armed personnel'
  });
  const [submittingTransfer, setSubmittingTransfer] = useState(false);

  // Initial Data Fetching
  const fetchDashboardData = useCallback(async () => {
    try {
      const [statsRes, overviewRes] = await Promise.all([
        officerApi.getStatistics().catch(() => ({ data: { success: false } })),
        officerApi.getOverview().catch(() => ({ data: { success: false } }))
      ]);

      if (statsRes.data?.success) {
        setStats(statsRes.data.data);
      }
      if (overviewRes.data?.success) {
        setOverview(overviewRes.data.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load live operational statistics');
    }
  }, []);

  const fetchTabData = useCallback(async (tab) => {
    try {
      if (tab === 'prisoners' || tab === 'records') {
        const res = await officerApi.getPrisoners({
          search: prisonerSearch,
          status: prisonerStatus,
          category: prisonerCategory,
          block: prisonerBlock,
          page: prisonerPagination.page,
          limit: prisonerPagination.limit
        });
        if (res.data?.success) {
          setPrisoners(res.data.data || []);
          if (res.data.pagination) setPrisonerPagination(res.data.pagination);
        }
      } else if (tab === 'cells') {
        const res = await officerApi.getCells();
        if (res.data?.success) setCells(res.data.data || []);
      } else if (tab === 'rollcall') {
        const res = await officerApi.getRollCall({ date: rollCallDate, shift: rollCallShift });
        if (res.data?.success) {
          setRollCallRecords(res.data.data?.records || []);
        }
      } else if (tab === 'incidents') {
        const res = await officerApi.getIncidents();
        if (res.data?.success) setIncidents(res.data.data || []);
      } else if (tab === 'transfers') {
        const res = await officerApi.getTransfers();
        if (res.data?.success) setTransfers(res.data.data || []);
      } else if (tab === 'visitors') {
        const res = await officerApi.getVisitors();
        if (res.data?.success) setVisitors(res.data.data || []);
      } else if (tab === 'tasks') {
        const res = await officerApi.getTasks();
        if (res.data?.success) setTasks(res.data.data || []);
      } else if (tab === 'notifications') {
        const res = await officerApi.getNotifications();
        if (res.data?.success) setNotifications(res.data.data || []);
      } else if (tab === 'rehabilitation') {
        const res = await officerApi.getRehabilitation();
        if (res.data?.success) setRehabData(res.data.data || { programs: [], enrollments: [] });
      } else if (tab === 'reports') {
        const res = await officerApi.getReports({ reportType });
        if (res.data?.success) setReportData(res.data.data);
      }
    } catch (err) {
      setError(err.message || `Failed to fetch data for ${tab}`);
    }
  }, [prisonerSearch, prisonerStatus, prisonerCategory, prisonerBlock, prisonerPagination.page, prisonerPagination.limit, rollCallDate, rollCallShift, reportType]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchDashboardData().finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, [fetchDashboardData]);

  useEffect(() => {
    if (activeTab !== 'overview') {
      fetchTabData(activeTab);
    }
  }, [activeTab, fetchTabData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError('');
    setSuccess('');
    await Promise.all([fetchDashboardData(), fetchTabData(activeTab)]);
    setRefreshing(false);
  };

  // Prisoner Dossier Modal Loader
  const handleOpenDossier = async (inmateId) => {
    setLoadingDossier(true);
    try {
      const res = await officerApi.getPrisonerById(inmateId);
      if (res.data?.success) {
        setSelectedPrisonerDossier(res.data.data);
      }
    } catch (err) {
      setError('Failed to retrieve prisoner dossier: ' + err.message);
    } finally {
      setLoadingDossier(false);
    }
  };

  // Roll Call Attendance Status Toggle
  const handleRollCallStatusChange = (index, status) => {
    setRollCallRecords(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], attendance_status: status };
      return updated;
    });
  };

  const handleRollCallRemarksChange = (index, remarks) => {
    setRollCallRecords(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], remarks };
      return updated;
    });
  };

  const handleSaveRollCall = async () => {
    setSavingRollCall(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        roll_call_date: rollCallDate,
        shift: rollCallShift,
        records: rollCallRecords.map(r => ({
          inmate_id: r.inmate_id,
          cell_id: r.cell_id,
          attendance_status: r.attendance_status || 'PRESENT',
          remarks: r.remarks || ''
        }))
      };
      const res = await officerApi.saveRollCall(payload);
      if (res.data?.success) {
        setSuccess('Daily roll call muster verified and saved successfully.');
        fetchDashboardData();
      }
    } catch (err) {
      setError(err.message || 'Failed to save roll call record.');
    } finally {
      setSavingRollCall(false);
    }
  };

  // Task Status Toggle
  const handleToggleTask = async (taskId, currentStatus) => {
    const nextStatus = currentStatus === 'COMPLETED' ? 'PENDING' : currentStatus === 'PENDING' ? 'IN_PROGRESS' : 'COMPLETED';
    try {
      await officerApi.updateTaskStatus(taskId, nextStatus);
      setTasks(prev => prev.map(t => t.task_id === taskId ? { ...t, status: nextStatus } : t));
      setSuccess('Task status updated.');
      fetchDashboardData();
    } catch (err) {
      setError('Failed to update task: ' + err.message);
    }
  };

  // Notification Mark Read
  const handleMarkNotificationRead = async (notifId) => {
    try {
      await officerApi.markNotificationRead(notifId);
      setNotifications(prev => prev.map(n => n.notification_id === notifId ? { ...n, is_read: 1 } : n));
    } catch (err) {
      console.warn('Notification mark read failed:', err.message);
    }
  };

  // Submit Admission
  const handleSubmitAdmission = async (e) => {
    e.preventDefault();
    setSubmittingAdmission(true);
    setError('');
    try {
      const res = await officerApi.registerPrisoner(admissionForm);
      if (res.data?.success) {
        setSuccess(`Prisoner admitted successfully. Inmate Number: ${res.data.data?.inmate?.inmate_number || 'Generated'}`);
        setShowAdmissionModal(false);
        fetchDashboardData();
        if (activeTab === 'prisoners' || activeTab === 'records') fetchTabData('prisoners');
      }
    } catch (err) {
      setError('Admission registration failed: ' + err.message);
    } finally {
      setSubmittingAdmission(false);
    }
  };

  // Submit Incident
  const handleSubmitIncident = async (e) => {
    e.preventDefault();
    setSubmittingIncident(true);
    setError('');
    try {
      const res = await officerApi.createIncident(newIncident);
      if (res.data?.success) {
        setSuccess('Security incident logged and escalated to warden log.');
        setShowIncidentModal(false);
        fetchDashboardData();
        if (activeTab === 'incidents') fetchTabData('incidents');
      }
    } catch (err) {
      setError('Failed to log incident: ' + err.message);
    } finally {
      setSubmittingIncident(false);
    }
  };

  // Submit Visitor
  const handleSubmitVisitor = async (e) => {
    e.preventDefault();
    setSubmittingVisitor(true);
    setError('');
    try {
      const res = await officerApi.registerVisitor(newVisitor);
      if (res.data?.success) {
        setSuccess('Visitor pass issued and scheduled visit recorded.');
        setShowVisitorModal(false);
        fetchDashboardData();
        if (activeTab === 'visitors') fetchTabData('visitors');
      }
    } catch (err) {
      setError('Failed to register visitor: ' + err.message);
    } finally {
      setSubmittingVisitor(false);
    }
  };

  // Submit Transfer
  const handleSubmitTransfer = async (e) => {
    e.preventDefault();
    setSubmittingTransfer(true);
    setError('');
    try {
      const res = await officerApi.requestTransfer(newTransfer);
      if (res.data?.success) {
        setSuccess('Inter-prison transfer request logged for superintendent review.');
        setShowTransferModal(false);
        fetchDashboardData();
        if (activeTab === 'transfers') fetchTabData('transfers');
      }
    } catch (err) {
      setError('Failed to submit transfer request: ' + err.message);
    } finally {
      setSubmittingTransfer(false);
    }
  };

  // Report Generator
  const handleGenerateReport = async (type) => {
    setReportType(type);
    setGeneratingReport(true);
    setError('');
    try {
      const res = await officerApi.getReports({ reportType: type });
      if (res.data?.success) setReportData(res.data.data);
    } catch (err) {
      setError('Failed to generate report: ' + err.message);
    } finally {
      setGeneratingReport(false);
    }
  };

  const currentDateFormatted = useMemo(() => {
    return new Date().toLocaleDateString('en-GB', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }, []);

  return (
    <DashboardLayout>
      {/* 1. WELCOME SECTION (Section 5) */}
      <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 mb-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#12304A]/5 border border-[#12304A]/10 text-xs font-semibold text-[#12304A] mb-2">
              <Shield size={14} className="text-[#6FB8C8]" />
              Department of Prisons &mdash; Custodial Operations
            </div>
            <h1 className="text-2xl font-bold text-[#12304A] tracking-tight">
              Welcome back, {user?.fullName || 'Prison Officer'}
            </h1>
            <p className="text-sm text-[#667085] mt-0.5">
              Here is your prison operations overview for today.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Institution Badge */}
            <div className="px-3 py-2 rounded-xl bg-[#F4F7F9] border border-[#D9E2E8] text-right">
              <div className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">Facility</div>
              <div className="text-xs font-bold text-[#12304A] flex items-center gap-1.5 justify-end">
                <Building2 size={13} className="text-[#6FB8C8]" />
                {overview.institution?.prison_name || 'Welikada Maximum Security Prison'}
              </div>
            </div>

            {/* Shift & Staff ID Badge */}
            <div className="px-3 py-2 rounded-xl bg-[#F4F7F9] border border-[#D9E2E8] text-right">
              <div className="text-[11px] font-semibold text-[#667085] uppercase tracking-wider">Active Shift</div>
              <div className="text-xs font-bold text-[#12304A] flex items-center gap-1.5 justify-end">
                <Clock size={13} className="text-amber-600" />
                {overview.currentShift || 'MORNING'} SHIFT &middot; ID: {user?.staffNumber || 'PO-8001'}
              </div>
            </div>

            {/* Refresh Button */}
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2.5 rounded-xl border border-[#D9E2E8] bg-white text-[#12304A] hover:bg-[#F4F7F9] hover:border-[#6FB8C8] transition-colors shadow-sm disabled:opacity-50"
              title="Refresh operational data"
            >
              <RefreshCw size={17} className={refreshing ? 'animate-spin text-[#1E5A7A]' : ''} />
            </button>
          </div>
        </div>

        <div className="mt-4 pt-3.5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between text-xs text-[#667085]">
          <div className="flex items-center gap-2">
            <Calendar size={13} className="text-[#6FB8C8]" />
            <span>{currentDateFormatted}</span>
          </div>
          <div className="flex items-center gap-3">
            <span>Designation: <strong className="text-[#12304A]">{user?.designation || 'Prison Officer'}</strong></span>
            <span>&bull;</span>
            <span>Status: <strong className="text-emerald-700">ON DUTY</strong></span>
          </div>
        </div>
      </div>

      {/* Alert Messages */}
      {error && (
        <div className="flex items-center justify-between gap-2.5 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm mb-6 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-red-500 hover:text-red-700"><X size={16} /></button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between gap-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl text-sm mb-6 shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="flex-shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess('')} className="text-emerald-500 hover:text-emerald-700"><X size={16} /></button>
        </div>
      )}

      {/* 2. DASHBOARD STATISTICS CARDS (Section 6 - 8 Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Card 1: Total Prisoners */}
        <div 
          onClick={() => switchTab('prisoners')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] cursor-pointer transition-all hover:shadow"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider">1. Total Prisoners</span>
            <div className="w-8 h-8 rounded-lg bg-[#12304A]/10 text-[#12304A] flex items-center justify-center">
              <Users size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.totalPrisoners ?? 0}
          </div>
          <div className="text-[11px] text-[#667085] mt-1 flex items-center gap-1">
            <span className="text-emerald-600 font-semibold">Active in custody</span> in facility
          </div>
        </div>

        {/* Card 2: New Admissions */}
        <div 
          onClick={() => setShowAdmissionModal(true)}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] cursor-pointer transition-all hover:shadow"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider">2. New Admissions</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <UserPlus size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.newAdmissionsToday ?? 0}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            Admitted today under committal
          </div>
        </div>

        {/* Card 3: Released Prisoners */}
        <div className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider">3. Released Prisoners</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.releasesToday ?? 0}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            Released today on completion
          </div>
        </div>

        {/* Card 4: Available Accommodation */}
        <div 
          onClick={() => switchTab('cells')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] cursor-pointer transition-all hover:shadow"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider">4. Available Cells</span>
            <div className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-700 flex items-center justify-center">
              <Building2 size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.availableCells ?? 0}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            {stats.availableCapacity ?? 0} vacant bed slots
          </div>
        </div>

        {/* Card 5: Pending Transfers */}
        <div 
          onClick={() => switchTab('transfers')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] cursor-pointer transition-all hover:shadow"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider">5. Pending Transfers</span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <ArrowRightLeft size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.pendingTransfers ?? 0}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            Awaiting escort or approval
          </div>
        </div>

        {/* Card 6: Today's Visitors */}
        <div 
          onClick={() => switchTab('visitors')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] cursor-pointer transition-all hover:shadow"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider">6. Today's Visitors</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <UserCheck size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.todayVisitors ?? 0}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            Authorized visits logged today
          </div>
        </div>

        {/* Card 7: Active Incidents */}
        <div 
          onClick={() => switchTab('incidents')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] cursor-pointer transition-all hover:shadow"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider">7. Active Incidents</span>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              (stats.activeIncidents || 0) > 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
            }`}>
              <AlertTriangle size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.activeIncidents ?? 0}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            {(stats.activeIncidents || 0) > 0 ? 'Unresolved security logs' : 'Facility quiet & secure'}
          </div>
        </div>

        {/* Card 8: Pending Duty Tasks */}
        <div 
          onClick={() => switchTab('tasks')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] cursor-pointer transition-all hover:shadow"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider">8. Pending Tasks</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <ClipboardCheck size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.pendingTasks ?? 0}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            Assigned officer duty checklist
          </div>
        </div>
      </div>

      {/* 3. QUICK ACTIONS SECTION (Section 8) */}
      <div className="bg-white rounded-2xl border border-[#D9E2E8] p-5 mb-6 shadow-sm">
        <h2 className="text-xs font-bold text-[#667085] uppercase tracking-wider mb-3">
          Authorized Quick Actions
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          <button
            onClick={() => setShowAdmissionModal(true)}
            className="flex flex-col items-center justify-center p-3 rounded-xl border border-[#D9E2E8] bg-[#FAFCFD] hover:bg-[#F4F7F9] hover:border-[#6FB8C8] text-[#12304A] transition-all text-center group"
          >
            <div className="w-9 h-9 rounded-lg bg-[#12304A]/10 text-[#12304A] group-hover:bg-[#12304A] group-hover:text-white flex items-center justify-center mb-1.5 transition-colors">
              <UserPlus size={18} />
            </div>
            <span className="text-xs font-semibold leading-tight">Register Prisoner</span>
          </button>

          <button
            onClick={() => switchTab('prisoners')}
            className="flex flex-col items-center justify-center p-3 rounded-xl border border-[#D9E2E8] bg-[#FAFCFD] hover:bg-[#F4F7F9] hover:border-[#6FB8C8] text-[#12304A] transition-all text-center group"
          >
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center mb-1.5 transition-colors">
              <Users size={18} />
            </div>
            <span className="text-xs font-semibold leading-tight">Prisoner Records</span>
          </button>

          <button
            onClick={() => switchTab('rollcall')}
            className="flex flex-col items-center justify-center p-3 rounded-xl border border-[#D9E2E8] bg-[#FAFCFD] hover:bg-[#F4F7F9] hover:border-[#6FB8C8] text-[#12304A] transition-all text-center group"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center mb-1.5 transition-colors">
              <CheckSquare size={18} />
            </div>
            <span className="text-xs font-semibold leading-tight">Daily Roll Call</span>
          </button>

          <button
            onClick={() => setShowVisitorModal(true)}
            className="flex flex-col items-center justify-center p-3 rounded-xl border border-[#D9E2E8] bg-[#FAFCFD] hover:bg-[#F4F7F9] hover:border-[#6FB8C8] text-[#12304A] transition-all text-center group"
          >
            <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-700 group-hover:bg-purple-600 group-hover:text-white flex items-center justify-center mb-1.5 transition-colors">
              <UserCheck size={18} />
            </div>
            <span className="text-xs font-semibold leading-tight">Register Visitor</span>
          </button>

          <button
            onClick={() => setShowIncidentModal(true)}
            className="flex flex-col items-center justify-center p-3 rounded-xl border border-[#D9E2E8] bg-[#FAFCFD] hover:bg-[#F4F7F9] hover:border-[#6FB8C8] text-[#12304A] transition-all text-center group"
          >
            <div className="w-9 h-9 rounded-lg bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white flex items-center justify-center mb-1.5 transition-colors">
              <AlertTriangle size={18} />
            </div>
            <span className="text-xs font-semibold leading-tight">Log Incident</span>
          </button>

          <button
            onClick={() => setShowTransferModal(true)}
            className="flex flex-col items-center justify-center p-3 rounded-xl border border-[#D9E2E8] bg-[#FAFCFD] hover:bg-[#F4F7F9] hover:border-[#6FB8C8] text-[#12304A] transition-all text-center group"
          >
            <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white flex items-center justify-center mb-1.5 transition-colors">
              <ArrowRightLeft size={18} />
            </div>
            <span className="text-xs font-semibold leading-tight">Request Transfer</span>
          </button>

          <button
            onClick={() => switchTab('tasks')}
            className="flex flex-col items-center justify-center p-3 rounded-xl border border-[#D9E2E8] bg-[#FAFCFD] hover:bg-[#F4F7F9] hover:border-[#6FB8C8] text-[#12304A] transition-all text-center group"
          >
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 group-hover:bg-amber-600 group-hover:text-white flex items-center justify-center mb-1.5 transition-colors">
              <ClipboardCheck size={18} />
            </div>
            <span className="text-xs font-semibold leading-tight">Pending Tasks</span>
          </button>

          <button
            onClick={() => switchTab('reports')}
            className="flex flex-col items-center justify-center p-3 rounded-xl border border-[#D9E2E8] bg-[#FAFCFD] hover:bg-[#F4F7F9] hover:border-[#6FB8C8] text-[#12304A] transition-all text-center group"
          >
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center mb-1.5 transition-colors">
              <BarChart3 size={18} />
            </div>
            <span className="text-xs font-semibold leading-tight">Generate Report</span>
          </button>
        </div>
      </div>

      {/* 4. TABS NAVIGATION BAR */}
      <div className="border-b border-[#D9E2E8] mb-6 flex overflow-x-auto space-x-6">
        {[
          { key: 'overview', label: 'Operations Overview', icon: FileText },
          { key: 'prisoners', label: 'Prisoners Management', icon: Users },
          { key: 'rollcall', label: 'Daily Roll Call', icon: CheckSquare },
          { key: 'cells', label: 'Cell & Accommodation', icon: Building2 },
          { key: 'incidents', label: 'Incidents & Discipline', icon: AlertTriangle },
          { key: 'transfers', label: 'Transfers Management', icon: ArrowRightLeft },
          { key: 'visitors', label: 'Visitor Management', icon: UserCheck },
          { key: 'rehabilitation', label: 'Rehabilitation Overview', icon: Award },
          { key: 'reports', label: 'Operational Reports', icon: BarChart3 },
          { key: 'tasks', label: 'My Duty Tasks', icon: ClipboardCheck },
          { key: 'notifications', label: 'Notifications', icon: Bell }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => switchTab(tab.key)}
              className={`inline-flex items-center gap-2 py-3 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                isActive
                  ? 'border-[#12304A] text-[#12304A] font-bold'
                  : 'border-transparent text-[#667085] hover:text-[#12304A] hover:border-gray-300'
              }`}
            >
              <Icon size={16} className={isActive ? 'text-[#1E5A7A]' : 'text-[#667085]'} />
              {tab.label}
              {tab.key === 'notifications' && (notifications.filter(n => !n.is_read).length > 0) && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-red-600 text-white">
                  {notifications.filter(n => !n.is_read).length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 5. TAB CONTENT */}
      {loading ? (
        <div className="py-20">
          <LoadingSpinner text="Retrieving operational jail records..." />
        </div>
      ) : (
        <>
          {/* TAB: OVERVIEW (Section 7) */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Section 7 A: Recent Prisoner Admissions */}
                <div className="bg-white rounded-xl border border-[#D9E2E8] p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                      <Users size={18} className="text-[#1E5A7A]" /> Recent Prisoner Admissions
                    </h2>
                    <button onClick={() => switchTab('prisoners')} className="text-xs font-semibold text-[#1E5A7A] hover:underline">
                      View All Inmates
                    </button>
                  </div>
                  {overview.recentAdmissions?.length === 0 ? (
                    <p className="text-sm text-[#667085] py-6 text-center">No recent admissions recorded.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#E2E8F0] text-[#667085]">
                            <th className="pb-2 font-semibold">Prisoner</th>
                            <th className="pb-2 font-semibold">Date</th>
                            <th className="pb-2 font-semibold">Cell</th>
                            <th className="pb-2 font-semibold">Legal Status</th>
                            <th className="pb-2 font-semibold text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F4F7F9]">
                          {overview.recentAdmissions?.map((p, idx) => (
                            <tr key={idx} className="hover:bg-[#FAFCFD]">
                              <td className="py-2.5">
                                <div className="font-semibold text-[#12304A]">{p.full_name || `${p.first_name} ${p.last_name}`}</div>
                                <div className="text-[11px] text-[#667085] font-mono">{p.inmate_number}</div>
                              </td>
                              <td className="py-2.5 text-[#475569]">
                                {new Date(p.admission_date).toLocaleDateString()}
                              </td>
                              <td className="py-2.5">
                                <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[11px]">
                                  {p.cell_number ? `${p.block || ''}-${p.cell_number}` : 'Awaiting Cell'}
                                </span>
                              </td>
                              <td className="py-2.5">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  p.legal_status === 'CONVICTED' ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-700'
                                }`}>
                                  {p.legal_status || 'REMAND'}
                                </span>
                              </td>
                              <td className="py-2.5 text-right">
                                <button
                                  onClick={() => handleOpenDossier(p.inmate_id)}
                                  className="text-xs text-[#1E5A7A] hover:underline font-semibold"
                                >
                                  Dossier
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Section 7 D: Recent Security Incidents */}
                <div className="bg-white rounded-xl border border-[#D9E2E8] p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                      <ShieldAlert size={18} className="text-red-600" /> Recent Security Incidents
                    </h2>
                    <button onClick={() => switchTab('incidents')} className="text-xs font-semibold text-[#1E5A7A] hover:underline">
                      View All Incidents
                    </button>
                  </div>
                  {overview.recentIncidents?.length === 0 ? (
                    <div className="py-6 text-center text-sm text-[#667085] flex flex-col items-center">
                      <CheckCircle2 size={24} className="text-emerald-500 mb-1" />
                      <span>Facility secure. No recent security incidents.</span>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#F4F7F9]">
                      {overview.recentIncidents?.map((inc, idx) => (
                        <div key={idx} className="py-2.5 flex items-start justify-between gap-3 text-sm">
                          <div>
                            <div className="font-semibold text-[#12304A] flex items-center gap-2">
                              {inc.incident_type}
                              <span className={`px-2 py-0.2 rounded text-[10px] font-bold ${
                                inc.severity === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                                inc.severity === 'HIGH' ? 'bg-rose-100 text-rose-800' :
                                inc.severity === 'MEDIUM' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-800'
                              }`}>
                                {inc.severity}
                              </span>
                            </div>
                            <div className="text-xs text-[#475569] mt-0.5 line-clamp-1">{inc.description}</div>
                            <div className="text-[11px] text-[#667085] mt-0.5">
                              Location: {inc.location} &middot; Inmate: {inc.inmate_name || 'General Area'}
                            </div>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                            inc.incident_status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {inc.incident_status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Section 7 C: Pending Transfers */}
                <div className="bg-white rounded-xl border border-[#D9E2E8] p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                      <ArrowRightLeft size={18} className="text-teal-600" /> Pending Inter-Prison Transfers
                    </h2>
                    <button onClick={() => switchTab('transfers')} className="text-xs font-semibold text-[#1E5A7A] hover:underline">
                      View All
                    </button>
                  </div>
                  {overview.pendingTransfers?.length === 0 ? (
                    <p className="text-sm text-[#667085] py-6 text-center">No pending transfers scheduled.</p>
                  ) : (
                    <div className="divide-y divide-[#F4F7F9]">
                      {overview.pendingTransfers?.map((t, idx) => (
                        <div key={idx} className="py-2.5 flex items-center justify-between text-sm">
                          <div>
                            <div className="font-semibold text-[#12304A]">{t.inmate_name}</div>
                            <div className="text-xs text-[#667085]">
                              Ref: {t.transfer_reference} &middot; To: {t.to_prison || 'Facility'}
                            </div>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            t.transfer_status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' :
                            t.transfer_status === 'PENDING' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {t.transfer_status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Section 7 B: Recent Activities / Visitors */}
                <div className="bg-white rounded-xl border border-[#D9E2E8] p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                      <UserCheck size={18} className="text-purple-600" /> Authorized Visitors & Screenings
                    </h2>
                    <button onClick={() => switchTab('visitors')} className="text-xs font-semibold text-[#1E5A7A] hover:underline">
                      View Registry
                    </button>
                  </div>
                  {overview.recentVisits?.length === 0 ? (
                    <p className="text-sm text-[#667085] py-6 text-center">No recent visits recorded.</p>
                  ) : (
                    <div className="divide-y divide-[#F4F7F9]">
                      {overview.recentVisits?.map((v, idx) => (
                        <div key={idx} className="py-2.5 flex items-center justify-between text-sm">
                          <div>
                            <div className="font-semibold text-[#12304A]">{v.visitor_name}</div>
                            <div className="text-xs text-[#667085]">
                              Inmate: {v.inmate_name} ({v.relationship_to_inmate || 'Family'})
                            </div>
                          </div>
                          <span className="text-xs text-[#12304A] font-mono bg-purple-50 text-purple-700 px-2 py-0.5 rounded">
                            {v.visitor_pass_number || 'Pass Assigned'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: PRISONERS MANAGEMENT (Section 9) */}
          {(activeTab === 'prisoners' || activeTab === 'records') && (
            <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-lg font-bold text-[#12304A] flex items-center gap-2">
                    <Users size={20} className="text-[#1E5A7A]" /> Prisoners Custodial Directory
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Authorized inmates assigned to {overview.institution?.prison_name}. Confidential medical and legal dossiers are restricted.
                  </p>
                </div>
                <button
                  onClick={() => setShowAdmissionModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
                >
                  <Plus size={15} /> Register New Inmate
                </button>
              </div>

              {/* Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5">
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
                  <input
                    type="text"
                    value={prisonerSearch}
                    onChange={(e) => setPrisonerSearch(e.target.value)}
                    placeholder="Search by ID, name, or NIC..."
                    className="w-full pl-9 pr-3 py-2 border border-[#D9E2E8] rounded-lg text-xs bg-[#FAFCFD] focus:ring-2 focus:ring-[#6FB8C8]"
                  />
                </div>

                <select
                  value={prisonerStatus}
                  onChange={(e) => setPrisonerStatus(e.target.value)}
                  className="px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs bg-[#FAFCFD] text-[#12304A]"
                >
                  <option value="">All Inmate Statuses</option>
                  <option value="ACTIVE">ACTIVE Custody</option>
                  <option value="COURT">In Court</option>
                  <option value="HOSPITAL">In Hospital</option>
                  <option value="RELEASED">RELEASED</option>
                </select>

                <select
                  value={prisonerCategory}
                  onChange={(e) => setPrisonerCategory(e.target.value)}
                  className="px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs bg-[#FAFCFD] text-[#12304A]"
                >
                  <option value="">All Legal Classifications</option>
                  <option value="REMAND">Remand Custody</option>
                  <option value="CONVICTED">Convicted / Sentenced</option>
                  <option value="APPEAL">Appeal Pending</option>
                </select>

                <select
                  value={prisonerBlock}
                  onChange={(e) => setPrisonerBlock(e.target.value)}
                  className="px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs bg-[#FAFCFD] text-[#12304A]"
                >
                  <option value="">All Cell Blocks</option>
                  <option value="A">Block A</option>
                  <option value="B">Block B</option>
                  <option value="C">Block C</option>
                  <option value="D">Block D</option>
                </select>
              </div>

              {/* Table */}
              <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#667085] uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="py-3 px-4">Prisoner ID</th>
                      <th className="py-3 px-4">Full Name</th>
                      <th className="py-3 px-4">NIC</th>
                      <th className="py-3 px-4">Cell Allocation</th>
                      <th className="py-3 px-4">Classification</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {prisoners.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="py-8 text-center text-[#667085]">
                          No prisoner records matching current filters.
                        </td>
                      </tr>
                    ) : (
                      prisoners.map((p) => (
                        <tr key={p.inmate_id} className="hover:bg-[#FAFCFD] transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-[#12304A]">
                            {p.inmate_number}
                          </td>
                          <td className="py-3 px-4 font-medium text-[#12304A]">
                            {p.full_name}
                            <div className="text-[10px] text-[#667085]">{p.gender} &middot; DOB: {new Date(p.date_of_birth).toLocaleDateString()}</div>
                          </td>
                          <td className="py-3 px-4 font-mono text-[#475569]">
                            {p.NIC || '—'}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-slate-800">
                              {p.cell_number ? `${p.block || ''}-${p.cell_number}` : 'Unassigned'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              p.legal_status === 'CONVICTED' ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {p.legal_status || 'REMAND'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              p.inmate_status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {p.inmate_status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => handleOpenDossier(p.inmate_id)}
                              className="px-2.5 py-1 bg-[#12304A]/5 hover:bg-[#12304A] hover:text-white text-[#12304A] rounded text-[11px] font-semibold transition-colors"
                            >
                              View Dossier
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {prisonerPagination.totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 text-xs text-[#667085]">
                  <span>Showing page {prisonerPagination.page} of {prisonerPagination.totalPages} ({prisonerPagination.total} total)</span>
                  <div className="flex items-center gap-1">
                    <button
                      disabled={prisonerPagination.page <= 1}
                      onClick={() => setPrisonerPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                      className="p-1.5 rounded border border-[#D9E2E8] disabled:opacity-40"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      disabled={prisonerPagination.page >= prisonerPagination.totalPages}
                      onClick={() => setPrisonerPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                      className="p-1.5 rounded border border-[#D9E2E8] disabled:opacity-40"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: DAILY ROLL CALL / HEADCOUNT (Section 10) */}
          {activeTab === 'rollcall' && (
            <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-lg font-bold text-[#12304A] flex items-center gap-2">
                    <CheckSquare size={20} className="text-emerald-600" /> Daily Muster Roll Call & Headcount
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Verify physical inmate presence per shift. Prevents duplicate roll-call records for the same session.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="date"
                    value={rollCallDate}
                    onChange={(e) => setRollCallDate(e.target.value)}
                    className="px-3 py-1.5 border border-[#D9E2E8] rounded-lg text-xs bg-[#FAFCFD] font-mono text-[#12304A]"
                  />

                  <select
                    value={rollCallShift}
                    onChange={(e) => setRollCallShift(e.target.value)}
                    className="px-3 py-1.5 border border-[#D9E2E8] rounded-lg text-xs bg-[#FAFCFD] font-semibold text-[#12304A]"
                  >
                    <option value="MORNING">MORNING Shift</option>
                    <option value="AFTERNOON">AFTERNOON Shift</option>
                    <option value="NIGHT">NIGHT Muster</option>
                  </select>

                  <button
                    onClick={handleSaveRollCall}
                    disabled={savingRollCall}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors shadow-sm disabled:opacity-50"
                  >
                    <Check size={16} /> {savingRollCall ? 'Verifying...' : 'Save Roll Call'}
                  </button>
                </div>
              </div>

              {/* Inmates Muster Table */}
              <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#667085] uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="py-3 px-4">Inmate ID</th>
                      <th className="py-3 px-4">Prisoner Name</th>
                      <th className="py-3 px-4">Cell Location</th>
                      <th className="py-3 px-4">Muster Status</th>
                      <th className="py-3 px-4">Officer Remarks / Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {rollCallRecords.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-[#667085]">
                          No active inmates assigned to this facility.
                        </td>
                      </tr>
                    ) : (
                      rollCallRecords.map((r, idx) => (
                        <tr key={r.inmate_id} className="hover:bg-[#FAFCFD]">
                          <td className="py-2.5 px-4 font-mono font-bold text-[#12304A]">
                            {r.inmate_number}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-[#12304A]">
                            {r.inmate_name}
                          </td>
                          <td className="py-2.5 px-4">
                            <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[11px]">
                              {r.cell_number ? `${r.block || ''}-${r.cell_number}` : 'Unallocated'}
                            </span>
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="inline-flex rounded-lg border border-[#D9E2E8] p-0.5 bg-[#F4F7F9]">
                              {['PRESENT', 'ABSENT', 'HOSPITAL', 'COURT', 'APPROVED_MOVEMENT'].map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => handleRollCallStatusChange(idx, st)}
                                  className={`px-2 py-1 rounded text-[10px] font-bold transition-colors ${
                                    r.attendance_status === st
                                      ? st === 'PRESENT' ? 'bg-emerald-600 text-white'
                                      : st === 'ABSENT' ? 'bg-red-600 text-white'
                                      : st === 'HOSPITAL' ? 'bg-rose-600 text-white'
                                      : st === 'COURT' ? 'bg-blue-600 text-white'
                                      : 'bg-purple-600 text-white'
                                      : 'text-[#667085] hover:text-[#12304A]'
                                  }`}
                                >
                                  {st.replace('_', ' ')}
                                </button>
                              ))}
                            </div>
                          </td>
                          <td className="py-2.5 px-4">
                            <input
                              type="text"
                              value={r.remarks || ''}
                              onChange={(e) => handleRollCallRemarksChange(idx, e.target.value)}
                              placeholder="Optional remarks..."
                              className="w-full px-2 py-1 border border-[#D9E2E8] rounded text-xs bg-white"
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: CELL & ACCOMMODATION (Section 4 A) */}
          {activeTab === 'cells' && (
            <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold text-[#12304A] flex items-center gap-2">
                    <Building2 size={20} className="text-cyan-700" /> Accommodation Units & Cell Capacity
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Cell blocks and housing units inside {overview.institution?.prison_name}.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {cells.map((c) => {
                  const isFull = c.status === 'FULL';
                  return (
                    <div key={c.cell_id} className="p-4 rounded-xl border border-[#D9E2E8] bg-[#FAFCFD] hover:border-[#6FB8C8] transition-all">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-mono font-bold text-[#12304A] bg-white px-2 py-1 rounded border border-[#E2E8F0]">
                          Block {c.block} &middot; Cell {c.cell_number}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isFull ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          {c.status}
                        </span>
                      </div>
                      <div className="text-xs text-[#667085] space-y-1 mt-3">
                        <div className="flex justify-between">
                          <span>Security Tier:</span>
                          <span className="font-semibold text-[#12304A]">{c.security_level || 'MEDIUM'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Unit Type:</span>
                          <span className="font-semibold text-[#12304A]">{c.cell_type || 'STANDARD'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Total Capacity:</span>
                          <span className="font-semibold text-[#12304A]">{c.capacity} Inmates</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB: TRANSFERS MANAGEMENT */}
          {activeTab === 'transfers' && (
            <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold text-[#12304A] flex items-center gap-2">
                    <ArrowRightLeft size={20} className="text-teal-600" /> Inter-Prison Transfers & Escorts
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Scheduled prisoner transfers, court production escorts, and medical transfer logs.
                  </p>
                </div>
                <button
                  onClick={() => setShowTransferModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold transition-colors"
                >
                  <Plus size={15} /> Request Transfer
                </button>
              </div>

              <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#667085] uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="py-3 px-4">Transfer Reference</th>
                      <th className="py-3 px-4">Prisoner</th>
                      <th className="py-3 px-4">Source & Destination</th>
                      <th className="py-3 px-4">Transfer Reason</th>
                      <th className="py-3 px-4">Priority</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {transfers.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="py-8 text-center text-[#667085]">No transfer records recorded.</td>
                      </tr>
                    ) : (
                      transfers.map((t) => (
                        <tr key={t.transfer_id} className="hover:bg-[#FAFCFD]">
                          <td className="py-3 px-4 font-mono font-bold text-[#12304A]">{t.transfer_reference}</td>
                          <td className="py-3 px-4 font-semibold text-[#12304A]">{t.inmate_name}</td>
                          <td className="py-3 px-4 text-[#475569]">
                            {t.from_prison || 'Welikada'} &rarr; <strong className="text-[#12304A]">{t.to_prison}</strong>
                          </td>
                          <td className="py-3 px-4 text-[#475569]">{t.transfer_reason}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              t.priority === 'URGENT' || t.priority === 'HIGH' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {t.priority}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              t.transfer_status === 'APPROVED' || t.transfer_status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {t.transfer_status}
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

          {/* TAB: VISITOR MANAGEMENT (Section 11) */}
          {activeTab === 'visitors' && (
            <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold text-[#12304A] flex items-center gap-2">
                    <UserCheck size={20} className="text-purple-600" /> Authorized Visitation Log & Passes
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Registered family, legal, and official visitor admissions subject to institutional screening.
                  </p>
                </div>
                <button
                  onClick={() => setShowVisitorModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg text-xs font-semibold transition-colors"
                >
                  <Plus size={15} /> Issue Visitor Pass
                </button>
              </div>

              <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#667085] uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="py-3 px-4">Pass #</th>
                      <th className="py-3 px-4">Visitor Name</th>
                      <th className="py-3 px-4">Prisoner Visited</th>
                      <th className="py-3 px-4">Relationship</th>
                      <th className="py-3 px-4">Visit Date & Time</th>
                      <th className="py-3 px-4">Check-in Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {visitors.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="py-8 text-center text-[#667085]">No visitors logged today.</td>
                      </tr>
                    ) : (
                      visitors.map((v) => (
                        <tr key={v.visit_id} className="hover:bg-[#FAFCFD]">
                          <td className="py-3 px-4 font-mono font-bold text-purple-700">{v.visitor_pass_number || 'PASS-WEL-801'}</td>
                          <td className="py-3 px-4 font-semibold text-[#12304A]">{v.visitor_name}</td>
                          <td className="py-3 px-4 text-[#12304A] font-medium">{v.inmate_name}</td>
                          <td className="py-3 px-4 text-[#667085]">{v.relationship_to_inmate || 'Family'}</td>
                          <td className="py-3 px-4 text-[#475569]">{new Date(v.visit_date).toLocaleDateString()} {v.visit_time}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              v.check_out_time ? 'bg-slate-100 text-slate-700' :
                              v.check_in_time ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {v.check_out_time ? 'CHECKED OUT' : v.check_in_time ? 'ACTIVE VISIT' : 'SCHEDULED'}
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

          {/* TAB: INCIDENT REPORTING (Section 12) */}
          {activeTab === 'incidents' && (
            <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold text-[#12304A] flex items-center gap-2">
                    <AlertTriangle size={20} className="text-red-600" /> Security Incidents & Disciplinary Reports
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Custodial breach, physical altercation, contraband, and unauthorized movement log.
                  </p>
                </div>
                <button
                  onClick={() => setShowIncidentModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition-colors"
                >
                  <Plus size={15} /> Log Incident Report
                </button>
              </div>

              <div className="space-y-3">
                {incidents.length === 0 ? (
                  <p className="text-sm text-[#667085] py-8 text-center">No disciplinary incidents reported.</p>
                ) : (
                  incidents.map((inc) => (
                    <div key={inc.incident_id} className="p-4 rounded-xl border border-[#D9E2E8] bg-[#FAFCFD] hover:border-red-300 transition-all">
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                            inc.severity === 'CRITICAL' ? 'bg-red-600 text-white' :
                            inc.severity === 'HIGH' ? 'bg-red-100 text-red-700' :
                            inc.severity === 'MEDIUM' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-800'
                          }`}>
                            {inc.severity}
                          </span>
                          <span className="font-bold text-sm text-[#12304A]">{inc.incident_type}</span>
                          <span className="text-xs text-[#667085] font-mono">({inc.location})</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                          inc.incident_status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {inc.incident_status}
                        </span>
                      </div>
                      <p className="text-xs text-[#334155] leading-relaxed mb-2">{inc.description}</p>
                      <div className="pt-2 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between text-[11px] text-[#667085]">
                        <div>Inmate: <strong className="text-[#12304A]">{inc.inmate_name || 'General Area'}</strong></div>
                        <div>Action: <span className="text-[#12304A]">{inc.action_taken || 'Logged for review'}</span></div>
                        <div>Date: {new Date(inc.incident_date).toLocaleDateString()} {inc.incident_time}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB: REHABILITATION OVERVIEW (Section 4 A) */}
          {activeTab === 'rehabilitation' && (
            <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold text-[#12304A] flex items-center gap-2">
                    <Award size={20} className="text-indigo-600" /> Custodial Rehabilitation & Vocational Programs
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Read-only custodial overview of vocational workshops, psychosocial sessions, and inmate enrollments.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                {rehabData.programs?.map((prog) => (
                  <div key={prog.program_id} className="p-4 rounded-xl border border-[#D9E2E8] bg-[#FAFCFD] hover:border-[#6FB8C8] transition-all">
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 uppercase">
                        {prog.program_type}
                      </span>
                      <span className="text-xs font-semibold text-emerald-700">{prog.status}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#12304A] mb-1">{prog.program_name}</h3>
                    <p className="text-xs text-[#475569] mb-3">{prog.description}</p>
                    <div className="text-[11px] text-[#667085] space-y-1 border-t border-[#E2E8F0] pt-2">
                      <div className="flex justify-between">
                        <span>Workshop Location:</span>
                        <span className="font-semibold text-[#12304A]">{prog.location}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Duration:</span>
                        <span className="font-semibold text-[#12304A]">{prog.duration}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Capacity:</span>
                        <span className="font-semibold text-[#12304A]">{prog.capacity} Inmates</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <h3 className="text-sm font-bold text-[#12304A] mb-3">Recent Inmate Program Enrollments</h3>
              <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#667085] uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="py-3 px-4">Prisoner</th>
                      <th className="py-3 px-4">Program</th>
                      <th className="py-3 px-4">Attendance</th>
                      <th className="py-3 px-4">Skills Acquired</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {rehabData.enrollments?.map((en) => (
                      <tr key={en.enrollment_id} className="hover:bg-[#FAFCFD]">
                        <td className="py-2.5 px-4 font-semibold text-[#12304A]">{en.inmate_name}</td>
                        <td className="py-2.5 px-4 text-[#475569]">{en.program_name}</td>
                        <td className="py-2.5 px-4 font-mono font-bold text-emerald-700">{en.attendance || '90%'}</td>
                        <td className="py-2.5 px-4 text-[#667085]">{en.skills_acquired || 'NVQ Level 2'}</td>
                        <td className="py-2.5 px-4">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700">
                            {en.completion_status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: OPERATIONAL REPORTS */}
          {activeTab === 'reports' && (
            <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-lg font-bold text-[#12304A] flex items-center gap-2">
                    <BarChart3 size={20} className="text-[#1E5A7A]" /> Operational Reports Engine
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Certified correctional facility daily ledgers, roll call summaries, and incident audits.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {['ROLL_CALL_SUMMARY', 'CELL_CAPACITY', 'INCIDENTS_LOG', 'VISITORS_LOG'].map((t) => (
                    <button
                      key={t}
                      onClick={() => handleGenerateReport(t)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        reportType === t ? 'bg-[#12304A] text-white shadow-sm' : 'bg-[#F4F7F9] text-[#667085] hover:text-[#12304A]'
                      }`}
                    >
                      {t.replace(/_/g, ' ')}
                    </button>
                  ))}
                  <button
                    onClick={() => window.print()}
                    className="p-2 rounded-lg border border-[#D9E2E8] text-[#12304A] hover:bg-[#F4F7F9]"
                    title="Print Report"
                  >
                    <Printer size={16} />
                  </button>
                </div>
              </div>

              {generatingReport ? (
                <div className="py-12"><LoadingSpinner text="Generating report from institutional database..." /></div>
              ) : reportData ? (
                <div className="border border-[#E2E8F0] rounded-xl p-5 bg-[#FAFCFD]">
                  <div className="border-b border-[#E2E8F0] pb-3 mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[#12304A]">{reportData.title}</h3>
                      <div className="text-[11px] text-[#667085]">Generated: {new Date(reportData.generatedAt).toLocaleString()} &middot; Facility: {overview.institution?.prison_name}</div>
                    </div>
                  </div>

                  {/* Dynamic report body */}
                  {reportType === 'ROLL_CALL_SUMMARY' && (
                    <div>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
                        {reportData.summary?.map((s, idx) => (
                          <div key={idx} className="p-3 rounded-lg bg-white border border-[#E2E8F0] text-center">
                            <div className="text-[11px] font-bold text-[#667085]">{s.attendance_status}</div>
                            <div className="text-xl font-bold text-[#12304A] mt-1">{s.count}</div>
                          </div>
                        ))}
                      </div>
                      <table className="w-full text-left text-xs bg-white rounded-lg border border-[#E2E8F0]">
                        <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#667085]">
                          <tr>
                            <th className="py-2 px-3">Inmate</th>
                            <th className="py-2 px-3">Cell</th>
                            <th className="py-2 px-3">Shift</th>
                            <th className="py-2 px-3">Status</th>
                            <th className="py-2 px-3">Remarks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {reportData.records?.map((r, i) => (
                            <tr key={i}>
                              <td className="py-2 px-3 font-semibold text-[#12304A]">{r.inmate_name} ({r.inmate_number})</td>
                              <td className="py-2 px-3 font-mono">{r.block}-{r.cell_number}</td>
                              <td className="py-2 px-3">{r.shift}</td>
                              <td className="py-2 px-3 font-bold text-emerald-700">{r.attendance_status}</td>
                              <td className="py-2 px-3 text-[#667085]">{r.remarks || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {reportType === 'CELL_CAPACITY' && (
                    <table className="w-full text-left text-xs bg-white rounded-lg border border-[#E2E8F0]">
                      <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#667085]">
                        <tr>
                          <th className="py-2.5 px-3">Block Name</th>
                          <th className="py-2.5 px-3">Total Cells</th>
                          <th className="py-2.5 px-3">Total Capacity</th>
                          <th className="py-2.5 px-3">Occupied Cells</th>
                          <th className="py-2.5 px-3">Available Cells</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {reportData.blocks?.map((b, i) => (
                          <tr key={i}>
                            <td className="py-2.5 px-3 font-bold text-[#12304A]">Block {b.block}</td>
                            <td className="py-2.5 px-3">{b.total_cells}</td>
                            <td className="py-2.5 px-3 font-semibold">{b.total_capacity} Inmates</td>
                            <td className="py-2.5 px-3 text-red-600 font-bold">{b.occupied_cells}</td>
                            <td className="py-2.5 px-3 text-emerald-600 font-bold">{b.available_cells}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {(reportType === 'INCIDENTS_LOG' || reportType === 'VISITORS_LOG') && (
                    <div className="text-xs text-[#475569]">
                      Total {reportData.records?.length || 0} certified entries recorded in current operational ledger.
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* TAB: PENDING DUTY TASKS (Section 13) */}
          {activeTab === 'tasks' && (
            <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold text-[#12304A] flex items-center gap-2">
                    <ClipboardCheck size={20} className="text-amber-600" /> Prison Officer Assigned Duty Checklist
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Operational responsibilities and directives assigned to Officer {user?.fullName}.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {tasks.length === 0 ? (
                  <p className="text-sm text-[#667085] py-8 text-center">No pending duty tasks assigned.</p>
                ) : (
                  tasks.map((t) => (
                    <div key={t.task_id} className="p-4 rounded-xl border border-[#D9E2E8] bg-[#FAFCFD] flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => handleToggleTask(t.task_id, t.status)}
                          className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                            t.status === 'COMPLETED' ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-[#D9E2E8] bg-white text-transparent hover:border-[#6FB8C8]'
                          }`}
                        >
                          <Check size={13} />
                        </button>
                        <div>
                          <h4 className={`text-sm font-bold ${t.status === 'COMPLETED' ? 'line-through text-[#667085]' : 'text-[#12304A]'}`}>
                            {t.title}
                          </h4>
                          <p className="text-xs text-[#475569] mt-0.5">{t.description}</p>
                          <div className="flex items-center gap-3 mt-2 text-[11px] text-[#667085]">
                            <span>Priority: <strong className={t.priority === 'HIGH' || t.priority === 'URGENT' ? 'text-red-600' : 'text-[#12304A]'}>{t.priority}</strong></span>
                            <span>&bull;</span>
                            <span>Due Date: {t.due_date ? new Date(t.due_date).toLocaleDateString() : 'Today'}</span>
                          </div>
                        </div>
                      </div>

                      <span className={`px-2.5 py-1 rounded text-xs font-bold ${
                        t.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' :
                        t.status === 'IN_PROGRESS' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {t.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB: NOTIFICATIONS (Section 13) */}
          {activeTab === 'notifications' && (
            <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold text-[#12304A] flex items-center gap-2">
                    <Bell size={20} className="text-[#1E5A7A]" /> Custodial Notifications & Directives
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Administrative briefings, committal notices, and transfer advisories.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#F1F5F9]">
                {notifications.length === 0 ? (
                  <p className="text-sm text-[#667085] py-8 text-center">No notifications at this time.</p>
                ) : (
                  notifications.map((n) => (
                    <div key={n.notification_id} className={`py-4 flex items-start justify-between gap-4 ${!n.is_read ? 'bg-blue-50/40 px-3 rounded-xl' : ''}`}>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#12304A]">{n.title}</span>
                          {!n.is_read && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-blue-600 text-white">NEW</span>
                          )}
                        </div>
                        <p className="text-xs text-[#475569] mt-1">{n.message}</p>
                        <div className="text-[11px] text-[#667085] mt-1">{new Date(n.created_at).toLocaleString()}</div>
                      </div>
                      {!n.is_read && (
                        <button
                          onClick={() => handleMarkNotificationRead(n.notification_id)}
                          className="text-xs text-[#1E5A7A] hover:underline font-semibold whitespace-nowrap"
                        >
                          Mark Read
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* 6. MODAL: PRISONER DOSSIER (Section 9) */}
      {selectedPrisonerDossier && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D9E2E8] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#12304A] text-white flex items-center justify-center font-bold text-sm">
                  {selectedPrisonerDossier.first_name?.[0]}{selectedPrisonerDossier.last_name?.[0]}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#12304A]">{selectedPrisonerDossier.full_name}</h3>
                  <div className="text-xs text-[#667085] font-mono">ID: {selectedPrisonerDossier.inmate_number} &middot; NIC: {selectedPrisonerDossier.NIC || 'None'}</div>
                </div>
              </div>
              <button onClick={() => setSelectedPrisonerDossier(null)} className="p-1 rounded-lg text-[#667085] hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>

            {/* Inmate Attributes */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-xs mb-5">
              <div><span className="text-[#667085]">Cell Allocation:</span> <div className="font-bold text-[#12304A]">{selectedPrisonerDossier.block ? `Block ${selectedPrisonerDossier.block}-${selectedPrisonerDossier.cell_number}` : 'Unassigned'}</div></div>
              <div><span className="text-[#667085]">Legal Classification:</span> <div className="font-bold text-indigo-700">{selectedPrisonerDossier.legal_status}</div></div>
              <div><span className="text-[#667085]">Custody Status:</span> <div className="font-bold text-emerald-700">{selectedPrisonerDossier.inmate_status}</div></div>
              <div><span className="text-[#667085]">Gender / Age:</span> <div className="font-bold text-[#12304A]">{selectedPrisonerDossier.gender} &middot; {selectedPrisonerDossier.date_of_birth ? new Date(selectedPrisonerDossier.date_of_birth).toLocaleDateString() : '—'}</div></div>
              <div><span className="text-[#667085]">Emergency Contact:</span> <div className="font-bold text-[#12304A]">{selectedPrisonerDossier.next_of_kin_name || 'None'} ({selectedPrisonerDossier.next_of_kin_phone || '—'})</div></div>
              <div><span className="text-[#667085]">Admission Date:</span> <div className="font-bold text-[#12304A]">{new Date(selectedPrisonerDossier.admission_date).toLocaleDateString()}</div></div>
            </div>

            {/* Admission History */}
            <h4 className="text-xs font-bold text-[#667085] uppercase tracking-wider mb-2">Court Committal & Intake History</h4>
            {selectedPrisonerDossier.admissions?.length === 0 ? (
              <p className="text-xs text-[#667085] mb-4">No admission record detail available.</p>
            ) : (
              <div className="space-y-2 mb-5">
                {selectedPrisonerDossier.admissions?.map((a, i) => (
                  <div key={i} className="p-3 bg-white border border-[#E2E8F0] rounded-lg text-xs">
                    <div className="font-bold text-[#12304A]">{a.admission_type} &middot; Court: {a.court_name}</div>
                    <div className="text-[11px] text-[#667085]">Case: {a.case_number} &middot; Date: {new Date(a.admission_date).toLocaleDateString()}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Privacy Notice */}
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 flex items-center gap-2">
              <ShieldAlert size={16} className="flex-shrink-0 text-amber-700" />
              <span>Privileged legal representations and medical records are restricted to Legal Officers and Medical Officers.</span>
            </div>
          </div>
        </div>
      )}

      {/* 7. MODAL: ADMISSION & REGISTRATION (Section 8) */}
      {showAdmissionModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D9E2E8] w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3 mb-4">
              <h3 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                <UserPlus size={18} className="text-[#1E5A7A]" /> Register New Inmate Admission
              </h3>
              <button onClick={() => setShowAdmissionModal(false)} className="text-[#667085] hover:text-[#12304A]">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitAdmission} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={admissionForm.first_name}
                    onChange={(e) => setAdmissionForm({ ...admissionForm, first_name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                    placeholder="e.g. Ruwan"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    value={admissionForm.last_name}
                    onChange={(e) => setAdmissionForm({ ...admissionForm, last_name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                    placeholder="e.g. Gunasekera"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">NIC Number</label>
                  <input
                    type="text"
                    value={admissionForm.NIC}
                    onChange={(e) => setAdmissionForm({ ...admissionForm, NIC: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs font-mono"
                    placeholder="e.g. 199045612345"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    required
                    value={admissionForm.date_of_birth}
                    onChange={(e) => setAdmissionForm({ ...admissionForm, date_of_birth: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Classification *</label>
                  <select
                    value={admissionForm.legal_status}
                    onChange={(e) => setAdmissionForm({ ...admissionForm, legal_status: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs bg-white"
                  >
                    <option value="REMAND">Remand Custody</option>
                    <option value="CONVICTED">Convicted / Sentenced</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Committing Court</label>
                  <input
                    type="text"
                    value={admissionForm.court_name}
                    onChange={(e) => setAdmissionForm({ ...admissionForm, court_name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                    placeholder="e.g. High Court of Colombo"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Alleged Offense / Charge</label>
                <input
                  type="text"
                  value={admissionForm.offense}
                  onChange={(e) => setAdmissionForm({ ...admissionForm, offense: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                  placeholder="e.g. Penal Code Sec 380"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Emergency Contact Name</label>
                  <input
                    type="text"
                    value={admissionForm.next_of_kin_name}
                    onChange={(e) => setAdmissionForm({ ...admissionForm, next_of_kin_name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Emergency Contact Phone</label>
                  <input
                    type="text"
                    value={admissionForm.next_of_kin_phone}
                    onChange={(e) => setAdmissionForm({ ...admissionForm, next_of_kin_phone: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdmissionModal(false)}
                  className="px-3 py-2 rounded-lg border border-[#D9E2E8] text-[#667085] hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAdmission}
                  className="px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-bold disabled:opacity-50"
                >
                  {submittingAdmission ? 'Recording Intake...' : 'Admit Prisoner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. MODAL: LOG INCIDENT REPORT */}
      {showIncidentModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D9E2E8] w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3 mb-4">
              <h3 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                <AlertTriangle size={18} className="text-red-600" /> Log Security Incident
              </h3>
              <button onClick={() => setShowIncidentModal(false)} className="text-[#667085] hover:text-[#12304A]">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitIncident} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Incident Category *</label>
                <select
                  value={newIncident.incident_type}
                  onChange={(e) => setNewIncident({ ...newIncident, incident_type: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs bg-white"
                >
                  <option value="Security Incident">Security Incident</option>
                  <option value="Physical Altercation">Physical Altercation</option>
                  <option value="Property Damage">Property Damage</option>
                  <option value="Unauthorized Movement">Unauthorized Movement</option>
                  <option value="Rule Violation">Rule Violation</option>
                  <option value="Contraband Discovered">Contraband Discovered</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Severity *</label>
                  <select
                    value={newIncident.severity}
                    onChange={(e) => setNewIncident({ ...newIncident, severity: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs bg-white"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Location *</label>
                  <input
                    type="text"
                    required
                    value={newIncident.location}
                    onChange={(e) => setNewIncident({ ...newIncident, location: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                    placeholder="e.g. Block B Yard"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Description *</label>
                <textarea
                  required
                  rows="3"
                  value={newIncident.description}
                  onChange={(e) => setNewIncident({ ...newIncident, description: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                  placeholder="Factual description of security occurrence..."
                />
              </div>

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Action Taken</label>
                <input
                  type="text"
                  value={newIncident.action_taken}
                  onChange={(e) => setNewIncident({ ...newIncident, action_taken: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                  placeholder="Immediate response taken by officer..."
                />
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowIncidentModal(false)}
                  className="px-3 py-2 rounded-lg border border-[#D9E2E8] text-[#667085] hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingIncident}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold disabled:opacity-50"
                >
                  {submittingIncident ? 'Logging...' : 'Submit Incident'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9. MODAL: REGISTER VISITOR */}
      {showVisitorModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D9E2E8] w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3 mb-4">
              <h3 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                <UserCheck size={18} className="text-purple-600" /> Issue Visitor Pass
              </h3>
              <button onClick={() => setShowVisitorModal(false)} className="text-[#667085] hover:text-[#12304A]">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitVisitor} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Visitor Full Name *</label>
                <input
                  type="text"
                  required
                  value={newVisitor.visitor_name}
                  onChange={(e) => setNewVisitor({ ...newVisitor, visitor_name: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                  placeholder="e.g. Kamani Perera"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">ID Number (NIC/Passport) *</label>
                  <input
                    type="text"
                    required
                    value={newVisitor.id_number}
                    onChange={(e) => setNewVisitor({ ...newVisitor, id_number: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs font-mono"
                    placeholder="e.g. 198578912345"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={newVisitor.phone}
                    onChange={(e) => setNewVisitor({ ...newVisitor, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                    placeholder="0771234567"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Inmate ID Being Visited *</label>
                  <input
                    type="number"
                    required
                    value={newVisitor.inmate_id}
                    onChange={(e) => setNewVisitor({ ...newVisitor, inmate_id: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs font-mono"
                    placeholder="e.g. 1"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#12304A] mb-1">Relationship *</label>
                  <input
                    type="text"
                    required
                    value={newVisitor.relationship}
                    onChange={(e) => setNewVisitor({ ...newVisitor, relationship: e.target.value })}
                    className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                    placeholder="e.g. Spouse / Mother"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowVisitorModal(false)}
                  className="px-3 py-2 rounded-lg border border-[#D9E2E8] text-[#667085] hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingVisitor}
                  className="px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-lg font-bold disabled:opacity-50"
                >
                  {submittingVisitor ? 'Processing...' : 'Authorize Visit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 10. MODAL: SUBMIT TRANSFER REQUEST */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D9E2E8] w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3 mb-4">
              <h3 className="text-base font-bold text-[#12304A] flex items-center gap-2">
                <ArrowRightLeft size={18} className="text-teal-600" /> Inter-Prison Transfer Request
              </h3>
              <button onClick={() => setShowTransferModal(false)} className="text-[#667085] hover:text-[#12304A]">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitTransfer} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Prisoner ID *</label>
                <input
                  type="number"
                  required
                  value={newTransfer.inmate_id}
                  onChange={(e) => setNewTransfer({ ...newTransfer, inmate_id: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs font-mono"
                  placeholder="e.g. 1"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Destination Facility *</label>
                <select
                  value={newTransfer.to_prison_id}
                  onChange={(e) => setNewTransfer({ ...newTransfer, to_prison_id: parseInt(e.target.value, 10) })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs bg-white"
                >
                  <option value={2}>Colombo Central Remand Prison</option>
                  <option value={3}>Bogambara Correctional Facility</option>
                  <option value={4}>Mahara Central Prison</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Reason for Transfer *</label>
                <input
                  type="text"
                  required
                  value={newTransfer.transfer_reason}
                  onChange={(e) => setNewTransfer({ ...newTransfer, transfer_reason: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs"
                  placeholder="e.g. Court appearance / Medical evaluation"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Priority Level</label>
                <select
                  value={newTransfer.priority}
                  onChange={(e) => setNewTransfer({ ...newTransfer, priority: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2E8] rounded-lg text-xs bg-white"
                >
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="URGENT">URGENT</option>
                </select>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-3 py-2 rounded-lg border border-[#D9E2E8] text-[#667085] hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingTransfer}
                  className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-lg font-bold disabled:opacity-50"
                >
                  {submittingTransfer ? 'Submitting...' : 'Request Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
