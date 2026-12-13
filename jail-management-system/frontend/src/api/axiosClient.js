import axios from 'axios';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  },
  timeout: 30000
});

// In-memory CSRF token store (populated from response headers)
let csrfToken = null;
let csrfPromise = null;

export async function ensureCsrfToken(forceRefresh = false) {
  if (csrfToken && !forceRefresh) return csrfToken;
  if (!csrfPromise || forceRefresh) {
    const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';
    csrfPromise = axios.get(`${baseURL}/auth/csrf`, {
      withCredentials: true,
      headers: { 'X-Requested-With': 'XMLHttpRequest' }
    }).then((res) => {
      const token = res.headers['x-csrf-token'] || res.data?.csrfToken;
      if (token) csrfToken = token;
      return csrfToken;
    }).catch((err) => {
      console.warn('Unable to pre-fetch CSRF token:', err.message);
      return null;
    }).finally(() => {
      csrfPromise = null;
    });
  }
  return csrfPromise;
}

// Request interceptor — attach the stored CSRF token to all mutating requests
axiosClient.interceptors.request.use(async (config) => {
  const mutatingMethods = ['post', 'put', 'patch', 'delete'];
  if (mutatingMethods.includes(config.method?.toLowerCase())) {
    if (!csrfToken) {
      await ensureCsrfToken();
    }
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }
  return config;
});

// Response interceptor — capture CSRF token from every response header
axiosClient.interceptors.response.use(
  (response) => {
    const token = response.headers['x-csrf-token'];
    if (token) {
      csrfToken = token;
    }
    return response;
  },
  async (error) => {
    // Still capture CSRF token from error responses (e.g. 401, 403)
    const token = error.response?.headers?.['x-csrf-token'];
    if (token) {
      csrfToken = token;
    }

    // Automatically handle CSRF token invalid/expired: fetch fresh token and retry once
    if (error.response && error.response.status === 403) {
      const errorMsg = error.response.data?.error || '';
      if (errorMsg.includes('CSRF') && !error.config._csrfRetry) {
        error.config._csrfRetry = true;
        csrfToken = null;
        const newToken = await ensureCsrfToken(true);
        if (newToken) {
          // Small delay to allow the server session to fully persist before retry
          await new Promise((resolve) => setTimeout(resolve, 300));
          error.config.headers['X-CSRF-Token'] = newToken;
          return axiosClient(error.config);
        }
      }
    }

    if (error.response) {
      const { status, data } = error.response;
      if (status === 401 && !error.config.url.includes('/auth/login') && !error.config.url.includes('/auth/me')) {
        window.dispatchEvent(new CustomEvent('auth:session-expired'));
      }
      if (status === 429) {
        return Promise.reject(new Error('Too many requests. Please slow down and try again later.'));
      }
      if (status === 503) {
        return Promise.reject(new Error(data?.message || data?.error || 'Service is temporarily unavailable. Please try again later.'));
      }

      const message =
        (data?.errors && Array.isArray(data.errors) && data.errors.length > 0)
          ? data.errors[0].message
          : (data?.details && Array.isArray(data.details) && data.details.length > 0)
            ? data.details[0].message
            : (data?.message || data?.error || 'An unexpected error occurred.');

      const enrichedError = new Error(message);
      enrichedError.status = status;
      enrichedError.errorCode = data?.errorCode;
      enrichedError.errors = data?.errors || data?.details || [];
      enrichedError.requestId = data?.requestId;
      return Promise.reject(enrichedError);
    }
    if (axios.isCancel(error) || error.code === 'ERR_CANCELED' || error.name === 'CanceledError' || error.name === 'AbortError') {
      return Promise.reject(error);
    }
    if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      return Promise.reject(new Error('Request timed out. Please verify your connection and try again.'));
    }
    if (error.request) {
      return Promise.reject(new Error('Unable to connect to the server. Please check your connection and try again.'));
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
