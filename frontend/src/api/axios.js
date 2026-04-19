/**
 * axios.js — Centralized API Client
 * All requests go through this instance.
 * Automatically attaches JWT token from localStorage.
 */

import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  timeout: 300000, // 5 minutes — SD generation can take a while on CPU
  headers: { 'Content-Type': 'application/json' },
});

// ── Request Interceptor: attach token ──────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response Interceptor: handle auth errors ───────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired — clear storage and redirect to login
      localStorage.removeItem('access_token');
      localStorage.removeItem('officer');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
