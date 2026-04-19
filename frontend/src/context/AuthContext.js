/**
 * AuthContext.js — Global Authentication State
 * Provides login/logout functions and current officer data
 * to the entire app via React Context.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [officer, setOfficer] = useState(null);
  const [loading, setLoading] = useState(true); // loading until we check localStorage

  // On mount: restore session from localStorage
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    const storedOfficer = localStorage.getItem('officer');
    if (token && storedOfficer) {
      try {
        setOfficer(JSON.parse(storedOfficer));
      } catch {
        localStorage.clear();
      }
    }
    setLoading(false);
  }, []);

  const login = async (officerId, password) => {
    const response = await api.post('/api/auth/login', {
      officer_id: officerId,
      password: password,
    });
    const { access_token, officer: officerData } = response.data;
    localStorage.setItem('access_token', access_token);
    localStorage.setItem('officer', JSON.stringify(officerData));
    setOfficer(officerData);
    return officerData;
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('officer');
    setOfficer(null);
  };

  const isAdmin = () => officer?.role === 'admin';

  return (
    <AuthContext.Provider value={{ officer, login, logout, loading, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
