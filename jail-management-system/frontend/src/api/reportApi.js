import axiosClient from './axiosClient';

const REPORTS_BASE = '/reports';

const reportApi = {
  getTypes() {
    return axiosClient.get(`${REPORTS_BASE}/types`);
  },

  getInmates(params = {}, config = {}) {
    return axiosClient.get(`${REPORTS_BASE}/inmates`, { ...config, params });
  },

  generate(data) {
    return axiosClient.post(`${REPORTS_BASE}/generate`, data);
  },

  getHistory(params = {}) {
    return axiosClient.get(REPORTS_BASE, { params });
  },

  getById(reportId) {
    return axiosClient.get(`${REPORTS_BASE}/${encodeURIComponent(reportId)}`);
  },

  /**
   * Authenticated Blob download for PDF, XLSX, or CSV
   */
  downloadFile(reportId, format = null) {
    return axiosClient.get(`${REPORTS_BASE}/${encodeURIComponent(reportId)}/download`, {
      params: format ? { format } : {},
      responseType: 'blob'
    });
  },

  getDownloadPdfUrl(reportId) {
    const baseURL = axiosClient.defaults.baseURL || '/api';
    return `${baseURL}${REPORTS_BASE}/${encodeURIComponent(reportId)}/download/pdf`;
  },

  getDownloadExcelUrl(reportId) {
    const baseURL = axiosClient.defaults.baseURL || '/api';
    return `${baseURL}${REPORTS_BASE}/${encodeURIComponent(reportId)}/download/excel`;
  },

  getPrintUrl(reportId) {
    const baseURL = axiosClient.defaults.baseURL || '/api';
    return `${baseURL}${REPORTS_BASE}/${encodeURIComponent(reportId)}/print`;
  }
};

export default reportApi;
