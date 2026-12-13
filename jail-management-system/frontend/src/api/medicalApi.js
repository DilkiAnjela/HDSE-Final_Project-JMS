import axiosClient from './axiosClient';

export const medicalApi = {
  // Overview, Profile & Statistics
  getOverview: () => axiosClient.get('/medical/overview'),
  getStatistics: () => axiosClient.get('/medical/statistics'),
  getProfile: () => axiosClient.get('/medical/profile'),
  getInmates: (params, config = {}) => axiosClient.get('/medical/inmates', { ...config, params }),

  // Prisoner Medical Records (master medicalrecord table)
  getMedicalRecords: (params) => axiosClient.get('/medical/records', { params }),
  getMedicalRecordById: (id) => axiosClient.get(`/medical/records/${id}`),
  createMedicalRecord: (data) => axiosClient.post('/medical/records', data),
  updateMedicalRecord: (id, data) => axiosClient.put(`/medical/records/${id}`, data),
  updateMedicalRecordStatus: (id, data) => axiosClient.patch(`/medical/records/${id}/status`, data),

  // Medical History (Inmate Timeline)
  getInmateMedicalHistory: (inmateId) => axiosClient.get(`/medical/history/${inmateId}`),

  // Reports
  getReports: (params) => axiosClient.get('/medical/reports', { params })
};
