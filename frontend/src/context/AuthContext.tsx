import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { User, Role, AuthResponse } from '../types';

interface AuthContextType {
  user: User | null;
  role: Role | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  demoLogin: (role: Role) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('govnexa_token');
      if (token) {
        try {
          const res = await apiClient.get<User>('/auth/me');
          setUser(res.data);
        } catch {
          localStorage.removeItem('govnexa_token');
          localStorage.removeItem('govnexa_user');
          setUser(null);
        }
      }
      setIsLoading(false);
    };

    const handleUnauthorized = () => {
      setUser(null);
    };

    initAuth();
    window.addEventListener('govnexa:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('govnexa:unauthorized', handleUnauthorized);
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post<AuthResponse>('/auth/login', { email, password });
      localStorage.setItem('govnexa_token', res.data.access_token);
      
      const meRes = await apiClient.get<User>('/auth/me');
      setUser(meRes.data);
    } finally {
      setIsLoading(false);
    }
  };

  const demoLogin = async (role: Role) => {
    setIsLoading(true);
    try {
      const res = await apiClient.post<AuthResponse>(`/auth/demo-login?role=${role}`);
      localStorage.setItem('govnexa_token', res.data.access_token);
      
      const meRes = await apiClient.get<User>('/auth/me');
      setUser(meRes.data);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('govnexa_token');
    localStorage.removeItem('govnexa_user');
    setUser(null);
  };

  const refreshUser = async () => {
    const token = localStorage.getItem('govnexa_token');
    if (!token) return;
    const meRes = await apiClient.get<User>('/auth/me');
    setUser(meRes.data);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user ? user.role : null,
        isAuthenticated: !!user,
        isLoading,
        login,
        demoLogin,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
