/**
 * App.js — Root Application Component
 * Sets up React Router with protected routes.
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import NewSketch from './pages/NewSketch';
import History from './pages/History';
import AdminPanel from './pages/AdminPanel';
import Navbar from './components/Navbar';

// ── Protected Route: redirects to login if not authenticated ──
function ProtectedRoute({ children }) {
  const { officer, loading } = useAuth();
  if (loading) return <div style={styles.loadingScreen}><span style={styles.loadingText}>LOADING...</span></div>;
  if (!officer) return <Navigate to="/login" replace />;
  return children;
}

// ── Admin Route: only admin role can access ──
function AdminRoute({ children }) {
  const { officer, isAdmin } = useAuth();
  if (!officer) return <Navigate to="/login" replace />;
  if (!isAdmin()) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  const { officer } = useAuth();
  return (
    <>
      {officer && <Navbar />}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#0d1a2e',
            color: '#e2e8f0',
            border: '1px solid #1e3a5f',
            fontFamily: "'Source Sans 3', sans-serif",
          },
        }}
      />
      <Routes>
        <Route path="/login" element={officer ? <Navigate to="/" /> : <Login />} />
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/new-sketch" element={<ProtectedRoute><NewSketch /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
        <Route path="/admin" element={<AdminRoute><AdminPanel /></AdminRoute>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

const styles = {
  loadingScreen: {
    minHeight: '100vh',
    background: '#0a0f1e',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontFamily: "'Rajdhani', sans-serif",
    fontSize: '1.5rem',
    color: '#3b82f6',
    letterSpacing: '0.3em',
  },
};
