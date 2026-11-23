import axiosClient from './axiosClient';

export const legalApi = {
  // Statistics & Dashboard Overview
  getStatistics: () => axiosClient.get('/legal/statistics'),
  getOverview: () => axiosClient.get('/legal/overview'),
  getProfile: () => axiosClient.get('/legal/profile'),

  // Case Management
  getCases: (params) => axiosClient.get('/legal/cases', { params }),
  getCaseById: (id) => axiosClient.get(`/legal/cases/${id}`),
  createCase: (data) => axiosClient.post('/legal/cases', data),
  updateCase: (id, data) => axiosClient.patch(`/legal/cases/${id}`, data),

  // Court Hearings
  getHearings: (params) => axiosClient.get('/legal/hearings', { params }),
  scheduleHearing: (data) => axiosClient.post('/legal/hearings', data),
  updateHearing: (id, data) => axiosClient.patch(`/legal/hearings/${id}`, data),

  // Legal Documents & Court Orders
  getDocuments: (params) => axiosClient.get('/legal/documents', { params }),
  uploadDocument: (data) => {
    // If FormData (with file) or JSON
    const headers = data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {};
    return axiosClient.post('/legal/documents', data, { headers });
  },
  updateDocumentStatus: (id, data) => axiosClient.patch(`/legal/documents/${id}/status`, data),
  downloadDocument: (id) => axiosClient.get(`/legal/documents/${id}/download`, { responseType: 'blob' }),

  // Legal Aid & Representation
  getRepresentations: (params) => axiosClient.get('/legal/representations', { params }),
  assignRepresentation: (data) => axiosClient.post('/legal/representations', data),

  // Sentence & Release Information
  getSentences: (params) => axiosClient.get('/legal/sentences', { params }),

  // Legal Tasks & Notifications
  getTasks: () => axiosClient.get('/legal/tasks'),
  updateTaskStatus: (id, status) => axiosClient.patch(`/legal/tasks/${id}`, { status }),
  getNotifications: () => axiosClient.get('/legal/notifications'),
  markNotificationRead: (id) => axiosClient.patch(`/legal/notifications/${id}/read`),

  // Reports
  getReports: (params) => axiosClient.get('/legal/reports', { params }),

  // Prisoner Legal Records & Case Updates
  getPrisonerLegalRecords: (params) => axiosClient.get('/legal/prisoners', { params }),
  getCaseUpdates: (params) => axiosClient.get('/legal/updates', { params })
};
