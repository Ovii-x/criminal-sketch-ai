/**
 * Dashboard.js — Main Officer Dashboard
 * Shows stats, recent sketches, and quick actions.
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { format } from 'date-fns';

export default function Dashboard() {
  const { officer } = useAuth();
  const [stats, setStats] = useState({ total: 0, today: 0, myCount: 0 });
  const [recentSketches, setRecentSketches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get('/api/sketch/?per_page=6');
        const sketches = res.data.sketches;
        const total = res.data.total;
        setRecentSketches(sketches);

        const today = new Date().toISOString().split('T')[0];
        const todayCount = sketches.filter(s =>
          s.created_at.startsWith(today)
        ).length;
        const myCount = sketches.filter(s => s.officer_id === officer?.officer_id).length;

        setStats({ total, today: todayCount, myCount });
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [officer]);

  const StatCard = ({ label, value, color, icon }) => (
    <div style={{ ...s.statCard, borderTopColor: color }}>
      <div style={s.statIcon}>{icon}</div>
      <div style={{ ...s.statValue, color }}>{value}</div>
      <div style={s.statLabel}>{label}</div>
    </div>
  );

  return (
    <div style={s.page}>
      <div style={s.container}>
        {/* Header */}
        <div style={s.pageHeader}>
          <div>
            <div style={s.greeting}>
              WELCOME BACK, <span style={s.name}>{officer?.name?.toUpperCase()}</span>
            </div>
            <div style={s.timestamp}>
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
              }).toUpperCase()}
            </div>
          </div>
          <Link to="/new-sketch" style={s.newBtn}>
            🎙️ START NEW SKETCH
          </Link>
        </div>

        {/* Stat Cards */}
        <div style={s.statsRow}>
          <StatCard label="TOTAL CASES" value={stats.total} color="#3b82f6" icon="🗂️" />
          <StatCard label="TODAY'S SKETCHES" value={stats.today} color="#10b981" icon="📅" />
          <StatCard label="MY SKETCHES" value={stats.myCount} color="#f59e0b" icon="👤" />
          <StatCard label="SYSTEM STATUS" value="ONLINE" color="#10b981" icon="🟢" />
        </div>

        {/* Quick Actions */}
        <div style={s.section}>
          <div style={s.sectionTitle}>QUICK ACTIONS</div>
          <div style={s.actionGrid}>
            <Link to="/new-sketch" style={{ ...s.actionCard, borderColor: '#3b82f6' }}>
              <span style={s.actionIcon}>🎙️</span>
              <div style={s.actionLabel}>Voice Description</div>
              <div style={s.actionDesc}>Record suspect description and auto-generate sketch</div>
            </Link>
            <Link to="/history" style={{ ...s.actionCard, borderColor: '#10b981' }}>
              <span style={s.actionIcon}>📂</span>
              <div style={s.actionLabel}>Case History</div>
              <div style={s.actionDesc}>Browse and search all generated sketches</div>
            </Link>
            <Link to="/new-sketch" style={{ ...s.actionCard, borderColor: '#f59e0b' }}>
              <span style={s.actionIcon}>🔍</span>
              <div style={s.actionLabel}>Search Cases</div>
              <div style={s.actionDesc}>Find case by ID, date range, or officer</div>
            </Link>
          </div>
        </div>

        {/* Recent Sketches */}
        <div style={s.section}>
          <div style={s.sectionHeader}>
            <div style={s.sectionTitle}>RECENT SKETCHES</div>
            <Link to="/history" style={s.viewAll}>VIEW ALL →</Link>
          </div>

          {loading ? (
            <div style={s.loading}>LOADING CASE FILES...</div>
          ) : recentSketches.length === 0 ? (
            <div style={s.empty}>
              No sketches generated yet.{' '}
              <Link to="/new-sketch" style={{ color: '#3b82f6' }}>Create the first one →</Link>
            </div>
          ) : (
            <div style={s.sketchGrid}>
              {recentSketches.map(sketch => (
                <SketchCard key={sketch.id} sketch={sketch} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SketchCard({ sketch }) {
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000';

  return (
    <div style={sc.card}>
      <div style={sc.imageWrap}>
        <img
          src={`${apiUrl}${sketch.image_url}`}
          alt={`Sketch for ${sketch.case_id}`}
          style={sc.image}
          onError={e => { e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect fill="%230d1a2e" width="200" height="200"/><text x="50%" y="50%" fill="%23334155" text-anchor="middle" dy=".3em" font-size="12">NO IMAGE</text></svg>'; }}
        />
        <div style={sc.overlay}>
          <span style={sc.incidentTag}>{sketch.incident_type || 'UNKNOWN'}</span>
        </div>
      </div>
      <div style={sc.info}>
        <div style={sc.caseId}>{sketch.case_id}</div>
        <div style={sc.officer}>{sketch.officer_name}</div>
        <div style={sc.date}>
          {format(new Date(sketch.created_at), 'dd MMM yyyy, HH:mm')}
        </div>
        <div style={sc.features}>
          {[sketch.features?.gender, sketch.features?.age_range, sketch.features?.skin_tone]
            .filter(Boolean).join(' • ')}
        </div>
      </div>
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: '#060e1c', padding: '24px 0 48px' },
  container: { maxWidth: '1300px', margin: '0 auto', padding: '0 24px' },
  pageHeader: {
    display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
    marginBottom: '28px', flexWrap: 'wrap', gap: '16px',
  },
  greeting: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: '0.7rem', letterSpacing: '0.15em', color: '#64748b', marginBottom: '4px',
  },
  name: { color: '#3b82f6' },
  timestamp: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: '0.6rem', color: '#1e3a5f', letterSpacing: '0.1em',
  },
  newBtn: {
    fontFamily: "'Rajdhani', sans-serif",
    fontSize: '0.9rem', fontWeight: 600, letterSpacing: '0.08em',
    background: 'linear-gradient(135deg, #1d4ed8, #1e40af)',
    border: '1px solid #3b82f6',
    color: '#fff', padding: '10px 20px', borderRadius: '3px',
    textDecoration: 'none', whiteSpace: 'nowrap',
  },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '32px' },
  statCard: {
    background: '#0d1a2e', border: '1px solid #1e3a5f',
    borderTop: '3px solid #3b82f6', borderRadius: '4px',
    padding: '20px', textAlign: 'center',
  },
  statIcon: { fontSize: '1.5rem', marginBottom: '8px' },
  statValue: { fontFamily: "'Rajdhani', sans-serif", fontSize: '2rem', fontWeight: 700 },
  statLabel: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: '0.55rem', color: '#64748b', letterSpacing: '0.15em', marginTop: '4px',
  },
  section: { marginBottom: '36px' },
  sectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' },
  sectionTitle: {
    fontFamily: "'Rajdhani', sans-serif",
    fontSize: '1rem', fontWeight: 600, letterSpacing: '0.15em', color: '#94a3b8',
    borderLeft: '3px solid #3b82f6', paddingLeft: '10px',
  },
  viewAll: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.65rem', color: '#3b82f6', textDecoration: 'none', letterSpacing: '0.1em' },
  actionGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' },
  actionCard: {
    background: '#0d1a2e', border: '1px solid #1e3a5f',
    borderLeft: '3px solid', borderRadius: '4px',
    padding: '20px', textDecoration: 'none', display: 'block', transition: 'transform 0.2s',
  },
  actionIcon: { fontSize: '1.8rem', display: 'block', marginBottom: '10px' },
  actionLabel: { fontFamily: "'Rajdhani', sans-serif", fontSize: '1.1rem', fontWeight: 600, color: '#e2e8f0', marginBottom: '4px' },
  actionDesc: { fontSize: '0.8rem', color: '#64748b', lineHeight: 1.4 },
  sketchGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' },
  loading: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.7rem', color: '#3b82f6', letterSpacing: '0.2em', padding: '40px 0', textAlign: 'center' },
  empty: { color: '#64748b', padding: '40px 0', textAlign: 'center', fontSize: '0.9rem' },
};

const sc = {
  card: { background: '#0d1a2e', border: '1px solid #1e3a5f', borderRadius: '4px', overflow: 'hidden' },
  imageWrap: { position: 'relative', paddingTop: '100%', overflow: 'hidden' },
  image: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(20%)' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, padding: '8px', background: 'linear-gradient(to bottom, rgba(5,12,26,0.8), transparent)' },
  incidentTag: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.55rem', color: '#f59e0b', letterSpacing: '0.1em', background: 'rgba(5,12,26,0.6)', padding: '2px 6px', borderRadius: '2px' },
  info: { padding: '12px' },
  caseId: { fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: '0.9rem', color: '#3b82f6', letterSpacing: '0.05em' },
  officer: { fontSize: '0.75rem', color: '#94a3b8', marginTop: '2px' },
  date: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.6rem', color: '#64748b', marginTop: '4px' },
  features: { fontSize: '0.7rem', color: '#475569', marginTop: '4px', textTransform: 'capitalize' },
};
