'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AUDIO_PRESETS } from '@/lib/audioPresets';
import { getTemplateMechanicsMeta } from '@/lib/mechanics-config';

const STORAGE_KEY = 'lc_bg_music_muted';
const DEFAULT_VOLUME = 0.35;

export const MUSIC_TRACK_MAP = AUDIO_PRESETS.reduce((acc, preset) => {
  if (preset.id && preset.id !== 'none' && preset.fileSrc) {
    acc[preset.id] = preset.fileSrc;
  }
  return acc;
}, {});

function resolveTrackId(template, musicTrack) {
  if (musicTrack === 'none') return 'none';
  if (musicTrack && MUSIC_TRACK_MAP[musicTrack]) return musicTrack;
  const meta = getTemplateMechanicsMeta(template);
  const fallback = meta?.defaultMusicTrack;
  if (fallback && MUSIC_TRACK_MAP[fallback]) return fallback;
  return 'none';
}

function readPersistedMute() {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function persistMute(muted) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage errors in restricted WebViews
  }
}

const NOOP_CONTEXT = {
  trackId: 'none',
  trackSrc: null,
  isEnabled: false,
  hasStarted: false,
  isPlaying: false,
  isMuted: false,
  isPausedForVoice: false,
  start: () => {},
  stop: () => {},
  toggleMute: () => {},
  pauseForVoice: () => {},
  resumeAfterVoice: () => {},
};

const BackgroundMusicContext = createContext(NOOP_CONTEXT);

export function useBackgroundMusic() {
  return useContext(BackgroundMusicContext) || NOOP_CONTEXT;
}

export function BackgroundMusicProvider({
  template = 'proposal',
  musicTrack = null,
  children,
}) {
  const trackId = useMemo(
    () => resolveTrackId(template, musicTrack),
    [template, musicTrack]
  );
  const trackSrc = trackId !== 'none' ? MUSIC_TRACK_MAP[trackId] || null : null;
  const isEnabled = Boolean(trackSrc);

  const audioRef = useRef(null);
  const hasStartedRef = useRef(false);
  const isMutedRef = useRef(false);
  const pausedForVoiceRef = useRef(false);
  const wasPlayingBeforeVoiceRef = useRef(false);

  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isPausedForVoice, setIsPausedForVoice] = useState(false);

  // Hydrate persisted mute preference once on client mount
  useEffect(() => {
    const saved = readPersistedMute();
    isMutedRef.current = saved;
    setIsMuted(saved);
  }, []);

  // Keep audio element volume calibrated and clean up on track change / unmount
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = DEFAULT_VOLUME;

    return () => {
      try {
        audio.pause();
      } catch {
        // Ignore
      }
    };
  }, [trackSrc]);

  // Reset playback state if track changes to 'none'
  useEffect(() => {
    if (!isEnabled) {
      hasStartedRef.current = false;
      pausedForVoiceRef.current = false;
      wasPlayingBeforeVoiceRef.current = false;
      setHasStarted(false);
      setIsPlaying(false);
      setIsPausedForVoice(false);
    }
  }, [isEnabled]);

  const start = useCallback(() => {
    if (!isEnabled) return;
    hasStartedRef.current = true;
    setHasStarted(true);

    if (isMutedRef.current || pausedForVoiceRef.current) {
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = DEFAULT_VOLUME;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          // Playback blocked or file unavailable; keep mute button available
          setIsPlaying(false);
        });
    } else {
      setIsPlaying(true);
    }
  }, [isEnabled]);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore
      }
    }
    hasStartedRef.current = false;
    pausedForVoiceRef.current = false;
    wasPlayingBeforeVoiceRef.current = false;
    setHasStarted(false);
    setIsPlaying(false);
    setIsPausedForVoice(false);
  }, []);

  const toggleMute = useCallback(() => {
    if (!isEnabled) return;
    const nextMuted = !isMutedRef.current;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    persistMute(nextMuted);

    const audio = audioRef.current;
    if (!audio) return;

    if (nextMuted) {
      try {
        audio.pause();
      } catch {
        // Ignore
      }
      setIsPlaying(false);
    } else if (hasStartedRef.current && !pausedForVoiceRef.current) {
      audio.volume = DEFAULT_VOLUME;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      } else {
        setIsPlaying(true);
      }
    }
  }, [isEnabled]);

  const pauseForVoice = useCallback(() => {
    const audio = audioRef.current;
    if (!pausedForVoiceRef.current) {
      wasPlayingBeforeVoiceRef.current = Boolean(
        audio && !audio.paused && hasStartedRef.current && !isMutedRef.current
      );
    }
    pausedForVoiceRef.current = true;
    setIsPausedForVoice(true);

    if (audio) {
      try {
        audio.pause();
      } catch {
        // Ignore
      }
    }
    setIsPlaying(false);
  }, []);

  const resumeAfterVoice = useCallback(() => {
    const shouldResume =
      wasPlayingBeforeVoiceRef.current &&
      hasStartedRef.current &&
      !isMutedRef.current &&
      isEnabled;

    pausedForVoiceRef.current = false;
    wasPlayingBeforeVoiceRef.current = false;
    setIsPausedForVoice(false);

    if (!shouldResume) return;

    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = DEFAULT_VOLUME;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      setIsPlaying(true);
    }
  }, [isEnabled]);

  const contextValue = useMemo(
    () => ({
      trackId,
      trackSrc,
      isEnabled,
      hasStarted,
      isPlaying,
      isMuted,
      isPausedForVoice,
      start,
      stop,
      toggleMute,
      pauseForVoice,
      resumeAfterVoice,
    }),
    [
      trackId,
      trackSrc,
      isEnabled,
      hasStarted,
      isPlaying,
      isMuted,
      isPausedForVoice,
      start,
      stop,
      toggleMute,
      pauseForVoice,
      resumeAfterVoice,
    ]
  );

  return (
    <BackgroundMusicContext.Provider value={contextValue}>
      {isEnabled && trackSrc && (
        <audio
          ref={audioRef}
          src={trackSrc}
          loop
          preload="none"
          aria-hidden="true"
        />
      )}

      {children}

      {isEnabled && hasStarted && (
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? 'Unmute background music' : 'Mute background music'}
          aria-pressed={isMuted}
          title={isMuted ? 'Unmute music' : 'Mute music'}
          style={{
            position: 'fixed',
            top: 'max(14px, env(safe-area-inset-top))',
            right: 'max(14px, env(safe-area-inset-right))',
            zIndex: 90,
            width: '44px',
            height: '44px',
            minWidth: '44px',
            minHeight: '44px',
            borderRadius: '9999px',
            border: '1px solid rgba(255, 255, 255, 0.7)',
            background: 'rgba(17, 24, 39, 0.62)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            color: '#ffffff',
            fontSize: '1.15rem',
            lineHeight: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 6px 20px rgba(0, 0, 0, 0.22)',
            WebkitTapHighlightColor: 'transparent',
            touchAction: 'manipulation',
          }}
        >
          {isMuted ? '🔇' : isPausedForVoice ? '⏸' : '🎵'}
        </button>
      )}
    </BackgroundMusicContext.Provider>
  );
}

export default BackgroundMusicProvider;
