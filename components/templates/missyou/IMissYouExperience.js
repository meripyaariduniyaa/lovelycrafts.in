'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playSfx } from '@/lib/sfx';
import { triggerHaptic } from '@/lib/haptics';
import { trackGiftEvent } from '@/lib/analytics';
import { getTemplateMechanicsMeta, truncateDisplayName } from '@/lib/mechanics-config';
import {
  SceneHeadline,
  ProgressDots,
  PinnedCTA,
  StepCard,
  PolaroidPhoto,
} from '@/components/lc-kit';
import ExperienceAudioToggle from '../common/ExperienceAudioToggle';
import TapToRelease from '../common/TapToRelease';
import ScratchReveal from '../common/ScratchReveal';
import TypewriterLetter from '../common/TypewriterLetter';

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e) => setReduced(e.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    mq.addListener?.(handler);
    return () => mq.removeListener?.(handler);
  }, []);

  return reduced;
}

function parseDistanceKm(rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === '') return null;
  const numeric =
    typeof rawValue === 'number'
      ? rawValue
      : Number(String(rawValue).replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  return Math.round(numeric);
}

function extractPhotos(note) {
  const raw =
    note?.image_urls ||
    note?.images ||
    note?.photos ||
    note?.custom_details?.images ||
    note?.custom_details?.photos ||
    [];
  const list = Array.isArray(raw) ? raw : Object.values(raw || {});
  return list
    .map((p, idx) => {
      if (typeof p === 'string' && p.trim()) {
        return { url: p.trim(), caption: `Memory #${idx + 1}` };
      }
      if (p && typeof p === 'object') {
        const url = (p.url || p.secure_url || '').trim();
        if (url) {
          return { url, caption: p.caption || `Memory #${idx + 1}` };
        }
      }
      return null;
    })
    .filter(Boolean);
}

const NIGHT_SKY_BG =
  'radial-gradient(circle at 50% 0%, #3E2158 0%, #2A1230 48%, #160C20 100%)';

const SUNRISE_BG =
  'radial-gradient(ellipse 130% 58% at 50% 100%, rgba(233, 180, 76, 0.42) 0%, rgba(229, 72, 122, 0.30) 34%, #2A1230 68%, #1D0F1E 100%)';

const STAR_POINTS = [
  { top: '7%', left: '14%', size: 2, opacity: 0.65 },
  { top: '12%', left: '78%', size: 2.5, opacity: 0.8 },
  { top: '18%', left: '42%', size: 1.5, opacity: 0.5 },
  { top: '24%', left: '88%', size: 2, opacity: 0.55 },
  { top: '31%', left: '9%', size: 2, opacity: 0.45 },
  { top: '38%', left: '71%', size: 1.5, opacity: 0.4 },
  { top: '46%', left: '22%', size: 2, opacity: 0.35 },
  { top: '54%', left: '92%', size: 1.5, opacity: 0.4 },
];

/* ─────────────────────────────────────────────────────────
   I MISS YOU EXPERIENCE (Phase 1 Visual System)
   Scenes:
   1. Opening + Animated Distance Counter (sender-entered km only)
   2. Tap hearts/lanterns (TapToRelease type='heart') + PolaroidPhoto
   3. Scratch Reveal (ScratchReveal wrapping PolaroidPhoto)
   4. Paper-texture Letter (TypewriterLetter)
   5. Sunrise Finale -> triggers onReachEnd(true)
───────────────────────────────────────────────────────── */
export default function IMissYouExperience({
  note,
  isPreview = false,
  onReachEnd,
  onGoToReact,
  reactUrl,
}) {
  const meta = getTemplateMechanicsMeta('i-miss-you');
  const reducedMotion = usePrefersReducedMotion();
  const [step, setStep] = useState(1);
  const [releasedPhoto, setReleasedPhoto] = useState(null);
  const reachedEndRef = useRef(false);
  const gameCompleteRef = useRef(false);

  const recipientName = truncateDisplayName(note?.recipient_name || 'My Favorite Person');
  const senderName = truncateDisplayName(
    note?.sender_name || note?.custom_details?.sender_name || ''
  );
  const showSenderName = note?.mechanicConfig?.showSenderName !== false;

  // Strictly read sender-entered distance from note.mechanicConfig.distanceKm
  const distanceKm = parseDistanceKm(note?.mechanicConfig?.distanceKm);

  const photos = useMemo(() => extractPhotos(note), [note]);

  const reasonLines = useMemo(() => {
    const fromConfig = Array.isArray(note?.mechanicConfig?.reasonLines)
      ? note.mechanicConfig.reasonLines
      : null;
    const fromCassettes = Array.isArray(note?.custom_details?.cassettes)
      ? note.custom_details.cassettes
          .map((c) => (typeof c?.note === 'string' ? c.note.trim() : ''))
          .filter(Boolean)
      : null;
    const combined = (fromConfig || fromCassettes || [])
      .map((line) => (typeof line === 'string' ? line.trim() : ''))
      .filter(Boolean);
    return combined.length > 0 ? combined : null;
  }, [note]);

  const letterText =
    note?.custom_details?.letter ||
    note?.custom_message ||
    `Miles mean nothing when someone means everything to you. Counting down until I see you again, ${recipientName}.`;

  const targetSlug = note?.slug || note?.custom_slug || note?.id || '';
  const resolvedReactUrl =
    reactUrl || (targetSlug ? `/p/${encodeURIComponent(targetSlug)}/react` : '');

  const fireDistanceCompleteOnce = useCallback(() => {
    if (gameCompleteRef.current) return;
    gameCompleteRef.current = true;
    trackGiftEvent('game_complete', {
      template: 'i-miss-you',
      game: 'distance_counter',
    });
  }, []);

  useEffect(() => {
    if (step === 5 && !reachedEndRef.current) {
      reachedEndRef.current = true;
      onReachEnd?.(true, () => {
        reachedEndRef.current = false;
        setStep(1);
      });
    }
  }, [step, onReachEnd]);

  const goToStep = useCallback((nextStep, sfxName = 'whoosh', hapticName = 'selection') => {
    try {
      playSfx(sfxName);
      triggerHaptic(hapticName);
    } catch {
      // Safe fallback
    }
    setStep(nextStep);
  }, []);

  const handleFinalEnd = useCallback(() => {
    try {
      triggerHaptic('success');
    } catch {
      // Safe fallback
    }
    if (onGoToReact) {
      onGoToReact();
      return;
    }
    if (resolvedReactUrl && !isPreview) {
      window.location.href = resolvedReactUrl;
      return;
    }
    onReachEnd?.(true, () => {
      reachedEndRef.current = false;
      setStep(1);
    });
  }, [isPreview, onGoToReact, onReachEnd, resolvedReactUrl]);

  const totalSteps = 5;
  const isSunrise = step === 5;

  const pinnedCtaStyle = isPreview
    ? {
        position: 'sticky',
        left: 'auto',
        transform: 'none',
        maxWidth: '100%',
        marginTop: 'auto',
        paddingBottom: 'calc(var(--lc-space-4) + var(--lc-safe-bottom))',
      }
    : undefined;

  const ctaConfig = useMemo(() => {
    if (step === 1) {
      return {
        label: 'Open the hearts I saved →',
        onClick: () => {
          fireDistanceCompleteOnce();
          goToStep(2);
        },
        note: null,
      };
    }
    if (step === 2) {
      return {
        label: 'Reveal our hidden moment →',
        onClick: () => goToStep(3, 'sparkle', 'selection'),
        note: 'Tap any heart above or continue anytime',
      };
    }
    if (step === 3) {
      return {
        label: 'Read my letter to you →',
        onClick: () => goToStep(4),
        note: null,
      };
    }
    if (step === 4) {
      return {
        label: 'Watch the sunrise together →',
        onClick: () => goToStep(5, 'sparkle', 'success'),
        note: null,
      };
    }
    return {
      label: 'Share your reaction 💌',
      onClick: handleFinalEnd,
      note: null,
    };
  }, [fireDistanceCompleteOnce, goToStep, handleFinalEnd, step]);

  const featuredScratchPhoto = photos[0] || null;
  const secondPhoto = photos[1] || photos[0] || null;

  return (
    <div
      className="lc-scene-shell"
      style={{
        minHeight: isPreview ? '100%' : '100dvh',
        background: isSunrise ? SUNRISE_BG : NIGHT_SKY_BG,
        transition: reducedMotion ? 'none' : 'background 700ms ease',
        paddingBottom: isPreview
          ? 'var(--lc-space-4)'
          : 'calc(var(--lc-space-12) + var(--lc-safe-bottom) + 84px)',
      }}
    >
      {/* Subtle night-sky stars (static / zero motion jank) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
          opacity: isSunrise ? 0.28 : 1,
          transition: reducedMotion ? 'none' : 'opacity 700ms ease',
        }}
      >
        {STAR_POINTS.map((star, idx) => (
          <span
            key={idx}
            style={{
              position: 'absolute',
              top: star.top,
              left: star.left,
              width: `${star.size}px`,
              height: `${star.size}px`,
              borderRadius: '999px',
              background: '#F6D98B',
              opacity: star.opacity,
              boxShadow: '0 0 6px rgba(246, 217, 139, 0.5)',
            }}
          />
        ))}
      </div>

      <ExperienceAudioToggle accentColor={meta.accent} />

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          width: '100%',
        }}
      >
        {/* Minimal Progress Dots */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            marginBottom: '18px',
          }}
        >
          <ProgressDots total={totalSteps} current={step - 1} />
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <DistanceCounterStage
              key="missyou-distance"
              recipientName={recipientName}
              distanceKm={distanceKm}
              reducedMotion={reducedMotion}
              onCounterComplete={fireDistanceCompleteOnce}
            />
          )}

          {step === 2 && (
            <motion.section
              key="missyou-hearts"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: reducedMotion ? 0 : 0.28 }}
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <div style={{ textAlign: 'center' }}>
                <SceneHeadline
                  as="h2"
                  before="Little notes I"
                  accent="kept"
                  after="for you"
                />
                <p style={subtextStyle}>
                  Tap each heart to open a memory across the miles.
                </p>
              </div>

              <StepCard style={{ padding: '20px 16px' }}>
                <TapToRelease
                  template="i-miss-you"
                  type="heart"
                  photos={photos}
                  reasonLines={reasonLines}
                  count={Math.max(3, Math.min(5, photos.length || 3))}
                  title=""
                  subtitle=""
                  nextLabel="Next Heart"
                  completeLabel="Open Keepsake"
                  onItemRevealed={(item) => {
                    if (item?.kind === 'photo' && item?.url) {
                      setReleasedPhoto({ url: item.url, caption: item.caption });
                    }
                  }}
                  onComplete={() => goToStep(3, 'sparkle', 'selection')}
                />
              </StepCard>

              <PolaroidPhoto
                src={releasedPhoto?.url || secondPhoto?.url || null}
                caption={
                  releasedPhoto?.caption ||
                  secondPhoto?.caption ||
                  'Same sky, different window'
                }
                rotation={-2}
                fallbackText="Same sky, different window"
                style={{ maxWidth: '220px' }}
              />
            </motion.section>
          )}

          {step === 3 && (
            <motion.section
              key="missyou-scratch"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: reducedMotion ? 0 : 0.28 }}
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <div style={{ textAlign: 'center' }}>
                <SceneHeadline
                  as="h2"
                  before="Scratch to reveal our"
                  accent="moment"
                />
                <p style={subtextStyle}>
                  {featuredScratchPhoto
                    ? 'Swipe across the foil to uncover a photo I miss.'
                    : 'Swipe across the foil to uncover a quiet reminder.'}
                </p>
              </div>

              <StepCard style={{ padding: '18px 16px' }}>
                <ScratchReveal
                  template="i-miss-you"
                  imageUrl={null}
                  foilLabel="Scratch to reveal"
                  foilSublabel="Rub gently with your finger"
                  foilColors={['#4A1E52', '#7B2D8B', '#E9B44C']}
                  height="316px"
                  borderRadius="18px"
                  accentColor="#E9B44C"
                >
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '16px',
                      background:
                        'radial-gradient(circle at 50% 30%, #3E2158 0%, #2A1230 100%)',
                    }}
                  >
                    <PolaroidPhoto
                      src={featuredScratchPhoto?.url || null}
                      caption={
                        featuredScratchPhoto?.caption ||
                        `Always thinking of you, ${recipientName}`
                      }
                      rotation={2}
                      fallbackText="You are my favourite thought tonight"
                      style={{ maxWidth: '210px' }}
                    />
                  </div>
                </ScratchReveal>
              </StepCard>
            </motion.section>
          )}

          {step === 4 && (
            <motion.section
              key="missyou-letter"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: reducedMotion ? 0 : 0.28 }}
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <div style={{ textAlign: 'center' }}>
                <SceneHeadline
                  as="h2"
                  before="A letter for"
                  accent="tonight"
                />
                <p style={subtextStyle}>
                  Tap the paper anytime to read the whole note.
                </p>
              </div>

              <TypewriterLetter
                template="i-miss-you"
                greeting={`Dearest ${recipientName},`}
                message={letterText}
                signOff="Always with you,"
                senderName={showSenderName ? senderName || 'Me' : ''}
                minHeight="240px"
                maxHeight="380px"
              />
            </motion.section>
          )}

          {step === 5 && (
            <SunriseFinaleStage
              key="missyou-final"
              recipientName={recipientName}
              photo={featuredScratchPhoto}
              reducedMotion={reducedMotion}
            />
          )}
        </AnimatePresence>
      </div>

      <PinnedCTA
        label={ctaConfig.label}
        onClick={ctaConfig.onClick}
        note={ctaConfig.note}
        style={pinnedCtaStyle}
      />
    </div>
  );
}

/* ── STAGE 1: Opening + Animated Distance Counter (sender-entered km only) ── */
function DistanceCounterStage({
  recipientName,
  distanceKm,
  reducedMotion,
  onCounterComplete,
}) {
  const hasDistance = typeof distanceKm === 'number' && distanceKm > 0;
  const [displayKm, setDisplayKm] = useState(
    hasDistance && reducedMotion ? distanceKm : 0
  );

  useEffect(() => {
    if (!hasDistance) {
      onCounterComplete?.();
      return;
    }
    if (reducedMotion) {
      setDisplayKm(distanceKm);
      onCounterComplete?.();
      return;
    }

    const durationMs = 1500;
    const startTime =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    let rafId = null;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayKm(Math.round(eased * distanceKm));

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayKm(distanceKm);
        onCounterComplete?.();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [distanceKm, hasDistance, onCounterComplete, reducedMotion]);

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
      transition={{ duration: reducedMotion ? 0 : 0.32 }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: '18px',
        paddingTop: '12px',
      }}
    >
      <p
        style={{
          margin: 0,
          fontSize: '0.78rem',
          fontWeight: 600,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          color: 'var(--lc-gold-soft)',
        }}
      >
        Across the night sky
      </p>

      <div>
        <SceneHeadline
          as="h1"
          before="I still"
          accent="miss"
          after="you tonight"
        />
        <span
          className="lc-name-artwork"
          style={{ marginTop: '10px' }}
        >
          {recipientName}
        </span>
      </div>

      <StepCard style={{ width: '100%', padding: '22px 18px' }}>
        <svg
          viewBox="0 0 280 62"
          aria-hidden="true"
          style={{ width: '100%', height: '62px', display: 'block', marginBottom: '12px' }}
        >
          <path
            d="M 24 48 Q 140 -6 256 48"
            fill="none"
            stroke="#E9B44C"
            strokeWidth="2"
            strokeDasharray="6 6"
            opacity="0.7"
          />
          <circle cx="24" cy="48" r="5.5" fill="#E5487A" />
          <circle cx="256" cy="48" r="5.5" fill="#E9B44C" />
          <circle cx="140" cy="18" r="9" fill="rgba(246, 217, 139, 0.16)" />
          <text x="140" y="23" textAnchor="middle" fontSize="14">
            🌙
          </text>
        </svg>

        {hasDistance ? (
          <>
            <div
              aria-live="polite"
              style={{
                fontSize: 'clamp(1.65rem, 7vw, 2.2rem)',
                fontWeight: 800,
                color: 'var(--lc-gold)',
                letterSpacing: '-0.02em',
                lineHeight: 1.15,
              }}
            >
              {displayKm.toLocaleString()} km apart
            </div>
            <p
              style={{
                margin: '10px 0 0',
                fontSize: '0.94rem',
                color: 'var(--lc-cream)',
                opacity: 0.9,
              }}
            >
              0 seconds apart in my heart.
            </p>
          </>
        ) : (
          <>
            <div
              style={{
                fontSize: '1.25rem',
                fontWeight: 700,
                color: 'var(--lc-gold)',
                lineHeight: 1.3,
              }}
            >
              Miles apart, close at heart
            </div>
            <p
              style={{
                margin: '8px 0 0',
                fontSize: '0.92rem',
                color: 'var(--lc-muted)',
              }}
            >
              Different places, same sky tonight.
            </p>
          </>
        )}
      </StepCard>
    </motion.section>
  );
}

/* ── STAGE 5: Sunrise Finale ── */
function SunriseFinaleStage({ recipientName, photo, reducedMotion }) {
  const [reaction, setReaction] = useState(null);

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.4 }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: '16px',
        paddingTop: '8px',
      }}
    >
      {/* Sunrise horizon arc */}
      <svg
        viewBox="0 0 220 82"
        aria-hidden="true"
        style={{ width: '100%', maxWidth: '220px', height: '82px', display: 'block' }}
      >
        <defs>
          <radialGradient id="lcSunriseGlow" cx="50%" cy="85%" r="60%">
            <stop offset="0%" stopColor="#F6D98B" stopOpacity="0.95" />
            <stop offset="48%" stopColor="#E9B44C" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#E5487A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="110" cy="70" r="64" fill="url(#lcSunriseGlow)" />
        <path
          d="M 74 70 A 36 36 0 0 1 146 70"
          fill="#E9B44C"
          opacity="0.92"
        />
        <line
          x1="18"
          y1="70"
          x2="202"
          y2="70"
          stroke="rgba(246, 217, 139, 0.55)"
          strokeWidth="1.5"
        />
      </svg>

      <div>
        <SceneHeadline
          as="h2"
          before="Until the next"
          accent="sunrise"
        />
        <span
          className="lc-name-artwork"
          style={{ marginTop: '6px', fontSize: 'clamp(2rem, 9.5vw, 3rem)' }}
        >
          {recipientName}
        </span>
      </div>

      <p style={subtextStyle}>
        Always close, no matter how far the map says we are.
      </p>

      <PolaroidPhoto
        src={photo?.url || null}
        caption={photo?.caption || 'Counting the days until I see you'}
        rotation={-1.5}
        fallbackText="Counting the days until I see you"
        style={{ maxWidth: '205px' }}
      />

      <div
        role="group"
        aria-label="Send a feeling back"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          justifyContent: 'center',
          marginTop: '4px',
        }}
      >
        {[
          { id: 'hug', label: 'Sending a hug 🫂' },
          { id: 'counting', label: 'Counting the days' },
          { id: 'miss', label: 'I miss you more' },
        ].map((btn) => {
          const selected = reaction === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                setReaction(btn.id);
                try {
                  playSfx('sparkle');
                  triggerHaptic('success');
                } catch {
                  // Safe fallback
                }
              }}
              aria-pressed={selected}
              style={{
                minHeight: '44px',
                padding: '0 16px',
                borderRadius: '999px',
                border: selected
                  ? '1px solid var(--lc-gold)'
                  : '1px solid var(--lc-border)',
                background: selected
                  ? 'rgba(233, 180, 76, 0.2)'
                  : 'rgba(255, 246, 236, 0.08)',
                color: selected ? 'var(--lc-gold-soft)' : 'var(--lc-cream)',
                fontSize: '0.86rem',
                fontWeight: 500,
                cursor: 'pointer',
                touchAction: 'manipulation',
              }}
            >
              {btn.label}
            </button>
          );
        })}
      </div>

      {reaction && (
        <p
          style={{
            margin: 0,
            fontSize: '0.84rem',
            fontWeight: 600,
            color: 'var(--lc-gold-soft)',
          }}
        >
          Saved in their heart ✨
        </p>
      )}
    </motion.section>
  );
}

const subtextStyle = {
  margin: '8px auto 0',
  maxWidth: '300px',
  fontSize: '0.92rem',
  lineHeight: 1.45,
  color: 'var(--lc-muted)',
};
