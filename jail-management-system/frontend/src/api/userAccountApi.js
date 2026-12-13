import axiosClient from './axiosClient';

export const userAccountApi = {
  create: (data) =>
    axiosClient.post('/useraccounts', data),

  getEligibleStaff: (params = {}) =>
    axiosClient.get('/useraccounts/eligible-staff', { params }),

  getAll: (params = {}) =>
    axiosClient.get('/useraccounts', { params }),

  getById: (id) =>
    axiosClient.get(`/useraccounts/${id}`),

  updateAccount: (id, data) =>
    axiosClient.put(`/useraccounts/${id}`, data),

  updateRole: (id, role) =>
    axiosClient.patch(`/useraccounts/${id}/role`, { role }),

  updateStatus: (id, data) =>
    axiosClient.patch(`/useraccounts/${id}/status`, data),

  unlockAccount: (id, reason = '') =>
    axiosClient.post(`/useraccounts/${id}/unlock`, reason ? { reason } : {}),

  resendActivation: (id) =>
    axiosClient.post(`/useraccounts/${id}/resend-activation`),

  resetMfa: (id) =>
    axiosClient.post(`/useraccounts/${id}/reset-mfa`),

  initiatePasswordReset: (id) =>
    axiosClient.post(`/useraccounts/${id}/initiate-password-reset`)
};
