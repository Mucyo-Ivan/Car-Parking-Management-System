import axios from 'axios';

/**
 * Axios API Client
 * Centralized HTTP client with JWT token injection.
 * All API calls go through this instance.
 */

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 (expired token)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Redirect to login if not already there
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ============================================
// Auth API
// ============================================

export const authAPI = {
  register: (data: { firstName: string; lastName: string; email: string; password: string; role: string }) =>
    api.post('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),

  getProfile: () =>
    api.get('/auth/profile'),
};

// ============================================
// Parking API
// ============================================

export const parkingAPI = {
  create: (data: { code: string; name: string; availableSpaces: number; location: string; feePerHour: number }) =>
    api.post('/parkings', data),

  getAll: (page = 1, limit = 10) =>
    api.get(`/parkings?page=${page}&limit=${limit}`),

  getByCode: (code: string) =>
    api.get(`/parkings/${code}`),

  update: (code: string, data: Partial<{ name: string; availableSpaces: number; location: string; feePerHour: number }>) =>
    api.put(`/parkings/${code}`, data),

  delete: (code: string) =>
    api.delete(`/parkings/${code}`),
};

// ============================================
// Car Entry API
// ============================================

export const carEntryAPI = {
  register: (data: { plateNumber: string; parkingCode: string }) =>
    api.post('/car-entries', data),

  getAll: (page = 1, limit = 10) =>
    api.get(`/car-entries?page=${page}&limit=${limit}`),

  processExit: (id: number) =>
    api.put(`/car-entries/${id}/exit`),

  getTicket: (id: number) =>
    api.get(`/car-entries/${id}/ticket`),

  getBill: (id: number) =>
    api.get(`/car-entries/${id}/bill`),
};

// ============================================
// Reports API
// ============================================

export const reportsAPI = {
  getOutgoing: (startDate: string, endDate: string, page = 1, limit = 10) =>
    api.get(`/reports/outgoing?startDate=${startDate}&endDate=${endDate}&page=${page}&limit=${limit}`),

  getEntered: (startDate: string, endDate: string, page = 1, limit = 10) =>
    api.get(`/reports/entered?startDate=${startDate}&endDate=${endDate}&page=${page}&limit=${limit}`),
};

export default api;
