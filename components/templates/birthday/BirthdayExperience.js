'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playSfx } from '@/lib/sfx';
import { triggerHaptic } from '@/lib/haptics';
import { trackGiftEvent } from '@/lib/analytics';
import { truncateDisplayName } from '@/lib/mechanics-config';
import {
  SceneHeadline,
  ProgressDots,
  PinnedCTA,
  StepCard,
  PolaroidPhoto,
} from '@/components/lc-kit';
import ExperienceAudioToggle from '../common/ExperienceAudioToggle';
import ConfettiOverlay from '../common/ConfettiOverlay';
import TapToRelease from '../common/TapToRelease';
import ScratchReveal from '../common/ScratchReveal';
import TypewriterLetter from '../common/TypewriterLetter';

const HOLD_DURATION_MS = 900;
const RING_RADIUS = 46;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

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
   BIRTHDAY EXPERIENCE (Phase 1 Visual Upgrade)
   Steps:
   1. Opening name artwork + 5 Floating Balloons (TapToRelease, type='balloon')
   2. Birthday Cake & Candles (Hold-to-blow 900ms ring + tap fallback + confetti)
   3. Keepsake Polaroid Scratch Reveal (ScratchReveal + PolaroidPhoto)
   4. Personal Letter (Paper-texture TypewriterLetter)
   5. Screenshot-designed Finale -> triggers onReachEnd(true)
───────────────────────────────────────────────────────── */
export default function BirthdayExperience({
  note,
  isPreview = false,
  onReachEnd,
  onGoToReact,
  reactUrl,
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [step, setStep] = useState(1);
  const [candlesOut, setCandlesOut] = useState(false);
  const reachedEndRef = useRef(false);
  const gameCompleteRef = useRef(false);
  const cakeBlowTriggerRef = useRef(null);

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
        setCandlesOut(false);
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
      setCandlesOut(false);
      setStep(1);
    });
  };

  const handleStepAdvance = (nextStep, sfx = 'whoosh', haptic = 'selection') => {
    try {
      playSfx(sfx);
      triggerHaptic(haptic);
    } catch {
      // Safe fallback
    }
    setStep(nextStep);
  };

  const totalSteps = 5;

  const pinnedCtaConfig = (() => {
    if (step === 1) {
      return {
        label: 'Light the cake →',
        onClick: () => handleStepAdvance(2, 'fanfare', 'selection'),
        note: 'Pop the balloons above, or jump straight to your cake.',
      };
    }
    if (step === 2) {
      if (!candlesOut) {
        return {
          label: 'Tap to blow out candles',
          onClick: () => cakeBlowTriggerRef.current?.(),
          note: 'Or press & hold the candle ring above.',
        };
      }
      return {
        label: 'Reveal your keepsake →',
        onClick: () => handleStepAdvance(3, 'whoosh', 'selection'),
        note: null,
      };
    }
    if (step === 3) {
      return {
        label: 'Read your birthday letter →',
        onClick: () => handleStepAdvance(4, 'whoosh', 'selection'),
        note: null,
      };
    }
    if (step === 4) {
      return {
        label: 'Open your finale ✨',
        onClick: () => handleStepAdvance(5, 'fanfare', 'success'),
        note: null,
      };
    }
    return {
      label: 'Share your reaction 💌',
      onClick: () => {
        try {
          triggerHaptic('success');
        } catch {
          // Safe fallback
        }
        handleFinalEnd();
      },
      note: null,
    };
  })();

  const pinnedStyle = isPreview
    ? {
        position: 'sticky',
        left: 'auto',
        transform: 'none',
        bottom: 0,
        marginTop: 'auto',
        marginLeft: '-16px',
        marginRight: '-16px',
        width: 'calc(100% + 32px)',
      }
    : undefined;

  const heroPhoto = photos[0] || null;
  const finalePhoto = photos[1] || photos[0] || null;

  return (
    <div
      className="lc-scene-shell"
      style={{
        minHeight: isPreview ? '100%' : '100dvh',
        background:
          'radial-gradient(circle at 50% 0%, rgba(233, 180, 76, 0.22) 0%, rgba(74, 30, 82, 0.94) 36%, #2A1230 68%, #1D0F1E 100%)',
        paddingBottom: isPreview ? '16px' : 'calc(112px + env(safe-area-inset-bottom, 0px))',
        boxSizing: 'border-box',
      }}
    >
      {/* Subtle gold ambient glow */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '-80px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '320px',
          height: '220px',
          borderRadius: '999px',
          background: 'radial-gradient(circle, rgba(233, 180, 76, 0.24) 0%, rgba(233, 180, 76, 0) 72%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      <ExperienceAudioToggle accentColor="var(--lc-gold)" />

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        {/* Minimal plum/gold step dots */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <ProgressDots total={totalSteps} current={step - 1} />
        </div>

        <AnimatePresence mode="wait">
          {/* ── STEP 1: Opening Name Artwork + 5 Balloons ── */}
          {step === 1 && (
            <motion.section
              key="bday-balloons"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: reducedMotion ? 0.16 : 0.32, ease: [0.22, 1, 0.36, 1] }}
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <header style={{ textAlign: 'center', padding: '4px 4px 0' }}>
                <SceneHeadline
                  before="Happy"
                  accent="Birthday"
                  as="h1"
                  align="center"
                />
                <div style={{ marginTop: '6px' }}>
                  <p className="lc-name-artwork">{name}</p>
                </div>
                <p
                  style={{
                    margin: '10px auto 0',
                    maxWidth: '310px',
                    fontSize: '0.94rem',
                    lineHeight: 1.45,
                    color: 'var(--lc-muted)',
                  }}
                >
                  {turningAge
                    ? `Cheers to turning ${turningAge}. Pop each balloon for a note.`
                    : 'Pop each balloon below for a little note or memory.'}
                </p>
              </header>

              <StepCard style={{ padding: '18px 16px' }}>
                <TapToRelease
                  template="birthday"
                  type="balloon"
                  count={5}
                  photos={photos}
                  reasonLines={reasonLines}
                  title=""
                  subtitle=""
                  nextLabel="Pop Next"
                  completeLabel="Light the Cake"
                  onComplete={() => handleStepAdvance(2, 'fanfare', 'success')}
                />
              </StepCard>
            </motion.section>
          )}

          {/* ── STEP 2: Cake Wish (Hold-to-blow 900ms + Tap fallback) ── */}
          {step === 2 && (
            <CakeWishStage
              key="bday-cake"
              name={name}
              candlesOut={candlesOut}
              reducedMotion={reducedMotion}
              registerBlowTrigger={(fn) => {
                cakeBlowTriggerRef.current = fn;
              }}
              onWishMade={() => {
                setCandlesOut(true);
                fireGameCompleteOnce();
              }}
            />
          )}

          {/* ── STEP 3: Keepsake Polaroid Scratch Reveal ── */}
          {step === 3 && (
            <motion.section
              key="bday-scratch"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: reducedMotion ? 0.16 : 0.32, ease: [0.22, 1, 0.36, 1] }}
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <header style={{ textAlign: 'center', padding: '0 4px' }}>
                <SceneHeadline
                  before="Scratch your"
                  accent="keepsake"
                  as="h2"
                  align="center"
                />
                <p
                  style={{
                    margin: '8px auto 0',
                    maxWidth: '300px',
                    fontSize: '0.94rem',
                    lineHeight: 1.45,
                    color: 'var(--lc-muted)',
                  }}
                >
                  {heroPhoto
                    ? 'Swipe across the gold foil to uncover your photo.'
                    : 'Swipe across the gold foil to uncover your birthday wish.'}
                </p>
              </header>

              <StepCard style={{ padding: '16px' }}>
                <ScratchReveal
                  template="birthday"
                  foilLabel="Scratch for your gift"
                  foilSublabel="Rub gently with your finger"
                  foilColors={['#E9B44C', '#E5487A', '#7B2D8B']}
                  height="356px"
                  borderRadius="16px"
                  accentColor="#E9B44C"
                  style={{
                    background: 'linear-gradient(160deg, #3A1742 0%, #240F29 100%)',
                    border: '1px solid var(--lc-border)',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '22px 16px 16px',
                      boxSizing: 'border-box',
                      background:
                        'radial-gradient(circle at 50% 0%, rgba(233, 180, 76, 0.16) 0%, rgba(42, 18, 48, 0.96) 72%)',
                    }}
                  >
                    <PolaroidPhoto
                      src={heroPhoto?.url || ''}
                      caption={heroPhoto?.caption || `For ${name}`}
                      rotation={-2}
                      fallbackText={`May every wish you made today find its way to you, ${name}.`}
                      style={{ maxWidth: '236px' }}
                    />
                  </div>
                </ScratchReveal>
              </StepCard>
            </motion.section>
          )}

          {/* ── STEP 4: Paper-texture Typewriter Letter ── */}
          {step === 4 && (
            <motion.section
              key="bday-letter"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: reducedMotion ? 0.16 : 0.32, ease: [0.22, 1, 0.36, 1] }}
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <header style={{ textAlign: 'center', padding: '0 4px' }}>
                <SceneHeadline
                  before="A note for your"
                  accent="new year"
                  as="h2"
                  align="center"
                />
                <p
                  style={{
                    margin: '8px auto 0',
                    maxWidth: '300px',
                    fontSize: '0.94rem',
                    lineHeight: 1.45,
                    color: 'var(--lc-muted)',
                  }}
                >
                  Tap the letter anytime to read it all at once.
                </p>
              </header>

              <TypewriterLetter
                template="birthday"
                greeting={`Happy Birthday, ${name}!`}
                message={letter}
                signOff="With birthday love,"
                senderName={showSenderName ? senderName || 'Someone who loves you' : ''}
                minHeight="240px"
                maxHeight="390px"
                style={{
                  filter: 'drop-shadow(0 18px 34px rgba(10, 4, 12, 0.45))',
                }}
              />
            </motion.section>
          )}

          {/* ── STEP 5: Screenshot-designed Finale ── */}
          {step === 5 && (
            <motion.section
              key="bday-final"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0.18 : 0.38, ease: [0.22, 1, 0.36, 1] }}
              style={{ position: 'relative' }}
            >
              <StepCard
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  textAlign: 'center',
                  padding: '28px 20px 26px',
                  background:
                    'linear-gradient(165deg, rgba(74, 30, 82, 0.95) 0%, rgba(42, 18, 48, 0.98) 65%, rgba(29, 15, 30, 0.99) 100%)',
                  border: '1px solid rgba(233, 180, 76, 0.34)',
                }}
              >
                <ConfettiOverlay
                  active
                  mode="confetti"
                  colors={['#E9B44C', '#E5487A', '#F6D98B', '#F7C8D8', '#FFF6EC']}
                  count={reducedMotion ? 10 : 34}
                />

                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px',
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
                    {turningAge ? `Turning ${turningAge}` : 'Happy Birthday'}
                  </p>

                  <p className="lc-name-artwork">{name}</p>

                  <SceneHeadline
                    before="Here’s to your"
                    accent="brightest"
                    after="year yet"
                    as="h2"
                    align="center"
                    style={{ fontSize: 'clamp(1.45rem, 5.4vw, 1.85rem)' }}
                  />

                  <div style={{ width: '100%', padding: '10px 0 4px' }}>
                    <PolaroidPhoto
                      src={finalePhoto?.url || ''}
                      caption={finalePhoto?.caption || `Cheers to you, ${name}`}
                      rotation={2.5}
                      fallbackText="May this year hold everything you wished for tonight."
                      style={{ maxWidth: '220px' }}
                    />
                  </div>

                  {showSenderName && senderName ? (
                    <p
                      style={{
                        margin: '4px 0 0',
                        fontFamily: 'var(--lc-font-hand)',
                        fontSize: '1.45rem',
                        color: 'var(--lc-gold-soft)',
                      }}
                    >
                      — {senderName}
                    </p>
                  ) : null}
                </div>
              </StepCard>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* Pinned primary action (never covers content) */}
      <PinnedCTA
        label={pinnedCtaConfig.label}
        onClick={pinnedCtaConfig.onClick}
        note={pinnedCtaConfig.note}
        style={pinnedStyle}
      />
    </div>
  );
}

/* ── STAGE 2: Interactive Cake & Hold-to-Blow Candles (900ms ring + tap fallback) ── */
function CakeWishStage({
  name,
  candlesOut,
  reducedMotion,
  registerBlowTrigger,
  onWishMade,
}) {
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const rafRef = useRef(null);
  const holdStartRef = useRef(null);
  const blownRef = useRef(candlesOut);

  useEffect(() => {
    blownRef.current = candlesOut;
  }, [candlesOut]);

  const stopHoldLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    holdStartRef.current = null;
    setIsHolding(false);
  }, []);

  const triggerBlow = useCallback(() => {
    if (blownRef.current) return;
    blownRef.current = true;
    stopHoldLoop();
    setHoldProgress(1);
    try {
      playSfx('candleBlow');
      setTimeout(() => playSfx('sparkle'), 220);
      triggerHaptic('success');
    } catch {
      // Safe fallback
    }
    onWishMade?.();
  }, [onWishMade, stopHoldLoop]);

  useEffect(() => {
    registerBlowTrigger?.(triggerBlow);
  }, [registerBlowTrigger, triggerBlow]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const beginHold = useCallback((e) => {
    if (blownRef.current) return;
    if (e && e.cancelable && e.type === 'pointerdown') {
      // Keep pointer active without scrolling/context menu
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore on unsupported WebViews
      }
    }
    setIsHolding(true);
    holdStartRef.current = performance.now();

    const stepFrame = (now) => {
      if (blownRef.current || holdStartRef.current === null) return;
      const elapsed = now - holdStartRef.current;
      const pct = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(pct);
      if (pct >= 1) {
        triggerBlow();
        return;
      }
      rafRef.current = requestAnimationFrame(stepFrame);
    };

    rafRef.current = requestAnimationFrame(stepFrame);
  }, [triggerBlow]);

  const cancelHold = useCallback(() => {
    if (blownRef.current) return;
    stopHoldLoop();
    setHoldProgress(0);
  }, [stopHoldLoop]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerBlow();
    }
  };

  const dashOffset = RING_CIRCUMFERENCE * (1 - holdProgress);

  return (
    <motion.section
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
      transition={{ duration: reducedMotion ? 0.16 : 0.32, ease: [0.22, 1, 0.36, 1] }}
      style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
    >
      <header style={{ textAlign: 'center', padding: '0 4px' }}>
        <SceneHeadline
          before="Make a"
          accent="wish,"
          after={name}
          as="h2"
          align="center"
        />
        <p
          style={{
            margin: '8px auto 0',
            maxWidth: '310px',
            fontSize: '0.94rem',
            lineHeight: 1.45,
            color: 'var(--lc-muted)',
          }}
        >
          {candlesOut
            ? 'Your wish is on its way. May every bit of it come true.'
            : 'Press and hold below to blow out the candles.'}
        </p>
      </header>

      <StepCard
        style={{
          position: 'relative',
          overflow: 'hidden',
          textAlign: 'center',
          padding: '22px 18px 24px',
        }}
      >
        <ConfettiOverlay
          active={candlesOut}
          mode="confetti"
          colors={['#E9B44C', '#E5487A', '#F6D98B', '#F7C8D8', '#FFF6EC']}
          count={reducedMotion ? 10 : 38}
        />

        <div style={{ position: 'relative', zIndex: 2 }}>
          {/* Birthday Cake SVG with 3 Animated Candles */}
          <div style={{ display: 'flex', justifyContent: 'center', margin: '4px 0 18px' }}>
            <svg
              width="220"
              height="182"
              viewBox="0 0 220 190"
              role="img"
              aria-label={
                candlesOut
                  ? 'Birthday cake with blown-out candles'
                  : 'Birthday cake with lit candles'
              }
            >
              {/* Soft warm glow behind flames */}
              {!candlesOut && (
                <ellipse
                  cx="110"
                  cy="44"
                  rx="62"
                  ry="26"
                  fill="#E9B44C"
                  opacity={reducedMotion ? 0.14 : 0.18}
                />
              )}

              {/* Candles */}
              {[72, 110, 148].map((cx, i) => (
                <g key={cx}>
                  <rect
                    x={cx - 6}
                    y="56"
                    width="12"
                    height="36"
                    rx="4"
                    fill={i === 1 ? '#E5487A' : '#E9B44C'}
                  />
                  <rect x={cx - 6} y="66" width="12" height="5" fill="#FFF6EC" opacity="0.65" />
                  <rect x={cx - 6} y="78" width="12" height="5" fill="#FFF6EC" opacity="0.65" />
                  <line
                    x1={cx}
                    y1="56"
                    x2={cx}
                    y2="48"
                    stroke="#4A1E52"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />

                  {/* Flame */}
                  <motion.g
                    initial={false}
                    animate={
                      candlesOut
                        ? { opacity: 0, ...(reducedMotion ? {} : { scale: 0.35, y: -10 }) }
                        : reducedMotion
                          ? { opacity: 1 }
                          : {
                              opacity: [0.92, 1, 0.9],
                              scale: [1, 1.09, 0.95],
                              y: [0, -2, 0],
                            }
                    }
                    transition={
                      candlesOut
                        ? { duration: reducedMotion ? 0.2 : 0.42, ease: 'easeOut' }
                        : { duration: 1.05 + i * 0.14, repeat: Infinity, ease: 'easeInOut' }
                    }
                    style={{ transformOrigin: `${cx}px 44px` }}
                  >
                    <path
                      d={`M${cx} 24 C${cx + 8} 36 ${cx + 9} 46 ${cx} 50 C${cx - 9} 46 ${cx - 8} 36 ${cx} 24 Z`}
                      fill="#F97316"
                    />
                    <path
                      d={`M${cx} 33 C${cx + 4} 39 ${cx + 4} 45 ${cx} 47 C${cx - 4} 45 ${cx - 4} 39 ${cx} 33 Z`}
                      fill="#FEF08A"
                    />
                  </motion.g>

                  {/* Smoke puff after blowing out */}
                  {candlesOut && !reducedMotion && (
                    <motion.circle
                      cx={cx}
                      cy={46}
                      r={5}
                      fill="#E5D5E4"
                      initial={{ opacity: 0.72, y: 0, scale: 0.8 }}
                      animate={{ opacity: 0, y: -26, scale: 2.1 }}
                      transition={{ duration: 0.95, delay: i * 0.08, ease: 'easeOut' }}
                    />
                  )}
                </g>
              ))}

              {/* Top frosting tier */}
              <rect x="44" y="88" width="132" height="36" rx="14" fill="#F6D98B" />
              <path
                d="M44 102 Q58 118 72 102 T100 102 T128 102 T156 102 T176 102 L176 92 Q176 86 162 86 L58 86 Q44 86 44 92 Z"
                fill="#FFF6EC"
              />

              {/* Bottom cake tier */}
              <rect x="28" y="120" width="164" height="48" rx="16" fill="#7B2D8B" />
              <path
                d="M28 134 Q46 150 64 134 T100 134 T136 134 T172 134 T192 134 L192 124 Q192 118 176 118 L44 118 Q28 118 28 124 Z"
                fill="#F7C8D8"
              />

              {/* Gold sprinkles */}
              <circle cx="70" cy="150" r="3.2" fill="#E9B44C" />
              <circle cx="110" cy="154" r="3.2" fill="#FFF6EC" opacity="0.9" />
              <circle cx="148" cy="148" r="3.2" fill="#E9B44C" />

              {/* Plate */}
              <ellipse cx="110" cy="172" rx="96" ry="11" fill="#4A1E52" />
              <ellipse cx="110" cy="170" rx="84" ry="7" fill="#FFF6EC" opacity="0.88" />
            </svg>
          </div>

          {/* Hold-to-blow ring control (900ms) + tap fallback */}
          {!candlesOut ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <button
                type="button"
                aria-label="Hold to blow out candles"
                onPointerDown={beginHold}
                onPointerUp={cancelHold}
                onPointerLeave={cancelHold}
                onPointerCancel={cancelHold}
                onKeyDown={handleKeyDown}
                onContextMenu={(e) => e.preventDefault()}
                style={{
                  position: 'relative',
                  width: '108px',
                  height: '108px',
                  borderRadius: '999px',
                  border: '1px solid rgba(233, 180, 76, 0.35)',
                  background: isHolding
                    ? 'rgba(233, 180, 76, 0.16)'
                    : 'rgba(29, 15, 30, 0.55)',
                  color: 'var(--lc-cream)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0,
                  touchAction: 'none',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  transform: !reducedMotion && isHolding ? 'scale(0.95)' : 'scale(1)',
                  transition: reducedMotion ? 'none' : 'transform 140ms ease, background-color 180ms ease',
                }}
              >
                <svg
                  width="108"
                  height="108"
                  viewBox="0 0 108 108"
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    transform: 'rotate(-90deg)',
                  }}
                >
                  <circle
                    cx="54"
                    cy="54"
                    r={RING_RADIUS}
                    fill="none"
                    stroke="rgba(255, 246, 236, 0.18)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="54"
                    cy="54"
                    r={RING_RADIUS}
                    fill="none"
                    stroke="#E9B44C"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={dashOffset}
                  />
                </svg>

                <span
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    letterSpacing: '0.02em',
                    color: 'var(--lc-gold-soft)',
                  }}
                >
                  <span aria-hidden="true" style={{ fontSize: '1.35rem', lineHeight: 1 }}>
                    🌬️
                  </span>
                  <span>{isHolding ? 'Blowing…' : 'Hold'}</span>
                </span>
              </button>

              <button
                type="button"
                onClick={triggerBlow}
                style={{
                  minHeight: '44px',
                  padding: '0 18px',
                  borderRadius: '999px',
                  border: '1px solid var(--lc-border)',
                  background: 'rgba(255, 246, 236, 0.08)',
                  color: 'var(--lc-cream)',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                }}
              >
                Or tap to blow out
              </button>
            </div>
          ) : (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 18px',
                borderRadius: '999px',
                background: 'rgba(233, 180, 76, 0.16)',
                border: '1px solid rgba(233, 180, 76, 0.45)',
                color: 'var(--lc-gold-soft)',
                fontSize: '0.94rem',
                fontWeight: 600,
              }}
            >
              <span aria-hidden="true">✨</span>
              <span>Wish sent into the stars</span>
            </div>
          )}
        </div>
      </StepCard>
    </motion.section>
  );
}
