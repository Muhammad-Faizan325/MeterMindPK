import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  loginApi,
  loginDemoApi,
  logoutApi,
  registerApi,
} from '../services/api';

const AuthContext = createContext(null);

function loadStoredAuth() {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const rawUser = localStorage.getItem(USER_STORAGE_KEY);
    const user = rawUser ? JSON.parse(rawUser) : null;
    return { token: token || null, user };
  } catch {
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(loadStoredAuth);

  const persistAuth = useCallback((token, user) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    setAuthState({ token, user });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setAuthState({ token: null, user: null });
    logoutApi().catch(() => {});
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };
    const handlePageShow = (e) => {
      if (e.persisted && !localStorage.getItem(TOKEN_STORAGE_KEY)) {
        logout();
      }
    };
    window.addEventListener('metermind:unauthorized', handleUnauthorized);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('metermind:unauthorized', handleUnauthorized);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [logout]);

  const login = async (email, password) => {
    const data = await loginApi({ email, password });
    persistAuth(data.token, data.user);
    return data.user;
  };

  const register = async (name, email, password) => {
    const data = await registerApi({ name, email, password });
    persistAuth(data.token, data.user);
    return data.user;
  };

  const loginDemo = async () => {
    const data = await loginDemoApi();
    persistAuth(data.token, data.user);
    return data.user;
  };

  const value = {
    token: authState.token,
    user: authState.user,
    isAuthenticated: Boolean(authState.token && authState.user),
    isDemo: Boolean(authState.user?.isDemo),
    login,
    register,
    loginDemo,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
