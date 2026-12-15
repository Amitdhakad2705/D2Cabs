import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [modalPanel, setModalPanel] = useState(null); // null | 'login' | 'signup' | 'forgot'
  const [authNotice, setAuthNotice] = useState('');

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.user || null);
      return res.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const openAuth = useCallback((panel = 'login', notice = '') => {
    setAuthNotice(notice);
    setModalPanel(panel);
  }, []);

  const closeAuth = useCallback(() => {
    setModalPanel(null);
    setAuthNotice('');
  }, []);

  const login = useCallback(async (identifier, password) => {
    const res = await api.post('/auth/login', { identifier, password });
    setUser(res.user || null);
    setModalPanel(null);
    setAuthNotice('');
    return res.user;
  }, []);

  const register = useCallback(async ({ name, phone, email, password }) => {
    const res = await api.post('/auth/register', { name, phone, email, password });
    setUser(res.user || null);
    setModalPanel(null);
    setAuthNotice('');
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    await api.post('/auth/logout').catch(() => {});
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        authReady,
        modalPanel,
        setModalPanel,
        authNotice,
        setAuthNotice,
        openAuth,
        closeAuth,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
