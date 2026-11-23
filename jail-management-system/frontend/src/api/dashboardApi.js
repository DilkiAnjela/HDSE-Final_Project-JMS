import axiosClient from './axiosClient';

export const dashboardApi = {
  getAdminSummary: () =>
    axiosClient.get('/dashboard/admin/summary')
};

export const profileApi = {
  getProfile: () =>
    axiosClient.get('/profile'),

  updateProfile: (data) =>
    axiosClient.patch('/profile', data)
};
