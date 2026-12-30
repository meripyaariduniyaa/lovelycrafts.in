'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  NEW_YEAR_2027_ID,
  NEW_YEAR_2027_REPLY_CTA_URL,
  normalizeNewYear2027Note,
  getNewYear2027Countdown,
} from '@/lib/new-year-2027';
import { trackGiftEvent } from '@/lib/analytics';
import TypewriterLetter from '../common/TypewriterLetter';
import ConfettiOverlay from '../common/ConfettiOverlay';

const WISH_META = [
  { key: 'health', label: 'Health', emoji: '🌿', color: '#86efac' },
  { key: 'love', label: 'Love', emoji: '💗', color: '#fda4af' },
  { key: 'success', label: 'Success', emoji: '✨', color: '#fcd34d' },
];

/**
 * Receiver experience for "My 2027 Begins With You" (`new-year-2027`).
 * Deep plum night sky + cream / blush / rose / gold accents.
 * Mobile-first, WhatsApp in-app browser safe, zero branding until final screen.
 */
export default function NewYear2027Experience({ note = {}, isPreview = false }) {
  const reduceMotion = useReducedMotion();
  const data = useMemo(() => normalizeNewYear2027Note(note), [note]);
  const hasPhotos = data.photos.length > 0;

  // Dynamic scene list: skip 'photos' entirely when no photos exist.
  const scenes = useMemo(
    () =>
      hasPhotos
        ? ['opening', 'greeting', 'note', 'wishes', 'promises', 'photos', 'final']
        : ['opening', 'greeting', 'note', 'wishes', 'promises', 'final'],
    [hasPhotos]
  );

  const [sceneIdx, setSceneIdx] = useState(0);
  const currentScene = scenes[sceneIdx] || 'opening';

  // Decorative-only countdown (never locks content, never negative).
  const [countdown, setCountdown] = useState(() => getNewYear2027Countdown());
  useEffect(() => {
    if (currentScene !== 'opening') return;
    const timer = setInterval(() => setCountdown(getNewYear2027Countdown()), 1000);
    return () => clearInterval(timer);
  }, [currentScene]);

  // Wishes reveal index (0..3)
  const [revealedWishes, setRevealedWishes] = useState(1);

  // Promises flip state (6 cards) + one-shot confetti
  const [revealedPromises, setRevealedPromises] = useState([false, false, false, false, false, false]);
  const [confettiFired, setConfettiFired] = useState(false);
  const confettiOnceRef = useRef(false);
  const allPromisesRevealed = revealedPromises.every(Boolean);

  // Photo carousel index
  const [photoIdx, setPhotoIdx] = useState(0);

  const goToScene = (nextIdx) => {
    const safeIdx = Math.max(0, Math.min(scenes.length - 1, nextIdx));
    const nextScene = scenes[safeIdx];
    if (safeIdx === sceneIdx) return;
    if (sceneIdx === 0 && !isPreview) {
      trackGiftEvent('receiver_open', { templateId: NEW_YEAR_2027_ID });
    }
    setSceneIdx(safeIdx);
    if (!isPreview) {
      trackGiftEvent('scene_advance', { templateId: NEW_YEAR_2027_ID, scene: nextScene });
    }
  };

  const handleRevealPromise = (idx) => {
    setRevealedPromises((prev) => {
      const next = prev.map((val, i) => (i === idx ? true : val));
      if (next.every(Boolean) && !confettiOnceRef.current) {
        confettiOnceRef.current = true;
        setConfettiFired(true);
        if (!isPreview) {
          trackGiftEvent('promises_all_revealed', { templateId: NEW_YEAR_2027_ID });
        }
        setTimeout(() => setConfettiFired(false), 4500);
      }
      return next;
    });
  };

  const handleRevealAllPromises = () => {
    setRevealedPromises([true, true, true, true, true, true]);
    if (!confettiOnceRef.current) {
      confettiOnceRef.current = true;
      setConfettiFired(true);
      if (!isPreview) {
        trackGiftEvent('promises_all_revealed', { templateId: NEW_YEAR_2027_ID });
      }
      setTimeout(() => setConfettiFired(false), 4500);
    }
  };

  const displayReceiver = data.receiverName || 'You';
  const displaySender = data.senderName || '';

  return (
    <div
      style={{
        minHeight: isPreview ? '100%' : '100dvh',
        width: '100%',
        background: 'radial-gradient(ellipse at 50% 0%, #3b1442 0%, #1d0924 55%, #110416 100%)',
        color: '#fdf2f8',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '18px 16px 28px',
        boxSizing: 'border-box',
        position: 'relative',
        overflowX: 'hidden',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* One-shot confetti on promises completion */}
      {confettiFired && !reduceMotion && (
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 30 }}>
          <ConfettiOverlay active colors={['#fcd34d', '#fda4af', '#fdf2f8', '#f472b6', '#fbbf24']} count={40} />
        </div>
      )}

      {/* Subtle progress dots (hidden on opening for calm focus) */}
      {sceneIdx > 0 ? (
        <div
          aria-label={`Scene ${sceneIdx + 1} of ${scenes.length}`}
          style={{ display: 'flex', gap: '8px', alignItems: 'center', zIndex: 5, marginBottom: '12px' }}
        >
          {scenes.map((name, i) => (
            <span
              key={name}
              style={{
                width: i === sceneIdx ? '20px' : '7px',
                height: '7px',
                borderRadius: '999px',
                background: i <= sceneIdx ? '#fcd34d' : 'rgba(253, 242, 248, 0.25)',
                transition: 'width 0.25s ease, background-color 0.25s ease',
              }}
            />
          ))}
        </div>
      ) : (
        <div style={{ height: '19px' }} />
      )}

      {/* Active Scene */}
      <div style={{ width: '100%', maxWidth: '420px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', zIndex: 2 }}>
        <AnimatePresence mode="wait">
          {/* 1. OPENING */}
          {currentScene === 'opening' && (
            <motion.section
              key="ny27-open"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              transition={{ duration: 0.35 }}
              onClick={() => goToScene(1)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goToScene(1); } }}
              aria-label={`For ${displayReceiver}. Tap to open`}
              style={{
                textAlign: 'center',
                padding: '38px 22px',
                borderRadius: '28px',
                border: '1.5px solid rgba(252, 211, 77, 0.38)',
                background: 'linear-gradient(160deg, rgba(59, 20, 66, 0.85) 0%, rgba(24, 8, 30, 0.92) 100%)',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.4)',
                cursor: 'pointer',
              }}
            >
              {/* Night-sky wax seal SVG */}
              <svg width="72" height="72" viewBox="0 0 72 72" fill="none" style={{ margin: '0 auto 18px', display: 'block' }} aria-hidden="true">
                <circle cx="36" cy="36" r="32" fill="#9f1239" stroke="#fcd34d" strokeWidth="2.5" />
                <circle cx="36" cy="36" r="24" stroke="#fcd34d" strokeWidth="1.2" strokeDasharray="3 3" strokeOpacity="0.7" />
                <path d="M36 20L39.5 31L51 31L41.8 37.8L45.2 49L36 42L26.8 49L30.2 37.8L21 31L32.5 31L36 20Z" fill="#fcd34d" />
              </svg>

              <p style={{ margin: '0 0 8px', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#fde68a' }}>
                For
              </p>
              <h1 style={{ margin: '0 0 14px', fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.75rem, 7vw, 2.3rem)', lineHeight: 1.15, color: '#fff7ed', overflowWrap: 'anywhere' }}>
                {displayReceiver}
              </h1>

              {/* Decorative-only countdown before 1 Jan 2027 00:00 IST */}
              {!countdown.isAfterMidnight && (
                <div style={{ display: 'inline-flex', gap: '10px', padding: '8px 14px', borderRadius: '999px', background: 'rgba(252, 211, 77, 0.12)', border: '1px solid rgba(252, 211, 77, 0.3)', marginBottom: '20px', fontSize: '0.8rem', color: '#fde68a', fontVariantNumeric: 'tabular-nums' }}>
                  <span>{countdown.days}d</span>
                  <span>{String(countdown.hours).padStart(2, '0')}h</span>
                  <span>{String(countdown.minutes).padStart(2, '0')}m</span>
                  <span>{String(countdown.seconds).padStart(2, '0')}s</span>
                </div>
              )}

              <div>
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: '48px', padding: '0 28px', borderRadius: '999px', background: 'linear-gradient(135deg, #fcd34d, #f59e0b)', color: '#1d0924', fontWeight: 800, fontSize: '0.96rem' }}>
                  Tap to open
                </span>
              </div>
            </motion.section>
          )}

          {/* 2. GREETING */}
          {currentScene === 'greeting' && (
            <motion.section
              key="ny27-greet"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              transition={{ duration: 0.35 }}
              style={{ textAlign: 'center', padding: '24px 12px', position: 'relative' }}
            >
              {/* Rising lanterns + fireworks SVG (static if reduced motion) */}
              <div aria-hidden="true" style={{ display: 'flex', justifyContent: 'center', gap: '18px', marginBottom: '20px' }}>
                {['#fda4af', '#fcd34d', '#fbbf24'].map((fill, i) => (
                  <motion.div
                    key={i}
                    animate={reduceMotion ? undefined : { y: [0, -10, 0] }}
                    transition={{ duration: 3 + i * 0.5, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <svg width={i === 1 ? 42 : 30} height={i === 1 ? 52 : 38} viewBox="0 0 36 44" fill="none">
                      <ellipse cx="18" cy="20" rx="12" ry="15" fill={fill} fillOpacity="0.9" />
                      <ellipse cx="18" cy="21" rx="6" ry="8" fill="#fff7ed" fillOpacity="0.65" />
                      <rect x="13" y="34" width="10" height="3" rx="1.5" fill="#fef3c7" />
                    </svg>
                  </motion.div>
                ))}
              </div>

              <h1 style={{ margin: '0 0 10px', fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.8rem, 7vw, 2.35rem)', lineHeight: 1.15, color: '#fcd34d', overflowWrap: 'anywhere' }}>
                Happy New Year, {displayReceiver}
              </h1>
              <p style={{ margin: '0 0 16px', fontSize: '1.12rem', fontWeight: 500, color: '#fce7f3' }}>
                My 2027 begins with you.
              </p>
              {displaySender && (
                <p style={{ margin: '0 0 28px', fontSize: '0.96rem', fontStyle: 'italic', color: '#fde68a', overflowWrap: 'anywhere' }}>
                  — {displaySender}
                </p>
              )}

              <button type="button" onClick={() => goToScene(2)} style={primaryBtnStyle}>
                Read my note →
              </button>
            </motion.section>
          )}

          {/* 3. LOVE NOTE */}
          {currentScene === 'note' && (
            <motion.section
              key="ny27-note"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              transition={{ duration: 0.3 }}
            >
              <TypewriterLetter
                template="proposal"
                greeting={`Dearest ${displayReceiver},`}
                message={data.loveNote}
                senderName={displaySender}
                minHeight="210px"
                onComplete={() => {}}
              />
              <button type="button" onClick={() => goToScene(3)} style={{ ...primaryBtnStyle, width: '100%', marginTop: '16px' }}>
                My wishes for you →
              </button>
            </motion.section>
          )}

          {/* 4. WISHES (3 categories: Health, Love, Success) */}
          {currentScene === 'wishes' && (
            <motion.section
              key="ny27-wishes"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              transition={{ duration: 0.3 }}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <h2 style={{ margin: '0 0 4px', textAlign: 'center', fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.45rem', color: '#fcd34d' }}>
                3 Wishes for 2027
              </h2>

              {WISH_META.map((item, idx) => {
                const isShown = idx < revealedWishes;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => { if (!isShown) setRevealedWishes(idx + 1); }}
                    style={{
                      width: '100%',
                      minHeight: '72px',
                      padding: '14px 16px',
                      borderRadius: '18px',
                      border: `1.5px solid ${isShown ? 'rgba(252, 211, 77, 0.5)' : 'rgba(253, 242, 248, 0.2)'}`,
                      background: isShown ? 'rgba(255, 247, 237, 0.1)' : 'rgba(255, 255, 255, 0.04)',
                      color: '#fdf2f8',
                      textAlign: 'left',
                      cursor: isShown ? 'default' : 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: isShown ? '6px' : 0 }}>
                      <span>{item.emoji}</span>
                      <strong style={{ fontSize: '0.84rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: item.color }}>
                        {item.label}
                      </strong>
                    </div>
                    {isShown ? (
                      <p style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.5, color: '#fff7ed' }}>
                        {data.wishes[item.key]}
                      </p>
                    ) : (
                      <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#cbd5e1' }}>
                        Tap to reveal wish
                      </p>
                    )}
                  </button>
                );
              })}

              {revealedWishes < 3 ? (
                <button type="button" onClick={() => setRevealedWishes((r) => Math.min(3, r + 1))} style={{ ...primaryBtnStyle, width: '100%', marginTop: '6px' }}>
                  Reveal next wish
                </button>
              ) : (
                <button type="button" onClick={() => goToScene(4)} style={{ ...primaryBtnStyle, width: '100%', marginTop: '6px' }}>
                  6 Promises for 2027 →
                </button>
              )}
            </motion.section>
          )}

          {/* 5. PROMISES (6 flip/reveal cards + Reveal all) */}
          {currentScene === 'promises' && (
            <motion.section
              key="ny27-promises"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              transition={{ duration: 0.3 }}
              style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
            >
              <div style={{ textAlign: 'center', marginBottom: '2px' }}>
                <h2 style={{ margin: '0 0 4px', fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.45rem', color: '#fcd34d' }}>
                  6 Promises to You
                </h2>
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#f9a8d4' }}>
                  Tap each card to reveal
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
                {data.promises.map((line, idx) => {
                  const open = revealedPromises[idx];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleRevealPromise(idx)}
                      style={{
                        minHeight: '96px',
                        padding: '12px',
                        borderRadius: '16px',
                        border: `1.5px solid ${open ? '#fcd34d' : 'rgba(253, 242, 248, 0.25)'}`,
                        background: open ? 'rgba(252, 211, 77, 0.14)' : 'rgba(255, 255, 255, 0.06)',
                        color: open ? '#fff7ed' : '#fde68a',
                        fontSize: open ? '0.82rem' : '0.86rem',
                        lineHeight: 1.4,
                        fontWeight: open ? 500 : 700,
                        textAlign: open ? 'left' : 'center',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: open ? 'flex-start' : 'center',
                      }}
                    >
                      {open ? line : `Promise ${idx + 1}`}
                    </button>
                  );
                })}
              </div>

              {!allPromisesRevealed ? (
                <button
                  type="button"
                  onClick={handleRevealAllPromises}
                  style={{
                    minHeight: '44px',
                    borderRadius: '999px',
                    border: '1px solid rgba(252, 211, 77, 0.4)',
                    background: 'transparent',
                    color: '#fde68a',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    cursor: 'pointer',
                    marginTop: '4px',
                  }}
                >
                  Reveal all 6 promises
                </button>
              ) : (
                <button type="button" onClick={() => goToScene(hasPhotos ? 5 : scenes.length - 1)} style={{ ...primaryBtnStyle, width: '100%', marginTop: '6px' }}>
                  {hasPhotos ? 'Our photo memories →' : 'One last toast →'}
                </button>
              )}
            </motion.section>
          )}

          {/* 6. PHOTO MEMORIES (only mounted when photos.length > 0) */}
          {currentScene === 'photos' && hasPhotos && (
            <motion.section
              key="ny27-photos"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              transition={{ duration: 0.3 }}
              style={{ textAlign: 'center' }}
            >
              <h2 style={{ margin: '0 0 12px', fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.4rem', color: '#fcd34d' }}>
                Moments I&apos;m Keeping
              </h2>
              <div style={{ background: '#fff7ed', padding: '12px 12px 18px', borderRadius: '20px', boxShadow: '0 20px 44px rgba(0,0,0,0.35)' }}>
                <img
                  src={data.photos[photoIdx]}
                  alt={`Memory ${photoIdx + 1}`}
                  loading="lazy"
                  style={{ width: '100%', aspectRatio: '4 / 5', objectFit: 'cover', borderRadius: '14px', display: 'block' }}
                />
                <p style={{ margin: '10px 0 0', fontSize: '0.78rem', color: '#78350f', fontWeight: 600 }}>
                  Photo {photoIdx + 1} of {data.photos.length}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
                {photoIdx < data.photos.length - 1 ? (
                  <button type="button" onClick={() => setPhotoIdx((i) => i + 1)} style={{ ...primaryBtnStyle, width: '100%' }}>
                    Next photo →
                  </button>
                ) : (
                  <button type="button" onClick={() => goToScene(scenes.length - 1)} style={{ ...primaryBtnStyle, width: '100%' }}>
                    One last toast →
                  </button>
                )}
              </div>
            </motion.section>
          )}

          {/* 7. FINAL TOAST + REPLY CTA (ONLY screen with branding) */}
          {currentScene === 'final' && (
            <motion.section
              key="ny27-final"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              style={{ textAlign: 'center', padding: '24px 12px' }}
            >
              {/* Simple, tasteful CSS/SVG champagne glasses toast */}
              <svg width="110" height="84" viewBox="0 0 110 84" fill="none" style={{ margin: '0 auto 16px', display: 'block' }} aria-hidden="true">
                <g transform="rotate(-14 42 42)">
                  <path d="M28 14H46L42 40C41 44 39 46 37 46C35 46 33 44 32 40L28 14Z" fill="#fde68a" fillOpacity="0.88" stroke="#fcd34d" strokeWidth="2" />
                  <path d="M37 46V68M29 68H45" stroke="#fcd34d" strokeWidth="2.5" strokeLinecap="round" />
                </g>
                <g transform="rotate(14 68 42)">
                  <path d="M64 14H82L78 40C77 44 75 46 73 46C71 46 69 44 68 40L64 14Z" fill="#fda4af" fillOpacity="0.82" stroke="#fcd34d" strokeWidth="2" />
                  <path d="M73 46V68M65 68H81" stroke="#fcd34d" strokeWidth="2.5" strokeLinecap="round" />
                </g>
                <path d="M55 6V12M47 10L51 14M63 10L59 14" stroke="#fcd34d" strokeWidth="2" strokeLinecap="round" />
              </svg>

              <h2 style={{ margin: '0 0 10px', fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.55rem, 6vw, 2rem)', lineHeight: 1.2, color: '#fcd34d', overflowWrap: 'anywhere' }}>
                Here&apos;s to us, {displayReceiver}.
              </h2>
              <p style={{ margin: '0 0 24px', fontSize: '1.05rem', color: '#fce7f3' }}>
                Happy 2027.
              </p>

              <a
                href={NEW_YEAR_2027_REPLY_CTA_URL}
                onClick={() => {
                  if (!isPreview) {
                    trackGiftEvent('reply_cta_click', { templateId: NEW_YEAR_2027_ID });
                  }
                }}
                style={{
                  ...primaryBtnStyle,
                  width: '100%',
                  textDecoration: 'none',
                  boxSizing: 'border-box',
                }}
              >
                Reply with a surprise
              </a>

              <footer style={{ marginTop: '24px', fontSize: '0.75rem', color: '#f9a8d4', opacity: 0.85 }}>
                Made with LovelyCrafts
              </footer>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const primaryBtnStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '50px',
  padding: '0 26px',
  borderRadius: '999px',
  border: 'none',
  background: 'linear-gradient(135deg, #fcd34d 0%, #f59e0b 100%)',
  color: '#1d0924',
  fontSize: '0.96rem',
  fontWeight: 800,
  cursor: 'pointer',
  boxShadow: '0 10px 26px rgba(245, 158, 11, 0.3)',
};
