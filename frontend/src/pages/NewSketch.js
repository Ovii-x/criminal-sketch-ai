/**
 * NewSketch.js — Core Feature Page
 * Full pipeline:
 * 1. Enter Case ID / incident type
 * 2. Record voice description
 * 3. Extract facial features via NLP
 * 4. Review / edit features
 * 5. Generate AI sketch
 * 6. View and download result
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import VoiceRecorder from '../components/VoiceRecorder';
import FeatureDisplay from '../components/FeatureDisplay';

const INCIDENT_TYPES = [
  'Armed Robbery', 'Chain Snatching', 'Burglary', 'Assault',
  'Vehicle Theft', 'Murder', 'Kidnapping', 'Fraud', 'Other',
];

const STEP_LABELS = ['CASE INFO', 'VOICE INPUT', 'FEATURES', 'GENERATE'];

export default function NewSketch() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  // Form state
  const [caseId, setCaseId] = useState('');
  const [incidentType, setIncidentType] = useState('');
  const [notes, setNotes] = useState('');
  const [transcript, setTranscript] = useState('');
  const [features, setFeatures] = useState(null);
  const [generatedSketch, setGeneratedSketch] = useState(null);

  // Loading states
  const [extracting, setExtracting] = useState(false);
  const [generating, setGenerating] = useState(false);

  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000';

  // ── Step 0: Case Info ────────────────────────────────────
  const handleCaseNext = () => {
    if (!caseId.trim()) { toast.error('Please enter a Case ID'); return; }
    setStep(1);
  };

  // ── Step 1: Voice → transcript ───────────────────────────
  const handleTranscript = (text) => { setTranscript(text); };

  const handleExtractFeatures = async () => {
    if (!transcript.trim()) { toast.error('Please record a voice description first'); return; }
    setExtracting(true);
    try {
      const formData = new FormData();
      formData.append('transcript', transcript);
      const res = await api.post('/api/voice/extract', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFeatures(res.data.features);

      if (res.data.missing_features.length > 4) {
        toast('Some features were not mentioned. You can fill them in manually.', { icon: '⚠️' });
      } else {
        toast.success(`${Math.round(res.data.extraction_confidence * 100)}% feature confidence`);
      }
      setStep(2);
    } catch (err) {
      toast.error('Feature extraction failed');
    } finally {
      setExtracting(false);
    }
  };

  // ── Step 3: Generate Sketch ──────────────────────────────
  const handleGenerate = async () => {
    if (!features) { toast.error('No features to generate from'); return; }
    setGenerating(true);
    try {
      const payload = {
        case_id: caseId,
        incident_type: incidentType || null,
        additional_notes: notes || null,
        features: { ...features, raw_description: transcript },
      };
      const res = await api.post('/api/sketch/generate', payload);
      setGeneratedSketch(res.data);
      setStep(3);
      toast.success('Sketch generated and saved!');
    } catch (err) {
      const msg = err.response?.data?.detail || 'Sketch generation failed';
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = `${apiUrl}${generatedSketch.image_url}`;
    link.download = `sketch_${generatedSketch.case_id}.png`;
    link.click();
  };

  return (
    <div style={s.page}>
      <div style={s.container}>
        {/* Page Title */}
        <div style={s.pageHeader}>
          <h1 style={s.pageTitle}>NEW CRIMINAL SKETCH</h1>
          <div style={s.pageSubtitle}>AI VOICE-BASED FACIAL COMPOSITE GENERATION</div>
        </div>

        {/* Step Indicator */}
        <div style={s.stepBar}>
          {STEP_LABELS.map((label, i) => (
            <div key={i} style={s.stepItem}>
              <div style={{ ...s.stepCircle, ...(i <= step ? s.stepActive : {}) }}>
                {i < step ? '✓' : i + 1}
              </div>
              <div style={{ ...s.stepLabel, ...(i <= step ? s.stepLabelActive : {}) }}>
                {label}
              </div>
              {i < STEP_LABELS.length - 1 && (
                <div style={{ ...s.stepLine, ...(i < step ? s.stepLineActive : {}) }} />
              )}
            </div>
          ))}
        </div>

        {/* Step 0: Case Information */}
        {step === 0 && (
          <div style={s.card}>
            <div style={s.cardTitle}>CASE INFORMATION</div>
            <div style={s.formGrid}>
              <div style={s.formField}>
                <label style={s.label}>CASE ID *</label>
                <input
                  style={s.input}
                  value={caseId}
                  onChange={e => setCaseId(e.target.value.toUpperCase())}
                  placeholder="e.g. CASE-2024-006"
                />
              </div>
              <div style={s.formField}>
                <label style={s.label}>INCIDENT TYPE</label>
                <select style={s.input} value={incidentType} onChange={e => setIncidentType(e.target.value)}>
                  <option value="">Select incident...</option>
                  {INCIDENT_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div style={{ ...s.formField, gridColumn: '1 / -1' }}>
                <label style={s.label}>ADDITIONAL NOTES</label>
                <textarea
                  style={{ ...s.input, minHeight: '80px', resize: 'vertical' }}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Location, time, circumstances..."
                />
              </div>
            </div>
            <button style={s.primaryBtn} onClick={handleCaseNext}>
              PROCEED TO VOICE INPUT →
            </button>
          </div>
        )}

        {/* Step 1: Voice Recording */}
        {step === 1 && (
          <div style={s.card}>
            <div style={s.caseTag}>CASE: {caseId}</div>
            <div style={s.cardTitle}>VOICE DESCRIPTION</div>
            <div style={s.hint}>
              Describe the suspect's physical appearance clearly. Example:<br />
              <em>"The suspect is a male in his mid thirties, medium build, with dark brown skin, short black hair, a thick beard, and a scar on his left cheek..."</em>
            </div>

            <VoiceRecorder onTranscript={handleTranscript} />

            {transcript && (
              <div style={s.actionRow}>
                <button style={s.secondaryBtn} onClick={() => setStep(0)}>← BACK</button>
                <button style={extracting ? { ...s.primaryBtn, opacity: 0.6 } : s.primaryBtn} onClick={handleExtractFeatures} disabled={extracting}>
                  {extracting ? 'EXTRACTING FEATURES...' : 'EXTRACT FACIAL FEATURES →'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Review Features */}
        {step === 2 && features && (
          <div style={s.card}>
            <div style={s.caseTag}>CASE: {caseId}</div>
            <div style={s.cardTitle}>REVIEW & EDIT FEATURES</div>
            <div style={s.hint}>
              Review the extracted features below. Click any field to edit before generating the sketch.
            </div>

            <FeatureDisplay features={features} editable={true} onChange={setFeatures} />

            <div style={s.actionRow}>
              <button style={s.secondaryBtn} onClick={() => setStep(1)}>← RE-RECORD</button>
              <button style={generating ? { ...s.primaryBtn, opacity: 0.6 } : { ...s.primaryBtn, background: 'linear-gradient(135deg, #059669, #047857)' }} onClick={handleGenerate} disabled={generating}>
                {generating ? '⏳ GENERATING SKETCH (may take 2-5 min on CPU)...' : '🎨 GENERATE AI SKETCH →'}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Generated Sketch Result */}
        {step === 3 && generatedSketch && (
          <div style={s.resultWrap}>
            <div style={s.resultLeft}>
              <div style={s.sketchFrame}>
                <div style={s.sketchLabel}>GENERATED COMPOSITE SKETCH</div>
                <div style={s.sketchCaseId}>{generatedSketch.case_id}</div>
                <img
                  src={`${apiUrl}${generatedSketch.image_url}`}
                  alt="Generated suspect sketch"
                  style={s.sketchImg}
                />
                <div style={s.sketchFooter}>
                  AI-GENERATED · NOT ADMISSIBLE AS SOLE EVIDENCE
                </div>
              </div>
            </div>

            <div style={s.resultRight}>
              <div style={s.card}>
                <div style={s.cardTitle}>SKETCH FILED SUCCESSFULLY</div>

                <div style={s.metaGrid}>
                  <MetaRow label="CASE ID" value={generatedSketch.case_id} />
                  <MetaRow label="INCIDENT" value={generatedSketch.incident_type || 'N/A'} />
                  <MetaRow label="OFFICER" value={generatedSketch.officer_name} />
                  <MetaRow label="DATE" value={new Date(generatedSketch.created_at).toLocaleString()} />
                </div>

                <div style={s.promptBox}>
                  <div style={s.promptLabel}>AI PROMPT USED</div>
                  <div style={s.promptText}>{generatedSketch.ai_prompt}</div>
                </div>

                <FeatureDisplay features={generatedSketch.features} editable={false} />

                <div style={s.resultActions}>
                  <button style={s.downloadBtn} onClick={handleDownload}>
                    📥 DOWNLOAD SKETCH
                  </button>
                  <button style={s.primaryBtn} onClick={() => navigate('/history')}>
                    📂 VIEW CASE HISTORY
                  </button>
                  <button style={s.secondaryBtn} onClick={() => {
                    setStep(0); setCaseId(''); setIncidentType(''); setNotes('');
                    setTranscript(''); setFeatures(null); setGeneratedSketch(null);
                  }}>
                    ➕ NEW SKETCH
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MetaRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #1e3a5f' }}>
      <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '0.6rem', color: '#64748b', letterSpacing: '0.1em' }}>{label}</span>
      <span style={{ fontSize: '0.85rem', color: '#e2e8f0' }}>{value}</span>
    </div>
  );
}

const s = {
  page: { minHeight: '100vh', background: '#060e1c', padding: '24px 0 60px' },
  container: { maxWidth: '1100px', margin: '0 auto', padding: '0 24px' },
  pageHeader: { marginBottom: '28px' },
  pageTitle: { fontFamily: "'Rajdhani', sans-serif", fontSize: '1.8rem', fontWeight: 700, color: '#e2e8f0', letterSpacing: '0.08em' },
  pageSubtitle: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.6rem', color: '#3b82f6', letterSpacing: '0.2em', marginTop: '4px' },

  stepBar: { display: 'flex', alignItems: 'center', marginBottom: '28px', gap: '0' },
  stepItem: { display: 'flex', alignItems: 'center', flex: 1 },
  stepCircle: { width: '28px', height: '28px', borderRadius: '50%', background: '#1e3a5f', border: '1px solid #1e3a5f', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Share Tech Mono', monospace", fontSize: '0.65rem', flexShrink: 0 },
  stepActive: { background: '#1d4ed8', borderColor: '#3b82f6', color: '#fff' },
  stepLabel: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.55rem', color: '#475569', letterSpacing: '0.1em', marginLeft: '8px', whiteSpace: 'nowrap' },
  stepLabelActive: { color: '#3b82f6' },
  stepLine: { flex: 1, height: '1px', background: '#1e3a5f', margin: '0 8px' },
  stepLineActive: { background: '#3b82f6' },

  card: { background: '#0d1a2e', border: '1px solid #1e3a5f', borderRadius: '4px', padding: '24px', marginBottom: '20px' },
  caseTag: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.6rem', color: '#3b82f6', letterSpacing: '0.15em', marginBottom: '8px' },
  cardTitle: { fontFamily: "'Rajdhani', sans-serif", fontSize: '1.2rem', fontWeight: 600, color: '#e2e8f0', letterSpacing: '0.1em', marginBottom: '16px', borderBottom: '1px solid #1e3a5f', paddingBottom: '10px' },
  hint: { fontSize: '0.8rem', color: '#64748b', marginBottom: '20px', lineHeight: 1.6, background: 'rgba(30,58,95,0.2)', padding: '10px 14px', borderRadius: '3px', borderLeft: '2px solid #1e3a5f' },
  formGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '20px' },
  formField: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.55rem', color: '#64748b', letterSpacing: '0.15em' },
  input: { background: '#060e1c', border: '1px solid #1e3a5f', borderRadius: '3px', padding: '10px 12px', color: '#e2e8f0', fontFamily: "'Source Sans 3', sans-serif", fontSize: '0.9rem', outline: 'none', width: '100%' },
  actionRow: { display: 'flex', gap: '12px', marginTop: '20px', flexWrap: 'wrap' },
  primaryBtn: { padding: '12px 20px', background: 'linear-gradient(135deg, #1d4ed8, #1e40af)', border: '1px solid #3b82f6', color: '#fff', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.9rem', fontWeight: 600, letterSpacing: '0.08em', borderRadius: '3px', cursor: 'pointer', whiteSpace: 'nowrap' },
  secondaryBtn: { padding: '12px 20px', background: 'transparent', border: '1px solid #1e3a5f', color: '#94a3b8', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.9rem', letterSpacing: '0.08em', borderRadius: '3px', cursor: 'pointer' },
  downloadBtn: { padding: '12px 20px', background: 'linear-gradient(135deg, #059669, #047857)', border: '1px solid #10b981', color: '#fff', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.9rem', fontWeight: 600, letterSpacing: '0.08em', borderRadius: '3px', cursor: 'pointer' },

  resultWrap: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', alignItems: 'start' },
  resultLeft: {},
  resultRight: {},
  sketchFrame: { background: '#0d1a2e', border: '2px solid #1e3a5f', borderRadius: '4px', overflow: 'hidden' },
  sketchLabel: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.55rem', color: '#64748b', letterSpacing: '0.15em', padding: '10px 14px', background: '#060e1c', borderBottom: '1px solid #1e3a5f' },
  sketchCaseId: { fontFamily: "'Rajdhani', sans-serif", fontSize: '1.2rem', fontWeight: 700, color: '#3b82f6', padding: '6px 14px', letterSpacing: '0.08em' },
  sketchImg: { width: '100%', display: 'block', filter: 'grayscale(10%) contrast(1.05)' },
  sketchFooter: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.5rem', color: '#334155', letterSpacing: '0.15em', padding: '8px 14px', textAlign: 'center', background: '#060e1c', borderTop: '1px solid #1e3a5f' },
  metaGrid: { marginBottom: '16px' },
  promptBox: { background: '#060e1c', border: '1px solid #1e3a5f', borderRadius: '3px', padding: '10px', marginBottom: '16px' },
  promptLabel: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.5rem', color: '#64748b', letterSpacing: '0.15em', marginBottom: '6px' },
  promptText: { fontSize: '0.7rem', color: '#475569', lineHeight: 1.6, fontFamily: "'Share Tech Mono', monospace" },
  resultActions: { display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' },
};
