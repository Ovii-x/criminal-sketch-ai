/**
 * History.js — Case History & Search Page
 * Browse all generated sketches with search and filter.
 */

import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import FeatureDisplay from '../components/FeatureDisplay';

export default function History() {
  const [sketches, setSketches] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);

  // Search filters
  const [caseIdFilter, setCaseIdFilter] = useState('');
  const [officerFilter, setOfficerFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const perPage = 12;
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000';

  const fetchSketches = useCallback(async (pg = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: pg, per_page: perPage });
      if (caseIdFilter) params.append('case_id', caseIdFilter);
      if (officerFilter) params.append('officer_id', officerFilter);
      if (dateFrom) params.append('date_from', dateFrom);
      if (dateTo) params.append('date_to', dateTo);

      const endpoint = (caseIdFilter || officerFilter || dateFrom || dateTo)
        ? `/api/sketch/search?${params}`
        : `/api/sketch/?${params}`;

      const res = await api.get(endpoint);
      setSketches(res.data.sketches);
      setTotal(res.data.total);
      setPage(pg);
    } catch (err) {
      toast.error('Failed to load case history');
    } finally {
      setLoading(false);
    }
  }, [caseIdFilter, officerFilter, dateFrom, dateTo]);

  useEffect(() => { fetchSketches(1); }, []);

  const handleSearch = (e) => { e.preventDefault(); fetchSketches(1); };
  const handleClear = () => {
    setCaseIdFilter(''); setOfficerFilter(''); setDateFrom(''); setDateTo('');
    setTimeout(() => fetchSketches(1), 50);
  };

  const handleDownload = (sketch) => {
    const link = document.createElement('a');
    link.href = `${apiUrl}${sketch.image_url}`;
    link.download = `sketch_${sketch.case_id}.png`;
    link.click();
  };

  const totalPages = Math.ceil(total / perPage);

  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.pageHeader}>
          <div>
            <h1 style={s.pageTitle}>CASE HISTORY</h1>
            <div style={s.pageSubtitle}>CRIMINAL SKETCH DATABASE — {total} RECORDS</div>
          </div>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} style={s.searchBar}>
          <div style={s.searchGrid}>
            <input style={s.input} value={caseIdFilter} onChange={e => setCaseIdFilter(e.target.value)} placeholder="Search Case ID..." />
            <input style={s.input} value={officerFilter} onChange={e => setOfficerFilter(e.target.value)} placeholder="Filter by Officer ID..." />
            <input style={s.input} type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} placeholder="From date" />
            <input style={s.input} type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} placeholder="To date" />
          </div>
          <div style={s.searchActions}>
            <button type="submit" style={s.searchBtn}>🔍 SEARCH</button>
            <button type="button" style={s.clearBtn} onClick={handleClear}>✕ CLEAR</button>
          </div>
        </form>

        {/* Results */}
        {loading ? (
          <div style={s.loading}>LOADING CASE FILES...</div>
        ) : sketches.length === 0 ? (
          <div style={s.empty}>No sketches found matching your search criteria.</div>
        ) : (
          <div style={s.grid}>
            {sketches.map(sketch => (
              <div key={sketch.id} style={s.card} onClick={() => setSelected(sketch)}>
                <div style={s.imageWrap}>
                  <img
                    src={`${apiUrl}${sketch.image_url}`}
                    alt={sketch.case_id}
                    style={s.img}
                    onError={e => { e.target.style.display = 'none'; }}
                  />
                  <div style={s.imgOverlay}>
                    <span style={s.incidentBadge}>{sketch.incident_type || 'UNKNOWN'}</span>
                  </div>
                </div>
                <div style={s.cardBody}>
                  <div style={s.caseId}>{sketch.case_id}</div>
                  <div style={s.officer}>{sketch.officer_name}</div>
                  <div style={s.date}>{format(new Date(sketch.created_at), 'dd MMM yyyy')}</div>
                  <div style={s.featureSummary}>
                    {[sketch.features?.gender, sketch.features?.age_range, sketch.features?.beard]
                      .filter(Boolean).join(' · ')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={s.pagination}>
            <button style={s.pageBtn} disabled={page <= 1} onClick={() => fetchSketches(page - 1)}>← PREV</button>
            <span style={s.pageInfo}>PAGE {page} OF {totalPages}</span>
            <button style={s.pageBtn} disabled={page >= totalPages} onClick={() => fetchSketches(page + 1)}>NEXT →</button>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div style={s.modalOverlay} onClick={() => setSelected(null)}>
          <div style={s.modal} onClick={e => e.stopPropagation()}>
            <div style={s.modalHeader}>
              <div>
                <div style={s.modalCaseId}>{selected.case_id}</div>
                <div style={s.modalIncident}>{selected.incident_type || 'INCIDENT TYPE UNKNOWN'}</div>
              </div>
              <button style={s.closeBtn} onClick={() => setSelected(null)}>✕</button>
            </div>
            <div style={s.modalBody}>
              <div style={s.modalLeft}>
                <img src={`${apiUrl}${selected.image_url}`} alt={selected.case_id} style={s.modalImg} />
                <button style={s.downloadBtn} onClick={() => handleDownload(selected)}>
                  📥 DOWNLOAD SKETCH
                </button>
              </div>
              <div style={s.modalRight}>
                <div style={s.metaSection}>
                  {[
                    ['OFFICER', selected.officer_name],
                    ['OFFICER ID', selected.officer_id],
                    ['DATE', format(new Date(selected.created_at), 'dd MMM yyyy, HH:mm')],
                    ['NOTES', selected.additional_notes || '—'],
                  ].map(([k, v]) => (
                    <div key={k} style={s.metaRow}>
                      <span style={s.metaKey}>{k}</span>
                      <span style={s.metaVal}>{v}</span>
                    </div>
                  ))}
                </div>
                <FeatureDisplay features={selected.features} editable={false} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: '#060e1c', padding: '24px 0 60px' },
  container: { maxWidth: '1400px', margin: '0 auto', padding: '0 24px' },
  pageHeader: { marginBottom: '24px' },
  pageTitle: { fontFamily: "'Rajdhani', sans-serif", fontSize: '1.8rem', fontWeight: 700, color: '#e2e8f0', letterSpacing: '0.08em' },
  pageSubtitle: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.6rem', color: '#64748b', letterSpacing: '0.2em', marginTop: '4px' },
  searchBar: { background: '#0d1a2e', border: '1px solid #1e3a5f', borderRadius: '4px', padding: '16px', marginBottom: '24px' },
  searchGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '12px' },
  input: { background: '#060e1c', border: '1px solid #1e3a5f', borderRadius: '3px', padding: '9px 12px', color: '#e2e8f0', fontFamily: "'Source Sans 3', sans-serif", fontSize: '0.85rem', outline: 'none' },
  searchActions: { display: 'flex', gap: '10px' },
  searchBtn: { padding: '9px 20px', background: 'linear-gradient(135deg, #1d4ed8, #1e40af)', border: '1px solid #3b82f6', color: '#fff', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.85rem', fontWeight: 600, letterSpacing: '0.08em', borderRadius: '3px', cursor: 'pointer' },
  clearBtn: { padding: '9px 14px', background: 'transparent', border: '1px solid #1e3a5f', color: '#64748b', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.85rem', letterSpacing: '0.08em', borderRadius: '3px', cursor: 'pointer' },
  loading: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.7rem', color: '#3b82f6', letterSpacing: '0.2em', padding: '60px 0', textAlign: 'center' },
  empty: { color: '#64748b', padding: '60px 0', textAlign: 'center' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' },
  card: { background: '#0d1a2e', border: '1px solid #1e3a5f', borderRadius: '4px', overflow: 'hidden', cursor: 'pointer', transition: 'border-color 0.2s' },
  imageWrap: { position: 'relative', paddingTop: '100%', overflow: 'hidden' },
  img: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(15%)' },
  imgOverlay: { position: 'absolute', top: 0, left: 0, right: 0, padding: '8px', background: 'linear-gradient(to bottom, rgba(5,12,26,0.8), transparent)' },
  incidentBadge: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.5rem', color: '#f59e0b', letterSpacing: '0.1em' },
  cardBody: { padding: '12px' },
  caseId: { fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: '0.9rem', color: '#3b82f6', letterSpacing: '0.05em' },
  officer: { fontSize: '0.75rem', color: '#94a3b8', marginTop: '2px' },
  date: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.6rem', color: '#475569', marginTop: '4px' },
  featureSummary: { fontSize: '0.7rem', color: '#334155', marginTop: '4px', textTransform: 'capitalize' },
  pagination: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '16px', marginTop: '32px' },
  pageBtn: { padding: '8px 16px', background: '#0d1a2e', border: '1px solid #1e3a5f', color: '#94a3b8', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.8rem', letterSpacing: '0.08em', borderRadius: '3px', cursor: 'pointer' },
  pageInfo: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.65rem', color: '#64748b', letterSpacing: '0.1em' },

  modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(5,12,26,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '20px' },
  modal: { background: '#0d1a2e', border: '1px solid #1e3a5f', borderRadius: '4px', maxWidth: '900px', width: '100%', maxHeight: '90vh', overflowY: 'auto' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '20px 24px', borderBottom: '1px solid #1e3a5f', background: '#060e1c' },
  modalCaseId: { fontFamily: "'Rajdhani', sans-serif", fontSize: '1.3rem', fontWeight: 700, color: '#3b82f6', letterSpacing: '0.08em' },
  modalIncident: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.6rem', color: '#f59e0b', letterSpacing: '0.1em', marginTop: '4px' },
  closeBtn: { background: 'transparent', border: '1px solid #1e3a5f', color: '#64748b', width: '32px', height: '32px', borderRadius: '3px', cursor: 'pointer', fontSize: '0.9rem' },
  modalBody: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', padding: '24px' },
  modalLeft: {},
  modalImg: { width: '100%', borderRadius: '3px', marginBottom: '12px', filter: 'grayscale(10%)' },
  downloadBtn: { width: '100%', padding: '12px', background: 'linear-gradient(135deg, #059669, #047857)', border: '1px solid #10b981', color: '#fff', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.9rem', fontWeight: 600, letterSpacing: '0.08em', borderRadius: '3px', cursor: 'pointer' },
  modalRight: {},
  metaSection: { background: '#060e1c', border: '1px solid #1e3a5f', borderRadius: '3px', padding: '12px', marginBottom: '16px' },
  metaRow: { display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid rgba(30,58,95,0.5)' },
  metaKey: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.55rem', color: '#64748b', letterSpacing: '0.1em' },
  metaVal: { fontSize: '0.8rem', color: '#e2e8f0' },
};
