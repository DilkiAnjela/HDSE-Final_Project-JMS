import axiosClient from './axiosClient';

export const dashboardApi = {
  getAdminSummary: () =>
    axiosClient.get('/dashboard/admin/summary'),

  getAuditLogs: (params = {}) =>
    axiosClient.get('/dashboard/admin/audit-logs', { params }),

  getSecurityMonitoring: () =>
    axiosClient.get('/dashboard/admin/security')
};

export const profileApi = {
  getProfile: () =>
    axiosClient.get('/profile'),

  updateProfile: (data) =>
    axiosClient.patch('/profile', data)
};
