import axios from 'axios';

const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (isLocalhost ? 'http://localhost:5000/api' : '/api');
export const TOKEN_STORAGE_KEY = 'metermind_auth_token';
export const USER_STORAGE_KEY = 'metermind_auth_user';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically attach JWT Bearer token from localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize API errors and handle 401 auto-logout
api.interceptors.response.use(
  (response) => response,
  (err) => {
    const status = err.response?.status;
    const reqUrl = err.config?.url || '';
    const isAuthRoute = reqUrl.includes('/auth/');

    if (status === 401 && !isAuthRoute) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new Event('metermind:unauthorized'));
    }

    const normalizedMessage =
      err.response?.data?.message ||
      err.response?.data?.error ||
      (err.code === 'ECONNABORTED' ? 'Request timed out. Please try again.' : err.message) ||
      'Network error';
    const normalizedError = new Error(normalizedMessage);
    normalizedError.status = status;
    normalizedError.isCanceled = axios.isCancel(err) || err.name === 'CanceledError';
    return Promise.reject(normalizedError);
  }
);

/**
 * Auth APIs
 */
export async function loginApi(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data;
}

export async function registerApi(payload) {
  const { data } = await api.post('/auth/register', payload);
  return data;
}

export async function loginDemoApi() {
  const { data } = await api.post('/auth/demo');
  return data;
}

export async function logoutApi() {
  const { data } = await api.post('/auth/logout');
  return data;
}

export async function fetchAccountAnalyticsApi(signal) {
  const { data } = await api.get('/auth/account-analytics', { signal });
  return data;
}

/**
 * Meter & Bill Scanning APIs
 */
export async function scanMeterPhoto(file, meta = {}, signal) {
  const formData = new FormData();
  formData.append('image', file);
  if (meta.prevReading !== undefined && meta.prevReading !== null) {
    formData.append('prevReading', String(meta.prevReading));
  }
  if (meta.billingDay !== undefined && meta.billingDay !== null) {
    formData.append('billingDay', String(meta.billingDay));
  }
  if (meta.save !== undefined) formData.append('save', String(meta.save));

  const { data } = await api.post('/scan/meter', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 15000,
    signal,
  });
  return data;
}

export async function scanBillPhoto(file, signal) {
  const formData = new FormData();
  formData.append('image', file);
  const { data } = await api.post('/scan/bill', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 15000,
    signal,
  });
  return data;
}

export async function fetchLatestReadingApi(signal) {
  const { data } = await api.get('/scan/reading', { signal });
  return data;
}

export async function saveReadingApi(payload, signal) {
  const { data } = await api.post('/scan/reading', payload, { signal });
  return data;
}

/**
 * Appliances CRUD APIs
 */
export async function fetchAppliances(signal) {
  const { data } = await api.get('/appliances', { signal });
  return data;
}

export async function createApplianceApi(payload, signal) {
  const { data } = await api.post('/appliances', payload, { signal });
  return data;
}

export async function deleteApplianceApi(id, signal) {
  const { data } = await api.delete(`/appliances/${id}`, { signal });
  return data;
}

/**
 * Solar APIs
 */
export async function fetchSolarForecast(systemKw = 5, efficiency = 0.8, signal) {
  const { data } = await api.get('/solar/forecast', {
    params: { systemKw, efficiency },
    signal,
  });
  return data;
}

export async function fetchSolarLogs(signal) {
  const { data } = await api.get('/solar/log', { signal });
  return data;
}

export async function saveSolarLogApi(payload, signal) {
  const { data } = await api.post('/solar/log', payload, { signal });
  return data;
}

/**
 * Bills Ledger APIs
 */
export async function fetchBillsApi(signal) {
  const { data } = await api.get('/bills', { signal });
  return data;
}

export async function createBillApi(payload, signal) {
  const { data } = await api.post('/bills', payload, { signal });
  return data;
}

export async function deleteBillApi(id, signal) {
  const { data } = await api.delete(`/bills/${id}`, { signal });
  return data;
}

/**
 * KE Load Shedding Schedule API
 */
export async function fetchLoadSheddingApi(
  { area, accountNumber, lat, lon } = {},
  signal
) {
  const { data } = await api.get('/loadshedding', {
    params: { area, accountNumber, lat, lon },
    signal,
  });
  return data;
}

/**
 * Notifications APIs
 */
export async function fetchNotificationsApi(signal) {
  const { data } = await api.get('/notifications', { signal });
  return data;
}

export async function createNotificationApi(payload, signal) {
  const { data } = await api.post('/notifications', payload, { signal });
  return data;
}

export async function checkAlertsApi(signal) {
  const { data } = await api.post('/notifications/check', {}, { signal });
  return data;
}

export async function markNotificationReadApi(id, signal) {
  const { data } = await api.patch(`/notifications/${id}/read`, {}, { signal });
  return data;
}

export async function markAllNotificationsReadApi(signal) {
  const { data } = await api.patch('/notifications/read-all', {}, { signal });
  return data;
}

export async function deleteNotificationApi(id, signal) {
  const { data } = await api.delete(`/notifications/${id}`, { signal });
  return data;
}

/**
 * AI Agent Chat API
 */
export async function askMeterMindAgent(question, context, history = [], signal) {
  const { data } = await api.post(
    '/agent/chat',
    { question, context, history },
    { timeout: 15000, signal }
  );
  return data;
}

export default api;
