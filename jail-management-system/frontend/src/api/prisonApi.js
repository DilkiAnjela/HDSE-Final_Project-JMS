import axiosClient from './axiosClient';

export const prisonApi = {
  getAll: (params) => axiosClient.get('/prisons', { params }),
  getById: (id) => axiosClient.get(`/prisons/${id}`),
  create: (data) => axiosClient.post('/prisons', data),
  update: (id, data) => axiosClient.put(`/prisons/${id}`, data)
};
