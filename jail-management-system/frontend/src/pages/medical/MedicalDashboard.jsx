import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { medicalApi } from '../../api/medicalApi';
import {
  Stethoscope, HeartPulse, Activity, Pill, Ambulance, Building2,
  Calendar, ClipboardList, History, Users, FileText, BarChart3,
  Bell, Search, Plus, CheckCircle2, AlertCircle, RefreshCw, X,
  Clock, Shield, Filter, AlertTriangle, Eye, Check, ChevronRight,
  FileSpreadsheet, ArrowUpRight, HelpCircle
} from 'lucide-react';

export default function MedicalDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Parse URL search params
  const searchParams = new URLSearchParams(location.search);
  const tabFromUrl = searchParams.get('tab') || 'overview';

  const [activeTab, setActiveTab] = useState(tabFromUrl);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // 1. Statistics (8 Cards)
  const [stats, setStats] = useState({
    totalMedicalRecords: 0,
    requiringAttention: 0,
    appointmentsToday: 0,
    pendingAssessments: 0,
    activeTreatments: 0,
    pendingMedications: 0,
    emergencyCases: 0,
    pendingReferrals: 0
  });

  // 2. Overview Data
  const [overview, setOverview] = useState({
    profile: null,
    todayAppointments: [],
    activeEmergencies: [],
    urgentReviews: [],
    systemDate: new Date().toISOString().split('T')[0]
  });

  // 3. Lookup Inmates list (for selectors)
  const [inmatesList, setInmatesList] = useState([]);

  // 4. Prisoner Medical Records State
  const [records, setRecords] = useState([]);
  const [recordSearch, setRecordSearch] = useState('');
  const [recordStatusFilter, setRecordStatusFilter] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);

  // 5. Health Assessments State
  const [assessments, setAssessments] = useState([]);
  const [assessmentSearch, setAssessmentSearch] = useState('');
  const [selectedAssessment, setSelectedAssessment] = useState(null);

  // 6. Medical History State (Timeline per inmate)
  const [historyInmateId, setHistoryInmateId] = useState('');
  const [historyData, setHistoryData] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // 7. Appointments State
  const [appointments, setAppointments] = useState([]);
  const [appointmentStatusFilter, setAppointmentStatusFilter] = useState('');
  const [appointmentSearch, setAppointmentSearch] = useState('');
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  // 8. Medications State
  const [medications, setMedications] = useState([]);
  const [medicationSearch, setMedicationSearch] = useState('');
  const [medicationStatusFilter, setMedicationStatusFilter] = useState('');
  const [selectedMedication, setSelectedMedication] = useState(null);

  // 9. Treatments State
  const [treatments, setTreatments] = useState([]);
  const [treatmentSearch, setTreatmentSearch] = useState('');
  const [treatmentStatusFilter, setTreatmentStatusFilter] = useState('');
  const [selectedTreatment, setSelectedTreatment] = useState(null);

  // 10. Emergencies State
  const [emergencies, setEmergencies] = useState([]);
  const [emergencyStatusFilter, setEmergencyStatusFilter] = useState('');
  const [emergencyPriorityFilter, setEmergencyPriorityFilter] = useState('');
  const [selectedEmergency, setSelectedEmergency] = useState(null);

  // 11. Hospital Referrals State
  const [referrals, setReferrals] = useState([]);
  const [referralStatusFilter, setReferralStatusFilter] = useState('');
  const [selectedReferral, setSelectedReferral] = useState(null);

  // 12. Reports State
  const [reportType, setReportType] = useState('APPOINTMENTS');
  const [reportStartDate, setReportStartDate] = useState('2026-01-01');
  const [reportEndDate, setReportEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);

  // 13. Notifications State
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);

  // Modals visibility
  const [modalType, setModalType] = useState(null); // 'NEW_RECORD', 'EDIT_RECORD', 'NEW_ASSESSMENT', 'NEW_APPOINTMENT', 'UPDATE_APPOINTMENT', 'NEW_MEDICATION', 'UPDATE_MEDICATION', 'NEW_TREATMENT', 'UPDATE_TREATMENT', 'NEW_EMERGENCY', 'UPDATE_EMERGENCY', 'NEW_REFERRAL', 'UPDATE_REFERRAL'

  // Modal Form States
  const [recordForm, setRecordForm] = useState({
    inmate_id: '',
    blood_group: 'O+',
    allergies: '',
    medical_conditions: '',
    medical_history: '',
    current_medications: '',
    diagnosis: '',
    checkup_details: '',
    treatment_details: '',
    medical_notes: '',
    status: 'ACTIVE',
    last_checkup_date: new Date().toISOString().split('T')[0],
    next_checkup_date: ''
  });

  const [assessmentForm, setAssessmentForm] = useState({
    inmate_id: '',
    assessment_date: new Date().toISOString().split('T')[0],
    general_observations: '',
    clinical_history: '',
    examination_findings: '',
    assessment_summary: '',
    recommended_followup: '',
    next_review_date: ''
  });

  const [appointmentForm, setAppointmentForm] = useState({
    inmate_id: '',
    appointment_date: new Date().toISOString().split('T')[0],
    appointment_time: '10:00:00',
    appointment_type: 'ROUTINE_CHECKUP',
    notes: ''
  });

  const [updateAppointmentForm, setUpdateAppointmentForm] = useState({
    status: 'COMPLETED',
    cancellation_reason: '',
    notes: '',
    appointment_date: '',
    appointment_time: ''
  });

  const [medicationForm, setMedicationForm] = useState({
    inmate_id: '',
    medication_name: '',
    dosage: '',
    frequency: 'Once daily',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    status: 'ACTIVE',
    review_date: '',
    remarks: ''
  });

  const [updateMedicationForm, setUpdateMedicationForm] = useState({
    status: 'ACTIVE',
    remarks: '',
    review_date: '',
    administration_log: ''
  });

  const [treatmentForm, setTreatmentForm] = useState({
    inmate_id: '',
    treatment_category: 'GENERAL',
    diagnosis: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    status: 'IN_PROGRESS',
    follow_up_date: '',
    treatment_notes: '',
    progress_updates: ''
  });

  const [updateTreatmentForm, setUpdateTreatmentForm] = useState({
    status: 'IN_PROGRESS',
    end_date: '',
    follow_up_date: '',
    treatment_notes: '',
    progress_updates: ''
  });

  const [emergencyForm, setEmergencyForm] = useState({
    inmate_id: '',
    location: '',
    emergency_category: 'TRAUMA',
    priority: 'HIGH',
    status: 'REPORTED',
    initial_assessment: '',
    treatment_provided: '',
    resolution_notes: ''
  });

  const [updateEmergencyForm, setUpdateEmergencyForm] = useState({
    status: 'UNDER_TREATMENT',
    priority: 'HIGH',
    assigned_officer_id: '',
    initial_assessment: '',
    treatment_provided: '',
    resolution_notes: ''
  });

  const [referralForm, setReferralForm] = useState({
    inmate_id: '',
    hospital_name: 'National Hospital of Sri Lanka (NHSL)',
    referral_date: new Date().toISOString().split('T')[0],
    appointment_date: '',
    reason_for_referral: '',
    status: 'PENDING',
    follow_up_requirements: ''
  });

  const [updateReferralForm, setUpdateReferralForm] = useState({
    status: 'PENDING',
    appointment_date: '',
    follow_up_requirements: ''
  });

  // Synchronize Tab with URL query param
  useEffect(() => {
    const tab = searchParams.get('tab') || 'overview';
    setActiveTab(tab);
  }, [location.search]);

  const switchTab = (tabName) => {
    setActiveTab(tabName);
    navigate(`/medical/dashboard?tab=${tabName}`, { replace: true });
  };

  // Load Main Dashboard Overview & Statistics
  const loadDashboardData = useCallback(async () => {
    try {
      setError('');
      const [statsRes, overviewRes, inmatesRes] = await Promise.all([
        medicalApi.getStatistics(),
        medicalApi.getOverview(),
        medicalApi.getInmates()
      ]);

      if (statsRes.data?.data) {
        setStats(statsRes.data.data);
      }
      if (overviewRes.data?.data) {
        setOverview(overviewRes.data.data);
      }
      if (inmatesRes.data?.data) {
        setInmatesList(inmatesRes.data.data);
        if (inmatesRes.data.data.length > 0 && !historyInmateId) {
          setHistoryInmateId(inmatesRes.data.data[0].inmate_id);
        }
      }
    } catch (err) {
      console.error('Failed to load medical dashboard overview:', err);
      setError(err.response?.data?.message || 'Failed to load medical dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [historyInmateId]);

  // Tab-specific data loader
  const loadTabData = useCallback(async () => {
    try {
      if (activeTab === 'records') {
        const res = await medicalApi.getMedicalRecords({
          search: recordSearch,
          status: recordStatusFilter
        });
        setRecords(res.data?.data || []);
      } else if (activeTab === 'assessments') {
        const res = await medicalApi.getAssessments({ search: assessmentSearch });
        setAssessments(res.data?.data || []);
      } else if (activeTab === 'appointments') {
        const res = await medicalApi.getAppointments({
          search: appointmentSearch,
          status: appointmentStatusFilter
        });
        setAppointments(res.data?.data || []);
      } else if (activeTab === 'medications') {
        const res = await medicalApi.getMedications({
          search: medicationSearch,
          status: medicationStatusFilter
        });
        setMedications(res.data?.data || []);
      } else if (activeTab === 'treatments') {
        const res = await medicalApi.getTreatments({
          search: treatmentSearch,
          status: treatmentStatusFilter
        });
        setTreatments(res.data?.data || []);
      } else if (activeTab === 'emergencies') {
        const res = await medicalApi.getEmergencies({
          status: emergencyStatusFilter,
          priority: emergencyPriorityFilter
        });
        setEmergencies(res.data?.data || []);
      } else if (activeTab === 'referrals') {
        const res = await medicalApi.getReferrals({ status: referralStatusFilter });
        setReferrals(res.data?.data || []);
      } else if (activeTab === 'notifications') {
        const res = await medicalApi.getNotifications();
        setNotifications(res.data?.data || []);
        setUnreadNotifsCount(res.data?.unreadCount || 0);
      } else if (activeTab === 'reports') {
        loadReport();
      }
    } catch (err) {
      console.error(`Failed to load tab ${activeTab}:`, err);
    }
  }, [
    activeTab, recordSearch, recordStatusFilter, assessmentSearch,
    appointmentSearch, appointmentStatusFilter, medicationSearch, medicationStatusFilter,
    treatmentSearch, treatmentStatusFilter, emergencyStatusFilter, emergencyPriorityFilter,
    referralStatusFilter
  ]);

  // Load Inmate Clinical Timeline
  const loadHistory = useCallback(async (inmateId) => {
    if (!inmateId) return;
    setLoadingHistory(true);
    try {
      const res = await medicalApi.getInmateMedicalHistory(inmateId);
      setHistoryData(res.data?.data || null);
    } catch (err) {
      console.error('Failed to load clinical history:', err);
      setError(err.response?.data?.message || 'Failed to load inmate clinical history.');
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  // Load Reports
  const loadReport = async () => {
    setLoadingReport(true);
    try {
      const res = await medicalApi.getReports({
        reportType,
        startDate: reportStartDate,
        endDate: reportEndDate
      });
      setReportData(res.data?.data || null);
    } catch (err) {
      console.error('Failed to generate report:', err);
    } finally {
      setLoadingReport(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    if (!loading) {
      loadTabData();
    }
  }, [activeTab, loadTabData, loading]);

  useEffect(() => {
    if (activeTab === 'history' && historyInmateId) {
      loadHistory(historyInmateId);
    }
  }, [activeTab, historyInmateId, loadHistory]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
    loadTabData();
  };

  // Notification mark as read
  const handleMarkNotificationRead = async (id) => {
    try {
      await medicalApi.markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.notification_id === id ? { ...n, is_read: 1 } : n));
      setUnreadNotifsCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark notification read:', err);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      await medicalApi.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
      setUnreadNotifsCount(0);
      setSuccess('All notifications marked as read.');
    } catch (err) {
      console.error('Failed to mark all notifications read:', err);
    }
  };

  // Form Submissions
  const handleCreateRecord = async (e) => {
    e.preventDefault();
    try {
      await medicalApi.createMedicalRecord(recordForm);
      setSuccess('Prisoner medical record successfully created.');
      setModalType(null);
      loadDashboardData();
      if (activeTab === 'records') loadTabData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create medical record.');
    }
  };

  const handleUpdateRecord = async (e) => {
    e.preventDefault();
    try {
      await medicalApi.updateMedicalRecord(selectedRecord.medical_record_id, recordForm);
      setSuccess('Medical record updated successfully.');
      setModalType(null);
      loadDashboardData();
      if (activeTab === 'records') loadTabData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update medical record.');
    }
  };

  const handleCreateAssessment = async (e) => {
    e.preventDefault();
    try {
      await medicalApi.createAssessment(assessmentForm);
      setSuccess('Health assessment successfully recorded.');
      setModalType(null);
      loadDashboardData();
      if (activeTab === 'assessments') loadTabData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record assessment.');
    }
  };

  const handleScheduleAppointment = async (e) => {
    e.preventDefault();
    try {
      await medicalApi.scheduleAppointment(appointmentForm);
      setSuccess('Medical appointment successfully scheduled.');
      setModalType(null);
      loadDashboardData();
      if (activeTab === 'appointments') loadTabData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to schedule appointment.');
    }
  };

  const handleUpdateAppointment = async (e) => {
    e.preventDefault();
    try {
      await medicalApi.updateAppointmentStatus(selectedAppointment.appointment_id, updateAppointmentForm);
      setSuccess('Appointment updated successfully.');
      setModalType(null);
      loadDashboardData();
      if (activeTab === 'appointments') loadTabData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update appointment.');
    }
  };

  const handlePrescribeMedication = async (e) => {
    e.preventDefault();
    try {
      await medicalApi.prescribeMedication(medicationForm);
      setSuccess('Medication prescribed successfully.');
      setModalType(null);
      loadDashboardData();
      if (activeTab === 'medications') loadTabData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to prescribe medication.');
    }
  };

  const handleUpdateMedication = async (e) => {
    e.preventDefault();
    try {
      await medicalApi.updateMedicationStatus(selectedMedication.medication_id, updateMedicationForm);
      setSuccess('Medication record updated successfully.');
      setModalType(null);
      loadDashboardData();
      if (activeTab === 'medications') loadTabData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update medication.');
    }
  };

  const handleCreateTreatment = async (e) => {
    e.preventDefault();
    try {
      await medicalApi.createTreatment(treatmentForm);
      setSuccess('Treatment plan recorded successfully.');
      setModalType(null);
      loadDashboardData();
      if (activeTab === 'treatments') loadTabData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create treatment record.');
    }
  };

  const handleUpdateTreatment = async (e) => {
    e.preventDefault();
    try {
      await medicalApi.updateTreatment(selectedTreatment.treatment_id, updateTreatmentForm);
      setSuccess('Treatment progress updated successfully.');
      setModalType(null);
      loadDashboardData();
      if (activeTab === 'treatments') loadTabData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update treatment.');
    }
  };

  const handleCreateEmergency = async (e) => {
    e.preventDefault();
    try {
      await medicalApi.createEmergency(emergencyForm);
      setSuccess('Emergency medical case logged successfully. Medical alerts dispatched.');
      setModalType(null);
      loadDashboardData();
      if (activeTab === 'emergencies') loadTabData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to log emergency.');
    }
  };

  const handleUpdateEmergency = async (e) => {
    e.preventDefault();
    try {
      await medicalApi.updateEmergency(selectedEmergency.emergency_id, updateEmergencyForm);
      setSuccess('Emergency case status updated.');
      setModalType(null);
      loadDashboardData();
      if (activeTab === 'emergencies') loadTabData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update emergency case.');
    }
  };

  const handleCreateReferral = async (e) => {
    e.preventDefault();
    try {
      await medicalApi.createReferral(referralForm);
      setSuccess('Hospital referral logged successfully.');
      setModalType(null);
      loadDashboardData();
      if (activeTab === 'referrals') loadTabData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to log hospital referral.');
    }
  };

  const handleUpdateReferral = async (e) => {
    e.preventDefault();
    try {
      await medicalApi.updateReferral(selectedReferral.referral_id, updateReferralForm);
      setSuccess('Hospital referral updated successfully.');
      setModalType(null);
      loadDashboardData();
      if (activeTab === 'referrals') loadTabData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update referral.');
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  const doctorProfile = overview.profile || {
    full_name: user?.full_name || 'Chief Medical Officer',
    staff_number: user?.staff_number || 'MED-0001',
    designation: 'Medical Officer',
    prison_name: 'Welikada Maximum Security Prison',
    department: 'Medical'
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-12">
        {/* Banner Alerts */}
        {error && (
          <div className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
            <button onClick={() => setError('')}><X size={16} /></button>
          </div>
        )}
        {success && (
          <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} />
              <span>{success}</span>
            </div>
            <button onClick={() => setSuccess('')}><X size={16} /></button>
          </div>
        )}

        {/* Section 5: Welcome Header */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#12304A]/10 text-[#12304A]">
                  <Stethoscope size={14} className="text-[#12304A]" />
                  INSTITUTIONAL HEALTHCARE SERVICES
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                  <Shield size={12} />
                  2FA Active
                </span>
              </div>
              <h1 className="text-2xl font-bold text-[#12304A]">
                Welcome back, Dr. {doctorProfile.full_name}
              </h1>
              <p className="text-sm text-slate-500 mt-0.5">
                Here is your healthcare operations overview.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="pr-3 border-r border-slate-200">
                <span className="font-semibold text-slate-800">Staff ID:</span> {doctorProfile.staff_number}
              </div>
              <div className="pr-3 border-r border-slate-200">
                <span className="font-semibold text-slate-800">Facility:</span> {doctorProfile.prison_name}
              </div>
              <div className="pr-3 border-r border-slate-200">
                <span className="font-semibold text-slate-800">Shift:</span> Morning Clinic (08:00 - 16:00)
              </div>
              <div className="flex items-center gap-1 text-slate-700 font-medium">
                <Calendar size={14} className="text-[#6FB8C8]" />
                {overview.systemDate}
              </div>
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                title="Refresh Medical Data"
                className="ml-2 p-1.5 text-slate-600 hover:text-[#12304A] hover:bg-white rounded-lg border border-slate-200 transition"
              >
                <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>
        </div>

        {/* Section 6: 8 Database KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* 1. Total Registered Medical Records */}
          <div
            onClick={() => switchTab('records')}
            className="cursor-pointer bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Registered Records</span>
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <FileText size={18} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#12304A]">{stats.totalMedicalRecords}</span>
              <span className="text-xs text-slate-500">Inmates on file</span>
            </div>
          </div>

          {/* 2. Prisoners Requiring Medical Attention */}
          <div
            onClick={() => switchTab('records')}
            className="cursor-pointer bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-amber-400 transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Attention Required</span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition">
                <AlertTriangle size={18} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-amber-600">{stats.requiringAttention}</span>
              <span className="text-xs text-slate-500">Urgent or review due</span>
            </div>
          </div>

          {/* 3. Medical Appointments Today */}
          <div
            onClick={() => switchTab('appointments')}
            className="cursor-pointer bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Appointments Today</span>
              <div className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <Calendar size={18} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#12304A]">{stats.appointmentsToday}</span>
              <span className="text-xs text-slate-500">Scheduled for today</span>
            </div>
          </div>

          {/* 4. Pending Medical Assessments */}
          <div
            onClick={() => switchTab('assessments')}
            className="cursor-pointer bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pending Assessments</span>
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <ClipboardList size={18} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#12304A]">{stats.pendingAssessments}</span>
              <span className="text-xs text-slate-500">Awaiting clinical eval</span>
            </div>
          </div>

          {/* 5. Active Treatment Cases */}
          <div
            onClick={() => switchTab('treatments')}
            className="cursor-pointer bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Treatments</span>
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <HeartPulse size={18} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#12304A]">{stats.activeTreatments}</span>
              <span className="text-xs text-slate-500">Ongoing regimens</span>
            </div>
          </div>

          {/* 6. Medication Requests or Reviews Pending */}
          <div
            onClick={() => switchTab('medications')}
            className="cursor-pointer bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Medication Reviews</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <Pill size={18} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#12304A]">{stats.pendingMedications}</span>
              <span className="text-xs text-slate-500">Due for physician check</span>
            </div>
          </div>

          {/* 7. Emergency Cases */}
          <div
            onClick={() => switchTab('emergencies')}
            className="cursor-pointer bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-red-500 transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-red-600 uppercase tracking-wider">Emergency Cases</span>
              <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center group-hover:bg-red-600 group-hover:text-white transition">
                <Ambulance size={18} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-red-600">{stats.emergencyCases}</span>
              <span className="text-xs text-slate-500">Active triage</span>
            </div>
          </div>

          {/* 8. Hospital Referrals Pending */}
          <div
            onClick={() => switchTab('referrals')}
            className="cursor-pointer bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-[#6FB8C8] transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Hospital Referrals</span>
              <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center group-hover:bg-[#12304A] group-hover:text-white transition">
                <Building2 size={18} />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#12304A]">{stats.pendingReferrals}</span>
              <span className="text-xs text-slate-500">Pending transfer</span>
            </div>
          </div>
        </div>

        {/* Section 15: Quick Actions Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#12304A] flex items-center gap-1.5">
              <Activity size={15} className="text-[#6FB8C8]" />
              Authorized Healthcare Quick Actions
            </h2>
            <span className="text-[11px] text-slate-400">Strictly Clinical Operations</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            <button
              onClick={() => {
                setRecordForm({
                  inmate_id: inmatesList[0]?.inmate_id || '',
                  blood_group: 'O+',
                  allergies: '',
                  medical_conditions: '',
                  medical_history: '',
                  current_medications: '',
                  diagnosis: '',
                  checkup_details: '',
                  treatment_details: '',
                  medical_notes: '',
                  status: 'ACTIVE',
                  last_checkup_date: new Date().toISOString().split('T')[0],
                  next_checkup_date: ''
                });
                setModalType('NEW_RECORD');
              }}
              className="flex flex-col items-center justify-center p-2.5 text-center bg-slate-50 hover:bg-[#12304A] text-slate-700 hover:text-white rounded-xl border border-slate-200 transition group"
            >
              <FileText size={18} className="text-[#12304A] group-hover:text-[#6FB8C8] mb-1" />
              <span className="text-[11px] font-semibold leading-tight">Register Record</span>
            </button>

            <button
              onClick={() => {
                setAssessmentForm({
                  inmate_id: inmatesList[0]?.inmate_id || '',
                  assessment_date: new Date().toISOString().split('T')[0],
                  general_observations: '',
                  clinical_history: '',
                  examination_findings: '',
                  assessment_summary: '',
                  recommended_followup: '',
                  next_review_date: ''
                });
                setModalType('NEW_ASSESSMENT');
              }}
              className="flex flex-col items-center justify-center p-2.5 text-center bg-slate-50 hover:bg-[#12304A] text-slate-700 hover:text-white rounded-xl border border-slate-200 transition group"
            >
              <ClipboardList size={18} className="text-[#12304A] group-hover:text-[#6FB8C8] mb-1" />
              <span className="text-[11px] font-semibold leading-tight">New Assessment</span>
            </button>

            <button
              onClick={() => {
                setAppointmentForm({
                  inmate_id: inmatesList[0]?.inmate_id || '',
                  appointment_date: new Date().toISOString().split('T')[0],
                  appointment_time: '10:00:00',
                  appointment_type: 'ROUTINE_CHECKUP',
                  notes: ''
                });
                setModalType('NEW_APPOINTMENT');
              }}
              className="flex flex-col items-center justify-center p-2.5 text-center bg-slate-50 hover:bg-[#12304A] text-slate-700 hover:text-white rounded-xl border border-slate-200 transition group"
            >
              <Calendar size={18} className="text-[#12304A] group-hover:text-[#6FB8C8] mb-1" />
              <span className="text-[11px] font-semibold leading-tight">Schedule Consult</span>
            </button>

            <button
              onClick={() => {
                setTreatmentForm({
                  inmate_id: inmatesList[0]?.inmate_id || '',
                  treatment_category: 'GENERAL',
                  diagnosis: '',
                  start_date: new Date().toISOString().split('T')[0],
                  end_date: '',
                  status: 'IN_PROGRESS',
                  follow_up_date: '',
                  treatment_notes: '',
                  progress_updates: ''
                });
                setModalType('NEW_TREATMENT');
              }}
              className="flex flex-col items-center justify-center p-2.5 text-center bg-slate-50 hover:bg-[#12304A] text-slate-700 hover:text-white rounded-xl border border-slate-200 transition group"
            >
              <HeartPulse size={18} className="text-[#12304A] group-hover:text-[#6FB8C8] mb-1" />
              <span className="text-[11px] font-semibold leading-tight">Record Treatment</span>
            </button>

            <button
              onClick={() => {
                setMedicationForm({
                  inmate_id: inmatesList[0]?.inmate_id || '',
                  medication_name: '',
                  dosage: '',
                  frequency: 'Once daily',
                  start_date: new Date().toISOString().split('T')[0],
                  end_date: '',
                  status: 'ACTIVE',
                  review_date: '',
                  remarks: ''
                });
                setModalType('NEW_MEDICATION');
              }}
              className="flex flex-col items-center justify-center p-2.5 text-center bg-slate-50 hover:bg-[#12304A] text-slate-700 hover:text-white rounded-xl border border-slate-200 transition group"
            >
              <Pill size={18} className="text-[#12304A] group-hover:text-[#6FB8C8] mb-1" />
              <span className="text-[11px] font-semibold leading-tight">Prescribe Rx</span>
            </button>

            <button
              onClick={() => {
                setEmergencyForm({
                  inmate_id: inmatesList[0]?.inmate_id || '',
                  location: 'Block A Infirmary',
                  emergency_category: 'TRAUMA',
                  priority: 'HIGH',
                  status: 'REPORTED',
                  initial_assessment: '',
                  treatment_provided: '',
                  resolution_notes: ''
                });
                setModalType('NEW_EMERGENCY');
              }}
              className="flex flex-col items-center justify-center p-2.5 text-center bg-red-50 hover:bg-red-700 text-red-700 hover:text-white rounded-xl border border-red-200 transition group"
            >
              <Ambulance size={18} className="text-red-600 group-hover:text-white mb-1" />
              <span className="text-[11px] font-semibold leading-tight">Log Emergency</span>
            </button>

            <button
              onClick={() => {
                setReferralForm({
                  inmate_id: inmatesList[0]?.inmate_id || '',
                  hospital_name: 'National Hospital of Sri Lanka (NHSL)',
                  referral_date: new Date().toISOString().split('T')[0],
                  appointment_date: '',
                  reason_for_referral: '',
                  status: 'PENDING',
                  follow_up_requirements: ''
                });
                setModalType('NEW_REFERRAL');
              }}
              className="flex flex-col items-center justify-center p-2.5 text-center bg-slate-50 hover:bg-[#12304A] text-slate-700 hover:text-white rounded-xl border border-slate-200 transition group"
            >
              <Building2 size={18} className="text-[#12304A] group-hover:text-[#6FB8C8] mb-1" />
              <span className="text-[11px] font-semibold leading-tight">Hospital Referral</span>
            </button>

            <button
              onClick={() => switchTab('reports')}
              className="flex flex-col items-center justify-center p-2.5 text-center bg-slate-50 hover:bg-[#12304A] text-slate-700 hover:text-white rounded-xl border border-slate-200 transition group"
            >
              <BarChart3 size={18} className="text-[#12304A] group-hover:text-[#6FB8C8] mb-1" />
              <span className="text-[11px] font-semibold leading-tight">Clinical Reports</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation Pill Bar */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none border-b border-slate-200">
          {[
            { id: 'overview', label: 'Operations Overview', icon: Activity },
            { id: 'records', label: 'Prisoner Medical Records', icon: Users },
            { id: 'assessments', label: 'Health Assessments', icon: ClipboardList },
            { id: 'history', label: 'Medical History', icon: History },
            { id: 'appointments', label: 'Appointments', icon: Calendar },
            { id: 'medications', label: 'Medication Management', icon: Pill },
            { id: 'treatments', label: 'Treatment Records', icon: HeartPulse },
            { id: 'emergencies', label: 'Emergency Cases', icon: Ambulance },
            { id: 'referrals', label: 'Hospital Referrals', icon: Building2 },
            { id: 'reports', label: 'Medical Reports', icon: BarChart3 },
            { id: 'notifications', label: `Notifications ${unreadNotifsCount > 0 ? `(${unreadNotifsCount})` : ''}`, icon: Bell }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => switchTab(tab.id)}
                className={`
                  flex items-center gap-2 px-3.5 py-2 rounded-t-lg text-xs font-semibold whitespace-nowrap transition
                  ${isActive
                    ? 'bg-[#12304A] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#12304A] hover:bg-slate-100'
                  }
                `}
              >
                <Icon size={14} className={isActive ? 'text-[#6FB8C8]' : ''} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* =========================================================================
            TAB 1: OVERVIEW
           ========================================================================= */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Today's Appointments & Active Emergencies */}
            <div className="lg:col-span-2 space-y-6">
              {/* Today's Appointments Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar size={18} className="text-[#6FB8C8]" />
                    <h3 className="font-bold text-[#12304A] text-sm">Today's Medical Appointments</h3>
                  </div>
                  <button
                    onClick={() => switchTab('appointments')}
                    className="text-xs text-[#12304A] hover:underline flex items-center gap-1 font-semibold"
                  >
                    View All <ArrowUpRight size={13} />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  {overview.todayAppointments?.length > 0 ? (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="p-3">Time</th>
                          <th className="p-3">Inmate</th>
                          <th className="p-3">Reference</th>
                          <th className="p-3">Type</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {overview.todayAppointments.map(app => (
                          <tr key={app.appointment_id} className="hover:bg-slate-50">
                            <td className="p-3 font-semibold text-[#12304A]">{app.appointment_time}</td>
                            <td className="p-3">
                              <span className="font-medium text-slate-800">{app.inmate_name}</span>
                              <div className="text-[10px] text-slate-400">{app.inmate_number}</div>
                            </td>
                            <td className="p-3 font-mono text-[11px] text-slate-500">{app.appointment_reference}</td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                                {app.appointment_type}
                              </span>
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                app.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                                app.status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                                'bg-blue-100 text-blue-800'
                              }`}>
                                {app.status}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              {app.status === 'SCHEDULED' && (
                                <button
                                  onClick={() => {
                                    setSelectedAppointment(app);
                                    setUpdateAppointmentForm({
                                      status: 'COMPLETED',
                                      cancellation_reason: '',
                                      notes: app.notes || '',
                                      appointment_date: app.appointment_date,
                                      appointment_time: app.appointment_time
                                    });
                                    setModalType('UPDATE_APPOINTMENT');
                                  }}
                                  className="px-2.5 py-1 text-[11px] font-medium bg-[#12304A] text-white rounded hover:bg-[#12304A]/90 transition"
                                >
                                  Complete
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="p-6 text-center text-slate-400 text-xs">
                      No appointments scheduled for today.
                    </div>
                  )}
                </div>
              </div>

              {/* Active Emergencies Card */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Ambulance size={18} className="text-red-600" />
                    <h3 className="font-bold text-[#12304A] text-sm">Active Emergency Medical Cases</h3>
                  </div>
                  <button
                    onClick={() => switchTab('emergencies')}
                    className="text-xs text-red-600 hover:underline flex items-center gap-1 font-semibold"
                  >
                    Triage Center <ArrowUpRight size={13} />
                  </button>
                </div>

                <div className="p-4 space-y-3">
                  {overview.activeEmergencies?.length > 0 ? (
                    overview.activeEmergencies.map(emg => (
                      <div key={emg.emergency_id} className="p-3 rounded-xl border border-red-200 bg-red-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-red-700">{emg.emergency_reference}</span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              emg.priority === 'CRITICAL' ? 'bg-red-600 text-white animate-pulse' : 'bg-red-200 text-red-900'
                            }`}>
                              {emg.priority} PRIORITY
                            </span>
                            <span className="text-[11px] font-semibold text-slate-600">Location: {emg.location}</span>
                          </div>
                          <div className="text-xs text-slate-800 font-medium mt-1">
                            Patient: {emg.inmate_name} ({emg.inmate_number}) &mdash; {emg.emergency_category}
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-1">
                            {emg.initial_assessment || 'Emergency reported. Triage underway.'}
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedEmergency(emg);
                            setUpdateEmergencyForm({
                              status: emg.status,
                              priority: emg.priority,
                              assigned_officer_id: emg.assigned_officer_id || '',
                              initial_assessment: emg.initial_assessment || '',
                              treatment_provided: emg.treatment_provided || '',
                              resolution_notes: emg.resolution_notes || ''
                            });
                            setModalType('UPDATE_EMERGENCY');
                          }}
                          className="self-start sm:self-center px-3 py-1.5 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
                        >
                          Update Triage
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-slate-400 text-xs">
                      No active emergency cases reported at this time.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right 1 Col: Urgent Medication Reviews & Facility Summary */}
            <div className="space-y-6">
              {/* Urgent Medication Reviews */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Pill size={16} className="text-[#6FB8C8]" />
                    <h3 className="font-bold text-[#12304A] text-sm">Medications Due for Review</h3>
                  </div>
                  <button onClick={() => switchTab('medications')} className="text-xs text-[#12304A] hover:underline font-semibold">
                    View All
                  </button>
                </div>

                <div className="mt-3 space-y-2.5">
                  {overview.urgentReviews?.length > 0 ? (
                    overview.urgentReviews.map(med => (
                      <div key={med.medication_id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                        <div className="flex items-center justify-between font-semibold text-[#12304A]">
                          <span>{med.medication_name} ({med.dosage})</span>
                          <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                            Due: {med.review_date}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          Inmate: {med.inmate_name} ({med.inmate_number}) &mdash; {med.frequency}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-4 text-center text-slate-400 text-xs">
                      All active prescriptions are up to date.
                    </div>
                  )}
                </div>
              </div>

              {/* Data Privacy & Ethics Directive Card */}
              <div className="bg-[#12304A] text-white rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-2 text-[#6FB8C8] mb-2 font-bold text-xs uppercase tracking-wider">
                  <Shield size={16} />
                  Medical Privacy Standards
                </div>
                <h4 className="font-semibold text-sm mb-1.5">Strict Confidentiality Enforced</h4>
                <p className="text-xs text-white/80 leading-relaxed">
                  All clinical diagnoses, prescription orders, and health assessments are strictly partitioned from non-medical custodial personnel. Access logs are recorded per statutory oversight.
                </p>
                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-[#6FB8C8]">
                  <span>Authorized Doctor Scope</span>
                  <span>Health Directorate</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: PRISONER MEDICAL RECORDS
           ========================================================================= */}
        {activeTab === 'records' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Prisoner Medical Records</h3>
                <p className="text-xs text-slate-500">
                  Comprehensive biometric, allergy, and chronic condition profiles.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search inmate or reference..."
                    value={recordSearch}
                    onChange={(e) => setRecordSearch(e.target.value)}
                    className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A] w-56"
                  />
                </div>

                <select
                  value={recordStatusFilter}
                  onChange={(e) => setRecordStatusFilter(e.target.value)}
                  className="py-1.5 px-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A]"
                >
                  <option value="">All Statuses</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                  <option value="MONITORED">MONITORED</option>
                </select>

                <button
                  onClick={() => {
                    setRecordForm({
                      inmate_id: inmatesList[0]?.inmate_id || '',
                      blood_group: 'O+',
                      allergies: '',
                      medical_conditions: '',
                      medical_history: '',
                      current_medications: '',
                      diagnosis: '',
                      checkup_details: '',
                      treatment_details: '',
                      medical_notes: '',
                      status: 'ACTIVE',
                      last_checkup_date: new Date().toISOString().split('T')[0],
                      next_checkup_date: ''
                    });
                    setModalType('NEW_RECORD');
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#12304A]/90 transition"
                >
                  <Plus size={15} />
                  Register Record
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Reference</th>
                    <th className="p-3">Inmate Patient</th>
                    <th className="p-3">Blood Group</th>
                    <th className="p-3">Allergies</th>
                    <th className="p-3">Chronic Conditions</th>
                    <th className="p-3">Last Exam</th>
                    <th className="p-3">Next Review</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map(rec => (
                    <tr key={rec.medical_record_id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-medium text-[#12304A]">{rec.record_reference}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-800">{rec.inmate_name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{rec.inmate_number}</div>
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-100">
                          {rec.blood_group || 'Unknown'}
                        </span>
                      </td>
                      <td className="p-3 text-slate-700">
                        {rec.allergies ? (
                          <span className="text-amber-700 font-medium">{rec.allergies}</span>
                        ) : (
                          <span className="text-slate-400">None documented</span>
                        )}
                      </td>
                      <td className="p-3 text-slate-700 max-w-xs truncate" title={rec.medical_conditions}>
                        {rec.medical_conditions || 'None'}
                      </td>
                      <td className="p-3 text-slate-600">{rec.last_checkup_date || 'N/A'}</td>
                      <td className="p-3 text-slate-600">{rec.next_checkup_date || 'N/A'}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          rec.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {rec.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => {
                            setSelectedRecord(rec);
                            setRecordForm({
                              inmate_id: rec.inmate_id,
                              blood_group: rec.blood_group || 'O+',
                              allergies: rec.allergies || '',
                              medical_conditions: rec.medical_conditions || '',
                              medical_history: rec.medical_history || '',
                              current_medications: rec.current_medications || '',
                              diagnosis: rec.diagnosis || '',
                              checkup_details: rec.checkup_details || '',
                              treatment_details: rec.treatment_details || '',
                              medical_notes: rec.medical_notes || '',
                              status: rec.status,
                              last_checkup_date: rec.last_checkup_date || '',
                              next_checkup_date: rec.next_checkup_date || ''
                            });
                            setModalType('EDIT_RECORD');
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-[#12304A] hover:text-white rounded transition"
                        >
                          View / Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                  {records.length === 0 && (
                    <tr>
                      <td colSpan={9} className="p-6 text-center text-slate-400">
                        No medical records found matching your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 3: HEALTH ASSESSMENTS
           ========================================================================= */}
        {activeTab === 'assessments' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Clinical Health Assessments</h3>
                <p className="text-xs text-slate-500">
                  Document general health, clinical history, examination findings, and follow-up directives.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search inmate or assessment..."
                    value={assessmentSearch}
                    onChange={(e) => setAssessmentSearch(e.target.value)}
                    className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A] w-56"
                  />
                </div>

                <button
                  onClick={() => {
                    setAssessmentForm({
                      inmate_id: inmatesList[0]?.inmate_id || '',
                      assessment_date: new Date().toISOString().split('T')[0],
                      general_observations: '',
                      clinical_history: '',
                      examination_findings: '',
                      assessment_summary: '',
                      recommended_followup: '',
                      next_review_date: ''
                    });
                    setModalType('NEW_ASSESSMENT');
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#12304A]/90 transition"
                >
                  <Plus size={15} />
                  Record Assessment
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Reference</th>
                    <th className="p-3">Inmate</th>
                    <th className="p-3">Assessment Date</th>
                    <th className="p-3">Summary / Diagnosis</th>
                    <th className="p-3">Exam Findings</th>
                    <th className="p-3">Next Review</th>
                    <th className="p-3">Medical Officer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assessments.map(item => (
                    <tr key={item.assessment_id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-medium text-[#12304A]">{item.assessment_reference}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-800">{item.inmate_name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{item.inmate_number}</div>
                      </td>
                      <td className="p-3 text-slate-600">{item.assessment_date}</td>
                      <td className="p-3 text-slate-800 max-w-sm">
                        <div className="font-medium">{item.assessment_summary}</div>
                        {item.recommended_followup && (
                          <div className="text-[11px] text-slate-500 mt-0.5">Follow-up: {item.recommended_followup}</div>
                        )}
                      </td>
                      <td className="p-3 text-slate-600 max-w-xs truncate" title={item.examination_findings}>
                        {item.examination_findings || 'None'}
                      </td>
                      <td className="p-3 text-slate-600">{item.next_review_date || 'N/A'}</td>
                      <td className="p-3 text-slate-600 font-medium">{item.assessor_name}</td>
                    </tr>
                  ))}
                  {assessments.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-slate-400">
                        No health assessments recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 4: MEDICAL HISTORY (Inmate Timeline)
           ========================================================================= */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Inmate Clinical Timeline & Medical History</h3>
                <p className="text-xs text-slate-500">
                  Chronological unified log of examinations, treatments, medications, emergencies, and hospital referrals.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700">Select Patient:</span>
                <select
                  value={historyInmateId}
                  onChange={(e) => setHistoryInmateId(e.target.value)}
                  className="py-1.5 px-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A] font-medium"
                >
                  {inmatesList.map(inm => (
                    <option key={inm.inmate_id} value={inm.inmate_id}>
                      {inm.full_name} ({inm.inmate_number}) - Cell: {inm.cell_number || 'A-101'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loadingHistory ? (
              <div className="p-8 text-center"><LoadingSpinner /></div>
            ) : historyData ? (
              <div className="space-y-6">
                {/* Patient Summary Header Card */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div>
                    <h4 className="font-bold text-base text-[#12304A]">{historyData.inmate.inmate_name}</h4>
                    <p className="text-slate-500 font-mono">Inmate ID: {historyData.inmate.inmate_number}</p>
                  </div>
                  <div className="flex flex-wrap gap-4">
                    <div><span className="text-slate-400">Blood Group:</span> <strong className="text-slate-800">{historyData.inmate.blood_group || 'O+'}</strong></div>
                    <div><span className="text-slate-400">Allergies:</span> <strong className="text-amber-700">{historyData.inmate.allergies || 'None documented'}</strong></div>
                    <div><span className="text-slate-400">Chronic Conditions:</span> <strong className="text-slate-800">{historyData.inmate.medical_conditions || 'None'}</strong></div>
                  </div>
                </div>

                {/* Timeline Stream */}
                <div className="relative border-l-2 border-slate-200 ml-4 space-y-6">
                  {/* Assessments */}
                  {historyData.assessments?.map(as => (
                    <div key={`as-${as.assessment_id}`} className="relative pl-6">
                      <div className="absolute -left-2.5 top-1 w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center">
                        <ClipboardList size={11} />
                      </div>
                      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm text-xs">
                        <div className="flex items-center justify-between font-semibold text-[#12304A]">
                          <span>Clinical Health Assessment ({as.assessment_reference})</span>
                          <span className="text-slate-400 text-[11px]">{as.assessment_date}</span>
                        </div>
                        <p className="mt-1 text-slate-700 font-medium">{as.assessment_summary}</p>
                        {as.examination_findings && <p className="text-slate-500 mt-1">Exam: {as.examination_findings}</p>}
                        <div className="mt-2 text-[10px] text-slate-400">Assessed by Dr. {as.officer_name}</div>
                      </div>
                    </div>
                  ))}

                  {/* Treatments */}
                  {historyData.treatments?.map(tr => (
                    <div key={`tr-${tr.treatment_id}`} className="relative pl-6">
                      <div className="absolute -left-2.5 top-1 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center">
                        <HeartPulse size={11} />
                      </div>
                      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm text-xs">
                        <div className="flex items-center justify-between font-semibold text-[#12304A]">
                          <span>Treatment: {tr.treatment_category} ({tr.treatment_reference})</span>
                          <span className="text-slate-400 text-[11px]">{tr.start_date}</span>
                        </div>
                        <p className="mt-1 text-slate-700 font-medium">Diagnosis: {tr.diagnosis}</p>
                        {tr.treatment_notes && <p className="text-slate-500 mt-1">Notes: {tr.treatment_notes}</p>}
                        {tr.progress_updates && <p className="text-slate-600 mt-1 italic">Progress: {tr.progress_updates}</p>}
                        <div className="mt-2 text-[10px] text-slate-400">Status: {tr.status} | Dr. {tr.officer_name}</div>
                      </div>
                    </div>
                  ))}

                  {/* Medications */}
                  {historyData.medications?.map(rx => (
                    <div key={`rx-${rx.medication_id}`} className="relative pl-6">
                      <div className="absolute -left-2.5 top-1 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                        <Pill size={11} />
                      </div>
                      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm text-xs">
                        <div className="flex items-center justify-between font-semibold text-[#12304A]">
                          <span>Prescription: {rx.medication_name} {rx.dosage}</span>
                          <span className="text-slate-400 text-[11px]">Started: {rx.start_date}</span>
                        </div>
                        <p className="mt-1 text-slate-700">Frequency: {rx.frequency} | Status: <strong>{rx.status}</strong></p>
                        {rx.remarks && <p className="text-slate-500 mt-1">Remarks: {rx.remarks}</p>}
                        <div className="mt-2 text-[10px] text-slate-400">Prescribed by Dr. {rx.officer_name}</div>
                      </div>
                    </div>
                  ))}

                  {/* Emergencies */}
                  {historyData.emergencies?.map(em => (
                    <div key={`em-${em.emergency_id}`} className="relative pl-6">
                      <div className="absolute -left-2.5 top-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center">
                        <Ambulance size={11} />
                      </div>
                      <div className="bg-red-50/50 p-3.5 rounded-xl border border-red-200 text-xs">
                        <div className="flex items-center justify-between font-semibold text-red-700">
                          <span>Emergency Incident ({em.emergency_reference}) - {em.priority} Priority</span>
                          <span className="text-slate-400 text-[11px]">{em.reported_at?.split('T')[0]}</span>
                        </div>
                        <p className="mt-1 text-slate-800">Location: {em.location} &mdash; Category: {em.emergency_category}</p>
                        <p className="text-slate-600 mt-1">Assessment: {em.initial_assessment}</p>
                        {em.treatment_provided && <p className="text-slate-700 mt-1 font-medium">Treatment: {em.treatment_provided}</p>}
                      </div>
                    </div>
                  ))}

                  {/* Referrals */}
                  {historyData.referrals?.map(rf => (
                    <div key={`rf-${rf.referral_id}`} className="relative pl-6">
                      <div className="absolute -left-2.5 top-1 w-5 h-5 rounded-full bg-purple-500 text-white flex items-center justify-center">
                        <Building2 size={11} />
                      </div>
                      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm text-xs">
                        <div className="flex items-center justify-between font-semibold text-[#12304A]">
                          <span>Hospital Referral: {rf.hospital_name}</span>
                          <span className="text-slate-400 text-[11px]">{rf.referral_date}</span>
                        </div>
                        <p className="mt-1 text-slate-700">Reason: {rf.reason_for_referral}</p>
                        {rf.follow_up_requirements && <p className="text-slate-500 mt-1">Escort/Follow-up: {rf.follow_up_requirements}</p>}
                        <div className="mt-2 text-[10px] text-slate-400">Status: {rf.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-400 text-xs">
                Select an inmate to inspect complete clinical medical history.
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 5: APPOINTMENTS
           ========================================================================= */}
        {activeTab === 'appointments' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Medical Appointment Management</h3>
                <p className="text-xs text-slate-500">
                  Schedule, complete, or reschedule custodial clinic appointments.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search appointment or inmate..."
                    value={appointmentSearch}
                    onChange={(e) => setAppointmentSearch(e.target.value)}
                    className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A] w-52"
                  />
                </div>

                <select
                  value={appointmentStatusFilter}
                  onChange={(e) => setAppointmentStatusFilter(e.target.value)}
                  className="py-1.5 px-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A]"
                >
                  <option value="">All Statuses</option>
                  <option value="SCHEDULED">SCHEDULED</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="CANCELLED">CANCELLED</option>
                  <option value="RESCHEDULED">RESCHEDULED</option>
                  <option value="MISSED">MISSED</option>
                </select>

                <button
                  onClick={() => {
                    setAppointmentForm({
                      inmate_id: inmatesList[0]?.inmate_id || '',
                      appointment_date: new Date().toISOString().split('T')[0],
                      appointment_time: '10:00:00',
                      appointment_type: 'ROUTINE_CHECKUP',
                      notes: ''
                    });
                    setModalType('NEW_APPOINTMENT');
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#12304A]/90 transition"
                >
                  <Plus size={15} />
                  Schedule Appointment
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Reference</th>
                    <th className="p-3">Patient Inmate</th>
                    <th className="p-3">Date & Time</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Clinical Notes</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointments.map(app => (
                    <tr key={app.appointment_id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-medium text-[#12304A]">{app.appointment_reference}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-800">{app.inmate_name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{app.inmate_number}</div>
                      </td>
                      <td className="p-3 text-slate-700 font-medium">
                        {app.appointment_date} at {app.appointment_time}
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                          {app.appointment_type}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          app.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                          app.status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {app.status}
                        </span>
                      </td>
                      <td className="p-3 text-slate-600 max-w-xs truncate" title={app.notes}>
                        {app.notes || 'None'}
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => {
                            setSelectedAppointment(app);
                            setUpdateAppointmentForm({
                              status: app.status,
                              cancellation_reason: app.cancellation_reason || '',
                              notes: app.notes || '',
                              appointment_date: app.appointment_date,
                              appointment_time: app.appointment_time
                            });
                            setModalType('UPDATE_APPOINTMENT');
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-[#12304A] hover:text-white rounded transition"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                  {appointments.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-slate-400">
                        No appointments found matching current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 6: MEDICATION MANAGEMENT
           ========================================================================= */}
        {activeTab === 'medications' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Medication & Pharmacy Management</h3>
                <p className="text-xs text-slate-500">
                  Prescribe, review, and maintain administration audit logs for controlled institutional medications.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search medication or inmate..."
                    value={medicationSearch}
                    onChange={(e) => setMedicationSearch(e.target.value)}
                    className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A] w-52"
                  />
                </div>

                <select
                  value={medicationStatusFilter}
                  onChange={(e) => setMedicationStatusFilter(e.target.value)}
                  className="py-1.5 px-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A]"
                >
                  <option value="">All Statuses</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="DISCONTINUED">DISCONTINUED</option>
                  <option value="PENDING_REVIEW">PENDING_REVIEW</option>
                </select>

                <button
                  onClick={() => {
                    setMedicationForm({
                      inmate_id: inmatesList[0]?.inmate_id || '',
                      medication_name: '',
                      dosage: '',
                      frequency: 'Once daily',
                      start_date: new Date().toISOString().split('T')[0],
                      end_date: '',
                      status: 'ACTIVE',
                      review_date: '',
                      remarks: ''
                    });
                    setModalType('NEW_MEDICATION');
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#12304A]/90 transition"
                >
                  <Plus size={15} />
                  Prescribe Medication
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Reference</th>
                    <th className="p-3">Patient Inmate</th>
                    <th className="p-3">Drug Name</th>
                    <th className="p-3">Dosage & Frequency</th>
                    <th className="p-3">Duration</th>
                    <th className="p-3">Review Date</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {medications.map(med => (
                    <tr key={med.medication_id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-medium text-[#12304A]">{med.medication_reference}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-800">{med.inmate_name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{med.inmate_number}</div>
                      </td>
                      <td className="p-3 font-bold text-slate-800">{med.medication_name}</td>
                      <td className="p-3 text-slate-700">
                        {med.dosage} &bull; <span className="text-slate-500">{med.frequency}</span>
                      </td>
                      <td className="p-3 text-slate-600">
                        {med.start_date} to {med.end_date || 'Ongoing'}
                      </td>
                      <td className="p-3 text-slate-700 font-semibold">{med.review_date || 'N/A'}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          med.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' :
                          med.status === 'DISCONTINUED' ? 'bg-red-100 text-red-800' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {med.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => {
                            setSelectedMedication(med);
                            setUpdateMedicationForm({
                              status: med.status,
                              remarks: med.remarks || '',
                              review_date: med.review_date || '',
                              administration_log: ''
                            });
                            setModalType('UPDATE_MEDICATION');
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-[#12304A] hover:text-white rounded transition"
                        >
                          Review / Log
                        </button>
                      </td>
                    </tr>
                  ))}
                  {medications.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-6 text-center text-slate-400">
                        No medication records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 7: TREATMENT RECORDS
           ========================================================================= */}
        {activeTab === 'treatments' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Clinical Treatment Regimens</h3>
                <p className="text-xs text-slate-500">
                  Track chronic care, injury management, infection control, and psychiatric follow-up programs.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search treatment or diagnosis..."
                    value={treatmentSearch}
                    onChange={(e) => setTreatmentSearch(e.target.value)}
                    className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A] w-52"
                  />
                </div>

                <select
                  value={treatmentStatusFilter}
                  onChange={(e) => setTreatmentStatusFilter(e.target.value)}
                  className="py-1.5 px-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A]"
                >
                  <option value="">All Statuses</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="REFERRED">REFERRED</option>
                </select>

                <button
                  onClick={() => {
                    setTreatmentForm({
                      inmate_id: inmatesList[0]?.inmate_id || '',
                      treatment_category: 'CHRONIC_CARE',
                      diagnosis: '',
                      start_date: new Date().toISOString().split('T')[0],
                      end_date: '',
                      status: 'IN_PROGRESS',
                      follow_up_date: '',
                      treatment_notes: '',
                      progress_updates: ''
                    });
                    setModalType('NEW_TREATMENT');
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#12304A]/90 transition"
                >
                  <Plus size={15} />
                  New Treatment Plan
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Reference</th>
                    <th className="p-3">Inmate Patient</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Diagnosis</th>
                    <th className="p-3">Dates</th>
                    <th className="p-3">Follow-up</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {treatments.map(trt => (
                    <tr key={trt.treatment_id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-medium text-[#12304A]">{trt.treatment_reference}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-800">{trt.inmate_name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{trt.inmate_number}</div>
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                          {trt.treatment_category}
                        </span>
                      </td>
                      <td className="p-3 font-medium text-slate-800 max-w-xs">{trt.diagnosis}</td>
                      <td className="p-3 text-slate-600">{trt.start_date} to {trt.end_date || 'Present'}</td>
                      <td className="p-3 text-slate-700 font-semibold">{trt.follow_up_date || 'N/A'}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          trt.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-800' :
                          trt.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {trt.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => {
                            setSelectedTreatment(trt);
                            setUpdateTreatmentForm({
                              status: trt.status,
                              end_date: trt.end_date || '',
                              follow_up_date: trt.follow_up_date || '',
                              treatment_notes: trt.treatment_notes || '',
                              progress_updates: ''
                            });
                            setModalType('UPDATE_TREATMENT');
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-[#12304A] hover:text-white rounded transition"
                        >
                          Update Progress
                        </button>
                      </td>
                    </tr>
                  ))}
                  {treatments.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-6 text-center text-slate-400">
                        No treatment records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 8: EMERGENCY CASES
           ========================================================================= */}
        {activeTab === 'emergencies' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-lg text-red-600 flex items-center gap-2">
                  <Ambulance size={20} />
                  Emergency Medical Incident Center
                </h3>
                <p className="text-xs text-slate-500">
                  Urgent trauma, cardiac, respiratory, and toxicological triage registry.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={emergencyPriorityFilter}
                  onChange={(e) => setEmergencyPriorityFilter(e.target.value)}
                  className="py-1.5 px-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A]"
                >
                  <option value="">All Priorities</option>
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="LOW">LOW</option>
                </select>

                <select
                  value={emergencyStatusFilter}
                  onChange={(e) => setEmergencyStatusFilter(e.target.value)}
                  className="py-1.5 px-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A]"
                >
                  <option value="">All Statuses</option>
                  <option value="REPORTED">REPORTED</option>
                  <option value="UNDER_TREATMENT">UNDER_TREATMENT</option>
                  <option value="MONITORING">MONITORING</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>

                <button
                  onClick={() => {
                    setEmergencyForm({
                      inmate_id: inmatesList[0]?.inmate_id || '',
                      location: 'Block A Infirmary',
                      emergency_category: 'TRAUMA',
                      priority: 'HIGH',
                      status: 'REPORTED',
                      initial_assessment: '',
                      treatment_provided: '',
                      resolution_notes: ''
                    });
                    setModalType('NEW_EMERGENCY');
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                >
                  <Plus size={15} />
                  Log Emergency Case
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Reference</th>
                    <th className="p-3">Patient Inmate</th>
                    <th className="p-3">Priority</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Location</th>
                    <th className="p-3">Reported Time</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {emergencies.map(emg => (
                    <tr key={emg.emergency_id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-bold text-red-700">{emg.emergency_reference}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-800">{emg.inmate_name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{emg.inmate_number}</div>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          emg.priority === 'CRITICAL' ? 'bg-red-600 text-white animate-pulse' :
                          emg.priority === 'HIGH' ? 'bg-red-100 text-red-800' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {emg.priority}
                        </span>
                      </td>
                      <td className="p-3 font-medium text-slate-700">{emg.emergency_category}</td>
                      <td className="p-3 text-slate-600">{emg.location}</td>
                      <td className="p-3 text-slate-500 font-mono">{emg.reported_at?.replace('T', ' ').substring(0, 16)}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                          {emg.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => {
                            setSelectedEmergency(emg);
                            setUpdateEmergencyForm({
                              status: emg.status,
                              priority: emg.priority,
                              assigned_officer_id: emg.assigned_officer_id || '',
                              initial_assessment: emg.initial_assessment || '',
                              treatment_provided: emg.treatment_provided || '',
                              resolution_notes: emg.resolution_notes || ''
                            });
                            setModalType('UPDATE_EMERGENCY');
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium bg-red-50 text-red-700 hover:bg-red-600 hover:text-white rounded border border-red-200 transition"
                        >
                          Triage & Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                  {emergencies.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-6 text-center text-slate-400">
                        No emergency cases currently on record.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 9: HOSPITAL REFERRALS
           ========================================================================= */}
        {activeTab === 'referrals' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">External Hospital Referrals</h3>
                <p className="text-xs text-slate-500">
                  Manage specialist hospital visits, civil healthcare facility referrals, and custodial escort requisitions.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={referralStatusFilter}
                  onChange={(e) => setReferralStatusFilter(e.target.value)}
                  className="py-1.5 px-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A]"
                >
                  <option value="">All Statuses</option>
                  <option value="PENDING">PENDING</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>

                <button
                  onClick={() => {
                    setReferralForm({
                      inmate_id: inmatesList[0]?.inmate_id || '',
                      hospital_name: 'National Hospital of Sri Lanka (NHSL)',
                      referral_date: new Date().toISOString().split('T')[0],
                      appointment_date: '',
                      reason_for_referral: '',
                      status: 'PENDING',
                      follow_up_requirements: ''
                    });
                    setModalType('NEW_REFERRAL');
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#12304A]/90 transition"
                >
                  <Plus size={15} />
                  Create Referral
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3">Reference</th>
                    <th className="p-3">Patient Inmate</th>
                    <th className="p-3">Target Hospital</th>
                    <th className="p-3">Reason for Referral</th>
                    <th className="p-3">Referral Date</th>
                    <th className="p-3">Hospital Appt</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {referrals.map(ref => (
                    <tr key={ref.referral_id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-medium text-[#12304A]">{ref.referral_reference}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-800">{ref.inmate_name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{ref.inmate_number}</div>
                      </td>
                      <td className="p-3 font-bold text-slate-800">{ref.hospital_name}</td>
                      <td className="p-3 text-slate-700 max-w-sm">{ref.reason_for_referral}</td>
                      <td className="p-3 text-slate-600">{ref.referral_date}</td>
                      <td className="p-3 text-slate-700 font-semibold">{ref.appointment_date || 'TBD'}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          ref.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                          ref.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {ref.status}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => {
                            setSelectedReferral(ref);
                            setUpdateReferralForm({
                              status: ref.status,
                              appointment_date: ref.appointment_date || '',
                              follow_up_requirements: ref.follow_up_requirements || ''
                            });
                            setModalType('UPDATE_REFERRAL');
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-[#12304A] hover:text-white rounded transition"
                        >
                          Update
                        </button>
                      </td>
                    </tr>
                  ))}
                  {referrals.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-6 text-center text-slate-400">
                        No hospital referrals logged.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 10: MEDICAL REPORTS
           ========================================================================= */}
        {activeTab === 'reports' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Institutional Healthcare Reports</h3>
                <p className="text-xs text-slate-500">
                  Generate validated clinical statistics and workload summaries.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  className="py-1.5 px-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-[#12304A] font-semibold"
                >
                  <option value="APPOINTMENTS">Appointments Report</option>
                  <option value="ASSESSMENTS">Assessments Report</option>
                  <option value="TREATMENTS">Treatments Report</option>
                  <option value="EMERGENCIES">Emergencies Report</option>
                  <option value="REFERRALS">Referrals Report</option>
                  <option value="WORKLOAD">Clinical Workload Summary</option>
                </select>

                <div className="flex items-center gap-1 text-xs">
                  <input
                    type="date"
                    value={reportStartDate}
                    onChange={(e) => setReportStartDate(e.target.value)}
                    className="py-1 px-2 border rounded-lg text-xs"
                  />
                  <span>to</span>
                  <input
                    type="date"
                    value={reportEndDate}
                    onChange={(e) => setReportEndDate(e.target.value)}
                    className="py-1 px-2 border rounded-lg text-xs"
                  />
                </div>

                <button
                  onClick={loadReport}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#12304A] text-white rounded-lg hover:bg-[#12304A]/90 transition"
                >
                  Filter Report
                </button>
              </div>
            </div>

            {loadingReport ? (
              <div className="p-8 text-center"><LoadingSpinner /></div>
            ) : reportData ? (
              <div className="space-y-6">
                {/* Summary Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(reportData.summary || {}).map(([k, v]) => (
                    <div key={k} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        {k.replace(/([A-Z])/g, ' $1')}
                      </span>
                      <div className="mt-2 text-2xl font-bold text-[#12304A]">{v}</div>
                    </div>
                  ))}
                </div>

                {/* Report Table */}
                {reportData.data?.length > 0 && (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="p-3">Reference / ID</th>
                          <th className="p-3">Inmate</th>
                          <th className="p-3">Details / Diagnosis</th>
                          <th className="p-3">Date</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {reportData.data.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-medium text-[#12304A]">
                              {item.appointment_reference || item.assessment_reference || item.treatment_reference || item.emergency_reference || item.referral_reference || `#${idx + 1}`}
                            </td>
                            <td className="p-3 font-semibold text-slate-800">{item.inmate_name} ({item.inmate_number})</td>
                            <td className="p-3 text-slate-700">
                              {item.appointment_type || item.assessment_summary || item.diagnosis || item.emergency_category || item.hospital_name}
                            </td>
                            <td className="p-3 text-slate-600">
                              {item.appointment_date || item.assessment_date || item.start_date || item.reported_at?.split('T')[0] || item.referral_date}
                            </td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                                {item.status || item.priority || 'RECORDED'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}

        {/* =========================================================================
            TAB 11: NOTIFICATIONS
           ========================================================================= */}
        {activeTab === 'notifications' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-lg text-[#12304A]">Clinical Alerts & Notifications</h3>
                <p className="text-xs text-slate-500">
                  Real-time clinical emergencies, medication review dates, and scheduled assessments.
                </p>
              </div>
              <button
                onClick={handleMarkAllNotificationsRead}
                className="text-xs font-semibold text-[#12304A] hover:underline"
              >
                Mark All as Read
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {notifications.map(notif => (
                <div
                  key={notif.notification_id}
                  className={`p-4 flex items-start justify-between gap-4 transition ${
                    notif.is_read ? 'bg-white opacity-70' : 'bg-slate-50/70 font-medium'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg mt-0.5 ${
                      notif.category === 'EMERGENCY' ? 'bg-red-100 text-red-700' :
                      notif.category === 'MEDICATION' ? 'bg-emerald-100 text-emerald-700' :
                      notif.category === 'REFERRAL' ? 'bg-purple-100 text-purple-700' :
                      'bg-blue-100 text-blue-700'
                    }`}>
                      {notif.category === 'EMERGENCY' ? <Ambulance size={16} /> :
                       notif.category === 'MEDICATION' ? <Pill size={16} /> :
                       notif.category === 'REFERRAL' ? <Building2 size={16} /> :
                       <Calendar size={16} />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#12304A]">{notif.title}</span>
                        {!notif.is_read && (
                          <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{notif.message}</p>
                      <span className="text-[10px] text-slate-400 mt-1.5 block">
                        {notif.created_at?.replace('T', ' ').substring(0, 16)}
                      </span>
                    </div>
                  </div>

                  {!notif.is_read && (
                    <button
                      onClick={() => handleMarkNotificationRead(notif.notification_id)}
                      className="text-xs text-blue-600 hover:text-blue-800 font-semibold px-2.5 py-1 rounded border border-blue-200 hover:bg-blue-50 transition"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))}
              {notifications.length === 0 && (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No notifications to display.
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            MODAL FORMS
           ========================================================================= */}

        {/* 1. Register / Edit Medical Record Modal */}
        {(modalType === 'NEW_RECORD' || modalType === 'EDIT_RECORD') && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl border border-slate-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <h3 className="font-bold text-base text-[#12304A]">
                  {modalType === 'NEW_RECORD' ? 'Register New Prisoner Medical Record' : 'Edit Medical Record'}
                </h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              <form onSubmit={modalType === 'NEW_RECORD' ? handleCreateRecord : handleUpdateRecord} className="mt-4 space-y-4 text-xs">
                {modalType === 'NEW_RECORD' && (
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Select Inmate Patient *</label>
                    <select
                      value={recordForm.inmate_id}
                      onChange={(e) => setRecordForm({ ...recordForm, inmate_id: e.target.value })}
                      required
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    >
                      {inmatesList.map(inm => (
                        <option key={inm.inmate_id} value={inm.inmate_id}>
                          {inm.full_name} ({inm.inmate_number}) - Cell: {inm.cell_number || 'A-101'}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Blood Group</label>
                    <select
                      value={recordForm.blood_group}
                      onChange={(e) => setRecordForm({ ...recordForm, blood_group: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    >
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Record Status</label>
                    <select
                      value={recordForm.status}
                      onChange={(e) => setRecordForm({ ...recordForm, status: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="ARCHIVED">ARCHIVED</option>
                      <option value="MONITORED">MONITORED</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Known Allergies (Food / Drugs)</label>
                  <input
                    type="text"
                    value={recordForm.allergies}
                    onChange={(e) => setRecordForm({ ...recordForm, allergies: e.target.value })}
                    placeholder="e.g. Penicillin, NSAIDs, Peanuts"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Medical Conditions (Chronic / Acute)</label>
                  <textarea
                    rows={2}
                    value={recordForm.medical_conditions}
                    onChange={(e) => setRecordForm({ ...recordForm, medical_conditions: e.target.value })}
                    placeholder="e.g. Essential Hypertension, Type II Diabetes, Asthma"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Clinical Diagnosis & Notes</label>
                  <textarea
                    rows={3}
                    value={recordForm.diagnosis}
                    onChange={(e) => setRecordForm({ ...recordForm, diagnosis: e.target.value })}
                    placeholder="Primary physician diagnosis and medical notes"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Last Examination Date</label>
                    <input
                      type="date"
                      value={recordForm.last_checkup_date}
                      onChange={(e) => setRecordForm({ ...recordForm, last_checkup_date: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Next Scheduled Review</label>
                    <input
                      type="date"
                      value={recordForm.next_checkup_date}
                      onChange={(e) => setRecordForm({ ...recordForm, next_checkup_date: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#12304A] text-white hover:bg-[#12304A]/90 font-semibold"
                  >
                    Save Medical Record
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 2. New Health Assessment Modal */}
        {modalType === 'NEW_ASSESSMENT' && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl border border-slate-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <h3 className="font-bold text-base text-[#12304A]">Record Health Assessment</h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              <form onSubmit={handleCreateAssessment} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Inmate Patient *</label>
                  <select
                    value={assessmentForm.inmate_id}
                    onChange={(e) => setAssessmentForm({ ...assessmentForm, inmate_id: e.target.value })}
                    required
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  >
                    {inmatesList.map(inm => (
                      <option key={inm.inmate_id} value={inm.inmate_id}>
                        {inm.full_name} ({inm.inmate_number})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Assessment Date *</label>
                    <input
                      type="date"
                      value={assessmentForm.assessment_date}
                      onChange={(e) => setAssessmentForm({ ...assessmentForm, assessment_date: e.target.value })}
                      required
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Next Review Date</label>
                    <input
                      type="date"
                      value={assessmentForm.next_review_date}
                      onChange={(e) => setAssessmentForm({ ...assessmentForm, next_review_date: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">General Observations</label>
                  <input
                    type="text"
                    value={assessmentForm.general_observations}
                    onChange={(e) => setAssessmentForm({ ...assessmentForm, general_observations: e.target.value })}
                    placeholder="Alertness, posture, acute distress observations"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Examination Findings (Vitals, Systems)</label>
                  <textarea
                    rows={2}
                    value={assessmentForm.examination_findings}
                    onChange={(e) => setAssessmentForm({ ...assessmentForm, examination_findings: e.target.value })}
                    placeholder="BP, Heart Rate, Respiratory, SpO2, Auscultation"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Assessment Summary *</label>
                  <textarea
                    rows={2}
                    value={assessmentForm.assessment_summary}
                    onChange={(e) => setAssessmentForm({ ...assessmentForm, assessment_summary: e.target.value })}
                    required
                    placeholder="Physician's diagnostic conclusion and fitness for custody"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Recommended Follow-up</label>
                  <input
                    type="text"
                    value={assessmentForm.recommended_followup}
                    onChange={(e) => setAssessmentForm({ ...assessmentForm, recommended_followup: e.target.value })}
                    placeholder="Specialist consult, laboratory workup, cell accommodations"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#12304A] text-white hover:bg-[#12304A]/90 font-semibold"
                  >
                    Record Assessment
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 3. Schedule Appointment Modal */}
        {modalType === 'NEW_APPOINTMENT' && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <h3 className="font-bold text-base text-[#12304A]">Schedule Medical Appointment</h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              <form onSubmit={handleScheduleAppointment} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Inmate Patient *</label>
                  <select
                    value={appointmentForm.inmate_id}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, inmate_id: e.target.value })}
                    required
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  >
                    {inmatesList.map(inm => (
                      <option key={inm.inmate_id} value={inm.inmate_id}>
                        {inm.full_name} ({inm.inmate_number})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Date *</label>
                    <input
                      type="date"
                      value={appointmentForm.appointment_date}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, appointment_date: e.target.value })}
                      required
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Time *</label>
                    <input
                      type="time"
                      value={appointmentForm.appointment_time}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, appointment_time: e.target.value })}
                      required
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Consultation Type</label>
                  <select
                    value={appointmentForm.appointment_type}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, appointment_type: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  >
                    <option value="ROUTINE_CHECKUP">ROUTINE_CHECKUP</option>
                    <option value="FOLLOW_UP">FOLLOW_UP</option>
                    <option value="SPECIALIST_CONSULT">SPECIALIST_CONSULT</option>
                    <option value="DENTAL">DENTAL</option>
                    <option value="MENTAL_HEALTH">MENTAL_HEALTH</option>
                    <option value="EMERGENCY">EMERGENCY</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Clinical Appointment Notes</label>
                  <textarea
                    rows={2}
                    value={appointmentForm.notes}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, notes: e.target.value })}
                    placeholder="Chief complaint or consultation objectives"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#12304A] text-white hover:bg-[#12304A]/90 font-semibold"
                  >
                    Schedule Appointment
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 4. Update Appointment Modal */}
        {modalType === 'UPDATE_APPOINTMENT' && selectedAppointment && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <h3 className="font-bold text-base text-[#12304A]">
                  Manage Appointment ({selectedAppointment.appointment_reference})
                </h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              <form onSubmit={handleUpdateAppointment} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Appointment Status</label>
                  <select
                    value={updateAppointmentForm.status}
                    onChange={(e) => setUpdateAppointmentForm({ ...updateAppointmentForm, status: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  >
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="CANCELLED">CANCELLED</option>
                    <option value="RESCHEDULED">RESCHEDULED</option>
                    <option value="MISSED">MISSED</option>
                    <option value="SCHEDULED">SCHEDULED</option>
                  </select>
                </div>

                {updateAppointmentForm.status === 'CANCELLED' && (
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Authorized Cancellation Reason *</label>
                    <input
                      type="text"
                      value={updateAppointmentForm.cancellation_reason}
                      onChange={(e) => setUpdateAppointmentForm({ ...updateAppointmentForm, cancellation_reason: e.target.value })}
                      required
                      placeholder="e.g. Inmate in court session, emergency hospital transfer"
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                )}

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Outcome / Consultation Notes</label>
                  <textarea
                    rows={3}
                    value={updateAppointmentForm.notes}
                    onChange={(e) => setUpdateAppointmentForm({ ...updateAppointmentForm, notes: e.target.value })}
                    placeholder="Observations, prescriptions administered, or advice"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#12304A] text-white hover:bg-[#12304A]/90 font-semibold"
                  >
                    Update Appointment
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 5. Prescribe Medication Modal */}
        {modalType === 'NEW_MEDICATION' && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <h3 className="font-bold text-base text-[#12304A]">Prescribe Medication Order</h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              <form onSubmit={handlePrescribeMedication} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Inmate Patient *</label>
                  <select
                    value={medicationForm.inmate_id}
                    onChange={(e) => setMedicationForm({ ...medicationForm, inmate_id: e.target.value })}
                    required
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  >
                    {inmatesList.map(inm => (
                      <option key={inm.inmate_id} value={inm.inmate_id}>
                        {inm.full_name} ({inm.inmate_number})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Medication Name *</label>
                    <input
                      type="text"
                      value={medicationForm.medication_name}
                      onChange={(e) => setMedicationForm({ ...medicationForm, medication_name: e.target.value })}
                      required
                      placeholder="e.g. Metformin, Amlodipine"
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Dosage *</label>
                    <input
                      type="text"
                      value={medicationForm.dosage}
                      onChange={(e) => setMedicationForm({ ...medicationForm, dosage: e.target.value })}
                      required
                      placeholder="e.g. 500mg, 5mg, 1 puff"
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Frequency *</label>
                    <input
                      type="text"
                      value={medicationForm.frequency}
                      onChange={(e) => setMedicationForm({ ...medicationForm, frequency: e.target.value })}
                      required
                      placeholder="e.g. Twice daily after meals"
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Review Date</label>
                    <input
                      type="date"
                      value={medicationForm.review_date}
                      onChange={(e) => setMedicationForm({ ...medicationForm, review_date: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Start Date</label>
                    <input
                      type="date"
                      value={medicationForm.start_date}
                      onChange={(e) => setMedicationForm({ ...medicationForm, start_date: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">End Date (optional)</label>
                    <input
                      type="date"
                      value={medicationForm.end_date}
                      onChange={(e) => setMedicationForm({ ...medicationForm, end_date: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Physician Remarks</label>
                  <input
                    type="text"
                    value={medicationForm.remarks}
                    onChange={(e) => setMedicationForm({ ...medicationForm, remarks: e.target.value })}
                    placeholder="Adherence monitoring, special dietary instructions"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#12304A] text-white hover:bg-[#12304A]/90 font-semibold"
                  >
                    Prescribe
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 6. Update Medication Modal */}
        {modalType === 'UPDATE_MEDICATION' && selectedMedication && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <h3 className="font-bold text-base text-[#12304A]">
                  Review Prescription: {selectedMedication.medication_name}
                </h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              <form onSubmit={handleUpdateMedication} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Medication Status</label>
                  <select
                    value={updateMedicationForm.status}
                    onChange={(e) => setUpdateMedicationForm({ ...updateMedicationForm, status: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="DISCONTINUED">DISCONTINUED</option>
                    <option value="PENDING_REVIEW">PENDING_REVIEW</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Next Review Date</label>
                  <input
                    type="date"
                    value={updateMedicationForm.review_date}
                    onChange={(e) => setUpdateMedicationForm({ ...updateMedicationForm, review_date: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Physician Review Remarks</label>
                  <input
                    type="text"
                    value={updateMedicationForm.remarks}
                    onChange={(e) => setUpdateMedicationForm({ ...updateMedicationForm, remarks: e.target.value })}
                    placeholder="Tolerability, efficacy, or dose adjustment"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Append Administration Log</label>
                  <textarea
                    rows={2}
                    value={updateMedicationForm.administration_log}
                    onChange={(e) => setUpdateMedicationForm({ ...updateMedicationForm, administration_log: e.target.value })}
                    placeholder="Log dose administration by nursing staff"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#12304A] text-white hover:bg-[#12304A]/90 font-semibold"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 7. New Treatment Modal */}
        {modalType === 'NEW_TREATMENT' && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <h3 className="font-bold text-base text-[#12304A]">Formulate Clinical Treatment Plan</h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              <form onSubmit={handleCreateTreatment} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Inmate Patient *</label>
                  <select
                    value={treatmentForm.inmate_id}
                    onChange={(e) => setTreatmentForm({ ...treatmentForm, inmate_id: e.target.value })}
                    required
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  >
                    {inmatesList.map(inm => (
                      <option key={inm.inmate_id} value={inm.inmate_id}>
                        {inm.full_name} ({inm.inmate_number})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Treatment Category *</label>
                    <select
                      value={treatmentForm.treatment_category}
                      onChange={(e) => setTreatmentForm({ ...treatmentForm, treatment_category: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    >
                      <option value="CHRONIC_CARE">CHRONIC_CARE</option>
                      <option value="INJURY_MANAGEMENT">INJURY_MANAGEMENT</option>
                      <option value="INFECTION_CONTROL">INFECTION_CONTROL</option>
                      <option value="POST_OPERATIVE">POST_OPERATIVE</option>
                      <option value="PSYCHIATRIC">PSYCHIATRIC</option>
                      <option value="GENERAL">GENERAL</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Follow-up Date</label>
                    <input
                      type="date"
                      value={treatmentForm.follow_up_date}
                      onChange={(e) => setTreatmentForm({ ...treatmentForm, follow_up_date: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Primary Diagnosis *</label>
                  <input
                    type="text"
                    value={treatmentForm.diagnosis}
                    onChange={(e) => setTreatmentForm({ ...treatmentForm, diagnosis: e.target.value })}
                    required
                    placeholder="Diagnosis or condition being treated"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Treatment Protocol & Directives</label>
                  <textarea
                    rows={3}
                    value={treatmentForm.treatment_notes}
                    onChange={(e) => setTreatmentForm({ ...treatmentForm, treatment_notes: e.target.value })}
                    placeholder="Detailed medical regimen, therapy, monitoring requirements"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#12304A] text-white hover:bg-[#12304A]/90 font-semibold"
                  >
                    Formulate Plan
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 8. Update Treatment Modal */}
        {modalType === 'UPDATE_TREATMENT' && selectedTreatment && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <h3 className="font-bold text-base text-[#12304A]">
                  Update Treatment ({selectedTreatment.treatment_reference})
                </h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              <form onSubmit={handleUpdateTreatment} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Status</label>
                  <select
                    value={updateTreatmentForm.status}
                    onChange={(e) => setUpdateTreatmentForm({ ...updateTreatmentForm, status: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  >
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                    <option value="REFERRED">REFERRED</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Next Follow-up Date</label>
                  <input
                    type="date"
                    value={updateTreatmentForm.follow_up_date}
                    onChange={(e) => setUpdateTreatmentForm({ ...updateTreatmentForm, follow_up_date: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Log Progress Update</label>
                  <textarea
                    rows={3}
                    value={updateTreatmentForm.progress_updates}
                    onChange={(e) => setUpdateTreatmentForm({ ...updateTreatmentForm, progress_updates: e.target.value })}
                    placeholder="Patient response, clinical improvement, or complications"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#12304A] text-white hover:bg-[#12304A]/90 font-semibold"
                  >
                    Save Progress
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 9. Log Emergency Case Modal */}
        {modalType === 'NEW_EMERGENCY' && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-red-200">
              <div className="flex items-center justify-between pb-4 border-b border-red-200">
                <h3 className="font-bold text-base text-red-700 flex items-center gap-1.5">
                  <Ambulance size={18} />
                  Log Emergency Medical Incident
                </h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              <form onSubmit={handleCreateEmergency} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Inmate Patient *</label>
                  <select
                    value={emergencyForm.inmate_id}
                    onChange={(e) => setEmergencyForm({ ...emergencyForm, inmate_id: e.target.value })}
                    required
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  >
                    {inmatesList.map(inm => (
                      <option key={inm.inmate_id} value={inm.inmate_id}>
                        {inm.full_name} ({inm.inmate_number})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Priority Level *</label>
                    <select
                      value={emergencyForm.priority}
                      onChange={(e) => setEmergencyForm({ ...emergencyForm, priority: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    >
                      <option value="CRITICAL">CRITICAL (Immediate Life Threat)</option>
                      <option value="HIGH">HIGH (Severe Condition)</option>
                      <option value="MEDIUM">MEDIUM (Moderate Trauma)</option>
                      <option value="LOW">LOW (Minor Urgency)</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Emergency Category *</label>
                    <select
                      value={emergencyForm.emergency_category}
                      onChange={(e) => setEmergencyForm({ ...emergencyForm, emergency_category: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    >
                      <option value="TRAUMA">TRAUMA (Lacerations, Fractures)</option>
                      <option value="CARDIAC">CARDIAC (Chest pain, Arrest)</option>
                      <option value="RESPIRATORY">RESPIRATORY (Severe Asthma, Dyspnea)</option>
                      <option value="OVERDOSE">OVERDOSE / TOXICOLOGY</option>
                      <option value="PSYCH_CRISIS">PSYCHIATRIC CRISIS</option>
                      <option value="OTHER">OTHER</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Institutional Location *</label>
                  <input
                    type="text"
                    value={emergencyForm.location}
                    onChange={(e) => setEmergencyForm({ ...emergencyForm, location: e.target.value })}
                    required
                    placeholder="e.g. Block B Cell 104, Vocational Workshop, Yard"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Initial Clinical Assessment</label>
                  <textarea
                    rows={2}
                    value={emergencyForm.initial_assessment}
                    onChange={(e) => setEmergencyForm({ ...emergencyForm, initial_assessment: e.target.value })}
                    placeholder="Consciousness, airway, vitals, obvious injuries"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Immediate Treatment Provided</label>
                  <textarea
                    rows={2}
                    value={emergencyForm.treatment_provided}
                    onChange={(e) => setEmergencyForm({ ...emergencyForm, treatment_provided: e.target.value })}
                    placeholder="Oxygen, resuscitation, wound dressing, medications administered"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 font-semibold"
                  >
                    Dispatch Emergency Alert
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 10. Update Emergency Modal */}
        {modalType === 'UPDATE_EMERGENCY' && selectedEmergency && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-red-200">
              <div className="flex items-center justify-between pb-4 border-b border-red-200">
                <h3 className="font-bold text-base text-red-700">
                  Emergency Triage: {selectedEmergency.emergency_reference}
                </h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              <form onSubmit={handleUpdateEmergency} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Current Status</label>
                  <select
                    value={updateEmergencyForm.status}
                    onChange={(e) => setUpdateEmergencyForm({ ...updateEmergencyForm, status: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  >
                    <option value="UNDER_TREATMENT">UNDER_TREATMENT</option>
                    <option value="MONITORING">MONITORING</option>
                    <option value="REFERRED_TO_HOSPITAL">REFERRED_TO_HOSPITAL</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="CLOSED">CLOSED</option>
                    <option value="REPORTED">REPORTED</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Treatment / Interventions</label>
                  <textarea
                    rows={2}
                    value={updateEmergencyForm.treatment_provided}
                    onChange={(e) => setUpdateEmergencyForm({ ...updateEmergencyForm, treatment_provided: e.target.value })}
                    placeholder="Updated therapeutic interventions"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Resolution & Case Notes</label>
                  <textarea
                    rows={2}
                    value={updateEmergencyForm.resolution_notes}
                    onChange={(e) => setUpdateEmergencyForm({ ...updateEmergencyForm, resolution_notes: e.target.value })}
                    placeholder="Patient stabilized, return to cell or infirmary admission"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 font-semibold"
                  >
                    Update Triage Case
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 11. Create Referral Modal */}
        {modalType === 'NEW_REFERRAL' && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <h3 className="font-bold text-base text-[#12304A]">Create Hospital Referral</h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              <form onSubmit={handleCreateReferral} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Inmate Patient *</label>
                  <select
                    value={referralForm.inmate_id}
                    onChange={(e) => setReferralForm({ ...referralForm, inmate_id: e.target.value })}
                    required
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  >
                    {inmatesList.map(inm => (
                      <option key={inm.inmate_id} value={inm.inmate_id}>
                        {inm.full_name} ({inm.inmate_number})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Hospital / Specialist Institution *</label>
                  <input
                    type="text"
                    value={referralForm.hospital_name}
                    onChange={(e) => setReferralForm({ ...referralForm, hospital_name: e.target.value })}
                    required
                    placeholder="e.g. National Hospital of Sri Lanka, Colombo Eye Hospital"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Referral Date</label>
                    <input
                      type="date"
                      value={referralForm.referral_date}
                      onChange={(e) => setReferralForm({ ...referralForm, referral_date: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Specialist Appt Date</label>
                    <input
                      type="date"
                      value={referralForm.appointment_date}
                      onChange={(e) => setReferralForm({ ...referralForm, appointment_date: e.target.value })}
                      className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Reason for Specialist Referral *</label>
                  <textarea
                    rows={2}
                    value={referralForm.reason_for_referral}
                    onChange={(e) => setReferralForm({ ...referralForm, reason_for_referral: e.target.value })}
                    required
                    placeholder="Clinical findings, cardiology/orthopedic requisition"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Custodial Escort & Security Requirements</label>
                  <input
                    type="text"
                    value={referralForm.follow_up_requirements}
                    onChange={(e) => setReferralForm({ ...referralForm, follow_up_requirements: e.target.value })}
                    placeholder="Armed guard escort, transport van requisition"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#12304A] text-white hover:bg-[#12304A]/90 font-semibold"
                  >
                    Log Referral
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 12. Update Referral Modal */}
        {modalType === 'UPDATE_REFERRAL' && selectedReferral && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <h3 className="font-bold text-base text-[#12304A]">
                  Update Referral ({selectedReferral.referral_reference})
                </h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>

              <form onSubmit={handleUpdateReferral} className="mt-4 space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Referral Status</label>
                  <select
                    value={updateReferralForm.status}
                    onChange={(e) => setUpdateReferralForm({ ...updateReferralForm, status: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Appointment Date</label>
                  <input
                    type="date"
                    value={updateReferralForm.appointment_date}
                    onChange={(e) => setUpdateReferralForm({ ...updateReferralForm, appointment_date: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Follow-up Requirements</label>
                  <textarea
                    rows={2}
                    value={updateReferralForm.follow_up_requirements}
                    onChange={(e) => setUpdateReferralForm({ ...updateReferralForm, follow_up_requirements: e.target.value })}
                    placeholder="Post-visit recommendations, medications issued by hospital"
                    className="w-full p-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#12304A]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#12304A] text-white hover:bg-[#12304A]/90 font-semibold"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
