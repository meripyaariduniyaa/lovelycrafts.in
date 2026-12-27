'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playSfx } from '@/lib/sfx';
import { triggerHaptic } from '@/lib/haptics';
import { springs } from '@/lib/motion';
import { trackGiftEvent } from '@/lib/analytics';
import { getTemplateMechanicsMeta } from '@/lib/mechanics-config';
import { BUBU_MEMES, BubuSticker, ReactionMemeStrip } from '../common/MemeStickers';
import ExperienceAudioToggle from '../common/ExperienceAudioToggle';
import GifMomentOverlay from '../common/GifMomentOverlay';
import ConfettiOverlay from '../common/ConfettiOverlay';
import ScratchReveal from '../common/ScratchReveal';
import TypewriterLetter from '../common/TypewriterLetter';

const NO_PLEADING_LABELS = [
  'No',
  'Are you sure?',
  'Really? 🥺',
  'Think again',
  'Last chance',
];
const MAX_NO_TAPS = 6;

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
   APOLOGY EXPERIENCE ("I'm Sorry")
   Scenes:
   1. YES-grows game ("Will you forgive me?")
   2. ScratchReveal (forgiveness line text reveal)
   3. TypewriterLetter -> complete -> onReachEnd(true)
   4. Thank you for forgiving me
───────────────────────────────────────────────────────── */
export default function ApologyExperience({ note, isPreview = false, onReachEnd, onGoToReact, reactUrl }) {
  const [scene, setScene] = useState(1);
  const reducedMotion = usePrefersReducedMotion();
  const meta = getTemplateMechanicsMeta('emotional-apology');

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

  const recipientName = note?.recipient_name || 'My Love';
  const senderName = note?.custom_details?.sender_name || note?.sender_name || '';
  const whatHappenedType = note?.custom_details?.what_happened_type || '';
  const letter =
    note?.custom_details?.letter ||
    note?.custom_message ||
    "I know I messed up, and saying sorry doesn't automatically erase the hurt. But I want you to know how deeply I regret my mistakes. You mean everything to me, and I want to make things right.";
  const forgivenessLine =
    note?.custom_details?.forgiveness_line ||
    `I am truly sorry, ${recipientName}. Thank you for your patience and your kind heart. 💚`;

  const goNext = () => setScene((s) => s + 1);

  return (
    <div
      style={{
        background: meta.bgGradient || '#f0fdfa',
        minHeight: isPreview ? '100%' : '100vh',
        height: isPreview ? '100%' : 'auto',
        fontFamily: "'Inter', sans-serif",
        overflowX: 'hidden',
        position: 'relative',
        color: meta.ink,
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Dancing+Script:wght@600;700&family=Caveat:wght@500;600;700&display=swap');
      `}</style>

      <ExperienceAudioToggle accentColor="#0f766e" />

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
            <SceneForgivenessYesGrows
              key="s1"
              recipientName={recipientName}
              senderName={senderName}
              whatHappenedType={whatHappenedType}
              reducedMotion={reducedMotion}
              onYes={goNext}
            />
          )}
          {scene === 2 && (
            <SceneScratchForgiveness
              key="s2"
              recipientName={recipientName}
              forgivenessLine={forgivenessLine}
              onNext={goNext}
            />
          )}
          {scene === 3 && (
            <SceneApologyLetter
              key="s3"
              recipientName={recipientName}
              senderName={senderName}
              whatHappenedType={whatHappenedType}
              letter={letter}
              onCompleteLetter={() => onReachEnd?.(true, () => setScene(1))}
              onNext={goNext}
            />
          )}
          {scene === 4 && (
            <SceneThankYou
              key="s4"
              recipientName={recipientName}
              senderName={senderName}
              reducedMotion={reducedMotion}
              onGoToReact={handleFinalEnd}
              onReplay={() => setScene(1)}
              hasReactAction={Boolean(onGoToReact || (resolvedReactUrl && !isPreview))}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   SCENE 1: YES-GROWS GAME ("Will you forgive me?")
   - YES grows each tap
   - NO shrinks and cycles pleading labels
   - After 6 attempts NO becomes YES (never traps receiver)
───────────────────────────────────────────────────────── */
function SceneForgivenessYesGrows({ recipientName, senderName, whatHappenedType, reducedMotion, onYes }) {
  const [noTaps, setNoTaps] = useState(0);
  const [showForgiveMoment, setShowForgiveMoment] = useState(false);
  const trackedRef = useRef(false);

  const noBecameYes = noTaps >= MAX_NO_TAPS;

  const whatHappenedLabels = {
    hurtful: 'I said something hurtful 😔',
    fight: 'We had an unnecessary fight 💔',
    not_there: "I wasn't there when you needed me 🥺",
    other: 'Something I deeply regret ✍️',
  };
  const reasonLabel = whatHappenedLabels[whatHappenedType] || '';

  const reactiveMemes = [
    { src: BUBU_MEMES.sorrySad, caption: "I'm really sorry…" },
    { src: BUBU_MEMES.pleadingEyes, caption: 'Notice me please 🥺' },
    { src: BUBU_MEMES.cryTears, caption: 'My heart hurts too 😭' },
    { src: BUBU_MEMES.phoneCry, caption: 'I truly regret it 💔' },
    { src: BUBU_MEMES.sorryBow, caption: 'Deepest apologies 🙏' },
  ];
  const activeMeme = reactiveMemes[Math.min(noTaps, reactiveMemes.length - 1)];

  const resolveForgiven = useCallback(() => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackGiftEvent('game_complete', { template: 'emotional-apology', game: 'yes_grows' });
    }
    try {
      playSfx('fanfare');
      triggerHaptic('success');
    } catch {}
    if (reducedMotion) {
      onYes();
      return;
    }
    setShowForgiveMoment(true);
  }, [onYes, reducedMotion]);

  const handleNoTap = () => {
    if (noBecameYes) {
      resolveForgiven();
      return;
    }
    try {
      playSfx('dodge');
      triggerHaptic('warning');
    } catch {}
    setNoTaps((prev) => prev + 1);
  };

  const yesScale = Math.min(1 + noTaps * 0.12, 1.56);
  const noScale = noBecameYes ? 1 : Math.max(0.76, 1 - noTaps * 0.045);
  const noLabel = noBecameYes
    ? 'Yes, okay 💚'
    : NO_PLEADING_LABELS[Math.min(noTaps, NO_PLEADING_LABELS.length - 1)];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: reducedMotion ? 0 : 0.35 }}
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
      <GifMomentOverlay
        open={showForgiveMoment}
        src={BUBU_MEMES.forgivenHug}
        caption="Thank you for giving us another chance 🫂💚"
        duration={1350}
        accentColor="#0f766e"
        onComplete={() => {
          setShowForgiveMoment(false);
          onYes();
        }}
      />

      <div style={{ width: '100%', maxWidth: '390px' }}>
        <div style={{ marginBottom: '0.85rem', minHeight: '110px', display: 'flex', justifyContent: 'center' }}>
          <BubuSticker
            key={activeMeme.src}
            src={activeMeme.src}
            caption={activeMeme.caption}
            size={104}
            loading="eager"
          />
        </div>

        <span
          style={{
            fontSize: '0.74rem',
            fontWeight: 800,
            color: '#0f766e',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            display: 'block',
            marginBottom: '0.45rem',
          }}
        >
          From The Heart
        </span>

        {reasonLabel && (
          <div
            style={{
              display: 'inline-block',
              background: 'rgba(15, 118, 110, 0.1)',
              padding: '5px 12px',
              borderRadius: '999px',
              fontSize: '0.78rem',
              color: '#0f766e',
              fontWeight: 600,
              marginBottom: '0.65rem',
            }}
          >
            {reasonLabel}
          </div>
        )}

        <h1
          style={{
            fontFamily: "'Dancing Script', cursive",
            fontSize: 'clamp(2.1rem, 7vw, 3rem)',
            color: '#134e4a',
            margin: '0 0 0.65rem',
            lineHeight: 1.15,
          }}
        >
          Will you forgive me, {recipientName}?
        </h1>

        <p style={{ color: '#475569', fontSize: '0.94rem', marginBottom: '2rem', lineHeight: 1.55 }}>
          {senderName ? `${senderName} promises` : 'I promise'} to listen better, care deeper, and cherish your peace.
        </p>

        {/* YES-grows / NO-shrinks controls (>=44px tap targets) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1.15rem',
            minHeight: '130px',
            justifyContent: 'center',
          }}
        >
          <motion.button
            type="button"
            animate={{ scale: yesScale }}
            transition={reducedMotion ? { duration: 0 } : springs.snappy}
            onClick={resolveForgiven}
            style={{
              minHeight: '48px',
              minWidth: '180px',
              padding: '12px 28px',
              borderRadius: '999px',
              background: 'linear-gradient(135deg, #0d9488, #0f766e)',
              border: 'none',
              color: '#fff',
              fontSize: '1.05rem',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 8px 24px rgba(15, 118, 110, 0.32)',
              touchAction: 'manipulation',
            }}
          >
            Yes, I forgive you 💚
          </motion.button>

          <motion.button
            type="button"
            animate={{ scale: noScale }}
            transition={reducedMotion ? { duration: 0 } : springs.snappy}
            onClick={handleNoTap}
            style={{
              minHeight: '44px',
              minWidth: '136px',
              padding: '10px 22px',
              borderRadius: '999px',
              background: noBecameYes
                ? 'linear-gradient(135deg, #14b8a6, #0d9488)'
                : 'rgba(19, 78, 74, 0.08)',
              border: noBecameYes ? 'none' : '1px solid rgba(19, 78, 74, 0.22)',
              color: noBecameYes ? '#fff' : '#334155',
              fontSize: '0.92rem',
              fontWeight: 700,
              cursor: 'pointer',
              touchAction: 'manipulation',
            }}
          >
            {noLabel}
          </motion.button>
        </div>

        {noTaps > 0 && (
          <p style={{ fontSize: '0.84rem', color: '#0f766e', marginTop: '1.25rem', fontWeight: 600 }}>
            {noBecameYes
              ? 'Both buttons say yes now — thank you for your big heart 💚'
              : `Attempt ${noTaps} of ${MAX_NO_TAPS} — I really mean it 🥺`}
          </p>
        )}
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────
   SCENE 2: SCRATCH REVEAL (FORGIVENESS LINE TEXT)
───────────────────────────────────────────────────────── */
function SceneScratchForgiveness({ recipientName, forgivenessLine, onNext }) {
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
        <p style={{ color: '#0f766e', fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.16em', textTransform: 'uppercase', margin: '0 0 0.4rem' }}>
          A Sincere Promise
        </p>
        <h2
          style={{
            fontFamily: "'Dancing Script', cursive",
            fontSize: 'clamp(1.9rem, 6vw, 2.5rem)',
            color: '#134e4a',
            margin: '0 0 1.25rem',
          }}
        >
          Just for you, {recipientName}
        </h2>

        <ScratchReveal
          template="emotional-apology"
          text={forgivenessLine}
          foilLabel="Scratch to reveal"
          foilSublabel="Rub gently with your finger"
          height="220px"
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
                ? 'linear-gradient(135deg, #0d9488, #0f766e)'
                : 'rgba(15, 118, 110, 0.12)',
              border: revealed ? 'none' : '1px solid rgba(15, 118, 110, 0.28)',
              color: revealed ? '#fff' : '#0f766e',
              fontSize: '0.96rem',
              fontWeight: 700,
              cursor: 'pointer',
              touchAction: 'manipulation',
            }}
          >
            Read my full letter 💌
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────
   SCENE 3: TYPEWRITER APOLOGY LETTER -> onReachEnd(true)
───────────────────────────────────────────────────────── */
function SceneApologyLetter({ recipientName, senderName, whatHappenedType, letter, onCompleteLetter, onNext }) {
  const [letterDone, setLetterDone] = useState(false);

  const handleComplete = useCallback(() => {
    setLetterDone(true);
    try {
      playSfx('chime');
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
        <p style={{ color: '#0f766e', fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.16em', textTransform: 'uppercase', margin: '0 0 0.75rem' }}>
          A Letter of Apology
        </p>

        <TypewriterLetter
          template="emotional-apology"
          greeting={`Dearest ${recipientName},`}
          message={letter}
          signOff="Sincerely, with all my heart,"
          senderName={senderName || 'Yours always'}
          minHeight="240px"
          maxHeight="360px"
          onComplete={handleComplete}
        />

        {letterDone && (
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
              width: '100%',
              minHeight: '48px',
              marginTop: '1.25rem',
              padding: '12px 24px',
              borderRadius: '999px',
              background: 'linear-gradient(135deg, #0d9488, #0f766e)',
              border: 'none',
              color: '#fff',
              fontSize: '0.98rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 6px 22px rgba(15, 118, 110, 0.3)',
              touchAction: 'manipulation',
            }}
          >
            Continue →
          </button>
        )}
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────
   SCENE 4: THANK YOU (FORGIVENESS EMBRACED)
───────────────────────────────────────────────────────── */
function SceneThankYou({ recipientName, senderName, reducedMotion, onReplay, onGoToReact, hasReactAction }) {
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
        padding: '2rem 1.25rem',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {!reducedMotion && (
        <ConfettiOverlay active mode="hearts" colors={['#14b8a6', '#f43f5e', '#fbbf24', '#2dd4bf']} count={32} />
      )}

      <div style={{ width: '100%', maxWidth: '390px', position: 'relative', zIndex: 2 }}>
        <div style={{ marginBottom: '0.75rem', display: 'flex', justifyContent: 'center' }}>
          <BubuSticker src={BUBU_MEMES.forgivenHug} caption="Best hug ever 🫂💚" size={108} loading="eager" />
        </div>

        <h2
          style={{
            fontFamily: "'Dancing Script', cursive",
            fontSize: 'clamp(2.1rem, 7vw, 2.9rem)',
            color: '#0f766e',
            margin: '0 0 0.5rem',
            lineHeight: 1.15,
          }}
        >
          Thank You For Forgiving Me
        </h2>

        <p style={{ color: '#134e4a', fontSize: '0.98rem', margin: '0 0 1.25rem', fontWeight: 600, lineHeight: 1.55 }}>
          You mean the world to me, {recipientName}. Thank you for giving us a fresh start.
        </p>

        <div
          style={{
            background: 'rgba(255, 255, 255, 0.85)',
            border: '1px solid rgba(15, 118, 110, 0.2)',
            borderRadius: '18px',
            padding: '1.15rem',
            marginBottom: '1rem',
          }}
        >
          <p style={{ margin: 0, fontSize: '0.92rem', color: '#334155', lineHeight: 1.6 }}>
            Forever grateful, <strong style={{ color: '#0f766e' }}>{senderName || 'Me'}</strong> ✨
          </p>
        </div>

        <ReactionMemeStrip mood="sorry" size={64} />

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', marginTop: '1rem' }}>
          {hasReactAction && (
            <button
              type="button"
              id="apology-final-wrap-btn"
              onClick={() => {
                try {
                  triggerHaptic('success');
                } catch {}
                onGoToReact();
              }}
              style={{
                width: '100%',
                minHeight: '50px',
                padding: '14px 24px',
                borderRadius: '999px',
                background: 'linear-gradient(135deg, #14b8a6 0%, #0f766e 100%)',
                border: 'none',
                color: '#fff',
                fontSize: '1rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 8px 26px rgba(15, 118, 110, 0.35)',
                touchAction: 'manipulation',
              }}
            >
              Send Your Reaction 💌
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              try {
                triggerHaptic('selection');
              } catch {}
              onReplay();
            }}
            style={{
              minHeight: '44px',
              padding: '10px 24px',
              borderRadius: '999px',
              background: 'rgba(15, 118, 110, 0.1)',
              border: '1px solid rgba(15, 118, 110, 0.28)',
              color: '#0f766e',
              fontSize: '0.9rem',
              fontWeight: 700,
              cursor: 'pointer',
              touchAction: 'manipulation',
            }}
          >
            🔄 Replay Experience
          </button>
        </div>
      </div>
    </motion.div>
  );
}
