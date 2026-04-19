/**
 * AdminPanel.js — Admin Management Dashboard
 * Only accessible by users with role="admin".
 * Shows officer list and allows registering new officers.
 */

import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function AdminPanel() {
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ officer_id: '', name: '', badge_number: '', department: '', password: '', role: 'officer' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { fetchOfficers(); }, []);

  const fetchOfficers = async () => {
    try {
      const res = await api.get('/api/auth/officers');
      setOfficers(res.data);
    } catch (err) {
      toast.error('Failed to load officers');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!form.officer_id || !form.name || !form.password || !form.badge_number) {
      toast.error('Please fill all required fields');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/api/auth/register', form);
      toast.success(`Officer ${form.officer_id} registered`);
      setShowForm(false);
      setForm({ officer_id: '', name: '', badge_number: '', department: '', password: '', role: 'officer' });
      fetchOfficers();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.pageHeader}>
          <div>
            <h1 style={s.pageTitle}>ADMIN PANEL</h1>
            <div style={s.pageSubtitle}>OFFICER MANAGEMENT — {officers.length} REGISTERED</div>
          </div>
          <button style={s.addBtn} onClick={() => setShowForm(v => !v)}>
            {showForm ? '✕ CANCEL' : '+ REGISTER OFFICER'}
          </button>
        </div>

        {/* Register Form */}
        {showForm && (
          <div style={s.formCard}>
            <div style={s.cardTitle}>REGISTER NEW OFFICER</div>
            <form onSubmit={handleRegister} style={s.formGrid}>
              {[
                ['officer_id', 'OFFICER ID *', 'OFF003'],
                ['name', 'FULL NAME *', 'Constable...'],
                ['badge_number', 'BADGE NUMBER *', 'MH-2024-XXX'],
                ['department', 'DEPARTMENT', 'Mumbai Police...'],
                ['password', 'PASSWORD *', 'Min 8 characters'],
              ].map(([key, label, placeholder]) => (
                <div key={key} style={s.field}>
                  <label style={s.label}>{label}</label>
                  <input
                    style={s.input}
                    type={key === 'password' ? 'password' : 'text'}
                    value={form[key]}
                    onChange={e => set(key, e.target.value)}
                    placeholder={placeholder}
                  />
                </div>
              ))}
              <div style={s.field}>
                <label style={s.label}>ROLE</label>
                <select style={s.input} value={form.role} onChange={e => set('role', e.target.value)}>
                  <option value="officer">Officer</option>
                  <option value="supervisor">Supervisor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div style={{ gridColumn: '1/-1' }}>
                <button style={submitting ? { ...s.submitBtn, opacity: 0.6 } : s.submitBtn} type="submit" disabled={submitting}>
                  {submitting ? 'REGISTERING...' : 'REGISTER OFFICER'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Officers Table */}
        <div style={s.tableCard}>
          <div style={s.cardTitle}>REGISTERED OFFICERS</div>
          {loading ? (
            <div style={s.loading}>LOADING...</div>
          ) : (
            <div style={s.tableWrap}>
              <table style={s.table}>
                <thead>
                  <tr>
                    {['OFFICER ID', 'NAME', 'BADGE', 'DEPARTMENT', 'ROLE', 'SINCE'].map(h => (
                      <th key={h} style={s.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {officers.map(o => (
                    <tr key={o.officer_id} style={s.tr}>
                      <td style={{ ...s.td, ...s.tdMono, color: '#3b82f6' }}>{o.officer_id}</td>
                      <td style={s.td}>{o.name}</td>
                      <td style={{ ...s.td, ...s.tdMono }}>{o.badge_number}</td>
                      <td style={s.td}>{o.department}</td>
                      <td style={s.td}>
                        <span style={{ ...s.roleTag, ...(o.role === 'admin' ? s.roleAdmin : o.role === 'supervisor' ? s.roleSupervisor : {}) }}>
                          {o.role.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ ...s.td, ...s.tdMono, fontSize: '0.7rem' }}>
                        {new Date(o.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* System Info */}
        <div style={s.formCard}>
          <div style={s.cardTitle}>SYSTEM INFORMATION</div>
          <div style={s.infoGrid}>
            {[
              ['API ENDPOINT', 'http://localhost:8000'],
              ['API DOCS', 'http://localhost:8000/docs'],
              ['DATABASE', 'MongoDB — criminal_sketch_db'],
              ['AUTH', 'JWT RS256 — 8hr expiry'],
              ['AI MODULE', 'Whisper + spaCy + Stable Diffusion'],
            ].map(([k, v]) => (
              <div key={k} style={s.infoRow}>
                <span style={s.infoKey}>{k}</span>
                <span style={s.infoVal}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: '#060e1c', padding: '24px 0 60px' },
  container: { maxWidth: '1100px', margin: '0 auto', padding: '0 24px' },
  pageHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', gap: '16px', flexWrap: 'wrap' },
  pageTitle: { fontFamily: "'Rajdhani', sans-serif", fontSize: '1.8rem', fontWeight: 700, color: '#e2e8f0', letterSpacing: '0.08em' },
  pageSubtitle: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.6rem', color: '#64748b', letterSpacing: '0.2em', marginTop: '4px' },
  addBtn: { padding: '10px 20px', background: 'linear-gradient(135deg, #1d4ed8, #1e40af)', border: '1px solid #3b82f6', color: '#fff', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.9rem', fontWeight: 600, letterSpacing: '0.08em', borderRadius: '3px', cursor: 'pointer', whiteSpace: 'nowrap' },
  formCard: { background: '#0d1a2e', border: '1px solid #1e3a5f', borderRadius: '4px', padding: '24px', marginBottom: '20px' },
  tableCard: { background: '#0d1a2e', border: '1px solid #1e3a5f', borderRadius: '4px', padding: '24px', marginBottom: '20px' },
  cardTitle: { fontFamily: "'Rajdhani', sans-serif", fontSize: '1.1rem', fontWeight: 600, color: '#e2e8f0', letterSpacing: '0.1em', marginBottom: '16px', borderBottom: '1px solid #1e3a5f', paddingBottom: '10px' },
  formGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.55rem', color: '#64748b', letterSpacing: '0.15em' },
  input: { background: '#060e1c', border: '1px solid #1e3a5f', borderRadius: '3px', padding: '9px 12px', color: '#e2e8f0', fontFamily: "'Source Sans 3', sans-serif", fontSize: '0.9rem', outline: 'none' },
  submitBtn: { padding: '11px 24px', background: 'linear-gradient(135deg, #059669, #047857)', border: '1px solid #10b981', color: '#fff', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.9rem', fontWeight: 600, letterSpacing: '0.08em', borderRadius: '3px', cursor: 'pointer' },
  loading: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.7rem', color: '#3b82f6', letterSpacing: '0.2em', padding: '40px 0', textAlign: 'center' },
  tableWrap: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.55rem', color: '#64748b', letterSpacing: '0.15em', padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid #1e3a5f', background: '#060e1c', whiteSpace: 'nowrap' },
  tr: { borderBottom: '1px solid rgba(30,58,95,0.4)' },
  td: { padding: '10px 12px', fontSize: '0.85rem', color: '#e2e8f0', fontFamily: "'Source Sans 3', sans-serif" },
  tdMono: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.75rem' },
  roleTag: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.55rem', color: '#94a3b8', background: 'rgba(148,163,184,0.1)', border: '1px solid rgba(148,163,184,0.2)', padding: '2px 6px', borderRadius: '2px', letterSpacing: '0.1em' },
  roleAdmin: { color: '#ef4444', background: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.3)' },
  roleSupervisor: { color: '#f59e0b', background: 'rgba(245,158,11,0.1)', borderColor: 'rgba(245,158,11,0.3)' },
  infoGrid: { display: 'flex', flexDirection: 'column', gap: '0' },
  infoRow: { display: 'flex', padding: '8px 0', borderBottom: '1px solid rgba(30,58,95,0.4)', gap: '20px' },
  infoKey: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.6rem', color: '#64748b', letterSpacing: '0.1em', width: '160px', flexShrink: 0 },
  infoVal: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.7rem', color: '#94a3b8' },
};
