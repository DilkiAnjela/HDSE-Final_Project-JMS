import axiosClient from './axiosClient';

export const legalApi = {
  // Statistics, Overview & Officer Context
  getStatistics: () => axiosClient.get('/legal/statistics'),
  getOverview: () => axiosClient.get('/legal/overview'),
  getProfile: () => axiosClient.get('/legal/profile'),

  // Legal Case Management (courtcase)
  getCases: (params) => axiosClient.get('/legal/cases', { params }),
  getCaseById: (id) => axiosClient.get(`/legal/cases/${id}`),
  createCase: (data) => axiosClient.post('/legal/cases', data),
  updateCase: (id, data) => axiosClient.patch(`/legal/cases/${id}`, data),

  // Court Hearings (courthearing)
  getHearings: (params) => axiosClient.get('/legal/hearings', { params }),
  getHearingById: (id) => axiosClient.get(`/legal/hearings/${id}`),
  scheduleHearing: (data) => axiosClient.post('/legal/hearings', data),
  updateHearing: (id, data) => axiosClient.patch(`/legal/hearings/${id}`, data),

  // Legal Documents & Court Orders (legal_document)
  getDocuments: (params) => axiosClient.get('/legal/documents', { params }),
  uploadDocument: (data) => {
    const headers = data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {};
    return axiosClient.post('/legal/documents', data, { headers });
  },
  updateDocumentStatus: (id, data) => axiosClient.patch(`/legal/documents/${id}/status`, data),
  downloadDocument: (id) => axiosClient.get(`/legal/documents/${id}/download`, { responseType: 'blob' }),
  previewDocument: (id) => axiosClient.get(`/legal/documents/${id}/download?mode=preview`, { responseType: 'blob' }),

  // Sentence & Release Information
  getSentences: (params) => axiosClient.get('/legal/sentences', { params }),

  // Reports
  getReports: (params) => axiosClient.get('/legal/reports', { params }),

  // Inmate Legal Records & Case Updates
  getPrisonerLegalRecords: (params) => axiosClient.get('/legal/prisoners', { params }),
  getPrisonerById: (id) => axiosClient.get(`/legal/prisoners/${id}`),
  getCaseUpdates: (params) => axiosClient.get('/legal/updates', { params })
};
