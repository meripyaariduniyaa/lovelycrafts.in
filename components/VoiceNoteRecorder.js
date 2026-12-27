'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { FEATURE_FLAGS } from '@/lib/mechanics-config';

const MAX_RECORDING_SECONDS = 30;
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const UNSUPPORTED_BROWSER_MESSAGE =
  "Voice note isn't supported in this browser. Open lovelycrafts.in in Chrome/Safari to add one — or skip, your surprise works without it.";

const SIZE_LIMIT_MESSAGE =
  'Voice note is over 2 MB. Please record a shorter clip (under 30 seconds) or pick a smaller audio file — or skip for now.';

function pickSupportedMimeType() {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return null;
  }
  if (typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }

  const candidates = ['audio/webm;codecs=opus', 'audio/mp4'];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    } catch {
      // Ignore browser quirks and continue checking fallback
    }
  }
  return '';
}

function getFileExtension(mimeType) {
  if (!mimeType) return 'webm';
  if (mimeType.includes('mp4')) return 'm4a';
  if (mimeType.includes('ogg')) return 'ogg';
  if (mimeType.includes('wav')) return 'wav';
  if (mimeType.includes('mpeg') || mimeType.includes('mp3')) return 'mp3';
  return 'webm';
}

function formatDuration(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const rounded = Math.round(sec);
  const m = Math.floor(rounded / 60);
  const s = rounded % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export default function VoiceNoteRecorder({
  onVoiceRecorded,
  onVoiceRemoved,
  onSkip,
  existingUrl = '',
  existingDurationSec = null,
  giftId = 'draft',
}) {
  const [recording, setRecording] = useState(false);
  const [timeLeft, setTimeLeft] = useState(MAX_RECORDING_SECONDS);
  const [audioUrl, setAudioUrl] = useState(existingUrl);
  const [durationSec, setDurationSec] = useState(existingDurationSec);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [skipped, setSkipped] = useState(false);

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const recordingStartRef = useRef(0);
  const fileInputRef = useRef(null);
  const objectUrlRef = useRef('');

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'vkcgnlm1';
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'apology_images';

  const revokePreviewUrl = useCallback(() => {
    if (objectUrlRef.current) {
      try {
        URL.revokeObjectURL(objectUrlRef.current);
      } catch {
        // Ignore
      }
      objectUrlRef.current = '';
    }
  }, []);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore
        }
      });
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      stopStream();
      revokePreviewUrl();
    };
  }, [revokePreviewUrl, stopStream]);

  useEffect(() => {
    if (existingUrl && !audioUrl) {
      setAudioUrl(existingUrl);
    }
  }, [existingUrl, audioUrl]);

  if (!FEATURE_FLAGS.voiceNoteEnabled) {
    return null;
  }

  const probeAudioDuration = (localUrl) =>
    new Promise((resolve) => {
      const probe = new Audio();
      probe.preload = 'metadata';
      const cleanup = () => {
        probe.removeEventListener('loadedmetadata', onLoad);
        probe.removeEventListener('error', onErr);
      };
      const onLoad = () => {
        const d = Number.isFinite(probe.duration) ? Math.round(probe.duration) : null;
        cleanup();
        resolve(d && d > 0 ? Math.min(d, 300) : null);
      };
      const onErr = () => {
        cleanup();
        resolve(null);
      };
      probe.addEventListener('loadedmetadata', onLoad);
      probe.addEventListener('error', onErr);
      probe.src = localUrl;
    });

  const uploadAudio = async (blobOrFile, recordedDurationSec = null, ext = 'webm') => {
    if (blobOrFile.size > MAX_FILE_SIZE_BYTES) {
      revokePreviewUrl();
      setAudioUrl('');
      setDurationSec(null);
      setError(SIZE_LIMIT_MESSAGE);
      return;
    }

    setUploading(true);
    setError('');
    try {
      const filename =
        blobOrFile instanceof File && blobOrFile.name
          ? blobOrFile.name
          : `voicenote.${ext}`;

      // Try signed audio upload first; fall back cleanly to unsigned preset if unconfigured
      let signData = { configured: false };
      try {
        const signRes = await fetch('/api/voice-note/sign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ giftId }),
        });
        if (signRes.ok) {
          signData = await signRes.json();
        }
      } catch {
        signData = { configured: false };
      }

      const formData = new FormData();
      formData.append('file', blobOrFile, filename);

      let targetUrl = `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`;

      if (signData?.configured && signData.signature && signData.apiKey) {
        targetUrl = signData.uploadUrl || `https://api.cloudinary.com/v1_1/${signData.cloudName || cloudName}/video/upload`;
        formData.append('api_key', signData.apiKey);
        formData.append('timestamp', String(signData.timestamp));
        formData.append('signature', signData.signature);
        formData.append('folder', signData.folder);
        formData.append('public_id', signData.publicId);
        if (signData.allowedFormats) {
          formData.append('allowed_formats', signData.allowedFormats);
        }
      } else {
        formData.append('upload_preset', uploadPreset);
        formData.append('folder', 'user-uploads');
        formData.append('resource_type', 'video'); // Cloudinary handles audio as video resource_type
      }

      const res = await fetch(targetUrl, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (data?.secure_url) {
        const cloudDuration =
          typeof data.duration === 'number' && Number.isFinite(data.duration)
            ? Math.max(1, Math.round(data.duration))
            : null;
        const finalDurationSec = recordedDurationSec ?? cloudDuration ?? null;
        setDurationSec(finalDurationSec);
        onVoiceRecorded?.({ url: data.secure_url, durationSec: finalDurationSec });
      } else {
        setError('Could not upload voice note. Please try again — or skip for now.');
      }
    } catch (err) {
      console.error('Cloudinary audio upload failed:', err);
      setError('Failed to save voice note. Check your internet connection — or skip for now.');
    } finally {
      setUploading(false);
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    setRecording(false);
  };

  const startRecording = async () => {
    setError('');
    setSkipped(false);

    if (
      typeof window === 'undefined' ||
      !navigator?.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError(UNSUPPORTED_BROWSER_MESSAGE);
      return;
    }

    const mimeType = pickSupportedMimeType();
    if (mimeType === null) {
      setError(UNSUPPORTED_BROWSER_MESSAGE);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];

      const recorderOptions = mimeType ? { mimeType } : undefined;
      const mediaRecorder = recorderOptions
        ? new MediaRecorder(stream, recorderOptions)
        : new MediaRecorder(stream);

      mediaRecorderRef.current = mediaRecorder;
      recordingStartRef.current = Date.now();

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stopStream();

        const resolvedMime =
          mediaRecorder.mimeType || mimeType || audioChunksRef.current[0]?.type || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: resolvedMime });
        const elapsedSec = Math.max(
          1,
          Math.min(
            MAX_RECORDING_SECONDS,
            Math.round((Date.now() - recordingStartRef.current) / 1000)
          )
        );

        if (audioBlob.size > MAX_FILE_SIZE_BYTES) {
          setError(SIZE_LIMIT_MESSAGE);
          setTimeLeft(MAX_RECORDING_SECONDS);
          return;
        }

        revokePreviewUrl();
        const localPreviewUrl = URL.createObjectURL(audioBlob);
        objectUrlRef.current = localPreviewUrl;
        setAudioUrl(localPreviewUrl);
        setDurationSec(elapsedSec);

        const ext = getFileExtension(resolvedMime);
        await uploadAudio(audioBlob, elapsedSec, ext);
      };

      mediaRecorder.start();
      setRecording(true);
      setTimeLeft(MAX_RECORDING_SECONDS);

      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            stopRecording();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch {
      stopStream();
      setError(UNSUPPORTED_BROWSER_MESSAGE);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSkipped(false);

    if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|m4a|aac|ogg|webm)$/i)) {
      setError('Please select a valid audio file (.mp3, .m4a, .wav, .aac, or .webm).');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(SIZE_LIMIT_MESSAGE);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setError('');
    revokePreviewUrl();
    const localUrl = URL.createObjectURL(file);
    objectUrlRef.current = localUrl;
    setAudioUrl(localUrl);

    const probedDuration = await probeAudioDuration(localUrl);
    setDurationSec(probedDuration);

    const ext = getFileExtension(file.type);
    await uploadAudio(file, probedDuration, ext);
  };

  const removeVoiceNote = () => {
    revokePreviewUrl();
    setAudioUrl('');
    setDurationSec(null);
    setTimeLeft(MAX_RECORDING_SECONDS);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    onVoiceRemoved?.();
  };

  const handleSkip = () => {
    if (recording) stopRecording();
    removeVoiceNote();
    setSkipped(true);
    onSkip?.();
  };

  return (
    <div style={{
      background: 'linear-gradient(135deg, #faf5ff, #f3e8ff)',
      border: '1px solid #e9d5ff',
      borderRadius: '16px',
      padding: '1rem 1.25rem',
      marginTop: '0.75rem',
    }}>
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg,.webm"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '1.2rem' }}>🎙️</span>
          <strong style={{ fontSize: '0.92rem', color: '#581c87' }}>Personal Voice Note (Optional)</strong>
        </div>
        {recording ? (
          <span style={{
            background: '#ef4444',
            color: '#fff',
            fontSize: '0.75rem',
            fontWeight: 800,
            padding: '0.2rem 0.6rem',
            borderRadius: '99px',
            animation: 'pulse 1.5s infinite',
          }}>
            🔴 REC {timeLeft}s
          </span>
        ) : (
          <button
            type="button"
            onClick={handleSkip}
            style={{
              background: 'none',
              border: 'none',
              color: '#6b21a8',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              minHeight: '32px',
              padding: '0.25rem 0.5rem',
              textDecoration: 'underline',
            }}
          >
            {skipped ? 'Skipped' : 'Skip'}
          </button>
        )}
      </div>

      <p style={{ fontSize: '0.82rem', color: '#6b21a8', margin: '0 0 0.75rem 0', lineHeight: 1.4 }}>
        Included free! Record up to {MAX_RECORDING_SECONDS} seconds (max 2 MB) or upload a short voice memo — or skip anytime.
      </p>

      {!audioUrl && !recording && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={startRecording}
            disabled={uploading}
            style={{
              padding: '0.75rem 0.75rem',
              minHeight: '44px',
              background: 'linear-gradient(135deg, #a855f7, #7e22ce)',
              color: '#fff',
              border: 'none',
              borderRadius: '12px',
              fontWeight: 700,
              fontSize: '0.86rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
              boxShadow: '0 4px 12px rgba(168, 85, 247, 0.25)',
            }}
          >
            <span>🎙️ Record ({MAX_RECORDING_SECONDS}s)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSkipped(false);
              fileInputRef.current?.click();
            }}
            disabled={uploading}
            style={{
              padding: '0.75rem 0.75rem',
              minHeight: '44px',
              background: '#ffffff',
              color: '#7e22ce',
              border: '1.5px solid #d8b4fe',
              borderRadius: '12px',
              fontWeight: 700,
              fontSize: '0.86rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            <span>📁 Upload Audio</span>
          </button>
        </div>
      )}

      {recording && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center' }}>
          <div style={{
            width: '100%',
            height: '6px',
            background: '#e9d5ff',
            borderRadius: '99px',
            overflow: 'hidden',
          }}>
            <div style={{
              height: '100%',
              width: `${((MAX_RECORDING_SECONDS - timeLeft) / MAX_RECORDING_SECONDS) * 100}%`,
              background: 'linear-gradient(90deg, #ec4899, #a855f7)',
              transition: 'width 1s linear',
            }} />
          </div>
          <button
            type="button"
            onClick={stopRecording}
            style={{
              padding: '0.6rem 1.5rem',
              minHeight: '44px',
              background: '#ef4444',
              color: '#fff',
              border: 'none',
              borderRadius: '99px',
              fontWeight: 800,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            ⏹ Stop Recording
          </button>
        </div>
      )}

      {audioUrl && !recording && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.25rem' }}>
          <audio src={audioUrl} controls style={{ width: '100%', height: '40px', borderRadius: '8px' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            {uploading ? (
              <span style={{ fontSize: '0.8rem', color: '#a855f7', fontWeight: 600 }}>
                ⏳ Saving voice note...
              </span>
            ) : (
              <span style={{ fontSize: '0.8rem', color: '#16a34a', fontWeight: 700 }}>
                ✅ Voice Note Attached{durationSec ? ` (${formatDuration(durationSec)})` : ''}
              </span>
            )}
            <button
              type="button"
              onClick={removeVoiceNote}
              style={{
                background: 'none',
                border: 'none',
                color: '#ef4444',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                textDecoration: 'underline',
                minHeight: '32px',
              }}
            >
              🗑️ Re-record / Delete
            </button>
          </div>
        </div>
      )}

      {error && (
        <p style={{ color: '#b91c1c', fontSize: '0.82rem', marginTop: '0.6rem', marginBottom: 0, fontWeight: 600, lineHeight: 1.45 }}>
          ⚠️ {error}
        </p>
      )}
    </div>
  );
}
