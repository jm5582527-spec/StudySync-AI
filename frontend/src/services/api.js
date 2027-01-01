import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('studysync_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      const isAuthEndpoint =
        url.includes('/auth/login') ||
        url.includes('/auth/admin-login') ||
        url.includes('/auth/register');

      if (!isAuthEndpoint) {
        localStorage.removeItem('studysync_token');
        localStorage.removeItem('studysync_user');
        window.dispatchEvent(new Event('studysync:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;

