import { createContext, useContext, useEffect, useState } from 'react';
import { api, token } from '../services/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(token.get()));

  const logout = () => {
    token.set(null);
    setUser(null);
  };

  useEffect(() => {
    // An expired token on any request signs the user out.
    const id = api.interceptors.response.use(undefined, (err) => {
      if (err.response?.status === 401 && !err.config.url.startsWith('/auth/login')) logout();
      return Promise.reject(err);
    });
    if (token.get()) {
      api.get('/auth/me').then((res) => setUser(res.data.user)).catch(() => {}).finally(() => setChecking(false));
    }
    return () => api.interceptors.response.eject(id);
  }, []);

  const authenticate = async (path, body) => {
    const { data } = await api.post(`/auth/${path}`, body);
    token.set(data.token);
    setUser(data.user);
  };

  return <AuthContext value={{ user, checking, authenticate, logout }}>{children}</AuthContext>;
}
