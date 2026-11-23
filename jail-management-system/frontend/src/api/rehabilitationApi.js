import axiosClient from './axiosClient';

export const rehabilitationApi = {
  // Overview, Profile & Statistics
  getOverview: () => axiosClient.get('/rehabilitation/overview'),
  getStatistics: () => axiosClient.get('/rehabilitation/statistics'),
  getProfile: () => axiosClient.get('/rehabilitation/profile'),
  getInmates: (params) => axiosClient.get('/rehabilitation/inmates', { params }),

  // Prisoner Rehabilitation Profiles
  getProfiles: (params) => axiosClient.get('/rehabilitation/profiles', { params }),
  getProfileById: (id) => axiosClient.get(`/rehabilitation/profiles/${id}`),
  createProfile: (data) => axiosClient.post('/rehabilitation/profiles', data),
  updateProfile: (id, data) => axiosClient.put(`/rehabilitation/profiles/${id}`, data),

  // Rehabilitation Programmes
  getProgrammes: (params) => axiosClient.get('/rehabilitation/programmes', { params }),
  getProgrammeById: (id) => axiosClient.get(`/rehabilitation/programmes/${id}`),
  createProgramme: (data) => axiosClient.post('/rehabilitation/programmes', data),
  updateProgramme: (id, data) => axiosClient.put(`/rehabilitation/programmes/${id}`, data),

  // Enrollments
  getEnrollments: (params) => axiosClient.get('/rehabilitation/enrollments', { params }),
  enrollPrisoner: (data) => axiosClient.post('/rehabilitation/enrollments', data),
  updateEnrollment: (id, data) => axiosClient.put(`/rehabilitation/enrollments/${id}`, data),

  // Counselling Management
  getCounselling: (params) => axiosClient.get('/rehabilitation/counselling', { params }),
  scheduleCounselling: (data) => axiosClient.post('/rehabilitation/counselling', data),
  updateCounselling: (id, data) => axiosClient.put(`/rehabilitation/counselling/${id}`, data),

  // Behavioural Assessments
  getAssessments: (params) => axiosClient.get('/rehabilitation/assessments', { params }),
  createAssessment: (data) => axiosClient.post('/rehabilitation/assessments', data),
  updateAssessment: (id, data) => axiosClient.put(`/rehabilitation/assessments/${id}`, data),

  // Attendance & Participation
  getAttendance: (params) => axiosClient.get('/rehabilitation/attendance', { params }),
  recordAttendance: (data) => axiosClient.post('/rehabilitation/attendance', data),

  // Progress Monitoring
  getProgress: (inmateId) => axiosClient.get(`/rehabilitation/progress/${inmateId}`),

  // Reintegration Planning
  getReintegration: (params) => axiosClient.get('/rehabilitation/reintegration', { params }),
  createReintegration: (data) => axiosClient.post('/rehabilitation/reintegration', data),
  updateReintegration: (id, data) => axiosClient.put(`/rehabilitation/reintegration/${id}`, data),

  // Rehabilitation Reports
  getReports: (params) => axiosClient.get('/rehabilitation/reports', { params }),

  // Notifications
  getNotifications: () => axiosClient.get('/rehabilitation/notifications'),
  markNotificationRead: (id) => axiosClient.patch(`/rehabilitation/notifications/${id}/read`),
  markAllNotificationsRead: () => axiosClient.patch('/rehabilitation/notifications/read-all')
};
