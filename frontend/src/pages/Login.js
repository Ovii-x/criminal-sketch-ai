/**
 * Login.js — Police Officer Login Page
 * Dark tactical UI with police branding.
 * Handles JWT authentication via AuthContext.
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
  const [officerId, setOfficerId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!officerId.trim() || !password.trim()) {
      toast.error('Please enter Officer ID and Password');
      return;
    }
    setLoading(true);
    try {
      await login(officerId.trim(), password);
      toast.success('Access Granted');
      navigate('/');
    } catch (err) {
      const msg = err.response?.data?.detail || 'Authentication Failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.page}>
      {/* Animated background grid */}
      <div style={s.grid} />

      <div style={s.card}>
        {/* Header */}
        <div style={s.header}>
          <div style={s.badge}>🚔</div>
          <div style={s.dept}>DEPARTMENT OF LAW ENFORCEMENT</div>
          <h1 style={s.title}>CRIMESKETCH AI</h1>
          <div style={s.subtitle}>SECURE OFFICER ACCESS PORTAL</div>
        </div>

        {/* Divider */}
        <div style={s.divider} />

        {/* Form */}
        <form onSubmit={handleSubmit} style={s.form}>
          <div style={s.field}>
            <label style={s.label}>OFFICER ID</label>
            <input
              style={s.input}
              type="text"
              value={officerId}
              onChange={e => setOfficerId(e.target.value)}
              placeholder="e.g. OFF001"
              autoComplete="username"
              disabled={loading}
            />
          </div>

          <div style={s.field}>
            <label style={s.label}>PASSWORD</label>
            <input
              style={s.input}
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              disabled={loading}
            />
          </div>

          <button style={loading ? { ...s.btn, ...s.btnDisabled } : s.btn} type="submit" disabled={loading}>
            {loading ? (
              <span>AUTHENTICATING<span style={s.dots}>...</span></span>
            ) : (
              'AUTHENTICATE & ENTER'
            )}
          </button>
        </form>

        {/* Demo credentials */}
        <div style={s.demo}>
          <div style={s.demoTitle}>DEMO CREDENTIALS</div>
          <div style={s.demoGrid}>
            <div style={s.demoItem} onClick={() => { setOfficerId('OFF001'); setPassword('officer123'); }}>
              <span style={s.demoRole}>OFFICER</span>
              <span style={s.demoCred}>OFF001 / officer123</span>
            </div>
            <div style={s.demoItem} onClick={() => { setOfficerId('ADM001'); setPassword('admin@123'); }}>
              <span style={s.demoRole}>ADMIN</span>
              <span style={s.demoCred}>ADM001 / admin@123</span>
            </div>
          </div>
        </div>

        <div style={s.footer}>CLASSIFIED SYSTEM — AUTHORIZED ACCESS ONLY</div>
      </div>
    </div>
  );
}

const s = {
  page: {
    minHeight: '100vh',
    background: '#050c1a',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    padding: '20px',
  },
  grid: {
    position: 'absolute',
    inset: 0,
    backgroundImage: `
      linear-gradient(rgba(30,58,95,0.15) 1px, transparent 1px),
      linear-gradient(90deg, rgba(30,58,95,0.15) 1px, transparent 1px)
    `,
    backgroundSize: '40px 40px',
    pointerEvents: 'none',
  },
  card: {
    width: '100%',
    maxWidth: '440px',
    background: 'linear-gradient(160deg, #0d1a2e 0%, #0a1525 100%)',
    border: '1px solid #1e3a5f',
    borderTop: '3px solid #3b82f6',
    borderRadius: '4px',
    padding: '40px',
    position: 'relative',
    boxShadow: '0 0 60px rgba(59,130,246,0.08), 0 24px 48px rgba(0,0,0,0.5)',
  },
  header: {
    textAlign: 'center',
    marginBottom: '28px',
  },
  badge: {
    fontSize: '2.5rem',
    marginBottom: '12px',
    display: 'block',
  },
  dept: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: '0.65rem',
    letterSpacing: '0.25em',
    color: '#64748b',
    marginBottom: '8px',
  },
  title: {
    fontFamily: "'Rajdhani', sans-serif",
    fontSize: '2.2rem',
    fontWeight: 700,
    color: '#e2e8f0',
    letterSpacing: '0.1em',
    marginBottom: '6px',
  },
  subtitle: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: '0.6rem',
    letterSpacing: '0.2em',
    color: '#3b82f6',
  },
  divider: {
    height: '1px',
    background: 'linear-gradient(90deg, transparent, #1e3a5f, transparent)',
    marginBottom: '28px',
  },
  form: { display: 'flex', flexDirection: 'column', gap: '18px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: '0.65rem',
    letterSpacing: '0.2em',
    color: '#64748b',
  },
  input: {
    background: '#060e1c',
    border: '1px solid #1e3a5f',
    borderRadius: '3px',
    padding: '12px 14px',
    color: '#e2e8f0',
    fontFamily: "'Source Sans 3', sans-serif",
    fontSize: '1rem',
    outline: 'none',
    transition: 'border-color 0.2s',
  },
  btn: {
    marginTop: '8px',
    padding: '14px',
    background: 'linear-gradient(135deg, #1d4ed8, #1e40af)',
    border: '1px solid #3b82f6',
    borderRadius: '3px',
    color: '#fff',
    fontFamily: "'Rajdhani', sans-serif",
    fontSize: '1rem',
    fontWeight: 600,
    letterSpacing: '0.1em',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  btnDisabled: {
    opacity: 0.6,
    cursor: 'not-allowed',
  },
  dots: { letterSpacing: '0.1em' },
  demo: {
    marginTop: '24px',
    padding: '14px',
    background: 'rgba(30,58,95,0.2)',
    border: '1px solid #1e3a5f',
    borderRadius: '3px',
  },
  demoTitle: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: '0.6rem',
    letterSpacing: '0.2em',
    color: '#64748b',
    marginBottom: '10px',
  },
  demoGrid: { display: 'flex', gap: '10px' },
  demoItem: {
    flex: 1,
    padding: '8px 10px',
    background: '#060e1c',
    border: '1px solid #1e3a5f',
    borderRadius: '3px',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
    transition: 'border-color 0.2s',
  },
  demoRole: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: '0.55rem',
    color: '#3b82f6',
    letterSpacing: '0.15em',
  },
  demoCred: {
    fontSize: '0.75rem',
    color: '#94a3b8',
    fontFamily: "'Share Tech Mono', monospace",
  },
  footer: {
    marginTop: '20px',
    textAlign: 'center',
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: '0.55rem',
    color: '#1e3a5f',
    letterSpacing: '0.15em',
  },
};
