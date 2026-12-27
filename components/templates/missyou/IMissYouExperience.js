'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playSfx } from '@/lib/sfx';
import { triggerHaptic } from '@/lib/haptics';
import { trackGiftEvent } from '@/lib/analytics';
import { getTemplateMechanicsMeta, truncateDisplayName } from '@/lib/mechanics-config';
import { BUBU_MEMES, BubuSticker, ReactionMemeStrip } from '../common/MemeStickers';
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
  const numeric = typeof rawValue === 'number'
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

/* ─────────────────────────────────────────────────────────
   I MISS YOU EXPERIENCE (v2)
   Steps:
   1. Animated Distance Counter (never uses browser geolocation!)
   2. Heart Reveals (TapToRelease, type='heart' -> photos/reasons)
   3. Main Photo Scratch Reveal (ScratchReveal + Tap fallback)
   4. Personal Letter (TypewriterLetter + Tap to read all)
   5. Final Hug & Reaction Screen -> triggers onReachEnd(true)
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
  const reachedEndRef = useRef(false);
  const gameCompleteRef = useRef(false);

  const recipientName = truncateDisplayName(note?.recipient_name || 'My Favorite Person');
  const senderName = truncateDisplayName(
    note?.sender_name || note?.custom_details?.sender_name || ''
  );
  const showSenderName = note?.mechanicConfig?.showSenderName !== false;

  // Strictly read sender-entered distance from note.mechanicConfig?.distanceKm (never geolocation)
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

  const handleFinalEnd = () => {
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
  };

  const totalSteps = 5;

  return (
    <div
      style={{
        minHeight: isPreview ? '100%' : '100dvh',
        width: '100%',
        background: meta.bgGradient,
        color: meta.ink,
        fontFamily: "var(--font-inter), 'Inter', system-ui, -apple-system, sans-serif",
        position: 'relative',
        overflowX: 'hidden',
        padding: '20px 16px 40px',
        boxSizing: 'border-box',
      }}
    >
      <ExperienceAudioToggle accentColor={meta.accent} />

      <div
        style={{
          width: '100%',
          maxWidth: '430px',
          minWidth: 0,
          margin: '0 auto',
          position: 'relative',
          zIndex: 2,
        }}
      >
        {/* Step Progress Indicator */}
        <div
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-label="I miss you surprise progress"
          style={{
            display: 'flex',
            gap: '6px',
            marginBottom: '20px',
          }}
        >
          {Array.from({ length: totalSteps }, (_, idx) => {
            const stepNum = idx + 1;
            const active = stepNum <= step;
            return (
              <div
                key={stepNum}
                style={{
                  flex: 1,
                  height: '5px',
                  borderRadius: '999px',
                  background: active ? meta.accent : 'rgba(79, 70, 229, 0.16)',
                  transition: reducedMotion ? 'none' : 'background-color 280ms ease',
                }}
              />
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <DistanceCounterStage
              key="missyou-distance"
              recipientName={recipientName}
              distanceKm={distanceKm}
              meta={meta}
              reducedMotion={reducedMotion}
              onCounterComplete={fireDistanceCompleteOnce}
              onNext={() => {
                fireDistanceCompleteOnce();
                try {
                  playSfx('whoosh');
                  triggerHaptic('selection');
                } catch {
                  // Safe fallback
                }
                setStep(2);
              }}
            />
          )}

          {step === 2 && (
            <motion.section
              key="missyou-hearts"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: reducedMotion ? 0 : 0.28 }}
              style={cardStyle(meta)}
            >
              <div style={{ textAlign: 'center', marginBottom: '12px' }}>
                <span style={badgeStyle(meta)}>💙 Across the miles</span>
                <h2 style={headingStyle(meta)}>Little notes I kept for you</h2>
              </div>

              <TapToRelease
                template="i-miss-you"
                type="heart"
                photos={photos}
                reasonLines={reasonLines}
                count={Math.max(3, Math.min(5, photos.length || 3))}
                title="Tap each heart"
                subtitle="Open memories and reasons I miss you"
                nextLabel="Next Heart"
                completeLabel="Open Keepsake"
                onComplete={() => {
                  try {
                    playSfx('sparkle');
                  } catch {
                    // Safe fallback
                  }
                  setStep(3);
                }}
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
              style={cardStyle(meta)}
            >
              <div style={{ textAlign: 'center', marginBottom: '14px' }}>
                <span style={badgeStyle(meta)}>🌙 Hidden Memory</span>
                <h2 style={headingStyle(meta)}>Scratch to reveal our moment</h2>
                <p style={subtextStyle(meta)}>
                  {photos.length > 0
                    ? 'Swipe across the foil to uncover a photo I miss.'
                    : 'Swipe across the foil to uncover a quiet reminder.'}
                </p>
              </div>

              <ScratchReveal
                template="i-miss-you"
                imageUrl={photos[0]?.url || null}
                photoAlt={photos[0]?.caption || `Memory with ${recipientName}`}
                text={`No matter how many miles lie between us, ${recipientName}, you are always my favourite thought.`}
                foilLabel="Scratch to reveal"
                foilSublabel="Rub gently with your finger"
                foilColors={['#4f46e5', '#38bdf8', '#6366f1']}
                height="270px"
                borderRadius="18px"
              />

              <button
                type="button"
                onClick={() => {
                  try {
                    playSfx('whoosh');
                    triggerHaptic('selection');
                  } catch {
                    // Safe fallback
                  }
                  setStep(4);
                }}
                style={primaryButtonStyle(meta)}
              >
                Read my letter to you →
              </button>
            </motion.section>
          )}

          {step === 4 && (
            <motion.section
              key="missyou-letter"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: reducedMotion ? 0 : 0.28 }}
              style={cardStyle(meta)}
            >
              <div style={{ textAlign: 'center', marginBottom: '14px' }}>
                <span style={badgeStyle(meta)}>💌 Across the miles</span>
                <h2 style={headingStyle(meta)}>A letter for tonight</h2>
              </div>

              <TypewriterLetter
                template="i-miss-you"
                greeting={`Dearest ${recipientName},`}
                message={letterText}
                signOff="Always with you,"
                senderName={showSenderName ? senderName || 'Me' : ''}
                minHeight="220px"
                maxHeight="360px"
              />

              <button
                type="button"
                onClick={() => {
                  try {
                    playSfx('sparkle');
                    triggerHaptic('success');
                  } catch {
                    // Safe fallback
                  }
                  setStep(5);
                }}
                style={primaryButtonStyle(meta)}
              >
                Send a hug back 🫂
              </button>
            </motion.section>
          )}

          {step === 5 && (
            <FinalReactionStage
              key="missyou-final"
              recipientName={recipientName}
              meta={meta}
              reducedMotion={reducedMotion}
              onEnd={handleFinalEnd}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ── STAGE 1: Animated Distance Counter (NO geolocation!) ── */
function DistanceCounterStage({
  recipientName,
  distanceKm,
  meta,
  reducedMotion,
  onCounterComplete,
  onNext,
}) {
  const hasDistance = typeof distanceKm === 'number' && distanceKm > 0;
  const [displayKm, setDisplayKm] = useState(hasDistance && reducedMotion ? distanceKm : 0);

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
    const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let rafId = null;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Ease-out cubic for natural deceleration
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
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
      transition={{ duration: reducedMotion ? 0 : 0.28 }}
      style={{ ...cardStyle(meta), textAlign: 'center' }}
    >
      <span style={badgeStyle(meta)}>🌙 Thinking of you</span>

      <div style={{ margin: '12px 0 8px' }}>
        <BubuSticker
          src={BUBU_MEMES.waitingByWindow}
          caption="Counting the miles..."
          size={88}
          loading="eager"
        />
      </div>

      <h1
        style={{
          margin: '4px 0 6px',
          fontSize: 'clamp(1.5rem, 6vw, 1.9rem)',
          fontWeight: 800,
          color: meta.ink,
          lineHeight: 1.2,
        }}
      >
        For {recipientName}
      </h1>

      {/* Distance Counter Box */}
      <div
        style={{
          margin: '16px 0',
          padding: '20px 14px',
          borderRadius: '18px',
          background: 'linear-gradient(160deg, rgba(79,70,229,0.08) 0%, rgba(56,189,248,0.12) 100%)',
          border: `1px solid ${meta.border}`,
        }}
      >
        <svg
          viewBox="0 0 280 56"
          aria-hidden="true"
          style={{ width: '100%', height: '56px', display: 'block', marginBottom: '10px' }}
        >
          <path
            d="M 24 44 Q 140 -6 256 44"
            fill="none"
            stroke={meta.accent}
            strokeWidth="2.5"
            strokeDasharray="6 5"
            opacity="0.55"
          />
          <circle cx="24" cy="44" r="6" fill={meta.accent} />
          <circle cx="256" cy="44" r="6" fill={meta.accentSecondary} />
          <text x="140" y="20" textAnchor="middle" fontSize="16">🌙</text>
        </svg>

        {hasDistance ? (
          <>
            <div
              aria-live="polite"
              style={{
                fontSize: 'clamp(1.5rem, 6.5vw, 2rem)',
                fontWeight: 900,
                color: meta.accent,
                letterSpacing: '-0.02em',
                lineHeight: 1.2,
              }}
            >
              0 km → {displayKm.toLocaleString()} km apart
            </div>
            <p
              style={{
                margin: '8px 0 0',
                fontSize: '0.95rem',
                fontWeight: 600,
                color: meta.ink,
              }}
            >
              0 seconds apart in my heart
            </p>
          </>
        ) : (
          <>
            <div
              style={{
                fontSize: '1.2rem',
                fontWeight: 800,
                color: meta.accent,
                lineHeight: 1.3,
              }}
            >
              Miles apart, 0 seconds apart in my heart
            </div>
            <p
              style={{
                margin: '8px 0 0',
                fontSize: '0.9rem',
                color: meta.mutedInk,
              }}
            >
              Different places, same sky tonight.
            </p>
          </>
        )}
      </div>

      <button type="button" onClick={onNext} style={primaryButtonStyle(meta)}>
        Open the hearts I saved for you →
      </button>
    </motion.section>
  );
}

/* ── STAGE 5: Final Hug & Reaction Screen ── */
function FinalReactionStage({ recipientName, meta, reducedMotion, onEnd }) {
  const [reaction, setReaction] = useState(null);

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.3 }}
      style={{ ...cardStyle(meta), textAlign: 'center' }}
    >
      <div style={{ marginBottom: '10px' }}>
        <BubuSticker
          src={BUBU_MEMES.longDistanceHug}
          caption="Sending the warmest hug 🫂"
          size={98}
          loading="eager"
        />
      </div>

      <h2 style={headingStyle(meta)}>Always close, {recipientName}</h2>
      <p style={subtextStyle(meta)}>
        Pick a quick feeling or share your reaction below.
      </p>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          justifyContent: 'center',
          marginBottom: '14px',
        }}
      >
        {[
          { id: 'hug', label: 'Sending a hug back 🫂' },
          { id: 'counting', label: 'Counting the days' },
          { id: 'miss', label: 'I miss you more 💙' },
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
              style={{
                minHeight: '44px',
                padding: '10px 14px',
                borderRadius: '999px',
                border: selected ? `1.5px solid ${meta.accent}` : `1px solid ${meta.border}`,
                background: selected ? 'rgba(79, 70, 229, 0.12)' : '#ffffff',
                color: meta.ink,
                fontSize: '0.85rem',
                fontWeight: 600,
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
        <p style={{ margin: '0 0 10px', fontSize: '0.85rem', fontWeight: 700, color: meta.accent }}>
          Saved in their heart ✨
        </p>
      )}

      <div style={{ margin: '10px 0' }}>
        <ReactionMemeStrip mood="missyou" size={64} />
      </div>

      <button
        type="button"
        id="missyou-final-wrap-btn"
        onClick={() => {
          try {
            triggerHaptic('success');
          } catch {
            // Safe fallback
          }
          onEnd?.();
        }}
        style={primaryButtonStyle(meta)}
      >
        Share your reaction 💌
      </button>
    </motion.section>
  );
}

/* ── Shared styling helpers (320px–430px mobile-first) ── */
function cardStyle(meta) {
  return {
    background: 'rgba(255, 255, 255, 0.92)',
    border: `1px solid ${meta.border}`,
    borderRadius: '24px',
    padding: '22px 18px',
    boxShadow: '0 18px 40px -22px rgba(49, 46, 129, 0.25)',
    boxSizing: 'border-box',
  };
}

function badgeStyle(meta) {
  return {
    display: 'inline-block',
    padding: '5px 12px',
    borderRadius: '999px',
    fontSize: '0.75rem',
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: meta.mutedInk,
    background: 'rgba(79, 70, 229, 0.1)',
    border: `1px solid ${meta.border}`,
  };
}

function headingStyle(meta) {
  return {
    margin: '10px 0 4px',
    fontSize: '1.3rem',
    fontWeight: 800,
    color: meta.ink,
    lineHeight: 1.25,
  };
}

function subtextStyle(meta) {
  return {
    margin: '0 0 14px',
    fontSize: '0.9rem',
    color: meta.mutedInk,
    lineHeight: 1.45,
  };
}

function primaryButtonStyle(meta) {
  return {
    width: '100%',
    minHeight: '48px',
    marginTop: '16px',
    padding: '12px 20px',
    borderRadius: '999px',
    border: 'none',
    background: `linear-gradient(135deg, ${meta.accent}, ${meta.accentSecondary})`,
    color: '#ffffff',
    fontSize: '0.98rem',
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 10px 20px -10px rgba(79, 70, 229, 0.45)',
    touchAction: 'manipulation',
  };
}
