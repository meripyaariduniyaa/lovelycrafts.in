'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playSfx } from '@/lib/sfx';
import { triggerHaptic } from '@/lib/haptics';
import { springs } from '@/lib/motion';
import { trackGiftEvent } from '@/lib/analytics';
import { getTemplateMechanicsMeta } from '@/lib/mechanics-config';
import { BUBU_MEMES, BubuSticker, ReactionMemeStrip } from '../common/MemeStickers';
import ExperienceAudioToggle from '../common/ExperienceAudioToggle';
import ConfettiOverlay from '../common/ConfettiOverlay';
import ScratchReveal from '../common/ScratchReveal';
import TypewriterLetter from '../common/TypewriterLetter';

const WHEEL_COLORS = ['#f59e0b', '#e11d48', '#b45309', '#d97706', '#fb718a', '#92400e'];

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

/* ─────────────────────────────────────────────────────────
   ANNIVERSARY EXPERIENCE
   Scenes:
   1. Happy Anniversary celebration
   2. Live elapsed timer (if date provided)
   3. CSS-transform Spin Wheel of Memories (visits each segment once)
   4. ScratchReveal (couple photo or fallback text)
   5. TypewriterLetter -> complete -> onReachEnd(true)
───────────────────────────────────────────────────────── */
export default function AnniversaryExperience({ note, isPreview = false, onReachEnd, onGoToReact, reactUrl }) {
  const [scene, setScene] = useState(1);
  const reducedMotion = usePrefersReducedMotion();
  const meta = getTemplateMechanicsMeta('anniversary');

  const targetSlug = note?.slug || note?.custom_slug || note?.id || '';
  const resolvedReactUrl = reactUrl || (targetSlug ? `/p/${encodeURIComponent(targetSlug)}/react` : '');

  const handleFinalEnd = useCallback(() => {
    onReachEnd?.(true, () => setScene(1));
    if (onGoToReact) {
      onGoToReact();
      return;
    }
    if (resolvedReactUrl && !isPreview) {
      window.location.href = resolvedReactUrl;
    }
  }, [isPreview, onGoToReact, onReachEnd, resolvedReactUrl]);

  const name = note?.recipient_name || 'My Love';
  const senderName = note?.custom_details?.sender_name || note?.sender_name || '';
  const anniversaryDateStr = note?.custom_details?.anniversary_date || '';
  const firstMetDateStr = note?.custom_details?.first_met_date || '';
  const journey = Array.isArray(note?.custom_details?.journey) ? note.custom_details.journey : [];
  const reasons = Array.isArray(note?.custom_details?.reasons) ? note.custom_details.reasons : [];
  const letter =
    note?.custom_details?.letter ||
    note?.custom_message ||
    'Every chapter with you has been better than the last. Thank you for the laughter, the patience, and all the little moments that make our story home.';
  const rawPhotos =
    note?.image_urls ||
    note?.images ||
    note?.photos ||
    note?.custom_details?.images ||
    note?.custom_details?.photos ||
    [];
  const photos = useMemo(
    () =>
      (Array.isArray(rawPhotos) ? rawPhotos : [])
        .map((p) => (typeof p === 'string' ? p : p?.url))
        .filter(Boolean),
    [rawPhotos]
  );

  // Build predetermined spin-wheel memory segments (4-6 items, never empty)
  const wheelMemories = useMemo(() => {
    const items = [];
    journey.forEach((j, idx) => {
      if (j && (j.memory || j.date)) {
        items.push({
          label: j.date ? String(j.date).slice(0, 14) : `Chapter ${idx + 1}`,
          text: j.memory || `Memory from ${j.date}`,
          emoji: '✨',
        });
      }
    });
    reasons.forEach((r, idx) => {
      if (typeof r === 'string' && r.trim()) {
        items.push({
          label: `Reason ${idx + 1}`,
          text: r.trim(),
          emoji: '💛',
        });
      }
    });

    if (items.length < 4) {
      const defaults = [
        { label: 'First Laugh', text: 'The moment everything clicked and felt easy.', emoji: '😊' },
        { label: 'Late Talks', text: 'Hours passing like minutes whenever we talk.', emoji: '🌙' },
        { label: 'Little Joys', text: 'Ordinary days that feel special beside you.', emoji: '☕' },
        { label: 'What’s Next', text: 'All the memories still waiting for us ahead.', emoji: '🥂' },
      ];
      defaults.forEach((d) => {
        if (items.length < 4) items.push(d);
      });
    }
    return items.slice(0, 6);
  }, [journey, reasons]);

  const goNext = () => setScene((s) => s + 1);

  return (
    <div
      style={{
        background: meta.bgGradient || '#f8f3eb',
        minHeight: isPreview ? '100%' : '100vh',
        height: isPreview ? '100%' : 'auto',
        fontFamily: "'Inter', sans-serif",
        overflowX: 'hidden',
        position: 'relative',
        color: meta.ink,
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Dancing+Script:wght@600;700&family=Caveat:wght@500;700&display=swap');
      `}</style>

      <ExperienceAudioToggle accentColor="#b45309" />

      <div
        style={{
          width: '100%',
          maxWidth: '430px',
          margin: '0 auto',
          minHeight: isPreview ? '100%' : '100vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <AnimatePresence mode="wait">
          {scene === 1 && (
            <SceneCelebration
              key="s1"
              name={name}
              reducedMotion={reducedMotion}
              onNext={goNext}
            />
          )}
          {scene === 2 && (
            <SceneTimer
              key="s2"
              anniversaryDateStr={anniversaryDateStr}
              firstMetDateStr={firstMetDateStr}
              name={name}
              onNext={goNext}
            />
          )}
          {scene === 3 && (
            <SceneSpinWheel
              key="s3"
              memories={wheelMemories}
              reducedMotion={reducedMotion}
              onNext={goNext}
            />
          )}
          {scene === 4 && (
            <SceneScratchPhoto
              key="s4"
              name={name}
              photoUrl={photos[0] || null}
              onNext={goNext}
            />
          )}
          {scene === 5 && (
            <SceneLetter
              key="s5"
              letter={letter}
              name={name}
              senderName={senderName}
              onCompleteLetter={() => onReachEnd?.(true, () => setScene(1))}
              onEnd={handleFinalEnd}
              hasReactAction={Boolean(onGoToReact || (resolvedReactUrl && !isPreview))}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ── SCENE 1: Celebration ── */
function SceneCelebration({ name, reducedMotion, onNext }) {
  useEffect(() => {
    try {
      playSfx('fanfare');
    } catch {}
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        padding: '2rem 1.25rem',
        textAlign: 'center',
      }}
    >
      {!reducedMotion && (
        <ConfettiOverlay
          active
          mode="confetti"
          colors={['#fbbf24', '#f43f5e', '#b45309', '#fde68a', '#d97706']}
          count={38}
        />
      )}
      <div style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: '360px' }}>
        <div style={{ marginBottom: '0.85rem', display: 'flex', justifyContent: 'center' }}>
          <BubuSticker src={BUBU_MEMES.birthdayHappy} caption="Happy Anniversary! 🥂" size={112} loading="eager" />
        </div>
        <h1
          style={{
            fontFamily: "'Dancing Script', cursive",
            fontSize: 'clamp(2.2rem, 8vw, 3.3rem)',
            color: '#92400e',
            margin: '0 0 0.35rem',
            lineHeight: 1.15,
          }}
        >
          Happy Anniversary
        </h1>
        <h2
          style={{
            fontFamily: "'Dancing Script', cursive",
            fontSize: 'clamp(1.8rem, 6vw, 2.5rem)',
            color: '#be123c',
            margin: '0 0 1rem',
          }}
        >
          {name}! 💕
        </h2>
        <p style={{ color: '#78350f', fontSize: '0.96rem', marginBottom: '2rem', fontWeight: 600, lineHeight: 1.5 }}>
          Here&apos;s to every beautiful moment we&apos;ve shared ✨
        </p>
        <button
          type="button"
          onClick={() => {
            try {
              playSfx('whoosh');
              triggerHaptic('selection');
            } catch {}
            onNext();
          }}
          style={{
            minHeight: '48px',
            padding: '12px 32px',
            borderRadius: '999px',
            background: 'linear-gradient(135deg, #d97706, #92400e)',
            border: 'none',
            color: '#fff',
            fontSize: '1rem',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 6px 22px rgba(180, 83, 9, 0.32)',
            touchAction: 'manipulation',
          }}
        >
          Begin our story →
        </button>
      </div>
    </motion.div>
  );
}

/* ── SCENE 2: Live Timer ── */
function SceneTimer({ anniversaryDateStr, firstMetDateStr, name, onNext }) {
  const [elapsed, setElapsed] = useState(null);

  const calcElapsed = useCallback(() => {
    const dateStr = anniversaryDateStr || firstMetDateStr;
    if (!dateStr) return null;
    const start = new Date(dateStr);
    if (isNaN(start.getTime())) return null;
    const diffMs = Date.now() - start.getTime();
    if (diffMs < 0) return null;

    const totalSeconds = Math.floor(diffMs / 1000);
    const seconds = totalSeconds % 60;
    const totalMinutes = Math.floor(totalSeconds / 60);
    const minutes = totalMinutes % 60;
    const totalHours = Math.floor(totalMinutes / 60);
    const hours = totalHours % 24;
    const totalDays = Math.floor(totalHours / 24);
    const days = totalDays % 30;
    const months = Math.floor(totalDays / 30) % 12;
    const years = Math.floor(totalDays / 365);

    return { years, months, days, hours, minutes, seconds, totalDays };
  }, [anniversaryDateStr, firstMetDateStr]);

  useEffect(() => {
    setElapsed(calcElapsed());
    const interval = setInterval(() => setElapsed(calcElapsed()), 1000);
    return () => clearInterval(interval);
  }, [calcElapsed]);

  const units = elapsed
    ? [
        { label: 'Years', value: elapsed.years },
        { label: 'Months', value: elapsed.months },
        { label: 'Days', value: elapsed.days },
        { label: 'Hours', value: elapsed.hours },
        { label: 'Minutes', value: elapsed.minutes },
        { label: 'Seconds', value: elapsed.seconds },
      ]
    : [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.25rem',
        textAlign: 'center',
      }}
    >
      <p style={{ color: '#92400e', fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
        ⏰ Time Together
      </p>
      <h2
        style={{
          fontFamily: "'Dancing Script', cursive",
          fontSize: 'clamp(1.7rem, 5.5vw, 2.3rem)',
          color: '#451a03',
          margin: '0 0 1.5rem',
        }}
      >
        Every second with you is precious, {name}
      </h2>

      {elapsed ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.65rem', width: '100%', maxWidth: '350px', marginBottom: '1.25rem' }}>
            {units.map((u) => (
              <div
                key={u.label}
                style={{
                  background: 'rgba(255, 255, 255, 0.85)',
                  border: '1px solid rgba(180, 83, 9, 0.25)',
                  borderRadius: '14px',
                  padding: '0.85rem 0.4rem',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#b45309', lineHeight: 1 }}>
                  {String(u.value).padStart(2, '0')}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#78350f', fontWeight: 700, textTransform: 'uppercase', marginTop: '0.3rem' }}>
                  {u.label}
                </div>
              </div>
            ))}
          </div>
          <p style={{ color: '#78350f', fontSize: '0.92rem', marginBottom: '1.75rem', fontWeight: 600 }}>
            {elapsed.totalDays.toLocaleString()} days together and counting… 🥂
          </p>
        </>
      ) : (
        <p style={{ color: '#78350f', marginBottom: '1.75rem', fontSize: '0.98rem', fontWeight: 600 }}>
          Every moment with you is worth celebrating 🥂
        </p>
      )}

      <button
        type="button"
        onClick={() => {
          try {
            playSfx('whoosh');
            triggerHaptic('selection');
          } catch {}
          onNext();
        }}
        style={{
          minHeight: '48px',
          padding: '12px 32px',
          borderRadius: '999px',
          background: 'linear-gradient(135deg, #d97706, #92400e)',
          border: 'none',
          color: '#fff',
          fontSize: '0.98rem',
          fontWeight: 700,
          cursor: 'pointer',
          touchAction: 'manipulation',
        }}
      >
        Spin our memories 🎡 →
      </button>
    </motion.div>
  );
}

/* ── SCENE 3: CSS-transform Spin Wheel of Memories ──
   Predetermined cycling so every memory is seen once with
   no endless repeat; after all segments seen, "Next" unlocks.
──────────────────────────────────────────────────────── */
function SceneSpinWheel({ memories, reducedMotion, onNext }) {
  const count = memories.length;
  const sliceDeg = 360 / count;

  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [seenIndices, setSeenIndices] = useState([]);
  const [activeIndex, setActiveIndex] = useState(null);
  const trackedRef = useRef(false);

  const allSeen = seenIndices.length >= count;

  // Build conic-gradient segments for a crisp CSS-only wheel
  const wheelGradient = useMemo(() => {
    const stops = memories.map((_, i) => {
      const start = (i * sliceDeg).toFixed(2);
      const end = ((i + 1) * sliceDeg).toFixed(2);
      const color = WHEEL_COLORS[i % WHEEL_COLORS.length];
      return `${color} ${start}deg ${end}deg`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  }, [memories, sliceDeg]);

  const handleSpin = useCallback(() => {
    if (spinning || allSeen) return;
    const nextIdx = seenIndices.length; // predetermined sequential cycle (no repeats)
    // Pointer is at the top (0 deg). Center of slice i is at i * sliceDeg + sliceDeg / 2.
    // To place slice nextIdx under top pointer: final angle mod 360 == (360 - centerDeg).
    const targetMod = (360 - (nextIdx * sliceDeg + sliceDeg / 2) + 360) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const extraSpins = reducedMotion ? 0 : 720;
    const nextRotation = rotation + extraSpins + delta;

    setSpinning(true);
    setRotation(nextRotation);
    try {
      playSfx('whoosh');
      triggerHaptic('selection');
    } catch {}

    const completeSpin = () => {
      setSpinning(false);
      setActiveIndex(nextIdx);
      setSeenIndices((prev) => {
        if (prev.includes(nextIdx)) return prev;
        const updated = [...prev, nextIdx];
        if (updated.length >= count && !trackedRef.current) {
          trackedRef.current = true;
          trackGiftEvent('game_complete', { template: 'anniversary', game: 'spin_wheel' });
          try {
            playSfx('fanfare');
            triggerHaptic('success');
          } catch {}
        } else {
          try {
            playSfx('sparkle');
          } catch {}
        }
        return updated;
      });
    };

    if (reducedMotion) {
      completeSpin();
    } else {
      setTimeout(completeSpin, 1100);
    }
  }, [allSeen, count, reducedMotion, rotation, seenIndices.length, sliceDeg, spinning]);

  const activeMemory = activeIndex !== null ? memories[activeIndex] : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.75rem 1.25rem',
        textAlign: 'center',
      }}
    >
      <p style={{ color: '#92400e', fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.16em', textTransform: 'uppercase', margin: '0 0 0.35rem' }}>
        Spin Wheel of Memories ({seenIndices.length}/{count})
      </p>
      <h2
        style={{
          fontFamily: "'Dancing Script', cursive",
          fontSize: 'clamp(1.85rem, 6vw, 2.4rem)',
          color: '#451a03',
          margin: '0 0 1.25rem',
        }}
      >
        Spin to unlock each moment
      </h2>

      {/* Wheel Container */}
      <div style={{ position: 'relative', width: '240px', height: '240px', margin: '0 auto 1.25rem' }}>
        {/* Top pointer */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '-10px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 0,
            height: 0,
            borderLeft: '11px solid transparent',
            borderRight: '11px solid transparent',
            borderTop: '20px solid #451a03',
            zIndex: 5,
            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.25))',
          }}
        />

        {/* Rotating wheel disc (CSS transform only) */}
        <div
          role="img"
          aria-label={`Spin wheel with ${count} memories`}
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            background: wheelGradient,
            border: '6px solid #fffbeb',
            boxShadow: '0 14px 32px -10px rgba(120, 53, 15, 0.38)',
            transform: `rotate(${rotation}deg)`,
            transition: reducedMotion ? 'none' : 'transform 1.05s cubic-bezier(0.22, 1, 0.36, 1)',
            position: 'relative',
          }}
        >
          {memories.map((m, idx) => {
            const angle = idx * sliceDeg + sliceDeg / 2;
            const visited = seenIndices.includes(idx);
            return (
              <span
                key={m.label + idx}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-76px)`,
                  fontSize: '1.2rem',
                  opacity: visited ? 0.55 : 1,
                }}
              >
                {visited ? '✓' : m.emoji}
              </span>
            );
          })}
        </div>

        {/* Center hub button */}
        <button
          type="button"
          onClick={handleSpin}
          disabled={spinning || allSeen}
          aria-label={allSeen ? 'All memories seen' : 'Spin the wheel'}
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '68px',
            height: '68px',
            borderRadius: '50%',
            border: '4px solid #fffbeb',
            background: allSeen ? '#059669' : '#451a03',
            color: '#fff',
            fontSize: '0.78rem',
            fontWeight: 800,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            cursor: spinning || allSeen ? 'default' : 'pointer',
            boxShadow: '0 6px 16px rgba(0,0,0,0.28)',
            zIndex: 4,
            touchAction: 'manipulation',
          }}
        >
          {allSeen ? 'Done' : spinning ? '…' : 'Spin'}
        </button>
      </div>

      {/* Revealed Memory Card */}
      <div
        aria-live="polite"
        style={{
          width: '100%',
          maxWidth: '360px',
          minHeight: '96px',
          borderRadius: '18px',
          padding: '16px 18px',
          background: 'rgba(255, 255, 255, 0.92)',
          border: '1px solid rgba(180, 83, 9, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '1.25rem',
        }}
      >
        {activeMemory ? (
          <>
            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
              {activeMemory.emoji} {activeMemory.label}
            </span>
            <p style={{ margin: 0, fontSize: '0.96rem', fontWeight: 600, color: '#451a03', lineHeight: 1.45, wordBreak: 'break-word' }}>
              {activeMemory.text}
            </p>
          </>
        ) : (
          <p style={{ margin: 0, fontSize: '0.92rem', color: '#78350f', fontWeight: 500 }}>
            Tap Spin to reveal memory 1 of {count} 🎡
          </p>
        )}
      </div>

      {/* Primary Action */}
      {!allSeen ? (
        <button
          type="button"
          onClick={handleSpin}
          disabled={spinning}
          style={{
            minHeight: '48px',
            minWidth: '180px',
            padding: '12px 28px',
            borderRadius: '999px',
            background: 'linear-gradient(135deg, #d97706, #92400e)',
            border: 'none',
            color: '#fff',
            fontSize: '0.98rem',
            fontWeight: 700,
            cursor: spinning ? 'default' : 'pointer',
            opacity: spinning ? 0.75 : 1,
            touchAction: 'manipulation',
          }}
        >
          {spinning ? 'Spinning…' : seenIndices.length === 0 ? 'Spin Wheel 🎡' : `Spin Next (${seenIndices.length}/${count})`}
        </button>
      ) : (
        <motion.button
          type="button"
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => {
            try {
              playSfx('whoosh');
              triggerHaptic('selection');
            } catch {}
            onNext();
          }}
          style={{
            minHeight: '48px',
            minWidth: '180px',
            padding: '12px 32px',
            borderRadius: '999px',
            background: 'linear-gradient(135deg, #f43f5e, #be123c)',
            border: 'none',
            color: '#fff',
            fontSize: '1rem',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: '0 6px 22px rgba(190, 18, 60, 0.3)',
            touchAction: 'manipulation',
          }}
        >
          Next →
        </motion.button>
      )}
    </motion.div>
  );
}

/* ── SCENE 4: ScratchReveal (Couple Photo) ── */
function SceneScratchPhoto({ name, photoUrl, onNext }) {
  const [revealed, setRevealed] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.25rem',
        textAlign: 'center',
      }}
    >
      <div style={{ width: '100%', maxWidth: '380px' }}>
        <p style={{ color: '#92400e', fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.16em', textTransform: 'uppercase', margin: '0 0 0.4rem' }}>
          Our Favourite Frame
        </p>
        <h2
          style={{
            fontFamily: "'Dancing Script', cursive",
            fontSize: 'clamp(1.9rem, 6vw, 2.4rem)',
            color: '#451a03',
            margin: '0 0 1.25rem',
          }}
        >
          Scratch to reveal, {name}
        </h2>

        <ScratchReveal
          template="anniversary"
          imageUrl={photoUrl}
          photoAlt={`Anniversary photo with ${name}`}
          text="Here is to every year we have celebrated and every year still ahead. 🥂💛"
          foilLabel="Scratch to reveal"
          foilSublabel="Rub gently with your finger"
          height="280px"
          borderRadius="20px"
          onComplete={() => setRevealed(true)}
        />

        <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={() => {
              try {
                playSfx('whoosh');
                triggerHaptic('selection');
              } catch {}
              onNext();
            }}
            style={{
              minHeight: '48px',
              minWidth: '190px',
              padding: '12px 28px',
              borderRadius: '999px',
              background: revealed
                ? 'linear-gradient(135deg, #d97706, #92400e)'
                : 'rgba(180, 83, 9, 0.12)',
              border: revealed ? 'none' : '1px solid rgba(180, 83, 9, 0.3)',
              color: revealed ? '#fff' : '#78350f',
              fontSize: '0.96rem',
              fontWeight: 700,
              cursor: 'pointer',
              touchAction: 'manipulation',
            }}
          >
            Read your letter 💌
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* ── SCENE 5: TypewriterLetter -> END ── */
function SceneLetter({ letter, name, senderName, onCompleteLetter, onEnd, hasReactAction }) {
  const [letterDone, setLetterDone] = useState(false);

  const handleComplete = useCallback(() => {
    setLetterDone(true);
    try {
      playSfx('sparkle');
    } catch {}
    onCompleteLetter?.();
  }, [onCompleteLetter]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.25rem',
        textAlign: 'center',
      }}
    >
      <div style={{ width: '100%', maxWidth: '390px' }}>
        <p style={{ color: '#92400e', fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.16em', textTransform: 'uppercase', margin: '0 0 0.75rem' }}>
          A Note For You
        </p>

        <TypewriterLetter
          template="anniversary"
          greeting={`My dearest ${name},`}
          message={letter}
          signOff="With all my love,"
          senderName={senderName || 'Your person'}
          minHeight="240px"
          maxHeight="360px"
          onComplete={handleComplete}
        />

        {letterDone && (
          <div style={{ marginTop: '1.25rem' }}>
            <ReactionMemeStrip mood="love" size={68} />
            <button
              type="button"
              id="anniversary-final-wrap-btn"
              onClick={() => {
                try {
                  triggerHaptic('success');
                } catch {}
                onEnd();
              }}
              style={{
                width: '100%',
                minHeight: '50px',
                marginTop: '1rem',
                padding: '14px 24px',
                borderRadius: '999px',
                background: 'linear-gradient(135deg, #d97706 0%, #92400e 100%)',
                border: 'none',
                color: '#fff',
                fontSize: '1rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 8px 26px rgba(180, 83, 9, 0.35)',
                touchAction: 'manipulation',
              }}
            >
              {hasReactAction ? 'Share Reaction 🥂' : "That's a wrap! 🥂"}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
