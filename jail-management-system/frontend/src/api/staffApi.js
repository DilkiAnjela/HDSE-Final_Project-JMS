import axiosClient from './axiosClient';

export const staffApi = {
  create: (data) =>
    axiosClient.post('/staff', data),

  getAll: (params = {}) =>
    axiosClient.get('/staff', { params }),

  getById: (id) =>
    axiosClient.get(`/staff/${id}`),

  update: (id, data) =>
    axiosClient.put(`/staff/${id}`, data),

  deactivate: (id) =>
    axiosClient.patch(`/staff/${id}/deactivate`)
};
