import axios from 'axios';

const trim = (url) => url.replace(/\/+$/, '');
export const API_URL = trim(import.meta.env.VITE_API_URL || 'http://localhost:5000');
const WS_BASE = trim(import.meta.env.VITE_WS_URL || API_URL.replace(/^http/, 'ws')).replace(/\/ws$/, '');

export const socketUrl = (matchId, since) => `${WS_BASE}/ws?matchId=${encodeURIComponent(matchId)}&since=${since}`;

export const token = {
  get: () => { try { return localStorage.getItem('kb_token'); } catch { return null; } },
  set: (value) => {
    try {
      if (value) localStorage.setItem('kb_token', value);
      else localStorage.removeItem('kb_token');
    } catch { /* private mode: the session lasts until reload */ }
    memory = value;
  },
};
let memory = token.get();

// A generous timeout: a sleeping free-tier server can take about a minute to wake.
export const api = axios.create({ baseURL: `${API_URL}/api`, timeout: 70000 });
api.interceptors.request.use((config) => {
  if (memory) config.headers.Authorization = `Bearer ${memory}`;
  return config;
});

export const errorMessage = (err) =>
  err.response?.data?.error ?? 'Cannot reach the server. Check your connection and try again.';
