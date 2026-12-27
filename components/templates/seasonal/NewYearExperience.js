'use client';

import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { NEW_YEAR_THEME, formatThemeCopy } from '@/lib/seasonal-themes';
import { trackGiftEvent } from '@/lib/analytics';
import SeasonalIcon from '../common/SeasonalIcons';
import TapToRelease from '../common/TapToRelease';
import ScratchReveal from '../common/ScratchReveal';
import TypewriterLetter from '../common/TypewriterLetter';

/**
 * New Year Wishes — theme-swap celebration experience.
 * Midnight navy + gold palette, CSS fireworks burst, star tap-to-release,
 * optional scratch reveal (when photo exists), typewriter letter, and final handoff.
 */
export default function NewYearExperience({ note = {}, isPreview = false, onReachEnd }) {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0); // 0: intro/stars, 1: scratch (if photo), 2: letter, 3: done
  const [burstActive, setBurstActive] = useState(false);
  const firedInteractionRef = useRef(false);

  const theme = NEW_YEAR_THEME;
  const receiverName = note.recipient_name || 'You';
  const senderName = note.custom_details?.sender_name || '';
  const showSenderName = note.mechanicConfig?.showSenderName !== false;
  const photos = Array.isArray(note.image_urls) ? note.image_urls.filter(Boolean) : [];
  const mainPhoto = photos.length > 0 ? (typeof photos[0] === 'string' ? photos[0] : photos[0]?.url || null) : null;
  const message =
    note.custom_message?.trim() ||
    formatThemeCopy(theme.defaultMessages[0], { receiverName, senderName });

  const fireInteractionComplete = useCallback(() => {
    if (firedInteractionRef.current) return;
    firedInteractionRef.current = true;
    trackGiftEvent('interaction_complete', {
      templateId: 'new-year',
      themeId: 'new-year',
      variant: 'fireworks',
    });
  }, []);

  const handleStarsComplete = () => {
    fireInteractionComplete();
    setBurstActive(true);
    if (mainPhoto) {
      setStep(1);
    } else {
      setStep(2);
    }
    setTimeout(() => setBurstActive(false), 900);
  };

  const handleScratchComplete = () => {
    setStep(2);
  };

  const handleLetterComplete = () => {
    setStep(3);
    onReachEnd?.(true);
  };

  return (
    <div
      style={{
        minHeight: isPreview ? '100%' : '100dvh',
        width: '100%',
        background: `radial-gradient(ellipse at 50% 0%, #1e2a5a 0%, ${theme.palette.bg} 62%)`,
        color: theme.palette.text,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '20px 16px 48px',
        boxSizing: 'border-box',
        position: 'relative',
        overflowX: 'hidden',
      }}
    >
      {/* Subtle CSS fireworks burst */}
      {!reduceMotion && burstActive && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            pointerEvents: 'none',
            display: 'grid',
            placeItems: 'center',
            zIndex: 5,
          }}
        >
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <motion.span
              key={deg}
              initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }}
              animate={{
                opacity: 0,
                scale: 1.25,
                x: Math.cos((deg * Math.PI) / 180) * 110,
                y: Math.sin((deg * Math.PI) / 180) * 110,
              }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              style={{
                position: 'absolute',
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: deg % 90 === 0 ? theme.palette.primary : '#fef08a',
              }}
            />
          ))}
        </div>
      )}

      <div style={{ width: '100%', maxWidth: '430px', position: 'relative', zIndex: 2 }}>
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'inline-flex', marginBottom: '8px' }}>
            <SeasonalIcon name="fireworks" size={44} color={theme.palette.primary} accent="#fde047" />
          </div>
          <h1
            style={{
              margin: '0 0 6px',
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 'clamp(1.55rem, 6vw, 2rem)',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              lineHeight: 1.15,
              color: theme.palette.primary,
            }}
          >
            {formatThemeCopy(theme.headline, { receiverName, senderName })}
          </h1>
          <p style={{ margin: 0, fontSize: '0.92rem', color: theme.palette.mutedText }}>
            {theme.subHeadline}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="ny-stars"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <TapToRelease
                template="birthday"
                type="star"
                photos={photos}
                reasonLines={theme.reasonLines}
                count={Math.max(photos.length, 3)}
                subtitle="Tap each star to light up a wish for 2027"
                completeLabel="Open my wish →"
                onComplete={handleStarsComplete}
              />
            </motion.div>
          )}

          {step === 1 && mainPhoto && (
            <motion.div
              key="ny-scratch"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background: theme.palette.surface,
                border: `1px solid ${theme.palette.border}`,
                borderRadius: '20px',
                padding: '16px',
              }}
            >
              <ScratchReveal
                template="birthday"
                imageUrl={mainPhoto}
                photoAlt={`New Year memory for ${receiverName}`}
                foilLabel="Scratch for 2027 ✨"
                foilSublabel="Swipe or tap below"
                foilColors={['#b45309', '#fbbf24', '#d97706']}
                accentColor={theme.palette.primary}
                onComplete={handleScratchComplete}
              />
              <button
                type="button"
                onClick={handleScratchComplete}
                style={{
                  marginTop: '12px',
                  width: '100%',
                  minHeight: '44px',
                  borderRadius: '999px',
                  border: `1px solid ${theme.palette.border}`,
                  background: 'transparent',
                  color: theme.palette.text,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Read my New Year note →
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="ny-letter"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <TypewriterLetter
                template="birthday"
                greeting={`Happy New Year, ${receiverName}`}
                message={message}
                senderName={showSenderName ? senderName : ''}
                onComplete={() => {}}
              />
              <button
                type="button"
                onClick={handleLetterComplete}
                style={{
                  marginTop: '16px',
                  width: '100%',
                  minHeight: '48px',
                  borderRadius: '999px',
                  border: 'none',
                  background: `linear-gradient(135deg, ${theme.palette.primary}, ${theme.palette.accent})`,
                  color: '#0b1026',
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
              key="ny-done"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{
                textAlign: 'center',
                padding: '24px 16px',
                background: theme.palette.surface,
                border: `1px solid ${theme.palette.border}`,
                borderRadius: '20px',
              }}
            >
              <p style={{ margin: '0 0 8px', fontSize: '1.35rem', fontWeight: 700, color: theme.palette.primary }}>
                {theme.finalLine}
              </p>
              <p style={{ margin: 0, fontSize: '0.9rem', color: theme.palette.mutedText }}>
                Scroll down for your keepsake card.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
