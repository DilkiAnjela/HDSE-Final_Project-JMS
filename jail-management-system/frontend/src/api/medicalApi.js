import axiosClient from './axiosClient';

export const medicalApi = {
  // Overview, Profile & Statistics
  getOverview: () => axiosClient.get('/medical/overview'),
  getStatistics: () => axiosClient.get('/medical/statistics'),
  getProfile: () => axiosClient.get('/medical/profile'),
  getInmates: (params) => axiosClient.get('/medical/inmates', { params }),

  // Prisoner Medical Records
  getMedicalRecords: (params) => axiosClient.get('/medical/records', { params }),
  getMedicalRecordById: (id) => axiosClient.get(`/medical/records/${id}`),
  createMedicalRecord: (data) => axiosClient.post('/medical/records', data),
  updateMedicalRecord: (id, data) => axiosClient.put(`/medical/records/${id}`, data),

  // Health Assessments
  getAssessments: (params) => axiosClient.get('/medical/assessments', { params }),
  createAssessment: (data) => axiosClient.post('/medical/assessments', data),

  // Medical History (Inmate Timeline)
  getInmateMedicalHistory: (inmateId) => axiosClient.get(`/medical/history/${inmateId}`),

  // Appointments
  getAppointments: (params) => axiosClient.get('/medical/appointments', { params }),
  scheduleAppointment: (data) => axiosClient.post('/medical/appointments', data),
  updateAppointmentStatus: (id, data) => axiosClient.put(`/medical/appointments/${id}`, data),

  // Medications
  getMedications: (params) => axiosClient.get('/medical/medications', { params }),
  prescribeMedication: (data) => axiosClient.post('/medical/medications', data),
  updateMedicationStatus: (id, data) => axiosClient.put(`/medical/medications/${id}`, data),

  // Treatments
  getTreatments: (params) => axiosClient.get('/medical/treatments', { params }),
  createTreatment: (data) => axiosClient.post('/medical/treatments', data),
  updateTreatment: (id, data) => axiosClient.put(`/medical/treatments/${id}`, data),

  // Emergencies
  getEmergencies: (params) => axiosClient.get('/medical/emergencies', { params }),
  createEmergency: (data) => axiosClient.post('/medical/emergencies', data),
  updateEmergency: (id, data) => axiosClient.put(`/medical/emergencies/${id}`, data),

  // Hospital Referrals
  getReferrals: (params) => axiosClient.get('/medical/referrals', { params }),
  createReferral: (data) => axiosClient.post('/medical/referrals', data),
  updateReferral: (id, data) => axiosClient.put(`/medical/referrals/${id}`, data),

  // Reports
  getReports: (params) => axiosClient.get('/medical/reports', { params }),

  // Notifications
  getNotifications: () => axiosClient.get('/medical/notifications'),
  markNotificationRead: (id) => axiosClient.patch(`/medical/notifications/${id}/read`),
  markAllNotificationsRead: () => axiosClient.patch('/medical/notifications/read-all')
};
