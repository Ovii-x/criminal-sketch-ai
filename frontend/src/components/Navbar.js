/**
 * Navbar.js — Top Navigation Bar
 * Police-branded navigation with officer info and logout.
 */

import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Navbar() {
  const { officer, logout, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const navLinks = [
    { to: '/', label: 'DASHBOARD' },
    { to: '/new-sketch', label: '+ NEW SKETCH' },
    { to: '/history', label: 'CASE HISTORY' },
    ...(isAdmin() ? [{ to: '/admin', label: 'ADMIN' }] : []),
  ];

  return (
    <nav style={s.nav}>
      <div style={s.inner}>
        {/* Brand */}
        <Link to="/" style={s.brand}>
          <span style={s.brandIcon}>🚔</span>
          <div>
            <div style={s.brandName}>CRIMESKETCH AI</div>
            <div style={s.brandSub}>LAW ENFORCEMENT SYSTEM</div>
          </div>
        </Link>

        {/* Nav Links */}
        <div style={s.links}>
          {navLinks.map(link => (
            <Link
              key={link.to}
              to={link.to}
              style={{
                ...s.link,
                ...(location.pathname === link.to ? s.linkActive : {}),
              }}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Officer Info + Logout */}
        <div style={s.right}>
          <div style={s.officerInfo}>
            <div style={s.officerName}>{officer?.name}</div>
            <div style={s.officerMeta}>
              <span style={s.roleTag}>{officer?.role?.toUpperCase()}</span>
              <span style={s.officerId}>{officer?.officer_id}</span>
            </div>
          </div>
          <button style={s.logoutBtn} onClick={handleLogout}>
            LOGOUT
          </button>
        </div>
      </div>
    </nav>
  );
}

const s = {
  nav: {
    background: 'linear-gradient(90deg, #050c1a, #0a1525)',
    borderBottom: '1px solid #1e3a5f',
    position: 'sticky',
    top: 0,
    zIndex: 100,
    boxShadow: '0 2px 20px rgba(0,0,0,0.5)',
  },
  inner: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '0 24px',
    height: '60px',
    display: 'flex',
    alignItems: 'center',
    gap: '32px',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    textDecoration: 'none',
    flexShrink: 0,
  },
  brandIcon: { fontSize: '1.4rem' },
  brandName: {
    fontFamily: "'Rajdhani', sans-serif",
    fontWeight: 700,
    fontSize: '1.1rem',
    color: '#e2e8f0',
    letterSpacing: '0.08em',
  },
  brandSub: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: '0.5rem',
    color: '#3b82f6',
    letterSpacing: '0.15em',
  },
  links: {
    display: 'flex',
    gap: '4px',
    flex: 1,
  },
  link: {
    fontFamily: "'Rajdhani', sans-serif",
    fontSize: '0.8rem',
    fontWeight: 600,
    letterSpacing: '0.1em',
    color: '#64748b',
    textDecoration: 'none',
    padding: '6px 14px',
    borderRadius: '3px',
    transition: 'all 0.2s',
  },
  linkActive: {
    color: '#3b82f6',
    background: 'rgba(59,130,246,0.1)',
    border: '1px solid rgba(59,130,246,0.3)',
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    marginLeft: 'auto',
  },
  officerInfo: { textAlign: 'right' },
  officerName: {
    fontFamily: "'Source Sans 3', sans-serif",
    fontSize: '0.85rem',
    color: '#e2e8f0',
    fontWeight: 600,
  },
  officerMeta: { display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '2px' },
  roleTag: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: '0.55rem',
    color: '#f59e0b',
    background: 'rgba(245,158,11,0.1)',
    border: '1px solid rgba(245,158,11,0.3)',
    padding: '1px 5px',
    borderRadius: '2px',
    letterSpacing: '0.1em',
  },
  officerId: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: '0.55rem',
    color: '#64748b',
  },
  logoutBtn: {
    fontFamily: "'Rajdhani', sans-serif",
    fontSize: '0.75rem',
    fontWeight: 600,
    letterSpacing: '0.1em',
    color: '#ef4444',
    background: 'transparent',
    border: '1px solid rgba(239,68,68,0.3)',
    padding: '6px 14px',
    borderRadius: '3px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    flexShrink: 0,
  },
};
