'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playSfx } from '@/lib/sfx';
import { triggerHaptic } from '@/lib/haptics';
import { trackGiftEvent } from '@/lib/analytics';
import { getTemplateMechanicsMeta, truncateDisplayName } from '@/lib/mechanics-config';
import { BUBU_MEMES, BubuSticker, ReactionMemeStrip } from '../common/MemeStickers';
import ExperienceAudioToggle from '../common/ExperienceAudioToggle';
import ConfettiOverlay from '../common/ConfettiOverlay';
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
        return { url: p.trim(), caption: `Birthday memory #${idx + 1}` };
      }
      if (p && typeof p === 'object') {
        const url = (p.url || p.secure_url || '').trim();
        if (url) {
          return { url, caption: p.caption || `Birthday memory #${idx + 1}` };
        }
      }
      return null;
    })
    .filter(Boolean);
}

/* ─────────────────────────────────────────────────────────
   BIRTHDAY EXPERIENCE (v2)
   Steps:
   1. 5 Floating Balloons (TapToRelease, type='balloon')
   2. Birthday Cake & Candles ("Make a wish" -> blow candles + confetti)
   3. Main Photo Scratch Reveal (ScratchReveal + Tap fallback)
   4. Personal Letter (TypewriterLetter + Tap to read all)
   5. Final Celebration -> triggers onReachEnd(true)
───────────────────────────────────────────────────────── */
export default function BirthdayExperience({
  note,
  isPreview = false,
  onReachEnd,
  onGoToReact,
  reactUrl,
}) {
  const meta = getTemplateMechanicsMeta('birthday');
  const reducedMotion = usePrefersReducedMotion();
  const [step, setStep] = useState(1);
  const reachedEndRef = useRef(false);
  const gameCompleteRef = useRef(false);

  const name = truncateDisplayName(note?.recipient_name || 'Birthday Star');
  const senderName = truncateDisplayName(
    note?.sender_name || note?.custom_details?.sender_name || ''
  );
  const showSenderName = note?.mechanicConfig?.showSenderName !== false;
  const turningAge = note?.custom_details?.turning_age || '';
  const letter =
    note?.custom_details?.letter ||
    note?.custom_message ||
    `Happy Birthday, ${name}! Wishing you laughter, good health, and a year full of moments that make you smile.`;

  const photos = useMemo(() => extractPhotos(note), [note]);

  const reasonLines = useMemo(() => {
    const fromConfig = Array.isArray(note?.mechanicConfig?.reasonLines)
      ? note.mechanicConfig.reasonLines
      : null;
    const fromLegacy = Array.isArray(note?.custom_details?.balloon_messages)
      ? note.custom_details.balloon_messages
      : null;
    const combined = (fromConfig || fromLegacy || [])
      .map((line) => (typeof line === 'string' ? line.trim() : ''))
      .filter(Boolean);
    return combined.length > 0 ? combined : null;
  }, [note]);

  const targetSlug = note?.slug || note?.custom_slug || note?.id || '';
  const resolvedReactUrl =
    reactUrl || (targetSlug ? `/p/${encodeURIComponent(targetSlug)}/react` : '');

  const fireGameCompleteOnce = useCallback(() => {
    if (gameCompleteRef.current) return;
    gameCompleteRef.current = true;
    trackGiftEvent('game_complete', {
      template: 'birthday',
      game: 'balloons_and_cake',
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
          aria-label="Birthday surprise progress"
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
                  background: active ? meta.accent : 'rgba(180, 83, 9, 0.18)',
                  transition: reducedMotion ? 'none' : 'background-color 280ms ease',
                }}
              />
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.section
              key="bday-balloons"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: reducedMotion ? 0 : 0.28 }}
              style={cardStyle(meta)}
            >
              <div style={{ textAlign: 'center', marginBottom: '12px' }}>
                <span style={badgeStyle(meta)}>🎂 Birthday Bash</span>
                <h1
                  style={{
                    margin: '10px 0 4px',
                    fontSize: 'clamp(1.5rem, 6vw, 1.95rem)',
                    fontWeight: 800,
                    color: meta.ink,
                    lineHeight: 1.2,
                  }}
                >
                  Happy Birthday, {name}!
                </h1>
                {turningAge ? (
                  <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: meta.mutedInk, fontWeight: 600 }}>
                    Cheers to turning {turningAge} ✨
                  </p>
                ) : null}
                <div style={{ marginTop: '10px' }}>
                  <BubuSticker
                    src={BUBU_MEMES.birthdayDance}
                    size={76}
                    loading="eager"
                  />
                </div>
              </div>

              <TapToRelease
                template="birthday"
                type="balloon"
                count={5}
                photos={photos}
                reasonLines={reasonLines}
                title="Pop all 5 balloons 🎈"
                subtitle="Each balloon holds a photo or birthday note"
                nextLabel="Pop Next"
                completeLabel="Light the Cake"
                onComplete={() => {
                  try {
                    playSfx('fanfare');
                  } catch {
                    // Safe fallback
                  }
                  setStep(2);
                }}
              />
            </motion.section>
          )}

          {step === 2 && (
            <CakeWishStage
              key="bday-cake"
              name={name}
              meta={meta}
              reducedMotion={reducedMotion}
              onWishMade={fireGameCompleteOnce}
              onNext={() => setStep(3)}
            />
          )}

          {step === 3 && (
            <motion.section
              key="bday-scratch"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: reducedMotion ? 0 : 0.28 }}
              style={cardStyle(meta)}
            >
              <div style={{ textAlign: 'center', marginBottom: '14px' }}>
                <span style={badgeStyle(meta)}>✨ Hidden Surprise</span>
                <h2 style={headingStyle(meta)}>Scratch to reveal your keepsake</h2>
                <p style={subtextStyle(meta)}>
                  {photos.length > 0
                    ? 'Swipe across the foil to uncover your birthday photo.'
                    : 'Swipe across the foil to uncover a special birthday wish.'}
                </p>
              </div>

              <ScratchReveal
                template="birthday"
                imageUrl={photos[0]?.url || null}
                photoAlt={photos[0]?.caption || `Birthday memory for ${name}`}
                text={`To ${name}: May every wish you made today find its way to you this year.`}
                foilLabel="Scratch for your gift"
                foilSublabel="Rub gently with your finger"
                foilColors={['#f59e0b', '#ec4899', '#d97706']}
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
                Read your birthday letter →
              </button>
            </motion.section>
          )}

          {step === 4 && (
            <motion.section
              key="bday-letter"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: reducedMotion ? 0 : 0.28 }}
              style={cardStyle(meta)}
            >
              <div style={{ textAlign: 'center', marginBottom: '14px' }}>
                <span style={badgeStyle(meta)}>💌 From the heart</span>
                <h2 style={headingStyle(meta)}>A note for your new year</h2>
              </div>

              <TypewriterLetter
                template="birthday"
                greeting={`Happy Birthday, ${name}!`}
                message={letter}
                signOff="With birthday love,"
                senderName={showSenderName ? senderName || 'Someone who loves you' : ''}
                minHeight="220px"
                maxHeight="360px"
              />

              <button
                type="button"
                onClick={() => {
                  try {
                    playSfx('fanfare');
                    triggerHaptic('success');
                  } catch {
                    // Safe fallback
                  }
                  setStep(5);
                }}
                style={primaryButtonStyle(meta)}
              >
                Finish celebration 🎉
              </button>
            </motion.section>
          )}

          {step === 5 && (
            <motion.section
              key="bday-final"
              initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.3 }}
              style={{ ...cardStyle(meta), textAlign: 'center', overflow: 'hidden', position: 'relative' }}
            >
              <ConfettiOverlay
                active
                mode="confetti"
                colors={['#f59e0b', '#ec4899', '#fbbf24', '#38bdf8', '#4ade80']}
                count={reducedMotion ? 10 : 32}
              />

              <div style={{ position: 'relative', zIndex: 2 }}>
                <div style={{ marginBottom: '10px' }}>
                  <BubuSticker
                    src={BUBU_MEMES.birthdayConfetti}
                    caption="Happy Birthday!!"
                    size={104}
                    loading="eager"
                  />
                </div>

                <h2
                  style={{
                    margin: '0 0 6px',
                    fontSize: 'clamp(1.65rem, 6vw, 2.1rem)',
                    fontWeight: 800,
                    color: meta.ink,
                  }}
                >
                  Happy Birthday, {name}!
                </h2>

                {turningAge ? (
                  <p style={{ margin: '0 0 12px', fontSize: '0.95rem', color: meta.mutedInk, fontWeight: 600 }}>
                    Here is to {turningAge} wonderful years ahead.
                  </p>
                ) : (
                  <p style={{ margin: '0 0 12px', fontSize: '0.95rem', color: meta.mutedInk, fontWeight: 600 }}>
                    May this year be your happiest one yet.
                  </p>
                )}

                <div style={{ margin: '12px 0' }}>
                  <ReactionMemeStrip mood="party" size={64} />
                </div>

                <button
                  type="button"
                  id="birthday-final-wrap-btn"
                  onClick={() => {
                    try {
                      triggerHaptic('success');
                    } catch {
                      // Safe fallback
                    }
                    handleFinalEnd();
                  }}
                  style={primaryButtonStyle(meta)}
                >
                  Share your reaction 💌
                </button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ── STAGE 2: Interactive Birthday Cake & Candles ── */
function CakeWishStage({ name, meta, reducedMotion, onWishMade, onNext }) {
  const [candlesOut, setCandlesOut] = useState(false);

  const handleBlowCandles = () => {
    if (candlesOut) return;
    setCandlesOut(true);
    try {
      playSfx('candleBlow');
      setTimeout(() => playSfx('sparkle'), 220);
      triggerHaptic('success');
    } catch {
      // Safe fallback
    }
    onWishMade?.();
  };

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
      transition={{ duration: reducedMotion ? 0 : 0.28 }}
      style={{ ...cardStyle(meta), textAlign: 'center', position: 'relative', overflow: 'hidden' }}
    >
      <ConfettiOverlay
        active={candlesOut}
        mode="confetti"
        colors={['#f59e0b', '#ec4899', '#fbbf24', '#f43f5e', '#38bdf8']}
        count={reducedMotion ? 10 : 36}
      />

      <div style={{ position: 'relative', zIndex: 2 }}>
        <span style={badgeStyle(meta)}>🕯️ Make a Wish</span>
        <h2 style={headingStyle(meta)}>Close your eyes, {name}</h2>
        <p style={subtextStyle(meta)}>
          {candlesOut
            ? 'Your wish is on its way! May it come true.'
            : 'Tap “Make a wish” to blow out the candles.'}
        </p>

        {/* Birthday Cake SVG with 3 Animated Candles */}
        <div style={{ display: 'flex', justifyContent: 'center', margin: '18px 0' }}>
          <svg
            width="220"
            height="190"
            viewBox="0 0 220 190"
            role="img"
            aria-label={candlesOut ? 'Birthday cake with blown-out candles' : 'Birthday cake with lit candles'}
          >
            {/* Candles */}
            {[72, 110, 148].map((cx, i) => (
              <g key={cx}>
                {/* Candle body */}
                <rect x={cx - 6} y="56" width="12" height="36" rx="4" fill={i === 1 ? '#ec4899' : '#fbbf24'} />
                <rect x={cx - 6} y="66" width="12" height="5" fill="#fff7ed" opacity="0.65" />
                <rect x={cx - 6} y="78" width="12" height="5" fill="#fff7ed" opacity="0.65" />
                {/* Wick */}
                <line x1={cx} y1="56" x2={cx} y2="48" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
                {/* Flame */}
                <motion.g
                  initial={false}
                  animate={
                    candlesOut
                      ? { opacity: 0, scale: 0.4, y: -10 }
                      : reducedMotion
                        ? { opacity: 1, scale: 1, y: 0 }
                        : { opacity: [0.92, 1, 0.9], scale: [1, 1.08, 0.96], y: [0, -2, 0] }
                  }
                  transition={
                    candlesOut
                      ? { duration: reducedMotion ? 0 : 0.45, ease: 'easeOut' }
                      : { duration: 1.1 + i * 0.15, repeat: Infinity, ease: 'easeInOut' }
                  }
                  style={{ transformOrigin: `${cx}px 44px` }}
                >
                  <path
                    d={`M${cx} 24 C${cx + 8} 36 ${cx + 9} 46 ${cx} 50 C${cx - 9} 46 ${cx - 8} 36 ${cx} 24 Z`}
                    fill="#f97316"
                  />
                  <path
                    d={`M${cx} 33 C${cx + 4} 39 ${cx + 4} 45 ${cx} 47 C${cx - 4} 45 ${cx - 4} 39 ${cx} 33 Z`}
                    fill="#fef08a"
                  />
                </motion.g>
                {/* Smoke puff after blowing out */}
                {candlesOut && !reducedMotion && (
                  <motion.circle
                    cx={cx}
                    cy={46}
                    r={5}
                    fill="#cbd5e1"
                    initial={{ opacity: 0.75, y: 0, scale: 0.8 }}
                    animate={{ opacity: 0, y: -24, scale: 2 }}
                    transition={{ duration: 0.9, delay: i * 0.08, ease: 'easeOut' }}
                  />
                )}
              </g>
            ))}

            {/* Top frosting tier */}
            <rect x="44" y="88" width="132" height="36" rx="14" fill="#fde68a" />
            <path
              d="M44 102 Q58 118 72 102 T100 102 T128 102 T156 102 T176 102 L176 92 Q176 86 162 86 L58 86 Q44 86 44 92 Z"
              fill="#fff7ed"
            />

            {/* Bottom cake tier */}
            <rect x="28" y="120" width="164" height="48" rx="16" fill="#f59e0b" />
            <path
              d="M28 134 Q46 150 64 134 T100 134 T136 134 T172 134 T192 134 L192 124 Q192 118 176 118 L44 118 Q28 118 28 124 Z"
              fill="#fce7f3"
            />

            {/* Cake sprinkles */}
            <circle cx="70" cy="150" r="3" fill="#fff" opacity="0.85" />
            <circle cx="110" cy="154" r="3" fill="#fce7f3" opacity="0.9" />
            <circle cx="148" cy="148" r="3" fill="#fff" opacity="0.85" />

            {/* Plate */}
            <ellipse cx="110" cy="172" rx="96" ry="11" fill="#e7e5e4" />
            <ellipse cx="110" cy="170" rx="84" ry="7" fill="#fafaf9" />
          </svg>
        </div>

        {!candlesOut ? (
          <button
            type="button"
            onClick={handleBlowCandles}
            style={primaryButtonStyle(meta)}
          >
            ✨ Make a wish
          </button>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
            <BubuSticker
              src={BUBU_MEMES.blowHearts}
              caption="Wish made! ✨"
              size={84}
              loading="eager"
            />
            <button
              type="button"
              onClick={onNext}
              style={primaryButtonStyle(meta)}
            >
              Reveal your photo surprise →
            </button>
          </div>
        )}
      </div>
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
    boxShadow: '0 18px 40px -22px rgba(120, 53, 15, 0.25)',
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
    background: 'rgba(245, 158, 11, 0.14)',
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
    boxShadow: '0 10px 20px -10px rgba(217, 119, 6, 0.45)',
    touchAction: 'manipulation',
  };
}
