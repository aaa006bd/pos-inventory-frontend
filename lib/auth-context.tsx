'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AUTH_UNAUTHORIZED_EVENT, type User } from './api';
import { api } from './api';
import type { AccessMe } from './access';

interface AuthContextType {
  token: string | null;
  user: User | null;
  loading: boolean;
  access: AccessMe | null;
  accessError: string | null;
  refreshAccess: () => Promise<void>;
  login: (token: string, user: User | null) => void;
  signup: (token: string, user: User | null) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getStoredToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
}

function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null;

  const storedUser = localStorage.getItem('user');
  if (!storedUser) return null;

  try {
    return JSON.parse(storedUser) as User;
  } catch {
    localStorage.removeItem('user');
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // The server and the browser must render the same initial auth state.
  // Restore browser storage only after hydration.
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [access, setAccess] = useState<AccessMe | null>(null);
  const [accessError, setAccessError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const storedToken = getStoredToken();
      if (storedToken) {
        setUser(getStoredUser());
        setToken(storedToken);
      } else {
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!token) return;
    api.get<AccessMe>('/access/me').then(current => {
      if (active) {
        setAccess(current);
        setUser({ id: current.user.id, email: current.user.email, role: current.role.name });
      }
    }).catch(error => {
      if (active) setAccessError(error instanceof Error ? error.message : 'Unable to load access.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  const refreshAccess = async () => {
    if (!token) return;
    setAccessError(null);
    try {
      const current = await api.get<AccessMe>('/access/me');
      setAccess(current);
    } catch (error) {
      setAccess(null);
      setAccessError(error instanceof Error ? error.message : 'Unable to load access.');
    }
  };

  const setSession = (newToken: string, newUser: User | null) => {
    localStorage.setItem('token', newToken);
    if (newUser) localStorage.setItem('user', JSON.stringify(newUser));
    else localStorage.removeItem('user');
    setToken(newToken);
    setUser(newUser);
    setAccess(null);
    setAccessError(null);
    setLoading(true);
  };

  const login = (newToken: string, newUser: User | null) => setSession(newToken, newUser);
  const signup = (newToken: string, newUser: User | null) => setSession(newToken, newUser);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setAccess(null);
    setAccessError(null);
    setLoading(false);
  };

  useEffect(() => {
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, logout);
    return () => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, logout);
  });

  return (
    <AuthContext.Provider value={{ token, user, loading, access, accessError, refreshAccess, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
