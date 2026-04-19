/**
 * FeatureDisplay.js — Shows extracted facial features in a structured grid.
 * Officers can also manually edit features before generating the sketch.
 */

import React from 'react';

const FEATURE_FIELDS = [
  { key: 'gender', label: 'GENDER', icon: '👤' },
  { key: 'age_range', label: 'AGE RANGE', icon: '📅' },
  { key: 'skin_tone', label: 'SKIN TONE', icon: '🎨' },
  { key: 'face_shape', label: 'FACE SHAPE', icon: '🫤' },
  { key: 'hair_color', label: 'HAIR COLOR', icon: '💇' },
  { key: 'hair_style', label: 'HAIR STYLE', icon: '✂️' },
  { key: 'eye_color', label: 'EYE COLOR', icon: '👁️' },
  { key: 'eye_shape', label: 'EYE SHAPE', icon: '👀' },
  { key: 'nose_shape', label: 'NOSE', icon: '👃' },
  { key: 'beard', label: 'BEARD', icon: '🧔' },
  { key: 'scars', label: 'SCARS/MARKS', icon: '⚡' },
  { key: 'glasses', label: 'GLASSES', icon: '🕶️' },
  { key: 'distinctive_features', label: 'DISTINCTIVE', icon: '⚠️' },
];

export default function FeatureDisplay({ features, editable, onChange }) {
  if (!features) return null;

  const handleChange = (key, value) => {
    if (onChange) onChange({ ...features, [key]: value || null });
  };

  const filledCount = FEATURE_FIELDS.filter(f => features[f.key]).length;
  const confidence = Math.round((filledCount / FEATURE_FIELDS.length) * 100);

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <div>
          <span style={s.headerLabel}>EXTRACTED FACIAL FEATURES</span>
          {editable && <span style={s.editableNote}> — CLICK TO EDIT</span>}
        </div>
        <div style={s.confidence}>
          <div style={s.confBar}>
            <div style={{ ...s.confFill, width: `${confidence}%`, background: confidence > 60 ? '#10b981' : confidence > 30 ? '#f59e0b' : '#ef4444' }} />
          </div>
          <span style={s.confLabel}>{confidence}% CONFIDENCE</span>
        </div>
      </div>

      <div style={s.grid}>
        {FEATURE_FIELDS.map(field => {
          const val = features[field.key];
          return (
            <div key={field.key} style={{ ...s.cell, ...(val ? {} : s.cellEmpty) }}>
              <div style={s.cellHeader}>
                <span>{field.icon}</span>
                <span style={s.cellLabel}>{field.label}</span>
              </div>
              {editable ? (
                <input
                  style={s.cellInput}
                  value={val || ''}
                  onChange={e => handleChange(field.key, e.target.value)}
                  placeholder="Not mentioned"
                />
              ) : (
                <div style={{ ...s.cellValue, ...(val ? {} : s.cellValueEmpty) }}>
                  {val || '—'}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const s = {
  wrap: { background: '#0d1a2e', border: '1px solid #1e3a5f', borderRadius: '4px', overflow: 'hidden' },
  header: { padding: '12px 16px', borderBottom: '1px solid #1e3a5f', background: '#060e1c', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' },
  headerLabel: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.6rem', color: '#64748b', letterSpacing: '0.15em' },
  editableNote: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.55rem', color: '#3b82f6', letterSpacing: '0.1em' },
  confidence: { display: 'flex', alignItems: 'center', gap: '8px' },
  confBar: { width: '80px', height: '4px', background: '#1e3a5f', borderRadius: '2px', overflow: 'hidden' },
  confFill: { height: '100%', borderRadius: '2px', transition: 'width 0.5s' },
  confLabel: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.55rem', color: '#64748b', letterSpacing: '0.1em' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '1px', background: '#1e3a5f' },
  cell: { background: '#0d1a2e', padding: '12px', transition: 'background 0.2s' },
  cellEmpty: { background: '#090f1e' },
  cellHeader: { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' },
  cellLabel: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.5rem', color: '#64748b', letterSpacing: '0.1em' },
  cellValue: { fontSize: '0.85rem', color: '#e2e8f0', textTransform: 'capitalize', fontFamily: "'Source Sans 3', sans-serif" },
  cellValueEmpty: { color: '#334155', fontStyle: 'italic' },
  cellInput: {
    width: '100%', background: '#060e1c', border: '1px solid #1e3a5f', borderRadius: '2px',
    padding: '4px 6px', color: '#e2e8f0', fontSize: '0.8rem',
    fontFamily: "'Source Sans 3', sans-serif", outline: 'none',
  },
};
