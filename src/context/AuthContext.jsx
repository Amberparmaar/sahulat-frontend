import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { setInMemoryAuthToken } from '../api/axios.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  const [provider, setProvider] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  const hydrateSession = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      const data = res.data?.data;
      if (data?.user) {
        setUser(data.user);
        if (data.token) {
          setToken(data.token);
          setInMemoryAuthToken(data.token);
        }
        setProvider(data.provider || null);
        setWalletBalance(data.walletBalance ?? 0);
      }
    } catch {
      setUser(null);
      setToken('');
      setInMemoryAuthToken('');
      setProvider(null);
      setWalletBalance(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const data = res.data?.data;
    setInMemoryAuthToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setProvider(data.provider || null);
    setWalletBalance(data.walletBalance ?? 0);
    return data;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const data = res.data?.data;
    setInMemoryAuthToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setProvider(data.provider || null);
    setWalletBalance(data.user?.role === 'customer' ? 5000 : 0);
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore errors during logout cleanup
    } finally {
      setInMemoryAuthToken('');
      setToken('');
      setUser(null);
      setProvider(null);
      setWalletBalance(0);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        provider,
        walletBalance,
        loading,
        login,
        register,
        logout,
        refreshSession: hydrateSession,
        setUser,
        setProvider,
        setWalletBalance,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};
