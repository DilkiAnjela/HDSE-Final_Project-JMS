import axiosClient from './axiosClient';

export const rehabilitationApi = {
  // Overview, Profile & Statistics
  getOverview: () => axiosClient.get('/rehabilitation/overview'),
  getStatistics: () => axiosClient.get('/rehabilitation/statistics'),
  getProfile: () => axiosClient.get('/rehabilitation/profile'),
  getInmates: (params) => axiosClient.get('/rehabilitation/inmates', { params }),

  // Rehabilitation Programmes (rehabilitationprogram table)
  getProgrammes: (params) => axiosClient.get('/rehabilitation/programmes', { params }),
  getProgrammeById: (id) => axiosClient.get(`/rehabilitation/programmes/${id}`),
  createProgramme: (data) => axiosClient.post('/rehabilitation/programmes', data),
  updateProgramme: (id, data) => axiosClient.put(`/rehabilitation/programmes/${id}`, data),
  updateProgrammeStatus: (id, data) => axiosClient.patch(`/rehabilitation/programmes/${id}/status`, data),

  // Enrollments & Progress Monitoring (programenrollment table)
  getEnrollments: (params) => axiosClient.get('/rehabilitation/enrollments', { params }),
  getEnrollmentById: (id) => axiosClient.get(`/rehabilitation/enrollments/${id}`),
  enrollPrisoner: (data) => axiosClient.post('/rehabilitation/enrollments', data),
  updateEnrollment: (id, data) => axiosClient.put(`/rehabilitation/enrollments/${id}`, data),
  getProgress: (inmateId) => axiosClient.get(`/rehabilitation/progress/${inmateId}`),

  // Rehabilitation Reports
  getReports: (params) => axiosClient.get('/rehabilitation/reports', { params })
};
