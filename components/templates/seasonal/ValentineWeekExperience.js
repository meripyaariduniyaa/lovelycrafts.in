'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { getSeasonalTheme, formatThemeCopy } from '@/lib/seasonal-themes';
import { trackGiftEvent } from '@/lib/analytics';
import SeasonalIcon from '../common/SeasonalIcons';
import TapToRelease from '../common/TapToRelease';
import ScratchReveal from '../common/ScratchReveal';
import TypewriterLetter from '../common/TypewriterLetter';

const NO_PLEAD_LABELS = [
  'No',
  'Are you sure?',
  'Think again 🥺',
  'Almost yes?',
  'Okay fine 😅',
];

/**
 * Single Receiver Engine for all 8 Valentine's Week day-themes.
 * Driven entirely by themeId config — no per-day forks.
 */
export default function ValentineWeekExperience({ note = {}, isPreview = false, onReachEnd }) {
  const reduceMotion = useReducedMotion();
  const theme = getSeasonalTheme(note.themeId, 'valentine-week');
  const receiverName = note.recipient_name || 'You';
  const senderName = note.custom_details?.sender_name || '';
  const showSenderName = note.mechanicConfig?.showSenderName !== false;

  const photos = Array.isArray(note.image_urls) ? note.image_urls.filter(Boolean) : [];
  const mainPhoto = photos.length > 0 ? (typeof photos[0] === 'string' ? photos[0] : photos[0]?.url || null) : null;
  const reasonLines = Array.isArray(note.mechanicConfig?.reasonLines) && note.mechanicConfig.reasonLines.length > 0
    ? note.mechanicConfig.reasonLines
    : theme.reasonLines;
  const message =
    note.custom_message?.trim() ||
    formatThemeCopy(theme.defaultMessages[0], { receiverName, senderName });

  // Flow steps: 0 = primary interaction, 1 = optional scratch (valentines-day only), 2 = letter, 3 = done
  const [step, setStep] = useState(0);
  const firedInteractionRef = useRef(false);

  const fireInteractionComplete = useCallback(() => {
    if (firedInteractionRef.current) return;
    firedInteractionRef.current = true;
    trackGiftEvent('interaction_complete', {
      templateId: 'valentine-week',
      themeId: theme.id,
      variant: theme.interactionVariant,
    });
  }, [theme.id, theme.interactionVariant]);

  const advanceAfterInteraction = useCallback(() => {
    fireInteractionComplete();
    if (theme.interactionVariant === 'full-sequence') {
      setStep(1);
    } else {
      setStep(2);
    }
  }, [fireInteractionComplete, theme.interactionVariant]);

  const handleLetterDone = () => {
    setStep(3);
    onReachEnd?.(true);
  };

  return (
    <div
      style={{
        minHeight: isPreview ? '100%' : '100dvh',
        width: '100%',
        background: theme.palette.bg,
        color: theme.palette.text,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '20px 16px 48px',
        boxSizing: 'border-box',
        overflowX: 'hidden',
      }}
    >
      <div style={{ width: '100%', maxWidth: '430px' }}>
        {/* Theme Header */}
        <header style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'inline-flex', marginBottom: '8px' }}>
            <SeasonalIcon name={theme.icon} size={44} color={theme.palette.primary} accent={theme.palette.accent} />
          </div>
          <p
            style={{
              margin: '0 0 4px',
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: theme.palette.mutedText,
            }}
          >
            {theme.dayName} · {theme.dateLabel}
          </p>
          <h1
            style={{
              margin: '0 0 6px',
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 'clamp(1.5rem, 6vw, 1.95rem)',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              lineHeight: 1.15,
              color: theme.palette.text,
            }}
          >
            {formatThemeCopy(theme.headline, { receiverName, senderName })}
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: theme.palette.mutedText }}>
            {theme.subHeadline}
          </p>
        </header>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key={`vw-i-${theme.id}`}
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.16 } }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {(theme.interactionVariant === 'tap-release' || theme.interactionVariant === 'full-sequence') && (
                <TapToRelease
                  template="proposal"
                  type="heart"
                  photos={photos}
                  reasonLines={reasonLines}
                  count={Math.max(photos.length, 3)}
                  subtitle={theme.subHeadline}
                  completeLabel={theme.interactionVariant === 'full-sequence' ? 'Next surprise →' : 'Read my letter →'}
                  onComplete={advanceAfterInteraction}
                />
              )}

              {theme.interactionVariant === 'scratch' && (
                <div
                  style={{
                    background: theme.palette.surface,
                    border: `1.5px solid ${theme.palette.border}`,
                    borderRadius: '20px',
                    padding: '16px',
                  }}
                >
                  <ScratchReveal
                    template="proposal"
                    imageUrl={mainPhoto}
                    text={mainPhoto ? '' : reasonLines[0]}
                    photoAlt={`${theme.dayName} memory`}
                    foilLabel="Scratch the wrapper ✨"
                    foilSublabel="Rub gently or tap below"
                    foilColors={['#78350f', '#b45309', '#92400e']}
                    accentColor={theme.palette.accent}
                    onComplete={advanceAfterInteraction}
                  />
                  <button
                    type="button"
                    onClick={advanceAfterInteraction}
                    style={{
                      marginTop: '12px',
                      width: '100%',
                      minHeight: '44px',
                      borderRadius: '999px',
                      border: `1px solid ${theme.palette.border}`,
                      background: '#ffffff',
                      color: theme.palette.text,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Continue →
                  </button>
                </div>
              )}

              {theme.interactionVariant === 'yes-game' && (
                <YesGameCard
                  theme={theme}
                  receiverName={receiverName}
                  reduceMotion={reduceMotion}
                  onComplete={advanceAfterInteraction}
                />
              )}

              {theme.interactionVariant === 'promise-seal' && (
                <PromiseSealCard
                  theme={theme}
                  promises={reasonLines.slice(0, 3)}
                  reduceMotion={reduceMotion}
                  onComplete={advanceAfterInteraction}
                />
              )}

              {theme.interactionVariant === 'hug-meter' && (
                <HugMeterCard
                  theme={theme}
                  reduceMotion={reduceMotion}
                  onComplete={advanceAfterInteraction}
                />
              )}
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="vw-scratch-val"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.16 } }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background: theme.palette.surface,
                border: `1.5px solid ${theme.palette.border}`,
                borderRadius: '20px',
                padding: '16px',
              }}
            >
              <ScratchReveal
                template="proposal"
                imageUrl={mainPhoto}
                text={mainPhoto ? '' : `Always yours, ${receiverName} ❤️`}
                photoAlt="Valentine memory"
                foilLabel="Scratch to reveal ✨"
                foilSublabel="Rub or tap below"
                accentColor={theme.palette.primary}
                onComplete={() => setStep(2)}
              />
              <button
                type="button"
                onClick={() => setStep(2)}
                style={{
                  marginTop: '12px',
                  width: '100%',
                  minHeight: '44px',
                  borderRadius: '999px',
                  border: `1px solid ${theme.palette.border}`,
                  background: '#ffffff',
                  color: theme.palette.text,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Read my letter →
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="vw-letter"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.16 } }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <TypewriterLetter
                template="proposal"
                greeting={`Dearest ${receiverName},`}
                message={message}
                senderName={showSenderName ? senderName : ''}
                onComplete={() => {}}
              />
              <button
                type="button"
                onClick={handleLetterDone}
                style={{
                  marginTop: '16px',
                  width: '100%',
                  minHeight: '48px',
                  borderRadius: '999px',
                  border: 'none',
                  background: `linear-gradient(135deg, ${theme.palette.primary}, ${theme.palette.accent})`,
                  color: '#ffffff',
                  fontSize: '0.98rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {theme.finalLine}
              </button>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="vw-done"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{
                textAlign: 'center',
                padding: '24px 16px',
                background: theme.palette.surface,
                border: `1.5px solid ${theme.palette.border}`,
                borderRadius: '20px',
              }}
            >
              <p style={{ margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 700, color: theme.palette.primary }}>
                {theme.finalLine}
              </p>
              <p style={{ margin: 0, fontSize: '0.88rem', color: theme.palette.mutedText }}>
                Scroll down for your keepsake card.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ── Propose Day: touch-first "Will you be mine?" YES-game ── */
function YesGameCard({ theme, receiverName, reduceMotion, onComplete }) {
  const [attempts, setAttempts] = useState(0);
  const [accepted, setAccepted] = useState(false);

  const offsets = [
    { x: 0, y: 0 },
    { x: 36, y: -10 },
    { x: -34, y: 8 },
    { x: 26, y: 12 },
    { x: -24, y: -8 },
    { x: 0, y: 0 },
  ];
  const currentOffset = reduceMotion ? { x: 0, y: 0 } : offsets[attempts % offsets.length];
  const noLabel = NO_PLEAD_LABELS[Math.min(attempts, NO_PLEAD_LABELS.length - 1)];
  const relented = attempts >= 4;
  const yesScale = Math.min(1.28, 1 + attempts * 0.06);
  const noScale = Math.max(0.76, 1 - attempts * 0.05);

  const handleYes = () => {
    setAccepted(true);
    setTimeout(onComplete, reduceMotion ? 120 : 420);
  };

  const handleNo = () => {
    if (relented) {
      handleYes();
    } else {
      setAttempts((a) => a + 1);
    }
  };

  return (
    <div
      style={{
        background: theme.palette.surface,
        border: `1.5px solid ${theme.palette.border}`,
        borderRadius: '24px',
        padding: '28px 20px',
        textAlign: 'center',
      }}
    >
      <p style={{ margin: '0 0 18px', fontSize: '1.25rem', fontWeight: 700, color: theme.palette.text }}>
        {accepted ? 'Best answer ever! 💍' : `Will you be mine, ${receiverName}?`}
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
        <motion.button
          type="button"
          onClick={handleYes}
          animate={{ scale: yesScale }}
          whileTap={{ scale: yesScale * 0.96 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          style={{
            width: '100%',
            maxWidth: '240px',
            minHeight: '50px',
            borderRadius: '999px',
            border: 'none',
            background: `linear-gradient(135deg, ${theme.palette.primary}, ${theme.palette.accent})`,
            color: '#ffffff',
            fontWeight: 800,
            fontSize: '1rem',
            cursor: 'pointer',
          }}
        >
          YES, of course!
        </motion.button>

        {!accepted && (
          <motion.button
            type="button"
            onClick={handleNo}
            animate={{ x: currentOffset.x, y: currentOffset.y, scale: noScale }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            style={{
              minWidth: '140px',
              minHeight: '44px',
              padding: '8px 18px',
              borderRadius: '999px',
              border: `1.5px solid ${theme.palette.border}`,
              background: '#ffffff',
              color: theme.palette.mutedText,
              fontWeight: 700,
              fontSize: '0.9rem',
              cursor: 'pointer',
            }}
          >
            {noLabel}
          </motion.button>
        )}
      </div>
    </div>
  );
}

/* ── Promise Day: tap to stamp/seal 3 promise cards ── */
function PromiseSealCard({ theme, promises, reduceMotion, onComplete }) {
  const safePromises = promises.length >= 3
    ? promises
    : [
        'I promise to always hear you out with kindness.',
        'I promise to celebrate your smallest wins.',
        'I promise to show up honestly, every single day.',
      ];
  const [sealed, setSealed] = useState([false, false, false]);
  const allSealed = sealed.every(Boolean);

  const toggleSeal = (idx) => {
    setSealed((prev) => prev.map((v, i) => (i === idx ? true : v)));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {safePromises.map((line, idx) => (
        <motion.button
          key={idx}
          type="button"
          onClick={() => toggleSeal(idx)}
          whileTap={reduceMotion ? undefined : { scale: 0.98 }}
          style={{
            width: '100%',
            minHeight: '72px',
            padding: '14px 16px',
            borderRadius: '18px',
            border: `1.5px solid ${sealed[idx] ? theme.palette.accent : theme.palette.border}`,
            background: theme.palette.surface,
            color: theme.palette.text,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <span style={{ fontSize: '0.92rem', lineHeight: 1.45, fontWeight: 600 }}>{line}</span>
          <span
            style={{
              flexShrink: 0,
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: sealed[idx] ? theme.palette.primary : 'rgba(15, 118, 110, 0.1)',
              color: sealed[idx] ? '#ffffff' : theme.palette.primary,
              fontSize: '0.85rem',
              fontWeight: 800,
            }}
          >
            {sealed[idx] ? '✓' : 'Seal'}
          </span>
        </motion.button>
      ))}

      <button
        type="button"
        onClick={onComplete}
        style={{
          marginTop: '6px',
          width: '100%',
          minHeight: '48px',
          borderRadius: '999px',
          border: 'none',
          background: allSealed
            ? `linear-gradient(135deg, ${theme.palette.primary}, ${theme.palette.accent})`
            : theme.palette.primary,
          color: '#ffffff',
          fontWeight: 800,
          fontSize: '0.96rem',
          cursor: 'pointer',
          opacity: allSealed ? 1 : 0.9,
        }}
      >
        {allSealed ? 'Sealed! Read my letter →' : 'Continue to letter →'}
      </button>
    </div>
  );
}

/* ── Hug Day: press-and-hold OR tap-to-fill hug meter (WhatsApp WebView safe) ── */
function HugMeterCard({ theme, reduceMotion, onComplete }) {
  const [fill, setFill] = useState(0);
  const holdTimerRef = useRef(null);

  const stopHold = useCallback(() => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => stopHold(), [stopHold]);

  const startHold = () => {
    stopHold();
    holdTimerRef.current = setInterval(() => {
      setFill((prev) => {
        const next = Math.min(100, prev + 12);
        if (next >= 100) stopHold();
        return next;
      });
    }, 110);
  };

  const handleTap = () => {
    setFill((prev) => Math.min(100, prev + 25));
  };

  const delivered = fill >= 100;

  return (
    <div
      style={{
        background: theme.palette.surface,
        border: `1.5px solid ${theme.palette.border}`,
        borderRadius: '24px',
        padding: '24px 20px',
        textAlign: 'center',
      }}
    >
      <div style={{ marginBottom: '12px', display: 'inline-flex' }}>
        <motion.div
          animate={reduceMotion ? undefined : { scale: delivered ? 1.15 : 1 + (fill / 100) * 0.14 }}
          transition={{ type: 'spring', stiffness: 280, damping: 20 }}
        >
          <SeasonalIcon name="hug" size={64} color={theme.palette.primary} accent={theme.palette.accent} />
        </motion.div>
      </div>

      <p style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 700, color: theme.palette.text }}>
        {delivered ? 'Hug delivered! 🤗' : `Sending hug… ${fill}%`}
      </p>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={fill}
        style={{
          width: '100%',
          height: '14px',
          borderRadius: '999px',
          background: 'rgba(194, 65, 12, 0.12)',
          overflow: 'hidden',
          marginBottom: '18px',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${fill}%`,
            background: `linear-gradient(90deg, ${theme.palette.accent}, ${theme.palette.primary})`,
            transition: 'width 0.16s ease-out',
          }}
        />
      </div>

      {!delivered ? (
        <button
          type="button"
          onPointerDown={startHold}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onClick={handleTap}
          style={{
            width: '100%',
            minHeight: '50px',
            borderRadius: '999px',
            border: 'none',
            background: `linear-gradient(135deg, ${theme.palette.primary}, ${theme.palette.accent})`,
            color: '#ffffff',
            fontWeight: 800,
            fontSize: '0.96rem',
            cursor: 'pointer',
            userSelect: 'none',
            WebkitUserSelect: 'none',
          }}
        >
          Hold or tap to hug 🤗
        </button>
      ) : (
        <button
          type="button"
          onClick={onComplete}
          style={{
            width: '100%',
            minHeight: '50px',
            borderRadius: '999px',
            border: 'none',
            background: `linear-gradient(135deg, ${theme.palette.primary}, ${theme.palette.accent})`,
            color: '#ffffff',
            fontWeight: 800,
            fontSize: '0.96rem',
            cursor: 'pointer',
          }}
        >
          Read my letter →
        </button>
      )}
    </div>
  );
}
