import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { rehabilitationApi } from '../../api/rehabilitationApi';
import {
  Award, BookOpen, GraduationCap, Briefcase, HeartHandshake,
  ClipboardList, ClipboardCheck, Activity, CheckSquare, BarChart3,
  Bell, Users, Search, Plus, CheckCircle2, AlertCircle, RefreshCw, X,
  Clock, Shield, Filter, AlertTriangle, Eye, Check, ChevronRight,
  User, Calendar, FileText
} from 'lucide-react';

export default function RehabilitationDashboard() {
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
    totalUnderRehabilitation: 0,
    activeProgrammes: 0,
    counsellingToday: 0,
    pendingAssessments: 0,
    programmeParticipants: 0,
    trainingSessionsScheduled: 0,
    requiringFollowUp: 0,
    reintegrationPlansInProgress: 0
  });

  // 2. Overview Data
  const [overview, setOverview] = useState({
    profile: null,
    todayCounselling: [],
    activeProgrammesList: [],
    urgentFollowUps: [],
    systemDate: new Date().toISOString().split('T')[0]
  });

  // 3. Lookup Inmates list
  const [inmatesList, setInmatesList] = useState([]);

  // 4. Profiles State
  const [profiles, setProfiles] = useState([]);
  const [profileSearch, setProfileSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [progressStatusFilter, setProgressStatusFilter] = useState('');
  const [selectedProfile, setSelectedProfile] = useState(null);

  // 5. Programmes State
  const [programmes, setProgrammes] = useState([]);
  const [programmeSearch, setProgrammeSearch] = useState('');
  const [programmeCategoryFilter, setProgrammeCategoryFilter] = useState('');
  const [programmeStatusFilter, setProgrammeStatusFilter] = useState('');
  const [selectedProgramme, setSelectedProgramme] = useState(null);

  // 6. Enrollments State
  const [enrollments, setEnrollments] = useState([]);
  const [enrollmentProgramFilter, setEnrollmentProgramFilter] = useState('');
  const [enrollmentStatusFilter, setEnrollmentStatusFilter] = useState('');
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);

  // 7. Counselling State
  const [counselling, setCounselling] = useState([]);
  const [counsellingSearch, setCounsellingSearch] = useState('');
  const [counsellingTypeFilter, setCounsellingTypeFilter] = useState('');
  const [counsellingStatusFilter, setCounsellingStatusFilter] = useState('');
  const [selectedCounselling, setSelectedCounselling] = useState(null);

  // 8. Assessments State
  const [assessments, setAssessments] = useState([]);
  const [assessmentSearch, setAssessmentSearch] = useState('');
  const [assessmentCategoryFilter, setAssessmentCategoryFilter] = useState('');
  const [assessmentStatusFilter, setAssessmentStatusFilter] = useState('');
  const [selectedAssessment, setSelectedAssessment] = useState(null);

  // 9. Attendance State
  const [attendance, setAttendance] = useState([]);
  const [attendanceProgramFilter, setAttendanceProgramFilter] = useState('');
  const [attendanceDateFilter, setAttendanceDateFilter] = useState('');
  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState('');

  // 10. Progress Monitoring State (Per Inmate)
  const [progressInmateId, setProgressInmateId] = useState('');
  const [progressData, setProgressData] = useState(null);
  const [loadingProgress, setLoadingProgress] = useState(false);

  // 11. Reintegration Plans State
  const [reintegration, setReintegration] = useState([]);
  const [reintegrationSearch, setReintegrationSearch] = useState('');
  const [reintegrationStatusFilter, setReintegrationStatusFilter] = useState('');
  const [selectedReintegration, setSelectedReintegration] = useState(null);

  // 12. Reports State
  const [reportType, setReportType] = useState('PROGRAMMES');
  const [reportStartDate, setReportStartDate] = useState('2026-01-01');
  const [reportEndDate, setReportEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);

  // 13. Notifications State
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);

  // Modals Visibility
  const [modalType, setModalType] = useState(null);

  // Forms
  const [profileForm, setProfileForm] = useState({
    inmate_id: '',
    risk_level: 'LOW',
    assessment_status: 'COMPLETED',
    progress_status: 'SATISFACTORY',
    personal_development_goals: '',
    education_interests: '',
    vocational_interests: '',
    notes: ''
  });

  const [programmeForm, setProgrammeForm] = useState({
    program_code: '',
    program_name: '',
    program_type: 'VOCATIONAL',
    description: '',
    objectives: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    duration: '6 Months',
    location: 'Vocational Training Block',
    capacity: 20,
    status: 'ACTIVE'
  });

  const [enrollmentForm, setEnrollmentForm] = useState({
    program_id: '',
    inmate_id: '',
    enrollment_date: new Date().toISOString().split('T')[0],
    completion_status: 'IN_PROGRESS',
    attendance: '100%',
    overall_progress: 'Satisfactory',
    performance: 'Active',
    skills_acquired: '',
    rehabilitation_progress: '',
    officer_remarks: ''
  });

  const [counsellingForm, setCounsellingForm] = useState({
    inmate_id: '',
    session_type: 'INDIVIDUAL',
    session_date: new Date().toISOString().split('T')[0],
    session_time: '10:00',
    status: 'SCHEDULED',
    session_summary: '',
    confidential_notes: '',
    follow_up_date: ''
  });

  const [assessmentForm, setAssessmentForm] = useState({
    inmate_id: '',
    category: 'GENERAL_CONDUCT',
    assessment_date: new Date().toISOString().split('T')[0],
    behavioural_observations: '',
    assessment_summary: '',
    development_needs: '',
    recommended_programmes: '',
    follow_up_date: '',
    status: 'COMPLETED'
  });

  const [attendanceForm, setAttendanceForm] = useState({
    program_id: '',
    inmate_id: '',
    session_date: new Date().toISOString().split('T')[0],
    status: 'PRESENT',
    remarks: ''
  });

  const [reintegrationForm, setReintegrationForm] = useState({
    inmate_id: '',
    plan_date: new Date().toISOString().split('T')[0],
    education_goals: '',
    vocational_goals: '',
    life_skills_goals: '',
    family_community_support: '',
    employment_preparation: '',
    post_release_accommodation: '',
    follow_up_requirements: '',
    review_date: '',
    status: 'ACTIVE'
  });

  // Sync tab with URL parameter
  useEffect(() => {
    if (tabFromUrl && tabFromUrl !== activeTab) {
      setActiveTab(tabFromUrl);
    }
  }, [tabFromUrl]);

  const switchTab = (tabName) => {
    setActiveTab(tabName);
    navigate(`/rehabilitation/dashboard?tab=${tabName}`, { replace: true });
    setError('');
    setSuccess('');
  };

  // Load Primary Overview & Stats
  const loadDashboardData = useCallback(async () => {
    try {
      setRefreshing(true);
      const [statsRes, overviewRes, notifsRes, inmatesRes] = await Promise.all([
        rehabilitationApi.getStatistics(),
        rehabilitationApi.getOverview(),
        rehabilitationApi.getNotifications(),
        rehabilitationApi.getInmates()
      ]);

      if (statsRes.data?.success) setStats(statsRes.data.data);
      if (overviewRes.data?.success) setOverview(overviewRes.data.data);
      if (notifsRes.data?.success) {
        setNotifications(notifsRes.data.data.notifications || []);
        setUnreadNotifsCount(notifsRes.data.data.unreadCount || 0);
      }
      if (inmatesRes.data?.success) setInmatesList(inmatesRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load rehabilitation dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Tab Data Fetching
  const fetchProfiles = useCallback(async () => {
    try {
      const res = await rehabilitationApi.getProfiles({
        search: profileSearch,
        riskLevel: riskFilter,
        progressStatus: progressStatusFilter
      });
      if (res.data?.success) setProfiles(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  }, [profileSearch, riskFilter, progressStatusFilter]);

  const fetchProgrammes = useCallback(async (cat = '') => {
    try {
      const res = await rehabilitationApi.getProgrammes({
        search: programmeSearch,
        category: cat || programmeCategoryFilter,
        status: programmeStatusFilter
      });
      if (res.data?.success) setProgrammes(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  }, [programmeSearch, programmeCategoryFilter, programmeStatusFilter]);

  const fetchEnrollments = useCallback(async () => {
    try {
      const res = await rehabilitationApi.getEnrollments({
        programId: enrollmentProgramFilter,
        status: enrollmentStatusFilter
      });
      if (res.data?.success) setEnrollments(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  }, [enrollmentProgramFilter, enrollmentStatusFilter]);

  const fetchCounselling = useCallback(async () => {
    try {
      const res = await rehabilitationApi.getCounselling({
        search: counsellingSearch,
        sessionType: counsellingTypeFilter,
        status: counsellingStatusFilter
      });
      if (res.data?.success) setCounselling(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  }, [counsellingSearch, counsellingTypeFilter, counsellingStatusFilter]);

  const fetchAssessments = useCallback(async () => {
    try {
      const res = await rehabilitationApi.getAssessments({
        search: assessmentSearch,
        category: assessmentCategoryFilter,
        status: assessmentStatusFilter
      });
      if (res.data?.success) setAssessments(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  }, [assessmentSearch, assessmentCategoryFilter, assessmentStatusFilter]);

  const fetchAttendance = useCallback(async () => {
    try {
      const res = await rehabilitationApi.getAttendance({
        programId: attendanceProgramFilter,
        sessionDate: attendanceDateFilter,
        status: attendanceStatusFilter
      });
      if (res.data?.success) setAttendance(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  }, [attendanceProgramFilter, attendanceDateFilter, attendanceStatusFilter]);

  const fetchProgress = useCallback(async (inmateId) => {
    if (!inmateId) return;
    try {
      setLoadingProgress(true);
      const res = await rehabilitationApi.getProgress(inmateId);
      if (res.data?.success) setProgressData(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch inmate progress overview.');
    } finally {
      setLoadingProgress(false);
    }
  }, []);

  const fetchReintegration = useCallback(async () => {
    try {
      const res = await rehabilitationApi.getReintegration({
        search: reintegrationSearch,
        status: reintegrationStatusFilter
      });
      if (res.data?.success) setReintegration(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  }, [reintegrationSearch, reintegrationStatusFilter]);

  const fetchReports = useCallback(async () => {
    try {
      setLoadingReport(true);
      const res = await rehabilitationApi.getReports({
        reportType,
        startDate: reportStartDate,
        endDate: reportEndDate
      });
      if (res.data?.success) setReportData(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate report.');
    } finally {
      setLoadingReport(false);
    }
  }, [reportType, reportStartDate, reportEndDate]);

  // Load active tab data on change
  useEffect(() => {
    if (activeTab === 'profiles') fetchProfiles();
    else if (activeTab === 'programmes') fetchProgrammes();
    else if (activeTab === 'educational') fetchProgrammes('EDUCATIONAL');
    else if (activeTab === 'vocational') fetchProgrammes('VOCATIONAL');
    else if (activeTab === 'counselling') fetchCounselling();
    else if (activeTab === 'assessments') fetchAssessments();
    else if (activeTab === 'attendance') { fetchAttendance(); fetchProgrammes(); }
    else if (activeTab === 'reintegration') fetchReintegration();
    else if (activeTab === 'reports') fetchReports();
  }, [activeTab, fetchProfiles, fetchProgrammes, fetchCounselling, fetchAssessments, fetchAttendance, fetchReintegration, fetchReports]);

  // Notification read actions
  const handleMarkNotification = async (id) => {
    try {
      await rehabilitationApi.markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.notification_id === id ? { ...n, is_read: 1 } : n));
      setUnreadNotifsCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllNotifications = async () => {
    try {
      await rehabilitationApi.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
      setUnreadNotifsCount(0);
      setSuccess('All notifications marked as read.');
    } catch (err) {
      console.error(err);
    }
  };

  // Submit Handlers
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      if (modalType === 'NEW_PROFILE') {
        await rehabilitationApi.createProfile(profileForm);
        setSuccess('Rehabilitation profile created successfully.');
      } else {
        await rehabilitationApi.updateProfile(selectedProfile.profile_id, profileForm);
        setSuccess('Rehabilitation profile updated successfully.');
      }
      setModalType(null);
      fetchProfiles();
      loadDashboardData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save rehabilitation profile.');
    }
  };

  const handleSaveProgramme = async (e) => {
    e.preventDefault();
    try {
      if (modalType === 'NEW_PROGRAMME') {
        await rehabilitationApi.createProgramme(programmeForm);
        setSuccess('Rehabilitation programme registered successfully.');
      } else {
        await rehabilitationApi.updateProgramme(selectedProgramme.program_id, programmeForm);
        setSuccess('Rehabilitation programme updated successfully.');
      }
      setModalType(null);
      fetchProgrammes();
      loadDashboardData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save programme.');
    }
  };

  const handleEnrollPrisoner = async (e) => {
    e.preventDefault();
    try {
      await rehabilitationApi.enrollPrisoner(enrollmentForm);
      setSuccess('Prisoner enrolled into programme successfully.');
      setModalType(null);
      fetchProgrammes();
      loadDashboardData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to enroll prisoner.');
    }
  };

  const handleSaveCounselling = async (e) => {
    e.preventDefault();
    try {
      if (modalType === 'SCHEDULE_COUNSELLING') {
        await rehabilitationApi.scheduleCounselling(counsellingForm);
        setSuccess('Counselling session scheduled successfully.');
      } else {
        await rehabilitationApi.updateCounselling(selectedCounselling.session_id, counsellingForm);
        setSuccess('Counselling session updated successfully.');
      }
      setModalType(null);
      fetchCounselling();
      loadDashboardData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save counselling session.');
    }
  };

  const handleSaveAssessment = async (e) => {
    e.preventDefault();
    try {
      if (modalType === 'NEW_ASSESSMENT') {
        await rehabilitationApi.createAssessment(assessmentForm);
        setSuccess('Behavioural assessment recorded successfully.');
      } else {
        await rehabilitationApi.updateAssessment(selectedAssessment.assessment_id, assessmentForm);
        setSuccess('Behavioural assessment updated successfully.');
      }
      setModalType(null);
      fetchAssessments();
      loadDashboardData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save assessment.');
    }
  };

  const handleRecordAttendance = async (e) => {
    e.preventDefault();
    try {
      await rehabilitationApi.recordAttendance(attendanceForm);
      setSuccess('Attendance recorded successfully.');
      setModalType(null);
      fetchAttendance();
      loadDashboardData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record attendance.');
    }
  };

  const handleSaveReintegration = async (e) => {
    e.preventDefault();
    try {
      if (modalType === 'NEW_REINTEGRATION') {
        await rehabilitationApi.createReintegration(reintegrationForm);
        setSuccess('Reintegration plan created successfully.');
      } else {
        await rehabilitationApi.updateReintegration(selectedReintegration.plan_id, reintegrationForm);
        setSuccess('Reintegration plan updated successfully.');
      }
      setModalType(null);
      fetchReintegration();
      loadDashboardData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save reintegration plan.');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Rehabilitation Officer Dashboard">
        <div className="flex items-center justify-center min-h-[60vh]">
          <LoadingSpinner size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  const officerProfile = overview.profile || {};

  return (
    <DashboardLayout title="Rehabilitation Officer Dashboard">
      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        
        {/* Alerts */}
        {error && (
          <div className="p-4 bg-red-50 border-l-4 border-red-500 rounded-r-lg flex items-center justify-between text-red-700 text-sm shadow-sm">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
            <button onClick={() => setError('')}><X size={16} /></button>
          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-50 border-l-4 border-emerald-500 rounded-r-lg flex items-center justify-between text-emerald-700 text-sm shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} />
              <span>{success}</span>
            </div>
            <button onClick={() => setSuccess('')}><X size={16} /></button>
          </div>
        )}

        {/* Header / Welcome Banner */}
        <div className="bg-gradient-to-r from-[#12304A] to-[#1e4d75] rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center pr-10 pointer-events-none">
            <Award size={180} />
          </div>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#6FB8C8]/20 text-[#6FB8C8] border border-[#6FB8C8]/30">
                  REHABILITATION & REINTEGRATION DIVISION
                </span>
                <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  <Shield size={12} /> 2FA Active
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">
                Welcome, {officerProfile.full_name || user?.fullName || 'Rehabilitation Officer'}
              </h1>
              <p className="text-xs text-white/80 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>Staff ID: <strong className="text-white font-mono">{officerProfile.staff_number || user?.staffNumber || 'N/A'}</strong></span>
                <span>Facility: <strong className="text-white">{officerProfile.prison_name || 'Institution Head Facility'}</strong></span>
                <span>Department: <strong className="text-white">{officerProfile.department || 'Rehabilitation'}</strong></span>
                <span>Designation: <strong className="text-white">{officerProfile.designation || 'Rehabilitation Officer'}</strong></span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={loadDashboardData}
                disabled={refreshing}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-all backdrop-blur-sm"
              >
                <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                <span>Refresh Live Data</span>
              </button>
            </div>
          </div>
        </div>

        {/* 8 Live Institutional KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500">Under Rehabilitation</span>
              <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                <Users size={18} />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-[#12304A]">
              {stats.totalUnderRehabilitation}
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">Active rehabilitation inmates</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500">Active Programmes</span>
              <div className="p-2 rounded-lg bg-teal-50 text-teal-600">
                <Award size={18} />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-[#12304A]">
              {stats.activeProgrammes}
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">Educational & vocational</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500">Counselling Today</span>
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                <HeartHandshake size={18} />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-emerald-600">
              {stats.counsellingToday}
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">Scheduled individual/group</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500">Pending Assessments</span>
              <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
                <ClipboardList size={18} />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-600">
              {stats.pendingAssessments}
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">Behavioural reviews due</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500">Programme Participants</span>
              <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                <BookOpen size={18} />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-[#12304A]">
              {stats.programmeParticipants}
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">Currently enrolled prisoners</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500">Training Scheduled</span>
              <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
                <Calendar size={18} />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-[#12304A]">
              {stats.trainingSessionsScheduled}
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">Sessions logged today</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500">Requiring Follow-up</span>
              <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
                <AlertTriangle size={18} />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-rose-600">
              {stats.requiringFollowUp}
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">Overdue & critical attention</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500">Reintegration Plans</span>
              <div className="p-2 rounded-lg bg-cyan-50 text-[#12304A]">
                <CheckSquare size={18} />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-[#12304A]">
              {stats.reintegrationPlansInProgress}
            </div>
            <p className="text-[11px] text-gray-400 mt-0.5">Active post-release plans</p>
          </div>
        </div>

        {/* 10 Professional Quick Actions Panel */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
              <Clock size={16} className="text-[#6FB8C8]" />
              Rehabilitation Quick Actions
            </h2>
            <span className="text-xs text-gray-400">Institutional Workflows</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            <button
              onClick={() => {
                setProfileForm({
                  inmate_id: '',
                  risk_level: 'LOW',
                  assessment_status: 'COMPLETED',
                  progress_status: 'SATISFACTORY',
                  personal_development_goals: '',
                  education_interests: '',
                  vocational_interests: '',
                  notes: ''
                });
                setModalType('NEW_PROFILE');
              }}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-[#6FB8C8]/10 hover:border-[#6FB8C8]/40 transition-all text-center gap-1.5 group"
            >
              <div className="p-2 rounded-lg bg-blue-100 text-blue-700 group-hover:scale-105 transition-transform">
                <Users size={16} />
              </div>
              <span className="text-xs font-semibold text-gray-700 group-hover:text-[#12304A]">Create Profile</span>
            </button>

            <button
              onClick={() => {
                setProgrammeForm({
                  program_code: '',
                  program_name: '',
                  program_type: 'VOCATIONAL',
                  description: '',
                  objectives: '',
                  start_date: new Date().toISOString().split('T')[0],
                  end_date: '',
                  duration: '6 Months',
                  location: 'Vocational Training Block',
                  capacity: 20,
                  status: 'ACTIVE'
                });
                setModalType('NEW_PROGRAMME');
              }}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-[#6FB8C8]/10 hover:border-[#6FB8C8]/40 transition-all text-center gap-1.5 group"
            >
              <div className="p-2 rounded-lg bg-teal-100 text-teal-700 group-hover:scale-105 transition-transform">
                <Award size={16} />
              </div>
              <span className="text-xs font-semibold text-gray-700 group-hover:text-[#12304A]">Add Programme</span>
            </button>

            <button
              onClick={() => {
                fetchProgrammes();
                setEnrollmentForm({
                  program_id: '',
                  inmate_id: '',
                  enrollment_date: new Date().toISOString().split('T')[0],
                  completion_status: 'IN_PROGRESS',
                  attendance: '100%',
                  overall_progress: 'Satisfactory',
                  performance: 'Active',
                  skills_acquired: '',
                  rehabilitation_progress: '',
                  officer_remarks: ''
                });
                setModalType('ENROLL_PRISONER');
              }}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-[#6FB8C8]/10 hover:border-[#6FB8C8]/40 transition-all text-center gap-1.5 group"
            >
              <div className="p-2 rounded-lg bg-indigo-100 text-indigo-700 group-hover:scale-105 transition-transform">
                <BookOpen size={16} />
              </div>
              <span className="text-xs font-semibold text-gray-700 group-hover:text-[#12304A]">Enroll Prisoner</span>
            </button>

            <button
              onClick={() => {
                setCounsellingForm({
                  inmate_id: '',
                  session_type: 'INDIVIDUAL',
                  session_date: new Date().toISOString().split('T')[0],
                  session_time: '10:00',
                  status: 'SCHEDULED',
                  session_summary: '',
                  confidential_notes: '',
                  follow_up_date: ''
                });
                setModalType('SCHEDULE_COUNSELLING');
              }}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-[#6FB8C8]/10 hover:border-[#6FB8C8]/40 transition-all text-center gap-1.5 group"
            >
              <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700 group-hover:scale-105 transition-transform">
                <HeartHandshake size={16} />
              </div>
              <span className="text-xs font-semibold text-gray-700 group-hover:text-[#12304A]">Schedule Counselling</span>
            </button>

            <button
              onClick={() => {
                fetchProgrammes();
                setAttendanceForm({
                  program_id: '',
                  inmate_id: '',
                  session_date: new Date().toISOString().split('T')[0],
                  status: 'PRESENT',
                  remarks: ''
                });
                setModalType('RECORD_ATTENDANCE');
              }}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-[#6FB8C8]/10 hover:border-[#6FB8C8]/40 transition-all text-center gap-1.5 group"
            >
              <div className="p-2 rounded-lg bg-purple-100 text-purple-700 group-hover:scale-105 transition-transform">
                <ClipboardCheck size={16} />
              </div>
              <span className="text-xs font-semibold text-gray-700 group-hover:text-[#12304A]">Record Attendance</span>
            </button>

            <button
              onClick={() => {
                setAssessmentForm({
                  inmate_id: '',
                  category: 'GENERAL_CONDUCT',
                  assessment_date: new Date().toISOString().split('T')[0],
                  behavioural_observations: '',
                  assessment_summary: '',
                  development_needs: '',
                  recommended_programmes: '',
                  follow_up_date: '',
                  status: 'COMPLETED'
                });
                setModalType('NEW_ASSESSMENT');
              }}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-[#6FB8C8]/10 hover:border-[#6FB8C8]/40 transition-all text-center gap-1.5 group"
            >
              <div className="p-2 rounded-lg bg-amber-100 text-amber-700 group-hover:scale-105 transition-transform">
                <ClipboardList size={16} />
              </div>
              <span className="text-xs font-semibold text-gray-700 group-hover:text-[#12304A]">Behavioural Assessment</span>
            </button>

            <button
              onClick={() => switchTab('progress')}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-[#6FB8C8]/10 hover:border-[#6FB8C8]/40 transition-all text-center gap-1.5 group"
            >
              <div className="p-2 rounded-lg bg-cyan-100 text-cyan-800 group-hover:scale-105 transition-transform">
                <Activity size={16} />
              </div>
              <span className="text-xs font-semibold text-gray-700 group-hover:text-[#12304A]">Update Progress</span>
            </button>

            <button
              onClick={() => {
                setReintegrationForm({
                  inmate_id: '',
                  plan_date: new Date().toISOString().split('T')[0],
                  education_goals: '',
                  vocational_goals: '',
                  life_skills_goals: '',
                  family_community_support: '',
                  employment_preparation: '',
                  post_release_accommodation: '',
                  follow_up_requirements: '',
                  review_date: '',
                  status: 'ACTIVE'
                });
                setModalType('NEW_REINTEGRATION');
              }}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-[#6FB8C8]/10 hover:border-[#6FB8C8]/40 transition-all text-center gap-1.5 group"
            >
              <div className="p-2 rounded-lg bg-green-100 text-green-700 group-hover:scale-105 transition-transform">
                <CheckSquare size={16} />
              </div>
              <span className="text-xs font-semibold text-gray-700 group-hover:text-[#12304A]">Reintegration Plan</span>
            </button>

            <button
              onClick={() => switchTab('reports')}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-[#6FB8C8]/10 hover:border-[#6FB8C8]/40 transition-all text-center gap-1.5 group"
            >
              <div className="p-2 rounded-lg bg-rose-100 text-rose-700 group-hover:scale-105 transition-transform">
                <BarChart3 size={16} />
              </div>
              <span className="text-xs font-semibold text-gray-700 group-hover:text-[#12304A]">Rehab Report</span>
            </button>

            <button
              onClick={() => switchTab('notifications')}
              className="flex flex-col items-center justify-center p-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-[#6FB8C8]/10 hover:border-[#6FB8C8]/40 transition-all text-center gap-1.5 group relative"
            >
              <div className="p-2 rounded-lg bg-violet-100 text-violet-700 group-hover:scale-105 transition-transform">
                <Bell size={16} />
              </div>
              <span className="text-xs font-semibold text-gray-700 group-hover:text-[#12304A]">Notifications</span>
              {unreadNotifsCount > 0 && (
                <span className="absolute top-2 right-4 w-4 h-4 bg-rose-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center">
                  {unreadNotifsCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Navigation Tabs Header */}
        <div className="flex items-center gap-1 border-b border-gray-200 overflow-x-auto pb-px text-xs font-semibold">
          {[
            { id: 'overview', label: 'Overview', icon: Clock },
            { id: 'profiles', label: 'Rehab Profiles', icon: Users },
            { id: 'programmes', label: 'Programmes', icon: Award },
            { id: 'counselling', label: 'Counselling', icon: HeartHandshake },
            { id: 'assessments', label: 'Assessments', icon: ClipboardList },
            { id: 'educational', label: 'Educational', icon: BookOpen },
            { id: 'vocational', label: 'Vocational', icon: Briefcase },
            { id: 'attendance', label: 'Attendance', icon: ClipboardCheck },
            { id: 'progress', label: 'Progress Monitoring', icon: Activity },
            { id: 'reintegration', label: 'Reintegration', icon: CheckSquare },
            { id: 'reports', label: 'Reports', icon: BarChart3 },
            { id: 'notifications', label: `Notifications ${unreadNotifsCount > 0 ? `(${unreadNotifsCount})` : ''}`, icon: Bell }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => switchTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-t-lg transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-b-2 border-[#12304A] text-[#12304A] bg-white'
                  : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'
              }`}
            >
              <tab.icon size={14} className={activeTab === tab.id ? 'text-[#6FB8C8]' : ''} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Today's Scheduled Counselling Sessions */}
              <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h3 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
                    <HeartHandshake size={16} className="text-emerald-600" />
                    Today's Counselling Schedule ({overview.todayCounselling?.length || 0})
                  </h3>
                  <button onClick={() => switchTab('counselling')} className="text-xs text-[#6FB8C8] hover:underline font-medium">
                    View All
                  </button>
                </div>
                {overview.todayCounselling?.length === 0 ? (
                  <p className="text-xs text-gray-400 py-6 text-center">No counselling sessions scheduled for today.</p>
                ) : (
                  <div className="space-y-2.5">
                    {overview.todayCounselling.map((item) => (
                      <div key={item.session_id} className="p-3 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between">
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-[#12304A]">{item.inmate_name} ({item.inmate_number})</p>
                          <p className="text-[11px] text-gray-500">{item.session_type} Session — {item.session_time}</p>
                          <p className="text-[10px] text-gray-400 truncate max-w-xs">{item.session_summary}</p>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          item.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Active Programmes & Capacity */}
              <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h3 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
                    <Award size={16} className="text-[#6FB8C8]" />
                    Active Programmes & Enrollment ({overview.activeProgrammesList?.length || 0})
                  </h3>
                  <button onClick={() => switchTab('programmes')} className="text-xs text-[#6FB8C8] hover:underline font-medium">
                    Manage Programmes
                  </button>
                </div>
                {overview.activeProgrammesList?.length === 0 ? (
                  <p className="text-xs text-gray-400 py-6 text-center">No active rehabilitation programmes registered.</p>
                ) : (
                  <div className="space-y-2.5">
                    {overview.activeProgrammesList.map((prog) => (
                      <div key={prog.program_id} className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#12304A]">{prog.program_name}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-gray-200 text-gray-700">{prog.program_type}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-gray-500">
                          <span>Location: {prog.location}</span>
                          <span>Enrolled: <strong>{prog.enrolled_count || 0} / {prog.capacity}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Urgent Follow-ups */}
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-bold text-rose-600 flex items-center gap-2">
                  <AlertTriangle size={16} />
                  Urgent Follow-ups & Overdue Reviews
                </h3>
              </div>
              {overview.urgentFollowUps?.length === 0 ? (
                <p className="text-xs text-gray-400 py-4 text-center">No overdue rehabilitation reviews currently pending.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {overview.urgentFollowUps.map((u, i) => (
                    <div key={i} className="p-3 bg-rose-50/60 rounded-xl border border-rose-100 space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold text-rose-900">
                        <span>{u.inmate_name}</span>
                        <span className="font-mono text-[10px]">{u.inmate_number}</span>
                      </div>
                      <p className="text-[11px] text-rose-700">{u.session_type} Review Due</p>
                      <p className="text-[10px] text-rose-600 font-semibold">Scheduled: {u.follow_up_date}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Prisoner Rehabilitation Profiles */}
        {activeTab === 'profiles' && (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="text"
                    value={profileSearch}
                    onChange={(e) => setProfileSearch(e.target.value)}
                    placeholder="Search inmate or profile ref..."
                    className="pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg w-56 focus:outline-none focus:border-[#12304A]"
                  />
                </div>
                <select
                  value={riskFilter}
                  onChange={(e) => setRiskFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Risk Levels</option>
                  <option value="LOW">Low Risk</option>
                  <option value="MEDIUM">Medium Risk</option>
                  <option value="HIGH">High Risk</option>
                </select>
                <select
                  value={progressStatusFilter}
                  onChange={(e) => setProgressStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Progress Statuses</option>
                  <option value="EXCELLENT">Excellent</option>
                  <option value="SATISFACTORY">Satisfactory</option>
                  <option value="NEEDS_ATTENTION">Needs Attention</option>
                </select>
              </div>
              <button
                onClick={() => {
                  setProfileForm({
                    inmate_id: '',
                    risk_level: 'LOW',
                    assessment_status: 'COMPLETED',
                    progress_status: 'SATISFACTORY',
                    personal_development_goals: '',
                    education_interests: '',
                    vocational_interests: '',
                    notes: ''
                  });
                  setModalType('NEW_PROFILE');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#12304A] hover:bg-[#1a4366] text-white rounded-lg text-xs font-semibold"
              >
                <Plus size={14} /> New Profile
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                  <tr>
                    <th className="py-2.5 px-3">Profile Ref</th>
                    <th className="py-2.5 px-3">Inmate</th>
                    <th className="py-2.5 px-3">Risk Level</th>
                    <th className="py-2.5 px-3">Assessment</th>
                    <th className="py-2.5 px-3">Progress</th>
                    <th className="py-2.5 px-3">Assigned Officer</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {profiles.length === 0 ? (
                    <tr><td colSpan="7" className="py-6 text-center text-gray-400">No rehabilitation profiles found.</td></tr>
                  ) : (
                    profiles.map((p) => (
                      <tr key={p.profile_id} className="hover:bg-gray-50/70">
                        <td className="py-2.5 px-3 font-mono font-medium text-gray-700">{p.profile_reference}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-[#12304A]">{p.inmate_name}</div>
                          <div className="text-[10px] text-gray-400">{p.inmate_number}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.risk_level === 'HIGH' ? 'bg-rose-100 text-rose-700' :
                            p.risk_level === 'MEDIUM' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                          }`}>
                            {p.risk_level}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">{p.assessment_status}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            p.progress_status === 'NEEDS_ATTENTION' ? 'bg-rose-100 text-rose-700' :
                            p.progress_status === 'EXCELLENT' ? 'bg-teal-100 text-teal-700' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {p.progress_status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">{p.officer_name || 'Assigned Officer'}</td>
                        <td className="py-2.5 px-3 text-right space-x-1.5">
                          <button
                            onClick={() => {
                              setSelectedProfile(p);
                              setProfileForm({
                                inmate_id: p.inmate_id,
                                risk_level: p.risk_level,
                                assessment_status: p.assessment_status,
                                progress_status: p.progress_status,
                                personal_development_goals: p.personal_development_goals || '',
                                education_interests: p.education_interests || '',
                                vocational_interests: p.vocational_interests || '',
                                notes: p.notes || ''
                              });
                              setModalType('EDIT_PROFILE');
                            }}
                            className="px-2 py-1 text-[11px] bg-gray-100 hover:bg-gray-200 text-gray-700 rounded"
                          >
                            Edit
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

        {/* Tab 3, 6, 7: Programmes (Educational / Vocational / All) */}
        {(activeTab === 'programmes' || activeTab === 'educational' || activeTab === 'vocational') && (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="text"
                    value={programmeSearch}
                    onChange={(e) => setProgrammeSearch(e.target.value)}
                    placeholder="Search programmes..."
                    className="pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg w-56 focus:outline-none"
                  />
                </div>
                {activeTab === 'programmes' && (
                  <select
                    value={programmeCategoryFilter}
                    onChange={(e) => setProgrammeCategoryFilter(e.target.value)}
                    className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none"
                  >
                    <option value="">All Categories</option>
                    <option value="VOCATIONAL">Vocational</option>
                    <option value="EDUCATIONAL">Educational</option>
                    <option value="LIFE_SKILLS">Life Skills</option>
                    <option value="BEHAVIOURAL">Behavioural</option>
                  </select>
                )}
                <select
                  value={programmeStatusFilter}
                  onChange={(e) => setProgrammeStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>
              </div>
              <button
                onClick={() => {
                  setProgrammeForm({
                    program_code: '',
                    program_name: '',
                    program_type: activeTab === 'educational' ? 'EDUCATIONAL' : activeTab === 'vocational' ? 'VOCATIONAL' : 'VOCATIONAL',
                    description: '',
                    objectives: '',
                    start_date: new Date().toISOString().split('T')[0],
                    end_date: '',
                    duration: '6 Months',
                    location: 'Rehab Workshop 1',
                    capacity: 20,
                    status: 'ACTIVE'
                  });
                  setModalType('NEW_PROGRAMME');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#12304A] hover:bg-[#1a4366] text-white rounded-lg text-xs font-semibold"
              >
                <Plus size={14} /> Add Programme
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {programmes.map((prog) => (
                <div key={prog.program_id} className="p-4 rounded-xl border border-gray-200 bg-white shadow-sm flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-gray-500">{prog.program_code}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        prog.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {prog.status}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-[#12304A]">{prog.program_name}</h4>
                    <p className="text-xs text-gray-500 line-clamp-2">{prog.description || 'No description provided.'}</p>
                  </div>
                  <div className="pt-2 border-t border-gray-100 space-y-1 text-xs text-gray-600">
                    <div className="flex justify-between">
                      <span>Type:</span> <strong className="text-gray-800">{prog.program_type}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Location:</span> <span>{prog.location}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Capacity:</span> <span>{prog.participant_count || 0} / {prog.capacity}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Duration:</span> <span>{prog.duration}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                    <button
                      onClick={() => {
                        setSelectedProgramme(prog);
                        setProgrammeForm({
                          program_code: prog.program_code,
                          program_name: prog.program_name,
                          program_type: prog.program_type,
                          description: prog.description || '',
                          objectives: prog.objectives || '',
                          start_date: prog.start_date || '',
                          end_date: prog.end_date || '',
                          duration: prog.duration || '',
                          location: prog.location || '',
                          capacity: prog.capacity || 20,
                          status: prog.status || 'ACTIVE'
                        });
                        setModalType('EDIT_PROGRAMME');
                      }}
                      className="flex-1 py-1 text-center bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-xs font-semibold"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        setEnrollmentForm({
                          program_id: prog.program_id,
                          inmate_id: '',
                          enrollment_date: new Date().toISOString().split('T')[0],
                          completion_status: 'IN_PROGRESS',
                          attendance: '100%',
                          overall_progress: 'Satisfactory',
                          performance: 'Active',
                          skills_acquired: '',
                          rehabilitation_progress: '',
                          officer_remarks: ''
                        });
                        setModalType('ENROLL_PRISONER');
                      }}
                      className="flex-1 py-1 text-center bg-[#6FB8C8]/20 hover:bg-[#6FB8C8]/30 text-[#12304A] rounded text-xs font-semibold"
                    >
                      Enroll
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Counselling Management */}
        {activeTab === 'counselling' && (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="text"
                    value={counsellingSearch}
                    onChange={(e) => setCounsellingSearch(e.target.value)}
                    placeholder="Search session or inmate..."
                    className="pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg w-56 focus:outline-none"
                  />
                </div>
                <select
                  value={counsellingTypeFilter}
                  onChange={(e) => setCounsellingTypeFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Types</option>
                  <option value="INDIVIDUAL">Individual</option>
                  <option value="GROUP">Group</option>
                  <option value="PSYCHOLOGICAL">Psychological</option>
                  <option value="ADDICTION">Addiction Rehab</option>
                </select>
                <select
                  value={counsellingStatusFilter}
                  onChange={(e) => setCounsellingStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
              <button
                onClick={() => {
                  setCounsellingForm({
                    inmate_id: '',
                    session_type: 'INDIVIDUAL',
                    session_date: new Date().toISOString().split('T')[0],
                    session_time: '10:00',
                    status: 'SCHEDULED',
                    session_summary: '',
                    confidential_notes: '',
                    follow_up_date: ''
                  });
                  setModalType('SCHEDULE_COUNSELLING');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#12304A] hover:bg-[#1a4366] text-white rounded-lg text-xs font-semibold"
              >
                <Plus size={14} /> Schedule Counselling
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                  <tr>
                    <th className="py-2.5 px-3">Session Ref</th>
                    <th className="py-2.5 px-3">Inmate</th>
                    <th className="py-2.5 px-3">Date & Time</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Follow-up Due</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {counselling.length === 0 ? (
                    <tr><td colSpan="7" className="py-6 text-center text-gray-400">No counselling sessions found.</td></tr>
                  ) : (
                    counselling.map((c) => (
                      <tr key={c.session_id} className="hover:bg-gray-50/70">
                        <td className="py-2.5 px-3 font-mono font-medium text-gray-700">{c.session_reference}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-[#12304A]">{c.inmate_name}</div>
                          <div className="text-[10px] text-gray-400">{c.inmate_number}</div>
                        </td>
                        <td className="py-2.5 px-3">{c.session_date} {c.session_time}</td>
                        <td className="py-2.5 px-3">{c.session_type}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            c.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' :
                            c.status === 'CANCELLED' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {c.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-gray-500">{c.follow_up_date || 'None'}</td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => {
                              setSelectedCounselling(c);
                              setCounsellingForm({
                                inmate_id: c.inmate_id,
                                session_type: c.session_type,
                                session_date: c.session_date,
                                session_time: c.session_time,
                                status: c.status,
                                session_summary: c.session_summary || '',
                                confidential_notes: c.confidential_notes || '',
                                follow_up_date: c.follow_up_date || ''
                              });
                              setModalType('EDIT_COUNSELLING');
                            }}
                            className="px-2 py-1 text-[11px] bg-gray-100 hover:bg-gray-200 text-gray-700 rounded"
                          >
                            Update Notes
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

        {/* Tab 5: Behavioural Assessments */}
        {activeTab === 'assessments' && (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="text"
                    value={assessmentSearch}
                    onChange={(e) => setAssessmentSearch(e.target.value)}
                    placeholder="Search assessment..."
                    className="pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg w-56 focus:outline-none"
                  />
                </div>
                <select
                  value={assessmentCategoryFilter}
                  onChange={(e) => setAssessmentCategoryFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Categories</option>
                  <option value="GENERAL_CONDUCT">General Conduct</option>
                  <option value="VIOLENCE_RISK">Violence Risk</option>
                  <option value="REHABILITATION_READINESS">Rehabilitation Readiness</option>
                  <option value="RULE_COMPLIANCE">Rule Compliance</option>
                </select>
              </div>
              <button
                onClick={() => {
                  setAssessmentForm({
                    inmate_id: '',
                    category: 'GENERAL_CONDUCT',
                    assessment_date: new Date().toISOString().split('T')[0],
                    behavioural_observations: '',
                    assessment_summary: '',
                    development_needs: '',
                    recommended_programmes: '',
                    follow_up_date: '',
                    status: 'COMPLETED'
                  });
                  setModalType('NEW_ASSESSMENT');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#12304A] hover:bg-[#1a4366] text-white rounded-lg text-xs font-semibold"
              >
                <Plus size={14} /> Conduct Assessment
              </button>
            </div>

            <div className="space-y-3">
              {assessments.map((a) => (
                <div key={a.assessment_id} className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-sm text-[#12304A]">{a.inmate_name}</span>
                      <span className="text-xs text-gray-400 ml-2">({a.inmate_number})</span>
                    </div>
                    <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-gray-200">{a.assessment_reference}</span>
                  </div>
                  <div className="text-xs text-gray-700">
                    <strong>Observations:</strong> {a.behavioural_observations}
                  </div>
                  <div className="text-xs text-gray-700">
                    <strong>Summary & Recommendation:</strong> {a.assessment_summary}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1 border-t border-gray-200">
                    <span>Category: <strong>{a.category}</strong></span>
                    <span>Assessed by: {a.assessor_name} on {a.assessment_date}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 8: Attendance & Participation */}
        {activeTab === 'attendance' && (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={attendanceDateFilter}
                  onChange={(e) => setAttendanceDateFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none"
                />
                <select
                  value={attendanceStatusFilter}
                  onChange={(e) => setAttendanceStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="EXCUSED">Excused</option>
                </select>
              </div>
              <button
                onClick={() => {
                  fetchProgrammes();
                  setAttendanceForm({
                    program_id: '',
                    inmate_id: '',
                    session_date: new Date().toISOString().split('T')[0],
                    status: 'PRESENT',
                    remarks: ''
                  });
                  setModalType('RECORD_ATTENDANCE');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#12304A] hover:bg-[#1a4366] text-white rounded-lg text-xs font-semibold"
              >
                <Plus size={14} /> Record Attendance
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                  <tr>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Inmate</th>
                    <th className="py-2.5 px-3">Programme</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Recorded By</th>
                    <th className="py-2.5 px-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {attendance.map((att) => (
                    <tr key={att.attendance_id} className="hover:bg-gray-50/70">
                      <td className="py-2.5 px-3 font-mono">{att.session_date}</td>
                      <td className="py-2.5 px-3 font-bold text-[#12304A]">{att.inmate_name} ({att.inmate_number})</td>
                      <td className="py-2.5 px-3">{att.program_name}</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          att.status === 'PRESENT' ? 'bg-emerald-100 text-emerald-700' :
                          att.status === 'ABSENT' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {att.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-gray-500">{att.recorded_by_name}</td>
                      <td className="py-2.5 px-3 text-gray-400">{att.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 9: Progress Monitoring */}
        {activeTab === 'progress' && (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 border-b border-gray-100 pb-4">
              <label className="text-xs font-bold text-[#12304A]">Select Prisoner for Progress Review:</label>
              <select
                value={progressInmateId}
                onChange={(e) => {
                  setProgressInmateId(e.target.value);
                  fetchProgress(e.target.value);
                }}
                className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none max-w-sm"
              >
                <option value="">-- Choose an Inmate --</option>
                {inmatesList.map((i) => (
                  <option key={i.inmate_id} value={i.inmate_id}>
                    {i.full_name} ({i.inmate_number})
                  </option>
                ))}
              </select>
            </div>

            {loadingProgress && (
              <div className="py-12 flex justify-center"><LoadingSpinner /></div>
            )}

            {!loadingProgress && progressData && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-blue-50/70 border border-blue-100 rounded-xl">
                    <p className="text-xs text-blue-700 font-semibold">Verified Attendance Rate</p>
                    <p className="text-2xl font-bold text-blue-950 mt-1">{progressData.attendanceRate}</p>
                    <p className="text-[10px] text-blue-600 mt-0.5">
                      Present: {progressData.attendanceSummary?.present_count || 0} / Total: {progressData.attendanceSummary?.total_sessions || 0}
                    </p>
                  </div>
                  <div className="p-4 bg-teal-50/70 border border-teal-100 rounded-xl">
                    <p className="text-xs text-teal-700 font-semibold">Active Enrollments</p>
                    <p className="text-2xl font-bold text-teal-950 mt-1">{progressData.enrollments?.length || 0}</p>
                    <p className="text-[10px] text-teal-600 mt-0.5">Programmes enrolled</p>
                  </div>
                  <div className="p-4 bg-purple-50/70 border border-purple-100 rounded-xl">
                    <p className="text-xs text-purple-700 font-semibold">Counselling Sessions</p>
                    <p className="text-2xl font-bold text-purple-950 mt-1">{progressData.counselling?.length || 0}</p>
                    <p className="text-[10px] text-purple-600 mt-0.5">Total sessions conducted</p>
                  </div>
                </div>

                {/* Progress Details */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-[#12304A]">Enrolled Syllabus & Performance</h4>
                  <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
                    {progressData.enrollments?.map(e => (
                      <div key={e.enrollment_id} className="p-3 bg-white flex justify-between items-center text-xs">
                        <div>
                          <strong className="text-[#12304A]">{e.program_name}</strong>
                          <p className="text-gray-500 text-[11px]">{e.rehabilitation_progress}</p>
                        </div>
                        <span className="font-semibold text-emerald-600">{e.completion_status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 10: Reintegration Planning */}
        {activeTab === 'reintegration' && (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="text"
                    value={reintegrationSearch}
                    onChange={(e) => setReintegrationSearch(e.target.value)}
                    placeholder="Search plans..."
                    className="pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg w-56 focus:outline-none"
                  />
                </div>
                <select
                  value={reintegrationStatusFilter}
                  onChange={(e) => setReintegrationStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="UNDER_REVIEW">Under Review</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>
              <button
                onClick={() => {
                  setReintegrationForm({
                    inmate_id: '',
                    plan_date: new Date().toISOString().split('T')[0],
                    education_goals: '',
                    vocational_goals: '',
                    life_skills_goals: '',
                    family_community_support: '',
                    employment_preparation: '',
                    post_release_accommodation: '',
                    follow_up_requirements: '',
                    review_date: '',
                    status: 'ACTIVE'
                  });
                  setModalType('NEW_REINTEGRATION');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#12304A] hover:bg-[#1a4366] text-white rounded-lg text-xs font-semibold"
              >
                <Plus size={14} /> New Reintegration Plan
              </button>
            </div>

            <div className="space-y-3">
              {reintegration.map((r) => (
                <div key={r.plan_id} className="p-4 rounded-xl border border-gray-200 bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-sm text-[#12304A]">{r.inmate_name}</span>
                      <span className="text-xs text-gray-400 ml-2">({r.inmate_number})</span>
                    </div>
                    <span className="text-[10px] font-mono bg-cyan-50 text-[#12304A] px-2 py-0.5 rounded font-bold border border-cyan-100">
                      {r.plan_reference}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-gray-600 pt-2 border-t border-gray-100">
                    <div><strong>Vocational Goal:</strong> {r.vocational_goals || 'None specified'}</div>
                    <div><strong>Employment Prep:</strong> {r.employment_preparation || 'None specified'}</div>
                    <div><strong>Accommodation:</strong> {r.post_release_accommodation || 'None specified'}</div>
                    <div><strong>Family Support:</strong> {r.family_community_support || 'None specified'}</div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-gray-400 pt-2 border-t border-gray-100">
                    <span>Review Due: <strong className="text-gray-700">{r.review_date || 'N/A'}</strong></span>
                    <button
                      onClick={() => {
                        setSelectedReintegration(r);
                        setReintegrationForm({
                          inmate_id: r.inmate_id,
                          plan_date: r.plan_date,
                          education_goals: r.education_goals || '',
                          vocational_goals: r.vocational_goals || '',
                          life_skills_goals: r.life_skills_goals || '',
                          family_community_support: r.family_community_support || '',
                          employment_preparation: r.employment_preparation || '',
                          post_release_accommodation: r.post_release_accommodation || '',
                          follow_up_requirements: r.follow_up_requirements || '',
                          review_date: r.review_date || '',
                          status: r.status
                        });
                        setModalType('EDIT_REINTEGRATION');
                      }}
                      className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded font-semibold text-gray-700"
                    >
                      Update Plan
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 11: Reports */}
        {activeTab === 'reports' && (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center gap-3 border-b border-gray-100 pb-4">
              <div>
                <label className="block text-[11px] text-gray-500 font-semibold mb-1">Report Category</label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none"
                >
                  <option value="PROGRAMMES">Programmes & Syllabus</option>
                  <option value="COUNSELLING">Counselling Sessions</option>
                  <option value="ASSESSMENTS">Behavioural Assessments</option>
                  <option value="REINTEGRATION">Reintegration Plans</option>
                  <option value="WORKLOAD">Institutional Workload</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-gray-500 font-semibold mb-1">Start Date</label>
                <input
                  type="date"
                  value={reportStartDate}
                  onChange={(e) => setReportStartDate(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] text-gray-500 font-semibold mb-1">End Date</label>
                <input
                  type="date"
                  value={reportEndDate}
                  onChange={(e) => setReportEndDate(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none"
                />
              </div>

              <div className="flex items-end">
                <button
                  onClick={fetchReports}
                  disabled={loadingReport}
                  className="px-4 py-1.5 bg-[#12304A] hover:bg-[#1a4366] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5"
                >
                  <BarChart3 size={14} /> Generate
                </button>
              </div>
            </div>

            {loadingReport && <div className="py-8 flex justify-center"><LoadingSpinner /></div>}

            {!loadingReport && reportData && (
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                  <h4 className="text-xs font-bold text-[#12304A] uppercase tracking-wider mb-2">Institutional Summary</h4>
                  <pre className="text-xs font-mono text-gray-700 whitespace-pre-wrap">{JSON.stringify(reportData.summary, null, 2)}</pre>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 12: Notifications */}
        {activeTab === 'notifications' && (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-sm font-bold text-[#12304A] flex items-center gap-2">
                <Bell size={16} className="text-[#6FB8C8]" />
                Institutional Rehabilitation Notifications
              </h3>
              {unreadNotifsCount > 0 && (
                <button
                  onClick={handleMarkAllNotifications}
                  className="text-xs text-[#6FB8C8] hover:underline font-semibold"
                >
                  Mark All as Read
                </button>
              )}
            </div>

            <div className="space-y-2">
              {notifications.length === 0 ? (
                <p className="text-xs text-gray-400 py-6 text-center">No notifications found.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.notification_id}
                    onClick={() => !n.is_read && handleMarkNotification(n.notification_id)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                      n.is_read ? 'bg-white border-gray-100 opacity-70' : 'bg-[#6FB8C8]/10 border-[#6FB8C8]/30 shadow-sm'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-[#12304A]">{n.title}</p>
                      <p className="text-xs text-gray-600">{n.message}</p>
                      <p className="text-[10px] text-gray-400">{new Date(n.created_at).toLocaleString()}</p>
                    </div>
                    {!n.is_read && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#6FB8C8]" />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* MODALS */}

        {/* Profile Modal */}
        {(modalType === 'NEW_PROFILE' || modalType === 'EDIT_PROFILE') && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-bold text-[#12304A]">
                  {modalType === 'NEW_PROFILE' ? 'Create Rehabilitation Profile' : 'Edit Rehabilitation Profile'}
                </h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>
              <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
                {modalType === 'NEW_PROFILE' && (
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Select Prisoner *</label>
                    <select
                      value={profileForm.inmate_id}
                      onChange={(e) => setProfileForm({ ...profileForm, inmate_id: e.target.value })}
                      required
                      className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none"
                    >
                      <option value="">-- Choose Prisoner --</option>
                      {inmatesList.map(i => (
                        <option key={i.inmate_id} value={i.inmate_id}>{i.full_name} ({i.inmate_number})</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Risk Level</label>
                    <select
                      value={profileForm.risk_level}
                      onChange={(e) => setProfileForm({ ...profileForm, risk_level: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Progress Status</label>
                    <select
                      value={profileForm.progress_status}
                      onChange={(e) => setProfileForm({ ...profileForm, progress_status: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    >
                      <option value="EXCELLENT">Excellent</option>
                      <option value="SATISFACTORY">Satisfactory</option>
                      <option value="NEEDS_ATTENTION">Needs Attention</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Personal Development Goals</label>
                  <textarea
                    rows={2}
                    value={profileForm.personal_development_goals}
                    onChange={(e) => setProfileForm({ ...profileForm, personal_development_goals: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Education Interests</label>
                    <input
                      type="text"
                      value={profileForm.education_interests}
                      onChange={(e) => setProfileForm({ ...profileForm, education_interests: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Vocational Interests</label>
                    <input
                      type="text"
                      value={profileForm.vocational_interests}
                      onChange={(e) => setProfileForm({ ...profileForm, vocational_interests: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                  <button type="button" onClick={() => setModalType(null)} className="px-4 py-2 border rounded-lg text-gray-600">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold">Save Profile</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Programme Modal */}
        {(modalType === 'NEW_PROGRAMME' || modalType === 'EDIT_PROGRAMME') && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-bold text-[#12304A]">
                  {modalType === 'NEW_PROGRAMME' ? 'Add Rehabilitation Programme' : 'Edit Programme'}
                </h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>
              <form onSubmit={handleSaveProgramme} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Programme Name *</label>
                  <input
                    type="text"
                    required
                    value={programmeForm.program_name}
                    onChange={(e) => setProgrammeForm({ ...programmeForm, program_name: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Type</label>
                    <select
                      value={programmeForm.program_type}
                      onChange={(e) => setProgrammeForm({ ...programmeForm, program_type: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    >
                      <option value="VOCATIONAL">Vocational</option>
                      <option value="EDUCATIONAL">Educational</option>
                      <option value="LIFE_SKILLS">Life Skills</option>
                      <option value="BEHAVIOURAL">Behavioural</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Capacity</label>
                    <input
                      type="number"
                      value={programmeForm.capacity}
                      onChange={(e) => setProgrammeForm({ ...programmeForm, capacity: Number(e.target.value) })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Location</label>
                    <input
                      type="text"
                      value={programmeForm.location}
                      onChange={(e) => setProgrammeForm({ ...programmeForm, location: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Duration</label>
                    <input
                      type="text"
                      value={programmeForm.duration}
                      onChange={(e) => setProgrammeForm({ ...programmeForm, duration: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={programmeForm.description}
                    onChange={(e) => setProgrammeForm({ ...programmeForm, description: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                  <button type="button" onClick={() => setModalType(null)} className="px-4 py-2 border rounded-lg text-gray-600">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold">Save Programme</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Enroll Prisoner Modal */}
        {modalType === 'ENROLL_PRISONER' && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-bold text-[#12304A]">Enroll Prisoner in Programme</h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>
              <form onSubmit={handleEnrollPrisoner} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Select Programme *</label>
                  <select
                    required
                    value={enrollmentForm.program_id}
                    onChange={(e) => setEnrollmentForm({ ...enrollmentForm, program_id: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">-- Choose Programme --</option>
                    {programmes.map(p => (
                      <option key={p.program_id} value={p.program_id}>{p.program_name} ({p.program_type})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Select Prisoner *</label>
                  <select
                    required
                    value={enrollmentForm.inmate_id}
                    onChange={(e) => setEnrollmentForm({ ...enrollmentForm, inmate_id: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">-- Choose Prisoner --</option>
                    {inmatesList.map(i => (
                      <option key={i.inmate_id} value={i.inmate_id}>{i.full_name} ({i.inmate_number})</option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                  <button type="button" onClick={() => setModalType(null)} className="px-4 py-2 border rounded-lg text-gray-600">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold">Confirm Enrollment</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Counselling Modal */}
        {(modalType === 'SCHEDULE_COUNSELLING' || modalType === 'EDIT_COUNSELLING') && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-bold text-[#12304A]">
                  {modalType === 'SCHEDULE_COUNSELLING' ? 'Schedule Counselling Session' : 'Update Counselling Notes'}
                </h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>
              <form onSubmit={handleSaveCounselling} className="space-y-3 text-xs">
                {modalType === 'SCHEDULE_COUNSELLING' && (
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Prisoner *</label>
                    <select
                      required
                      value={counsellingForm.inmate_id}
                      onChange={(e) => setCounsellingForm({ ...counsellingForm, inmate_id: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    >
                      <option value="">-- Choose Prisoner --</option>
                      {inmatesList.map(i => (
                        <option key={i.inmate_id} value={i.inmate_id}>{i.full_name} ({i.inmate_number})</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Session Type</label>
                    <select
                      value={counsellingForm.session_type}
                      onChange={(e) => setCounsellingForm({ ...counsellingForm, session_type: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    >
                      <option value="INDIVIDUAL">Individual</option>
                      <option value="GROUP">Group</option>
                      <option value="PSYCHOLOGICAL">Psychological</option>
                      <option value="ADDICTION">Addiction Rehab</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Status</label>
                    <select
                      value={counsellingForm.status}
                      onChange={(e) => setCounsellingForm({ ...counsellingForm, status: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    >
                      <option value="SCHEDULED">Scheduled</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Date</label>
                    <input
                      type="date"
                      value={counsellingForm.session_date}
                      onChange={(e) => setCounsellingForm({ ...counsellingForm, session_date: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Follow-up Review Date</label>
                    <input
                      type="date"
                      value={counsellingForm.follow_up_date}
                      onChange={(e) => setCounsellingForm({ ...counsellingForm, follow_up_date: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Session Summary</label>
                  <textarea
                    rows={2}
                    value={counsellingForm.session_summary}
                    onChange={(e) => setCounsellingForm({ ...counsellingForm, session_summary: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-rose-700 mb-1 flex items-center gap-1">
                    <Shield size={12} /> Confidential Counselling Notes (Protected)
                  </label>
                  <textarea
                    rows={3}
                    value={counsellingForm.confidential_notes}
                    onChange={(e) => setCounsellingForm({ ...counsellingForm, confidential_notes: e.target.value })}
                    placeholder="Strictly protected psychological observations..."
                    className="w-full p-2 border border-rose-200 rounded-lg bg-rose-50/20"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                  <button type="button" onClick={() => setModalType(null)} className="px-4 py-2 border rounded-lg text-gray-600">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold">Save Session</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Behavioural Assessment Modal */}
        {(modalType === 'NEW_ASSESSMENT' || modalType === 'EDIT_ASSESSMENT') && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-bold text-[#12304A]">Conduct Behavioural Assessment</h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>
              <form onSubmit={handleSaveAssessment} className="space-y-3 text-xs">
                {modalType === 'NEW_ASSESSMENT' && (
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Prisoner *</label>
                    <select
                      required
                      value={assessmentForm.inmate_id}
                      onChange={(e) => setAssessmentForm({ ...assessmentForm, inmate_id: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    >
                      <option value="">-- Choose Prisoner --</option>
                      {inmatesList.map(i => (
                        <option key={i.inmate_id} value={i.inmate_id}>{i.full_name} ({i.inmate_number})</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Category</label>
                  <select
                    value={assessmentForm.category}
                    onChange={(e) => setAssessmentForm({ ...assessmentForm, category: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  >
                    <option value="GENERAL_CONDUCT">General Conduct</option>
                    <option value="VIOLENCE_RISK">Violence Risk</option>
                    <option value="REHABILITATION_READINESS">Rehabilitation Readiness</option>
                    <option value="RULE_COMPLIANCE">Rule Compliance</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Behavioural Observations *</label>
                  <textarea
                    required
                    rows={2}
                    value={assessmentForm.behavioural_observations}
                    onChange={(e) => setAssessmentForm({ ...assessmentForm, behavioural_observations: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Assessment Summary & Recommendations *</label>
                  <textarea
                    required
                    rows={2}
                    value={assessmentForm.assessment_summary}
                    onChange={(e) => setAssessmentForm({ ...assessmentForm, assessment_summary: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                  <button type="button" onClick={() => setModalType(null)} className="px-4 py-2 border rounded-lg text-gray-600">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold">Save Assessment</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Record Attendance Modal */}
        {modalType === 'RECORD_ATTENDANCE' && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-bold text-[#12304A]">Record Programme Attendance</h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>
              <form onSubmit={handleRecordAttendance} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Programme *</label>
                  <select
                    required
                    value={attendanceForm.program_id}
                    onChange={(e) => setAttendanceForm({ ...attendanceForm, program_id: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">-- Choose Programme --</option>
                    {programmes.map(p => (
                      <option key={p.program_id} value={p.program_id}>{p.program_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Prisoner *</label>
                  <select
                    required
                    value={attendanceForm.inmate_id}
                    onChange={(e) => setAttendanceForm({ ...attendanceForm, inmate_id: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">-- Choose Prisoner --</option>
                    {inmatesList.map(i => (
                      <option key={i.inmate_id} value={i.inmate_id}>{i.full_name} ({i.inmate_number})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Date</label>
                    <input
                      type="date"
                      value={attendanceForm.session_date}
                      onChange={(e) => setAttendanceForm({ ...attendanceForm, session_date: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Status</label>
                    <select
                      value={attendanceForm.status}
                      onChange={(e) => setAttendanceForm({ ...attendanceForm, status: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    >
                      <option value="PRESENT">Present</option>
                      <option value="ABSENT">Absent</option>
                      <option value="EXCUSED">Excused</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                  <button type="button" onClick={() => setModalType(null)} className="px-4 py-2 border rounded-lg text-gray-600">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold">Save Attendance</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Reintegration Plan Modal */}
        {(modalType === 'NEW_REINTEGRATION' || modalType === 'EDIT_REINTEGRATION') && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-sm font-bold text-[#12304A]">
                  {modalType === 'NEW_REINTEGRATION' ? 'Create Reintegration Plan' : 'Update Reintegration Plan'}
                </h3>
                <button onClick={() => setModalType(null)}><X size={18} /></button>
              </div>
              <form onSubmit={handleSaveReintegration} className="space-y-3 text-xs">
                {modalType === 'NEW_REINTEGRATION' && (
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Prisoner *</label>
                    <select
                      required
                      value={reintegrationForm.inmate_id}
                      onChange={(e) => setReintegrationForm({ ...reintegrationForm, inmate_id: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    >
                      <option value="">-- Choose Prisoner --</option>
                      {inmatesList.map(i => (
                        <option key={i.inmate_id} value={i.inmate_id}>{i.full_name} ({i.inmate_number})</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Vocational / Employment Preparation</label>
                  <input
                    type="text"
                    value={reintegrationForm.employment_preparation}
                    onChange={(e) => setReintegrationForm({ ...reintegrationForm, employment_preparation: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Post-Release Accommodation</label>
                  <input
                    type="text"
                    value={reintegrationForm.post_release_accommodation}
                    onChange={(e) => setReintegrationForm({ ...reintegrationForm, post_release_accommodation: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Family & Community Support</label>
                  <input
                    type="text"
                    value={reintegrationForm.family_community_support}
                    onChange={(e) => setReintegrationForm({ ...reintegrationForm, family_community_support: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Review Date</label>
                    <input
                      type="date"
                      value={reintegrationForm.review_date}
                      onChange={(e) => setReintegrationForm({ ...reintegrationForm, review_date: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Status</label>
                    <select
                      value={reintegrationForm.status}
                      onChange={(e) => setReintegrationForm({ ...reintegrationForm, status: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-lg"
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="UNDER_REVIEW">Under Review</option>
                      <option value="COMPLETED">Completed</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                  <button type="button" onClick={() => setModalType(null)} className="px-4 py-2 border rounded-lg text-gray-600">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-[#12304A] text-white rounded-lg font-semibold">Save Reintegration Plan</button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
