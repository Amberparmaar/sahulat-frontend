import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

let inMemoryToken = '';

export const setInMemoryAuthToken = (token) => {
  inMemoryToken = token || '';
};

export const getInMemoryAuthToken = () => inMemoryToken;

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
});

api.interceptors.request.use(
  (config) => {
    if (inMemoryToken) {
      config.headers.Authorization = `Bearer ${inMemoryToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'An unexpected network error occurred.';
    return Promise.reject({
      ...error,
      friendlyMessage: message,
      status: error?.response?.status,
    });
  }
);

export default api;
