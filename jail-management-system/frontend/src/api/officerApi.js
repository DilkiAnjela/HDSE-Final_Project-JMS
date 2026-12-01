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

  // Cell & Capacity (retained cell_assignment)
  getCells: (params) => axiosClient.get('/officer/cells', { params }),
  getCellById: (id) => axiosClient.get(`/officer/cells/${id}`),
  createCell: (data) => axiosClient.post('/officer/cells', data),
  updateCell: (id, data) => axiosClient.put(`/officer/cells/${id}`, data),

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
