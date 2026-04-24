import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearPersistedAuth,
  loadPersistedSession,
  loginUser,
  refreshAuthenticatedUser,
  registerUser,
  updateStoredUser
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [privateKey, setPrivateKey] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const session = loadPersistedSession();
    if (session) {
      setToken(session.token);
      setUser(session.user);
      setPrivateKey(session.privateKey);
    }
    setInitializing(false);
  }, []);

  const register = async (credentials) => {
    const session = await registerUser(credentials);
    setToken(session.token);
    setUser(session.user);
    setPrivateKey(session.privateKey);
    return session;
  };

  const login = async (credentials) => {
    const session = await loginUser(credentials);
    setToken(session.token);
    setUser(session.user);
    setPrivateKey(session.privateKey);
    return session;
  };

  const logout = () => {
    clearPersistedAuth();
    setToken(null);
    setUser(null);
    setPrivateKey(null);
  };

  const refreshUser = async () => {
    if (!token) {
      return null;
    }

    const nextUser = await refreshAuthenticatedUser(token);
    setUser(nextUser);
    updateStoredUser(nextUser);
    return nextUser;
  };

  const value = useMemo(
    () => ({
      token,
      user,
      privateKey,
      initializing,
      isAuthenticated: Boolean(token && user && privateKey),
      login,
      logout,
      refreshUser,
      register
    }),
    [initializing, privateKey, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

