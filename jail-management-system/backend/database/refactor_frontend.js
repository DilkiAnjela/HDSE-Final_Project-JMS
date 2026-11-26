const fs = require('fs');
const path = require('path');

const frontendPagesDir = path.resolve(__dirname, '../../frontend/src/pages');
const frontendApiDir = path.resolve(__dirname, '../../frontend/src/api');

// ==========================================
// 1. REFACTOR OfficerDashboard.jsx
// ==========================================
console.log('--- Refactoring OfficerDashboard.jsx ---');
const officerFile = path.join(frontendPagesDir, 'OfficerDashboard.jsx');
let officerCode = fs.readFileSync(officerFile, 'utf8');

// 1.1 Remove Roll Call State
officerCode = officerCode.replace(/  \/\/ Roll Call State[\s\S]*?const \[savingRollCall, setSavingRollCall\] = useState\(false\);\n\n/, '');

// 1.2 Remove Tasks & Notifications State
officerCode = officerCode.replace(/  \/\/ Tasks & Notifications State[\s\S]*?const \[notifications, setNotifications\] = useState\(\[\]\);\n\n/, '');

// 1.3 Default reportType to 'CELL_CAPACITY'
officerCode = officerCode.replace("useState('ROLL_CALL_SUMMARY')", "useState('CELL_CAPACITY')");

// 1.4 In fetchTabData: remove rollcall, tasks, notifications
officerCode = officerCode.replace(/      \} else if \(tab === 'rollcall'\) \{[\s\S]*?setRollCallRecords\(res\.data\.data\?\.records \|\| \[\]\);\n        \}/, '');
officerCode = officerCode.replace(/      \} else if \(tab === 'tasks'\) \{[\s\S]*?setTasks\(res\.data\.data \|\| \[\]\);\n        \}/, '');
officerCode = officerCode.replace(/      \} else if \(tab === 'notifications'\) \{[\s\S]*?setNotifications\(res\.data\.data \|\| \[\]\);\n        \}/, '');
officerCode = officerCode.replace(', rollCallDate, rollCallShift, reportType', ', reportType');

// 1.5 Remove handlers: handleRollCallStatusChange, handleRollCallRemarksChange, handleSaveRollCall, handleToggleTask, handleMarkNotificationRead
officerCode = officerCode.replace(/  \/\/ Roll Call Attendance Status Toggle[\s\S]*?\/\/ Submit Admission/, '  // Submit Admission');

// 1.6 Remove Quick Action Buttons: Daily Roll Call & Pending Tasks
officerCode = officerCode.replace(/          <button\s+onClick=\{\(\) => switchTab\('rollcall'\)\}[\s\S]*?<\/button>\n\n/, '');
officerCode = officerCode.replace(/          <button\s+onClick=\{\(\) => switchTab\('tasks'\)\}[\s\S]*?<\/button>\n\n/, '');

// 1.7 Remove from tabs list: rollcall, tasks, notifications
officerCode = officerCode.replace(/          \{ key: 'rollcall', label: 'Daily Roll Call', icon: CheckSquare \},\n/, '');
officerCode = officerCode.replace(/          \{ key: 'tasks', label: 'My Duty Tasks', icon: ClipboardCheck \},\n/, '');
officerCode = officerCode.replace(/          \{ key: 'notifications', label: 'Notifications', icon: Bell \}\n/, '');

// 1.8 Replace Card 8: Pending Tasks -> Total Cells
const card8Pattern = /        \{\/\* Card 8: Pending Duty Tasks \*\/\}[\s\S]*?        <\/div>\n      <\/div>/;
const card8Replacement = `        {/* Card 8: Total Capacity */}
        <div 
          onClick={() => switchTab('cells')}
          className="bg-white rounded-xl border border-[#D9E2E8] p-4 shadow-sm hover:border-[#6FB8C8] cursor-pointer transition-all hover:shadow"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#667085] uppercase tracking-wider">8. Total Cells</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Building2 size={16} />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#12304A] mt-2">
            {stats.totalCells ?? 0}
          </div>
          <div className="text-[11px] text-[#667085] mt-1">
            Institutional capacity units
          </div>
        </div>
      </div>`;
officerCode = officerCode.replace(card8Pattern, card8Replacement);

// 1.9 Report type buttons
officerCode = officerCode.replace("['ROLL_CALL_SUMMARY', 'CELL_CAPACITY', 'INCIDENTS_LOG', 'VISITORS_LOG']", "['CELL_CAPACITY', 'INCIDENTS_LOG', 'VISITORS_LOG']");

// 1.10 Remove roll call report markup
officerCode = officerCode.replace(/                  \{\/\* Dynamic report body \*\/\}[\s\S]*?                  \{reportType === 'CELL_CAPACITY'/, "                  {/* Dynamic report body */}\n                  {reportType === 'CELL_CAPACITY'");

// 1.11 Remove TAB: DAILY ROLL CALL
officerCode = officerCode.replace(/          \{\/\* TAB: DAILY ROLL CALL \/ HEADCOUNT \(Section 10\) \*\/\}[\s\S]*?          \{\/\* TAB: CELL & ACCOMMODATION/, "          {/* TAB: CELL & ACCOMMODATION");

// 1.12 Remove TAB: PENDING DUTY TASKS and TAB: NOTIFICATIONS
officerCode = officerCode.replace(/          \{\/\* TAB: PENDING DUTY TASKS \(Section 13\) \*\/\}[\s\S]*?        <>\n      \)\}/, "        </>\n      )}");

fs.writeFileSync(officerFile, officerCode, 'utf8');
console.log('OfficerDashboard.jsx updated successfully.');


// ==========================================
// 2. REFACTOR LegalDashboard.jsx
// ==========================================
console.log('--- Refactoring LegalDashboard.jsx ---');
const legalFile = path.join(frontendPagesDir, 'legal', 'LegalDashboard.jsx');
let legalCode = fs.readFileSync(legalFile, 'utf8');

// 2.1 Remove Legal Representation & Tasks & Notifications State
legalCode = legalCode.replace(/  \/\/ 7\. Legal Representation State[\s\S]*?const \[repStatusFilter, setRepStatusFilter\] = useState\(''\);\n\n/, '');
legalCode = legalCode.replace(/  \/\/ 8\. Tasks & Notifications[\s\S]*?const \[notifications, setNotifications\] = useState\(\[\]\);\n\n/, '');

// 2.2 Remove Representation Modal State
legalCode = legalCode.replace(/  const \[showRepModal, setShowRepModal\] = useState\(false\);[\s\S]*?  const \[submittingRep, setSubmittingRep\] = useState\(false\);\n\n/, '');

// 2.3 Remove legalaid, tasks, notifications in fetchTabData
legalCode = legalCode.replace(/      \} else if \(tab === 'legalaid'\) \{[\s\S]*?setRepresentations\(res\.data\.data \|\| \[\]\);\n        \}/, '');
legalCode = legalCode.replace(/      \} else if \(tab === 'tasks'\) \{[\s\S]*?setTasks\(res\.data\.data \|\| \[\]\);\n        \}/, '');
legalCode = legalCode.replace(/      \} else if \(tab === 'notifications'\) \{[\s\S]*?setNotifications\(res\.data\.data \|\| \[\]\);\n        \}/, '');
legalCode = legalCode.replace('repSearch, repStatusFilter, ', '');

// 2.4 Remove handlers: handleAssignRepresentation, handleToggleTask, handleMarkNotificationRead
legalCode = legalCode.replace(/  const handleAssignRepresentation = async[\s\S]*?  \/\/ Document Download/, '  // Document Download');
legalCode = legalCode.replace(/  const handleToggleTask = async[\s\S]*?  \/\/ 1\. Register New Case File/, '  // 1. Register New Case File');

// 2.5 Remove "Review Tasks" button in top actions
legalCode = legalCode.replace(/            <button\s+onClick=\{\(\) => handleTabChange\('tasks'\)\}[\s\S]*?<\/button>\n/, '');

// 2.6 Remove legalaid, tasks, notifications from tabs array
legalCode = legalCode.replace(/          \{ key: 'legalaid', label: 'Legal Aid & Representation', icon: FileCheck \},\n/, '');
legalCode = legalCode.replace(/          \{ key: 'tasks', label: 'Legal Tasks', icon: CheckSquare \},\n/, '');
legalCode = legalCode.replace(/          \{ key: 'notifications', label: 'Notifications', icon: Bell \}\n/, '');

// 2.7 Remove TAB: LEGAL AID & REPRESENTATION, TAB: TASKS, TAB: NOTIFICATIONS
legalCode = legalCode.replace(/          \{\/\* TAB: LEGAL AID & REPRESENTATION \*\/\}[\s\S]*?          \{\/\* TAB: CASE UPDATES TIMELINE/, "          {/* TAB: CASE UPDATES TIMELINE");
legalCode = legalCode.replace(/          \{\/\* TAB: TASKS \*\/\}[\s\S]*?          \{\/\* TAB: REPORTS/, "          {/* TAB: REPORTS");
legalCode = legalCode.replace(/          \{\/\* TAB: NOTIFICATIONS \*\/\}[\s\S]*?        <>\n      \)\}/, "        </>\n      )}");

// 2.8 Remove Legal Representation Modal
legalCode = legalCode.replace(/      \{\/\* 4\. Assign Legal Representative Modal \*\/\}[\s\S]*?      \{\/\* 5\. Case Details Modal/, "      {/* 5. Case Details Modal");

fs.writeFileSync(legalFile, legalCode, 'utf8');
console.log('LegalDashboard.jsx updated successfully.');


// ==========================================
// 3. REFACTOR MedicalDashboard.jsx
// ==========================================
console.log('--- Refactoring MedicalDashboard.jsx ---');
const medicalFile = path.join(frontendPagesDir, 'medical', 'MedicalDashboard.jsx');
let medicalCode = fs.readFileSync(medicalFile, 'utf8');

// 3.1 Remove unwanted states: assessments, appointments, medications, emergencies, referrals, notifications
medicalCode = medicalCode.replace(/  \/\/ Health Assessments[\s\S]*?const \[assessmentSearch, setAssessmentSearch\] = useState\(''\);\n\n/, '');
medicalCode = medicalCode.replace(/  \/\/ Appointments[\s\S]*?const \[appointmentStatusFilter, setAppointmentStatusFilter\] = useState\(''\);\n\n/, '');
medicalCode = medicalCode.replace(/  \/\/ Medications[\s\S]*?const \[medicationSearch, setMedicationSearch\] = useState\(''\);\n\n/, '');
medicalCode = medicalCode.replace(/  \/\/ Emergency Cases[\s\S]*?const \[emergencySearch, setEmergencySearch\] = useState\(''\);\n\n/, '');
medicalCode = medicalCode.replace(/  \/\/ Hospital Referrals[\s\S]*?const \[referralStatusFilter, setReferralStatusFilter\] = useState\(''\);\n\n/, '');
medicalCode = medicalCode.replace(/  \/\/ Notifications[\s\S]*?const \[unreadNotifsCount, setUnreadNotifsCount\] = useState\(0\);\n\n/, '');

// 3.2 In loadTabData, remove unwanted branches
medicalCode = medicalCode.replace(/      \} else if \(activeTab === 'assessments'\) \{[\s\S]*?setAssessments\(res\.data\.data \|\| \[\]\);\n/, '');
medicalCode = medicalCode.replace(/      \} else if \(activeTab === 'appointments'\) \{[\s\S]*?setAppointments\(res\.data\.data \|\| \[\]\);\n/, '');
medicalCode = medicalCode.replace(/      \} else if \(activeTab === 'medications'\) \{[\s\S]*?setMedications\(res\.data\.data \|\| \[\]\);\n/, '');
medicalCode = medicalCode.replace(/      \} else if \(activeTab === 'emergencies'\) \{[\s\S]*?setEmergencies\(res\.data\.data \|\| \[\]\);\n/, '');
medicalCode = medicalCode.replace(/      \} else if \(activeTab === 'referrals'\) \{[\s\S]*?setReferrals\(res\.data\.data \|\| \[\]\);\n/, '');
medicalCode = medicalCode.replace(/      \} else if \(activeTab === 'notifications'\) \{[\s\S]*?setUnreadNotifsCount\(res\.data\.data\?\.unreadCount \|\| 0\);\n/, '');

// 3.3 In modal submit handlers, remove assessment, appointment, medication, emergency, referral handlers
medicalCode = medicalCode.replace(/  const handleCreateAssessment = async[\s\S]*?  \/\/ Treatment Handlers/, '  // Treatment Handlers');
medicalCode = medicalCode.replace(/  \/\/ Appointment Handlers[\s\S]*?  \/\/ Treatment Handlers/, '  // Treatment Handlers');
medicalCode = medicalCode.replace(/  \/\/ Medication Handlers[\s\S]*?  \/\/ Treatment Handlers/, '  // Treatment Handlers');
medicalCode = medicalCode.replace(/  \/\/ Emergency Handlers[\s\S]*?  \/\/ Reports Generator/, '  // Reports Generator');
medicalCode = medicalCode.replace(/  \/\/ Referral Handlers[\s\S]*?  \/\/ Reports Generator/, '  // Reports Generator');
medicalCode = medicalCode.replace(/  \/\/ Notification Handlers[\s\S]*?  \/\/ Reports Generator/, '  // Reports Generator');

// 3.4 In Quick Actions: keep NEW_RECORD, NEW_TREATMENT, and reports. Remove assessment, appointment, medication, emergency, referral buttons
medicalCode = medicalCode.replace(/          <button\s+onClick=\{\(\) => setModalType\('NEW_ASSESSMENT'\)\}[\s\S]*?<\/button>\n/, '');
medicalCode = medicalCode.replace(/          <button\s+onClick=\{\(\) => setModalType\('NEW_APPOINTMENT'\)\}[\s\S]*?<\/button>\n/, '');
medicalCode = medicalCode.replace(/          <button\s+onClick=\{\(\) => setModalType\('NEW_MEDICATION'\)\}[\s\S]*?<\/button>\n/, '');
medicalCode = medicalCode.replace(/          <button\s+onClick=\{\(\) => setModalType\('NEW_EMERGENCY'\)\}[\s\S]*?<\/button>\n/, '');
medicalCode = medicalCode.replace(/          <button\s+onClick=\{\(\) => setModalType\('NEW_REFERRAL'\)\}[\s\S]*?<\/button>\n/, '');

// 3.5 In Tabs bar: remove assessments, appointments, medications, emergencies, referrals, notifications
medicalCode = medicalCode.replace(/          \{ id: 'assessments', label: 'Health Assessments', icon: ClipboardList \},\n/, '');
medicalCode = medicalCode.replace(/          \{ id: 'appointments', label: 'Appointments', icon: Calendar \},\n/, '');
medicalCode = medicalCode.replace(/          \{ id: 'medications', label: 'Medication Management', icon: Pill \},\n/, '');
medicalCode = medicalCode.replace(/          \{ id: 'emergencies', label: 'Emergency Cases', icon: Ambulance \},\n/, '');
medicalCode = medicalCode.replace(/          \{ id: 'referrals', label: 'Hospital Referrals', icon: Building2 \},\n/, '');
medicalCode = medicalCode.replace(/          \{ id: 'notifications', label: `Notifications[\s\S]*?icon: Bell \}\n/, '');

// 3.6 Remove Tab Panes: assessments, appointments, medications, emergencies, referrals, notifications
medicalCode = medicalCode.replace(/        \{\/\* 3\. HEALTH ASSESSMENTS TAB \*\/\}[\s\S]*?        \{\/\* 4\. MEDICAL HISTORY TIMELINE TAB/, "        {/* 4. MEDICAL HISTORY TIMELINE TAB");
medicalCode = medicalCode.replace(/        \{\/\* 5\. APPOINTMENTS TAB \*\/\}[\s\S]*?        \{\/\* 7\. TREATMENTS TAB/, "        {/* 7. TREATMENTS TAB");
medicalCode = medicalCode.replace(/        \{\/\* 8\. EMERGENCIES TAB \*\/\}[\s\S]*?        \{\/\* 10\. MEDICAL REPORTS TAB/, "        {/* 10. MEDICAL REPORTS TAB");
medicalCode = medicalCode.replace(/        \{\/\* 11\. NOTIFICATIONS TAB \*\/\}[\s\S]*?      <\/div>\n\n      \{\/\* ==================== MODALS/, "      </div>\n\n      {/* ==================== MODALS");

// 3.7 Remove unwanted modals: 2 (Assessment), 3 & 4 (Appointment), 5 & 6 (Medication), 9 & 10 (Emergency), 11 & 12 (Referral)
medicalCode = medicalCode.replace(/      \{\/\* 2\. New Health Assessment Modal \*\/\}[\s\S]*?      \{\/\* 7\. New Treatment Modal/, "      {/* 7. New Treatment Modal");
medicalCode = medicalCode.replace(/      \{\/\* 9\. Log Emergency Case Modal \*\/\}[\s\S]*?    <\/DashboardLayout>/, "    </DashboardLayout>");

// 3.8 Update Report Types in Medical Reports tab to retained types
medicalCode = medicalCode.replace("['SUMMARY', 'ASSESSMENTS', 'APPOINTMENTS', 'MEDICATIONS', 'TREATMENTS', 'EMERGENCIES', 'REFERRALS']", "['SUMMARY', 'TREATMENTS']");

fs.writeFileSync(medicalFile, medicalCode, 'utf8');
console.log('MedicalDashboard.jsx updated successfully.');


// ==========================================
// 4. REFACTOR RehabilitationDashboard.jsx
// ==========================================
console.log('--- Refactoring RehabilitationDashboard.jsx ---');
const rehabFile = path.join(frontendPagesDir, 'rehabilitation', 'RehabilitationDashboard.jsx');
let rehabCode = fs.readFileSync(rehabFile, 'utf8');

// 4.1 Remove unwanted states: profiles, counselling, assessments, attendance, reintegration, notifications
rehabCode = rehabCode.replace(/  \/\/ Rehabilitation Profiles[\s\S]*?const \[profileSearch, setProfileSearch\] = useState\(''\);\n\n/, '');
rehabCode = rehabCode.replace(/  \/\/ Counselling Sessions[\s\S]*?const \[counsellingSearch, setCounsellingSearch\] = useState\(''\);\n\n/, '');
rehabCode = rehabCode.replace(/  \/\/ Behavioural Assessments[\s\S]*?const \[assessmentSearch, setAssessmentSearch\] = useState\(''\);\n\n/, '');
rehabCode = rehabCode.replace(/  \/\/ Programme Attendance[\s\S]*?const \[attendanceSearch, setAttendanceSearch\] = useState\(''\);\n\n/, '');
rehabCode = rehabCode.replace(/  \/\/ Reintegration Plans[\s\S]*?const \[reintegrationSearch, setReintegrationSearch\] = useState\(''\);\n\n/, '');
rehabCode = rehabCode.replace(/  \/\/ Notifications[\s\S]*?const \[unreadNotifsCount, setUnreadNotifsCount\] = useState\(0\);\n\n/, '');

// 4.2 In loadTabData, remove unwanted branches
rehabCode = rehabCode.replace(/    if \(activeTab === 'profiles'\) fetchProfiles\(\);\n/, '');
rehabCode = rehabCode.replace(/    else if \(activeTab === 'counselling'\) fetchCounselling\(\);\n/, '');
rehabCode = rehabCode.replace(/    else if \(activeTab === 'assessments'\) fetchAssessments\(\);\n/, '');
rehabCode = rehabCode.replace(/    else if \(activeTab === 'attendance'\) \{ fetchAttendance\(\); fetchProgrammes\(\); \}\n/, '');
rehabCode = rehabCode.replace(/    else if \(activeTab === 'reintegration'\) fetchReintegration\(\);\n/, '');

// 4.3 In modal submit handlers, remove profile, counselling, assessment, attendance, reintegration, notification handlers
rehabCode = rehabCode.replace(/  \/\/ Profile Handlers[\s\S]*?  \/\/ Programme Handlers/, '  // Programme Handlers');
rehabCode = rehabCode.replace(/  \/\/ Counselling Handlers[\s\S]*?  \/\/ Reports Generator/, '  // Reports Generator');
rehabCode = rehabCode.replace(/  \/\/ Behavioural Assessment Handlers[\s\S]*?  \/\/ Reports Generator/, '  // Reports Generator');
rehabCode = rehabCode.replace(/  \/\/ Attendance Handlers[\s\S]*?  \/\/ Reports Generator/, '  // Reports Generator');
rehabCode = rehabCode.replace(/  \/\/ Reintegration Handlers[\s\S]*?  \/\/ Reports Generator/, '  // Reports Generator');
rehabCode = rehabCode.replace(/  \/\/ Notification Handlers[\s\S]*?  \/\/ Reports Generator/, '  // Reports Generator');

// 4.4 In Quick Actions: keep NEW_PROGRAMME, ENROLL_PRISONER, progress, reports. Remove profile, counselling, attendance, assessment, reintegration, notifications
rehabCode = rehabCode.replace(/          <button\s+onClick=\{\(\) => \{[\s\S]*?setModalType\('NEW_PROFILE'\);[\s\S]*?<\/button>\n/, '');
rehabCode = rehabCode.replace(/          <button\s+onClick=\{\(\) => \{[\s\S]*?setModalType\('SCHEDULE_COUNSELLING'\);[\s\S]*?<\/button>\n/, '');
rehabCode = rehabCode.replace(/          <button\s+onClick=\{\(\) => \{[\s\S]*?setModalType\('RECORD_ATTENDANCE'\);[\s\S]*?<\/button>\n/, '');
rehabCode = rehabCode.replace(/          <button\s+onClick=\{\(\) => \{[\s\S]*?setModalType\('NEW_ASSESSMENT'\);[\s\S]*?<\/button>\n/, '');
rehabCode = rehabCode.replace(/          <button\s+onClick=\{\(\) => \{[\s\S]*?setModalType\('NEW_REINTEGRATION'\);[\s\S]*?<\/button>\n/, '');
rehabCode = rehabCode.replace(/          <button\s+onClick=\{\(\) => switchTab\('notifications'\)\}[\s\S]*?<\/button>\n/, '');

// 4.5 In Tabs bar: remove profiles, counselling, assessments, attendance, reintegration, notifications
rehabCode = rehabCode.replace(/          \{ id: 'profiles', label: 'Rehab Profiles', icon: Users \},\n/, '');
rehabCode = rehabCode.replace(/          \{ id: 'counselling', label: 'Counselling', icon: HeartHandshake \},\n/, '');
rehabCode = rehabCode.replace(/          \{ id: 'assessments', label: 'Assessments', icon: ClipboardList \},\n/, '');
rehabCode = rehabCode.replace(/          \{ id: 'attendance', label: 'Attendance', icon: ClipboardCheck \},\n/, '');
rehabCode = rehabCode.replace(/          \{ id: 'reintegration', label: 'Reintegration', icon: CheckSquare \},\n/, '');
rehabCode = rehabCode.replace(/          \{ id: 'notifications', label: `Notifications[\s\S]*?icon: Bell \}\n/, '');

// 4.6 Remove Tab Panes: profiles, counselling, assessments, attendance, reintegration, notifications
rehabCode = rehabCode.replace(/        \{\/\* Profiles Tab \*\/\}[\s\S]*?        \{\/\* Programmes, Educational & Vocational Tabs/, "        {/* Programmes, Educational & Vocational Tabs");
rehabCode = rehabCode.replace(/        \{\/\* Counselling Tab \*\/\}[\s\S]*?        \{\/\* Progress Monitoring Tab/, "        {/* Progress Monitoring Tab");
rehabCode = rehabCode.replace(/        \{\/\* Reintegration Plans Tab \*\/\}[\s\S]*?        \{\/\* Reports Tab/, "        {/* Reports Tab");
rehabCode = rehabCode.replace(/        \{\/\* Notifications Tab \*\/\}[\s\S]*?      <\/div>\n\n      \{\/\* ==================== MODALS/, "      </div>\n\n      {/* ==================== MODALS");

// 4.7 Remove Modals: Profile, Counselling, Behavioural Assessment, Record Attendance, Reintegration Plan
rehabCode = rehabCode.replace(/      \{\/\* Profile Modal \*\/\}[\s\S]*?      \{\/\* Programme Modal/, "      {/* Programme Modal");
rehabCode = rehabCode.replace(/      \{\/\* Counselling Modal \*\/\}[\s\S]*?    <\/DashboardLayout>/, "    </DashboardLayout>");

// 4.8 Update Report Types in Rehabilitation Reports tab to retained types
rehabCode = rehabCode.replace("['SUMMARY', 'PROGRAMMES', 'ENROLLMENTS', 'COUNSELLING', 'ASSESSMENTS', 'ATTENDANCE', 'REINTEGRATION']", "['SUMMARY', 'PROGRAMMES', 'ENROLLMENTS']");

fs.writeFileSync(rehabFile, rehabCode, 'utf8');
console.log('RehabilitationDashboard.jsx updated successfully.');


// ==========================================
// 5. REFACTOR API FILES
// ==========================================
console.log('--- Refactoring Frontend API Files ---');

// 5.1 officerApi.js
const officerApiFile = path.join(frontendApiDir, 'officerApi.js');
let officerApiCode = `import axiosClient from './axiosClient';

export const officerApi = {
  // Overview & Operational Stats
  getStatistics: () => axiosClient.get('/officer/statistics'),
  getOverview: () => axiosClient.get('/officer/overview'),
  getProfile: () => axiosClient.get('/officer/profile'),

  // Prisoner Management
  getPrisoners: (params) => axiosClient.get('/officer/prisoners', { params }),
  getPrisonerById: (id) => axiosClient.get(\`/officer/prisoners/\${id}\`),
  registerPrisoner: (data) => axiosClient.post('/officer/prisoners', data),

  // Cell & Capacity (retained cell_assignment)
  getCells: () => axiosClient.get('/officer/cells'),

  // Visitor Management (retained visit)
  getVisitors: (params) => axiosClient.get('/officer/visitors', { params }),
  registerVisitor: (data) => axiosClient.post('/officer/visitors', data),

  // Incident & Discipline (retained incident)
  getIncidents: (params) => axiosClient.get('/officer/incidents', { params }),
  createIncident: (data) => axiosClient.post('/officer/incidents', data),

  // Transfers (retained prison_transfer)
  getTransfers: (params) => axiosClient.get('/officer/transfers', { params }),
  requestTransfer: (data) => axiosClient.post('/officer/transfers', data),

  // Rehabilitation & Reports
  getRehabilitation: () => axiosClient.get('/officer/rehabilitation'),
  getReports: (params) => axiosClient.get('/officer/reports', { params })
};
`;
fs.writeFileSync(officerApiFile, officerApiCode, 'utf8');

// 5.2 legalApi.js
const legalApiFile = path.join(frontendApiDir, 'legalApi.js');
let legalApiCode = `import axiosClient from './axiosClient';

export const legalApi = {
  // Statistics & Dashboard Overview
  getStatistics: () => axiosClient.get('/legal/statistics'),
  getOverview: () => axiosClient.get('/legal/overview'),
  getProfile: () => axiosClient.get('/legal/profile'),

  // Case Management (courtcase)
  getCases: (params) => axiosClient.get('/legal/cases', { params }),
  getCaseById: (id) => axiosClient.get(\`/legal/cases/\${id}\`),
  createCase: (data) => axiosClient.post('/legal/cases', data),
  updateCase: (id, data) => axiosClient.patch(\`/legal/cases/\${id}\`, data),

  // Court Hearings (courthearing)
  getHearings: (params) => axiosClient.get('/legal/hearings', { params }),
  scheduleHearing: (data) => axiosClient.post('/legal/hearings', data),
  updateHearing: (id, data) => axiosClient.patch(\`/legal/hearings/\${id}\`, data),

  // Legal Documents & Court Orders (legal_document)
  getDocuments: (params) => axiosClient.get('/legal/documents', { params }),
  uploadDocument: (data) => {
    const headers = data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {};
    return axiosClient.post('/legal/documents', data, { headers });
  },
  updateDocumentStatus: (id, data) => axiosClient.patch(\`/legal/documents/\${id}/status\`, data),
  downloadDocument: (id) => axiosClient.get(\`/legal/documents/\${id}/download\`, { responseType: 'blob' }),

  // Sentence & Release Information
  getSentences: (params) => axiosClient.get('/legal/sentences', { params }),

  // Reports
  getReports: (params) => axiosClient.get('/legal/reports', { params }),

  // Prisoner Legal Records & Case Updates
  getPrisonerLegalRecords: (params) => axiosClient.get('/legal/prisoners', { params }),
  getCaseUpdates: (params) => axiosClient.get('/legal/updates', { params })
};
`;
fs.writeFileSync(legalApiFile, legalApiCode, 'utf8');

// 5.3 medicalApi.js
const medicalApiFile = path.join(frontendApiDir, 'medicalApi.js');
let medicalApiCode = `import axiosClient from './axiosClient';

export const medicalApi = {
  // Overview, Profile & Statistics
  getOverview: () => axiosClient.get('/medical/overview'),
  getStatistics: () => axiosClient.get('/medical/statistics'),
  getProfile: () => axiosClient.get('/medical/profile'),
  getInmates: (params) => axiosClient.get('/medical/inmates', { params }),

  // Prisoner Medical Records (retained master medicalrecord)
  getMedicalRecords: (params) => axiosClient.get('/medical/records', { params }),
  getMedicalRecordById: (id) => axiosClient.get(\`/medical/records/\${id}\`),
  createMedicalRecord: (data) => axiosClient.post('/medical/records', data),
  updateMedicalRecord: (id, data) => axiosClient.put(\`/medical/records/\${id}\`, data),

  // Medical History (Inmate Timeline)
  getInmateMedicalHistory: (inmateId) => axiosClient.get(\`/medical/history/\${inmateId}\`),

  // Treatments & Prescriptions (retained medical_treatment)
  getTreatments: (params) => axiosClient.get('/medical/treatments', { params }),
  createTreatment: (data) => axiosClient.post('/medical/treatments', data),
  updateTreatment: (id, data) => axiosClient.put(\`/medical/treatments/\${id}\`, data),

  // Reports
  getReports: (params) => axiosClient.get('/medical/reports', { params })
};
`;
fs.writeFileSync(medicalApiFile, medicalApiCode, 'utf8');

// 5.4 rehabilitationApi.js
const rehabApiFile = path.join(frontendApiDir, 'rehabilitationApi.js');
let rehabApiCode = `import axiosClient from './axiosClient';

export const rehabilitationApi = {
  // Overview, Profile & Statistics
  getOverview: () => axiosClient.get('/rehabilitation/overview'),
  getStatistics: () => axiosClient.get('/rehabilitation/statistics'),
  getProfile: () => axiosClient.get('/rehabilitation/profile'),
  getInmates: (params) => axiosClient.get('/rehabilitation/inmates', { params }),

  // Rehabilitation Programmes (retained rehabilitationprogram)
  getProgrammes: (params) => axiosClient.get('/rehabilitation/programmes', { params }),
  getProgrammeById: (id) => axiosClient.get(\`/rehabilitation/programmes/\${id}\`),
  createProgramme: (data) => axiosClient.post('/rehabilitation/programmes', data),
  updateProgramme: (id, data) => axiosClient.put(\`/rehabilitation/programmes/\${id}\`, data),

  // Enrollments & Progress Monitoring (retained programenrollment)
  getEnrollments: (params) => axiosClient.get('/rehabilitation/enrollments', { params }),
  enrollPrisoner: (data) => axiosClient.post('/rehabilitation/enrollments', data),
  updateEnrollment: (id, data) => axiosClient.put(\`/rehabilitation/enrollments/\${id}\`, data),
  getProgress: (inmateId) => axiosClient.get(\`/rehabilitation/progress/\${inmateId}\`),

  // Rehabilitation Reports
  getReports: (params) => axiosClient.get('/rehabilitation/reports', { params })
};
`;
fs.writeFileSync(rehabApiFile, rehabApiCode, 'utf8');

console.log('All frontend API files refactored successfully.');
