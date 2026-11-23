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

  // Cell & Capacity
  getCells: () => axiosClient.get('/officer/cells'),

  // Daily Roll Call & Headcount
  getRollCall: (params) => axiosClient.get('/officer/roll-call', { params }),
  saveRollCall: (data) => axiosClient.post('/officer/roll-call', data),

  // Visitor Management
  getVisitors: (params) => axiosClient.get('/officer/visitors', { params }),
  registerVisitor: (data) => axiosClient.post('/officer/visitors', data),

  // Incident & Discipline
  getIncidents: (params) => axiosClient.get('/officer/incidents', { params }),
  createIncident: (data) => axiosClient.post('/officer/incidents', data),

  // Transfers
  getTransfers: (params) => axiosClient.get('/officer/transfers', { params }),
  requestTransfer: (data) => axiosClient.post('/officer/transfers', data),

  // Tasks & Notifications
  getTasks: () => axiosClient.get('/officer/tasks'),
  updateTaskStatus: (id, status) => axiosClient.patch(`/officer/tasks/${id}`, { status }),
  getNotifications: () => axiosClient.get('/officer/notifications'),
  markNotificationRead: (id) => axiosClient.patch(`/officer/notifications/${id}/read`),

  // Rehabilitation & Reports
  getRehabilitation: () => axiosClient.get('/officer/rehabilitation'),
  getReports: (params) => axiosClient.get('/officer/reports', { params })
};
