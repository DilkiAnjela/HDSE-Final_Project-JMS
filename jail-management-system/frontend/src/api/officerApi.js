import axiosClient from './axiosClient';

export const officerApi = {
  // Overview & Operational Stats
  getStatistics: () => axiosClient.get('/officer/statistics'),
  getOverview: () => axiosClient.get('/officer/overview'),
  getProfile: () => axiosClient.get('/officer/profile'),

  // Prisoner Management
  getPrisoners: (params) => axiosClient.get('/officer/prisoners', { params }),
  getPrisonerById: (id) => axiosClient.get(`/officer/prisoners/${id}`),
  registerPrisoner: (data) => {
    const headers = data instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {};
    return axiosClient.post('/officer/prisoners', data, { headers });
  },

  // Cell & Capacity
  getCells: (params) => axiosClient.get('/officer/cells', { params }),
  getCellById: (id) => axiosClient.get(`/officer/cells/${id}`),
  createCell: (data) => axiosClient.post('/officer/cells', data),
  updateCell: (id, data) => axiosClient.put(`/officer/cells/${id}`, data),

  // Visitor Management (visitor table)
  getVisitors: (params) => axiosClient.get('/officer/visitors', { params }),
  getVisitorById: (id) => axiosClient.get(`/officer/visitors/${id}`),
  registerVisitor: (data) => axiosClient.post('/officer/visitors', data),
  updateVisitor: (id, data) => axiosClient.put(`/officer/visitors/${id}`, data),
  updateVisitorStatus: (id, status) => axiosClient.patch(`/officer/visitors/${id}/status`, { status }),
  updateVisitorVerification: (id, payload) =>
    axiosClient.patch(
      `/officer/visitors/${id}/verification`,
      typeof payload === 'string' ? { verification_status: payload } : payload
    ),
  getVisitorVisits: (id) => axiosClient.get(`/officer/visitors/${id}/visits`),

  // Visit Management & Visitor Passes (visit table)
  getVisitLookups: () => axiosClient.get('/officer/visits/lookups'),
  getVisits: (params) => axiosClient.get('/officer/visits', { params }),
  getVisitById: (id) => axiosClient.get(`/officer/visits/${id}`),
  createVisit: (data) => axiosClient.post('/officer/visits', data),
  updateVisit: (id, data) => axiosClient.put(`/officer/visits/${id}`, data),
  approveVisit: (id) => axiosClient.patch(`/officer/visits/${id}/approve`),
  rejectVisit: (id) => axiosClient.patch(`/officer/visits/${id}/reject`),
  cancelVisit: (id) => axiosClient.patch(`/officer/visits/${id}/cancel`),
  checkInVisit: (id) => axiosClient.patch(`/officer/visits/${id}/check-in`),
  checkOutVisit: (id) => axiosClient.patch(`/officer/visits/${id}/check-out`),
  getVisitorPass: (id) => axiosClient.get(`/officer/visits/${id}/pass`),
  issueVisitorPass: (id) => axiosClient.post(`/officer/visits/${id}/pass`),
  getInmateVisits: (id) => axiosClient.get(`/officer/inmates/${id}/visits`),

  // Incident Management
  getIncidents: (params) => axiosClient.get('/officer/incidents', { params }),
  getIncidentById: (id) => axiosClient.get(`/officer/incidents/${id}`),
  createIncident: (data) => axiosClient.post('/officer/incidents', data),
  updateIncident: (id, data) => axiosClient.put(`/officer/incidents/${id}`, data),

  // Transfers (recording & history)
  getTransferLookups: () => axiosClient.get('/officer/transfers/lookups'),
  getTransferStatistics: () => axiosClient.get('/officer/transfers/statistics'),
  getTransfers: (params) => axiosClient.get('/officer/transfers', { params }),
  getTransferById: (id) => axiosClient.get(`/officer/transfers/${id}`),
  requestTransfer: (data) => axiosClient.post('/officer/transfers', data),
  updateTransfer: (id, data) => axiosClient.put(`/officer/transfers/${id}`, data),
  scheduleTransfer: (id, data) => axiosClient.patch(`/officer/transfers/${id}/schedule`, data),
  dispatchTransfer: (id, data) => axiosClient.patch(`/officer/transfers/${id}/dispatch`, data),
  completeTransfer: (id, data) => axiosClient.patch(`/officer/transfers/${id}/complete`, data),
  cancelTransfer: (id, data) => axiosClient.patch(`/officer/transfers/${id}/cancel`, data),
  getInmateTransfers: (id) => axiosClient.get(`/officer/inmates/${id}/transfers`),

  // Operational Reports
  getReports: (params) => axiosClient.get('/officer/reports', { params })
};
