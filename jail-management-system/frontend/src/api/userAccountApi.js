import axiosClient from './axiosClient';

export const userAccountApi = {
  create: (data) =>
    axiosClient.post('/useraccounts', data),

  getAll: (params = {}) =>
    axiosClient.get('/useraccounts', { params }),

  getById: (id) =>
    axiosClient.get(`/useraccounts/${id}`),

  updateRole: (id, role) =>
    axiosClient.patch(`/useraccounts/${id}/role`, { role }),

  updateStatus: (id, data) =>
    axiosClient.patch(`/useraccounts/${id}/status`, data),

  resendActivation: (id) =>
    axiosClient.post(`/useraccounts/${id}/resend-activation`),

  resetMfa: (id) =>
    axiosClient.post(`/useraccounts/${id}/reset-mfa`)
};
