/**
 * VoiceRecorder.js — Microphone Recording Component
 * Uses browser MediaRecorder API to capture audio.
 * Sends audio to backend Whisper STT endpoint.
 */

import React, { useState, useRef, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function VoiceRecorder({ onTranscript }) {
  const [status, setStatus] = useState('idle'); // idle | recording | processing | done
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState('');
  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const timer = useRef(null);

  useEffect(() => {
    return () => clearInterval(timer.current); // cleanup on unmount
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      audioChunks.current = [];

      mediaRecorder.current.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunks.current.push(e.data);
      };

      mediaRecorder.current.onstop = handleAudioStop;

      mediaRecorder.current.start(250); // Collect data every 250ms
      setStatus('recording');
      setSeconds(0);

      timer.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } catch (err) {
      toast.error('Microphone access denied. Please allow microphone permission.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && status === 'recording') {
      mediaRecorder.current.stop();
      mediaRecorder.current.stream.getTracks().forEach(t => t.stop());
      clearInterval(timer.current);
      setStatus('processing');
    }
  };

  const handleAudioStop = async () => {
    const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.webm');

    try {
      const res = await api.post('/api/voice/transcribe', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const text = res.data.transcript;
      setTranscript(text);
      setStatus('done');
      onTranscript(text);
      toast.success('Audio transcribed successfully');
    } catch (err) {
      setStatus('idle');
      toast.error('Transcription failed. Try again.');
    }
  };

  const reset = () => {
    setStatus('idle');
    setTranscript('');
    setSeconds(0);
    onTranscript('');
  };

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <span style={s.headerLabel}>VOICE DESCRIPTION INPUT</span>
        {status === 'recording' && (
          <span style={s.liveTag}>● RECORDING {fmt(seconds)}</span>
        )}
      </div>

      {/* Waveform / Status Visual */}
      <div style={s.visual}>
        {status === 'idle' && (
          <div style={s.idleMsg}>
            <div style={s.micIcon}>🎙️</div>
            <div style={s.idleText}>Press REC to describe the suspect</div>
            <div style={s.idleHint}>Describe: age, gender, skin tone, hair, eyes, nose, beard, scars...</div>
          </div>
        )}

        {status === 'recording' && (
          <div style={s.recordingVisual}>
            <div style={s.pulseRing} />
            <div style={s.micIcon}>🎙️</div>
            <div style={s.recordingText}>Listening...</div>
            <div style={s.recordingHint}>Speak clearly about the suspect's physical features</div>
          </div>
        )}

        {status === 'processing' && (
          <div style={s.processingMsg}>
            <div style={s.spinnerWrap}>
              <div style={s.spinner} />
            </div>
            <div style={s.processingText}>PROCESSING AUDIO</div>
            <div style={s.processingHint}>Whisper AI is transcribing your description...</div>
          </div>
        )}

        {status === 'done' && transcript && (
          <div style={s.transcriptWrap}>
            <div style={s.transcriptLabel}>TRANSCRIPTION RESULT</div>
            <p style={s.transcriptText}>{transcript}</p>
          </div>
        )}
      </div>

      {/* Controls */}
      <div style={s.controls}>
        {status === 'idle' && (
          <button style={s.recBtn} onClick={startRecording}>
            ⏺ REC — START RECORDING
          </button>
        )}
        {status === 'recording' && (
          <button style={s.stopBtn} onClick={stopRecording}>
            ⏹ STOP RECORDING
          </button>
        )}
        {status === 'processing' && (
          <button style={{ ...s.recBtn, opacity: 0.5 }} disabled>
            PROCESSING...
          </button>
        )}
        {status === 'done' && (
          <div style={s.doneControls}>
            <button style={s.resetBtn} onClick={reset}>
              🔄 RE-RECORD
            </button>
            <div style={s.successMsg}>✅ Transcript ready — extract features below</div>
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  wrap: { background: '#0d1a2e', border: '1px solid #1e3a5f', borderRadius: '4px', overflow: 'hidden' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid #1e3a5f', background: '#060e1c' },
  headerLabel: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.6rem', color: '#64748b', letterSpacing: '0.15em' },
  liveTag: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.6rem', color: '#ef4444', letterSpacing: '0.1em', animation: 'pulse 1s infinite' },
  visual: { minHeight: '160px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' },
  idleMsg: { textAlign: 'center' },
  micIcon: { fontSize: '2.5rem', marginBottom: '12px' },
  idleText: { fontFamily: "'Rajdhani', sans-serif", fontSize: '1rem', color: '#94a3b8', marginBottom: '6px' },
  idleHint: { fontSize: '0.75rem', color: '#475569', maxWidth: '320px', lineHeight: 1.5 },
  recordingVisual: { textAlign: 'center', position: 'relative' },
  pulseRing: {
    position: 'absolute', top: '50%', left: '50%',
    transform: 'translate(-50%, -60%)',
    width: '80px', height: '80px',
    borderRadius: '50%',
    border: '2px solid rgba(239,68,68,0.4)',
    animation: 'ping 1s cubic-bezier(0,0,0.2,1) infinite',
  },
  recordingText: { fontFamily: "'Rajdhani', sans-serif", fontSize: '1.2rem', color: '#ef4444', marginTop: '12px', letterSpacing: '0.1em' },
  recordingHint: { fontSize: '0.75rem', color: '#64748b', marginTop: '6px' },
  processingMsg: { textAlign: 'center' },
  spinnerWrap: { marginBottom: '16px' },
  spinner: {
    width: '40px', height: '40px', borderRadius: '50%',
    border: '3px solid #1e3a5f', borderTopColor: '#3b82f6',
    animation: 'spin 0.8s linear infinite',
    margin: '0 auto',
  },
  processingText: { fontFamily: "'Rajdhani', sans-serif", fontSize: '1rem', color: '#3b82f6', letterSpacing: '0.1em' },
  processingHint: { fontSize: '0.75rem', color: '#64748b', marginTop: '6px' },
  transcriptWrap: { width: '100%' },
  transcriptLabel: { fontFamily: "'Share Tech Mono', monospace", fontSize: '0.55rem', color: '#3b82f6', letterSpacing: '0.15em', marginBottom: '10px' },
  transcriptText: { fontSize: '0.9rem', color: '#e2e8f0', lineHeight: 1.6, background: '#060e1c', padding: '12px', borderRadius: '3px', border: '1px solid #1e3a5f', fontStyle: 'italic' },
  controls: { padding: '12px 16px', borderTop: '1px solid #1e3a5f' },
  recBtn: { width: '100%', padding: '12px', background: 'linear-gradient(135deg, #dc2626, #b91c1c)', border: '1px solid #ef4444', color: '#fff', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.9rem', fontWeight: 600, letterSpacing: '0.1em', borderRadius: '3px', cursor: 'pointer' },
  stopBtn: { width: '100%', padding: '12px', background: '#1e3a5f', border: '1px solid #3b82f6', color: '#e2e8f0', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.9rem', fontWeight: 600, letterSpacing: '0.1em', borderRadius: '3px', cursor: 'pointer' },
  doneControls: { display: 'flex', alignItems: 'center', gap: '12px' },
  resetBtn: { padding: '10px 16px', background: 'transparent', border: '1px solid #1e3a5f', color: '#94a3b8', fontFamily: "'Rajdhani', sans-serif", fontSize: '0.8rem', letterSpacing: '0.08em', borderRadius: '3px', cursor: 'pointer', whiteSpace: 'nowrap' },
  successMsg: { fontSize: '0.8rem', color: '#10b981' },
};
