import axiosClient from './axiosClient';

export const medicalApi = {
  // Overview, Profile & Statistics
  getOverview: () => axiosClient.get('/medical/overview'),
  getStatistics: () => axiosClient.get('/medical/statistics'),
  getProfile: () => axiosClient.get('/medical/profile'),
  getInmates: (params) => axiosClient.get('/medical/inmates', { params }),

  // Prisoner Medical Records (retained master medicalrecord)
  getMedicalRecords: (params) => axiosClient.get('/medical/records', { params }),
  getMedicalRecordById: (id) => axiosClient.get(`/medical/records/${id}`),
  createMedicalRecord: (data) => axiosClient.post('/medical/records', data),
  updateMedicalRecord: (id, data) => axiosClient.put(`/medical/records/${id}`, data),

  // Medical History (Inmate Timeline)
  getInmateMedicalHistory: (inmateId) => axiosClient.get(`/medical/history/${inmateId}`),

  // Treatments & Prescriptions (retained medical_treatment)
  getTreatments: (params) => axiosClient.get('/medical/treatments', { params }),
  createTreatment: (data) => axiosClient.post('/medical/treatments', data),
  updateTreatment: (id, data) => axiosClient.put(`/medical/treatments/${id}`, data),

  // Reports
  getReports: (params) => axiosClient.get('/medical/reports', { params })
};
