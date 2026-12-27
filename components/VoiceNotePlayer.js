'use client';

import { useState, useRef, useEffect } from 'react';
import { useBackgroundMusic } from '@/components/templates/common/BackgroundMusic';
import { trackGiftEvent } from '@/lib/analytics';
import { truncateDisplayName } from '@/lib/mechanics-config';

function formatTime(secs) {
  if (!Number.isFinite(secs) || secs < 0) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export default function VoiceNotePlayer({
  audioUrl,
  senderName = '',
  template = 'proposal',
  durationSec = null,
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(
    typeof durationSec === 'number' && Number.isFinite(durationSec) && durationSec > 0
      ? durationSec
      : 0
  );
  const [playError, setPlayError] = useState('');

  const audioRef = useRef(null);
  const hasTrackedPlayRef = useRef(false);
  const isPlayingRef = useRef(false);
  const bgMusic = useBackgroundMusic();

  const pauseForVoice = bgMusic?.pauseForVoice;
  const resumeAfterVoice = bgMusic?.resumeAfterVoice;

  useEffect(() => {
    if (
      typeof durationSec === 'number' &&
      Number.isFinite(durationSec) &&
      durationSec > 0 &&
      duration === 0
    ) {
      setDuration(durationSec);
    }
  }, [durationSec, duration]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const handleEnded = () => {
      isPlayingRef.current = false;
      setIsPlaying(false);
      setHasEnded(true);
      resumeAfterVoice?.();
    };
    const handlePause = () => {
      if (!audio.ended) {
        isPlayingRef.current = false;
        setIsPlaying(false);
        resumeAfterVoice?.();
      }
    };

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handlePause);
      if (isPlayingRef.current) {
        resumeAfterVoice?.();
        isPlayingRef.current = false;
      }
    };
  }, [resumeAfterVoice]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    setPlayError('');

    if (isPlaying) {
      audio.pause();
      isPlayingRef.current = false;
      setIsPlaying(false);
      resumeAfterVoice?.();
      return;
    }

    if (audio.ended || hasEnded) {
      audio.currentTime = 0;
      setCurrentTime(0);
      setHasEnded(false);
    }

    pauseForVoice?.();

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          isPlayingRef.current = true;
          setIsPlaying(true);

          if (!hasTrackedPlayRef.current) {
            hasTrackedPlayRef.current = true;
            const reportedDuration =
              typeof durationSec === 'number' && Number.isFinite(durationSec) && durationSec > 0
                ? Math.round(durationSec)
                : duration > 0
                  ? Math.round(duration)
                  : undefined;

            trackGiftEvent('voice_played', {
              template,
              ...(reportedDuration !== undefined ? { durationSec: reportedDuration } : {}),
            });
          }
        })
        .catch(() => {
          isPlayingRef.current = false;
          setIsPlaying(false);
          resumeAfterVoice?.();
          setPlayError('Tap play again to listen to this voice note.');
        });
    } else {
      isPlayingRef.current = true;
      setIsPlaying(true);
    }
  };

  if (!audioUrl) return null;

  const displaySender = truncateDisplayName(senderName, 24);
  const headingText = displaySender
    ? `A message from ${displaySender} 🎙️`
    : 'A voice message for you 🎙️';
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div style={{
      maxWidth: '420px',
      width: '100%',
      margin: '1.25rem auto',
      padding: '1rem 1.15rem',
      background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.96), rgba(253, 242, 248, 0.96))',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      border: '1.5px solid #fbcfe8',
      borderRadius: '20px',
      boxShadow: '0 10px 25px rgba(236, 72, 153, 0.14)',
      position: 'relative',
      zIndex: 20,
    }}>
      <audio ref={audioRef} src={audioUrl} preload="metadata" />

      <div style={{
        fontSize: '0.92rem',
        fontWeight: 800,
        color: '#881337',
        marginBottom: '0.7rem',
        textAlign: 'left',
      }}>
        {headingText}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause voice message' : hasEnded ? 'Replay voice message' : 'Play voice message'}
          style={{
            width: '52px',
            height: '52px',
            minWidth: '52px',
            minHeight: '52px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #ec4899, #be185d)',
            border: 'none',
            color: '#fff',
            fontSize: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 6px 16px rgba(236, 72, 153, 0.4)',
            flexShrink: 0,
            WebkitTapHighlightColor: 'transparent',
            touchAction: 'manipulation',
          }}
        >
          {isPlaying ? '⏸' : hasEnded ? '↻' : '▶'}
        </button>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#9d174d' }}>
              {isPlaying ? 'Playing…' : hasEnded ? 'Tap to replay' : 'Tap to listen'}
            </span>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#9d174d', fontVariantNumeric: 'tabular-nums' }}>
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div
            role="slider"
            aria-label="Voice message progress"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration || 0)}
            aria-valuenow={Math.round(currentTime)}
            tabIndex={0}
            onClick={(e) => {
              if (!audioRef.current || !duration) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              audioRef.current.currentTime = pos * duration;
              setCurrentTime(pos * duration);
            }}
            style={{
              width: '100%',
              height: '8px',
              background: '#fce7f3',
              borderRadius: '99px',
              cursor: 'pointer',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${progressPct}%`,
                background: 'linear-gradient(90deg, #f43f5e, #ec4899)',
                borderRadius: '99px',
                transition: isPlaying ? 'width 0.1s linear' : 'none',
              }}
            />
          </div>
        </div>
      </div>

      {playError && (
        <p style={{ margin: '0.5rem 0 0', fontSize: '0.78rem', color: '#be123c', fontWeight: 600 }}>
          {playError}
        </p>
      )}
    </div>
  );
}
