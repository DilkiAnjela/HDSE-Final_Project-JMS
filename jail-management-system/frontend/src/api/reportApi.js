import axiosClient from './axiosClient';

const REPORTS_BASE = '/reports';

/**
 * Report API client for the Smart Jail Management System
 */
const reportApi = {
  /**
   * Fetch available report types for the authenticated user's role
   */
  getTypes() {
    return axiosClient.get(`${REPORTS_BASE}/types`);
  },

  /**
   * Generate a new report
   * @param {Object} data - { reportType, dateFrom, dateTo, fileType }
   */
  generate(data) {
    return axiosClient.post(`${REPORTS_BASE}/generate`, data);
  },

  /**
   * Fetch report history with optional filters and pagination
   * @param {Object} params - { page, limit, reportType, status }
   */
  getHistory(params = {}) {
    return axiosClient.get(REPORTS_BASE, { params });
  },

  /**
   * Fetch a single report's details
   * @param {number} reportId
   */
  getById(reportId) {
    return axiosClient.get(`${REPORTS_BASE}/${reportId}`);
  },

  /**
   * Get the download URL for PDF
   * @param {number} reportId
   */
  getDownloadPdfUrl(reportId) {
    const baseURL = axiosClient.defaults.baseURL || '/api';
    return `${baseURL}${REPORTS_BASE}/${reportId}/download/pdf`;
  },

  /**
   * Get the download URL for Excel
   * @param {number} reportId
   */
  getDownloadExcelUrl(reportId) {
    const baseURL = axiosClient.defaults.baseURL || '/api';
    return `${baseURL}${REPORTS_BASE}/${reportId}/download/excel`;
  },

  /**
   * Get the print URL (inline PDF for browser print)
   * @param {number} reportId
   */
  getPrintUrl(reportId) {
    const baseURL = axiosClient.defaults.baseURL || '/api';
    return `${baseURL}${REPORTS_BASE}/${reportId}/print`;
  }
};

export default reportApi;
