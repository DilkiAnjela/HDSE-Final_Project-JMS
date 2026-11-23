import axiosClient from './axiosClient';

export const authApi = {
  getCsrf: () =>
    axiosClient.get('/auth/csrf'),

  getChallengeStatus: () =>
    axiosClient.get('/auth/challenge-status'),

  getStaffDesignations: () =>
    axiosClient.get('/auth/designations'),

  login: (username, password, portalType = null, designation = null) =>
    axiosClient.post('/auth/login', { username, password, portalType, designation }),

  verifyMfa: (code, isRecoveryCode = false) =>
    axiosClient.post('/auth/mfa/verify', { code, isRecoveryCode }),

  activateAccount: (token, password, confirmPassword) =>
    axiosClient.post('/auth/activate', { token, password, confirmPassword }),

  setupMfa: () =>
    axiosClient.post('/auth/mfa/setup'),

  verifyMfaSetup: (code) =>
    axiosClient.post('/auth/mfa/verify-setup', { code }),

  getMe: () =>
    axiosClient.get('/auth/me'),

  logout: () =>
    axiosClient.post('/auth/logout'),

  forgotPassword: (identifier) =>
    axiosClient.post('/auth/forgot-password', { identifier }),

  validateResetToken: (token) =>
    axiosClient.post('/auth/validate-reset-token', { token }),

  resetPassword: (token, password, confirmPassword) =>
    axiosClient.post('/auth/reset-password', { token, password, confirmPassword }),

  changePassword: (currentPassword, newPassword, confirmPassword) =>
    axiosClient.post('/auth/change-password', { currentPassword, newPassword, confirmPassword })
};
