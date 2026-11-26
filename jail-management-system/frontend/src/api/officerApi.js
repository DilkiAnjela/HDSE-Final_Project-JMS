import axiosClient from './axiosClient';

export const officerApi = {
  // Overview & Operational Stats
  getStatistics: () => axiosClient.get('/officer/statistics'),
  getOverview: () => axiosClient.get('/officer/overview'),
  getProfile: () => axiosClient.get('/officer/profile'),

  // Prisoner Management
  getPrisoners: (params) => axiosClient.get('/officer/prisoners', { params }),
  getPrisonerById: (id) => axiosClient.get(`/officer/prisoners/${id}`),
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
