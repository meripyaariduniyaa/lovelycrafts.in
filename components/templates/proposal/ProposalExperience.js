'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playSfx } from '@/lib/sfx';
import { triggerHaptic } from '@/lib/haptics';
import { springs } from '@/lib/motion';
import { trackGiftEvent } from '@/lib/analytics';
import { getTemplateMechanicsMeta } from '@/lib/mechanics-config';
import { BUBU_MEMES, BubuSticker, ReactionMemeStrip } from '../common/MemeStickers';
import ExperienceAudioToggle from '../common/ExperienceAudioToggle';
import GifMomentOverlay from '../common/GifMomentOverlay';
import EmojiReactionBurst from '../common/EmojiReactionBurst';
import ConfettiOverlay from '../common/ConfettiOverlay';
import ScratchReveal from '../common/ScratchReveal';
import TapToRelease from '../common/TapToRelease';
import TypewriterLetter from '../common/TypewriterLetter';

const MAX_NO_ATTEMPTS = 5;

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
   PROPOSAL EXPERIENCE
   Scenes:
   1. YES/NO Question — touch-only dodging NO (5 attempts -> "Okay fine 😅")
   2. YES celebration confetti
   3. TapToRelease hearts -> reasons "why you"
   4. ScratchReveal -> main/ring photo (or fallback text)
   5. TypewriterLetter -> complete -> onReachEnd(true)
───────────────────────────────────────────────────────── */
export default function ProposalExperience({ note, isPreview = false, onReachEnd, onGoToReact, reactUrl }) {
  const [scene, setScene] = useState(1);
  const reducedMotion = usePrefersReducedMotion();
  const meta = getTemplateMechanicsMeta('proposal');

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
  const quotation = note?.custom_details?.quotation || '';
  const letter =
    note?.custom_details?.letter ||
    note?.custom_message ||
    'Every ordinary moment with you turns into my favourite memory. Thank you for being my calm, my laughter, and my home. Will you stay by my side for all the chapters ahead?';
  const rawReasons = note?.mechanicConfig?.reasonLines || note?.custom_details?.reasons || null;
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
        @keyframes floatHeart { 0%,100% { transform: translateY(0) rotate(-5deg); } 50% { transform: translateY(-10px) rotate(5deg); } }
      `}</style>

      <ExperienceAudioToggle accentColor="#e11d48" />

      <div
        style={{
          width: '100%',
          maxWidth: '430px',
          minWidth: '0',
          margin: '0 auto',
          minHeight: isPreview ? '100%' : '100vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <AnimatePresence mode="wait">
          {scene === 1 && (
            <Scene1YesNo
              key="s1"
              recipientName={recipientName}
              quotation={quotation}
              reducedMotion={reducedMotion}
              isPreview={isPreview}
              onYes={() => setScene(2)}
            />
          )}
          {scene === 2 && (
            <Scene2Confetti
              key="s2"
              recipientName={recipientName}
              reducedMotion={reducedMotion}
              onNext={() => setScene(3)}
            />
          )}
          {scene === 3 && (
            <Scene3Hearts
              key="s3"
              recipientName={recipientName}
              photos={photos}
              reasonLines={rawReasons}
              onNext={() => setScene(4)}
            />
          )}
          {scene === 4 && (
            <Scene4Scratch
              key="s4"
              recipientName={recipientName}
              photoUrl={photos[0] || null}
              onNext={() => setScene(5)}
            />
          )}
          {scene === 5 && (
            <Scene5Letter
              key="s5"
              letter={letter}
              senderName={senderName}
              recipientName={recipientName}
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

/* ─────────────────────────────────────────────────────────
   SCENE 1: YES / NO — touch-only dodging NO button
   - No hover dependency (click / tap only)
   - After 5 attempts, NO shrinks to "Okay fine 😅"
   - Tapping either button then resolves to YES
   - prefers-reduced-motion = shrink-only (no jumping)
───────────────────────────────────────────────────────── */
function Scene1YesNo({ recipientName, quotation, reducedMotion, isPreview = false, onYes }) {
  const [noPos, setNoPos] = useState({ x: 0, y: 0 });
  const [noAttempts, setNoAttempts] = useState(0);
  const [showYesMoment, setShowYesMoment] = useState(false);
  const gameTrackedRef = useRef(false);

  const isSurrendered = noAttempts >= MAX_NO_ATTEMPTS;

  const evadePhrases = [
    'No 😅',
    'Wait, really? 🥺',
    'Are you sure? 💔',
    'Wrong button! 😂',
    'Last chance... 🫣',
    'Okay fine 😅',
  ];

  const reactiveMemes = [
    { src: BUBU_MEMES.proposeHeart, caption: '' },
    { src: BUBU_MEMES.shyBlush, caption: 'Wait… really?! 😳' },
    { src: BUBU_MEMES.pleadingEyes, caption: 'Pretty please? 🥺' },
    { src: BUBU_MEMES.cryTears, caption: 'My heart is breaking!! 😭' },
    { src: BUBU_MEMES.dramaticCry, caption: 'Okay now you’re teasing me 😂' },
    { src: BUBU_MEMES.forgivenHug, caption: 'I knew it! 😅💕' },
  ];
  const activeMeme = reactiveMemes[Math.min(noAttempts, reactiveMemes.length - 1)];

  const resolveYes = useCallback(() => {
    if (!gameTrackedRef.current) {
      gameTrackedRef.current = true;
      trackGiftEvent('game_complete', { template: 'proposal', game: 'dodging_no' });
    }
    try {
      playSfx('fanfare');
      triggerHaptic('success');
    } catch {
      // Safe WebView fallback
    }
    if (reducedMotion) {
      onYes();
      return;
    }
    setShowYesMoment(true);
  }, [onYes, reducedMotion]);

  const handleNoTap = useCallback(() => {
    if (isSurrendered) {
      resolveYes();
      return;
    }

    try {
      playSfx('dodge');
      triggerHaptic('warning');
    } catch {
      // Safe WebView fallback
    }

    const nextAttempts = noAttempts + 1;
    setNoAttempts(nextAttempts);

    if (nextAttempts >= MAX_NO_ATTEMPTS) {
      setNoPos({ x: 0, y: 0 });
      return;
    }

    if (reducedMotion) {
      // Shrink-only under prefers-reduced-motion
      setNoPos({ x: 0, y: 0 });
      return;
    }

    // Keep displacement safely inside a 320px-430px mobile column
    const offsets = [
      { x: 24, y: -14 },
      { x: -28, y: 12 },
      { x: 22, y: 18 },
      { x: -24, y: -16 },
    ];
    const nextOffset = offsets[(nextAttempts - 1) % offsets.length];
    setNoPos(nextOffset);
  }, [isSurrendered, noAttempts, reducedMotion, resolveYes]);

  const currentNoText = evadePhrases[Math.min(noAttempts, evadePhrases.length - 1)];
  const yesScale = 1 + Math.min(noAttempts * 0.06, 0.24);
  const noScale = isSurrendered ? 0.92 : Math.max(0.84, 1 - noAttempts * 0.04);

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
        padding: isPreview ? '1.25rem 1rem' : '2rem 1.25rem',
        position: 'relative',
        overflow: 'hidden',
        textAlign: 'center',
      }}
    >
      <GifMomentOverlay
        open={showYesMoment}
        src={BUBU_MEMES.kissHearts}
        caption="YESSS!! Forever starts now 💕"
        duration={1300}
        accentColor="#e11d48"
        onComplete={() => {
          setShowYesMoment(false);
          onYes();
        }}
      />

      <div style={{ width: '100%', maxWidth: '380px', position: 'relative', zIndex: 2 }}>
        <div style={{ marginBottom: '0.85rem', minHeight: '115px', display: 'flex', justifyContent: 'center' }}>
          <BubuSticker
            key={activeMeme.src}
            src={activeMeme.src}
            caption={activeMeme.caption}
            size={isPreview ? 96 : 112}
            loading="eager"
          />
        </div>

        {quotation && (
          <p
            style={{
              fontFamily: "'Caveat', cursive",
              fontSize: '1.25rem',
              color: '#be123c',
              marginBottom: '1rem',
              lineHeight: 1.45,
              fontWeight: 600,
              wordBreak: 'break-word',
            }}
          >
            &ldquo;{quotation}&rdquo;
          </p>
        )}

        <h1
          style={{
            fontFamily: "'Dancing Script', cursive",
            fontSize: 'clamp(2rem, 7vw, 2.75rem)',
            color: '#881337',
            margin: '0 0 0.35rem',
            lineHeight: 1.2,
          }}
        >
          {recipientName},
        </h1>
        <p style={{ color: '#9f1239', fontSize: '1.1rem', marginBottom: '2rem', lineHeight: 1.5, fontWeight: 600 }}>
          Will you be mine? 💕
        </p>

        {/* Touch-friendly buttons (>=44px tap targets) */}
        <div
          style={{
            display: 'flex',
            gap: '0.85rem',
            justifyContent: 'center',
            alignItems: 'center',
            flexWrap: 'wrap',
            minHeight: '96px',
            position: 'relative',
          }}
        >
          <motion.button
            type="button"
            animate={{ scale: yesScale }}
            transition={reducedMotion ? { duration: 0 } : springs.snappy}
            whileTap={reducedMotion ? undefined : { scale: yesScale * 0.94 }}
            onClick={resolveYes}
            style={{
              minHeight: '48px',
              minWidth: '132px',
              padding: '12px 28px',
              borderRadius: '999px',
              background: 'linear-gradient(135deg, #f43f5e, #be123c)',
              border: 'none',
              color: '#fff',
              fontSize: '1.08rem',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 6px 22px rgba(225, 29, 72, 0.38)',
              zIndex: 10,
              touchAction: 'manipulation',
            }}
          >
            Yes! 💕
          </motion.button>

          <motion.button
            type="button"
            animate={
              reducedMotion
                ? { scale: noScale }
                : { x: noPos.x, y: noPos.y, scale: noScale }
            }
            transition={reducedMotion ? { duration: 0 } : springs.snappy}
            onClick={handleNoTap}
            style={{
              minHeight: '44px',
              minWidth: '124px',
              padding: '10px 20px',
              borderRadius: '999px',
              background: isSurrendered ? 'rgba(225, 29, 72, 0.12)' : 'rgba(136, 19, 55, 0.08)',
              border: isSurrendered ? '1.5px solid #e11d48' : '1px solid rgba(136, 19, 55, 0.2)',
              color: isSurrendered ? '#be123c' : '#57534e',
              fontSize: '0.96rem',
              fontWeight: 700,
              cursor: 'pointer',
              userSelect: 'none',
              whiteSpace: 'nowrap',
              touchAction: 'manipulation',
            }}
          >
            {currentNoText}
          </motion.button>
        </div>

        {noAttempts >= 2 && (
          <p
            style={{
              color: '#be123c',
              fontSize: '0.84rem',
              marginTop: '1.25rem',
              fontWeight: 600,
              fontStyle: 'italic',
            }}
          >
            {isSurrendered
              ? 'Tap either button to celebrate! 💕'
              : 'There is only one right answer here… 😉'}
          </p>
        )}
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────
   SCENE 2: CONFETTI CELEBRATION
───────────────────────────────────────────────────────── */
function Scene2Confetti({ recipientName, reducedMotion, onNext }) {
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
        position: 'relative',
        overflow: 'hidden',
        padding: '2rem 1.25rem',
        textAlign: 'center',
      }}
    >
      {!reducedMotion && (
        <ConfettiOverlay
          active
          mode="hearts"
          colors={['#f43f5e', '#fbbf24', '#ec4899', '#be123c', '#fda4af']}
          count={36}
        />
      )}

      <div style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: '360px' }}>
        <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'center' }}>
          <BubuSticker src={BUBU_MEMES.happyWalk} caption="Officially ours! 🎉" size={112} loading="eager" />
        </div>
        <h2
          style={{
            fontFamily: "'Dancing Script', cursive",
            fontSize: 'clamp(2.1rem, 7vw, 3rem)',
            color: '#881337',
            margin: '0 0 0.5rem',
          }}
        >
          They said YES! 💕
        </h2>
        <p style={{ color: '#9f1239', fontSize: '1.02rem', marginBottom: '2rem', fontWeight: 600, lineHeight: 1.5 }}>
          I saved a few reasons why it has always been you, {recipientName}.
        </p>
        <button
          type="button"
          onClick={() => {
            try {
              playSfx('chime');
              triggerHaptic('selection');
            } catch {}
            onNext();
          }}
          style={{
            minHeight: '48px',
            padding: '12px 32px',
            borderRadius: '999px',
            background: 'linear-gradient(135deg, #f43f5e, #be123c)',
            border: 'none',
            color: '#fff',
            fontSize: '1rem',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 6px 24px rgba(190, 18, 60, 0.3)',
            touchAction: 'manipulation',
          }}
        >
          Open why I love you →
        </button>
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────
   SCENE 3: TAP TO RELEASE HEARTS ("WHY YOU")
───────────────────────────────────────────────────────── */
function Scene3Hearts({ recipientName, photos, reasonLines, onNext }) {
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
      }}
    >
      <div style={{ width: '100%', maxWidth: '390px' }}>
        <p
          style={{
            textAlign: 'center',
            color: '#be123c',
            fontSize: '0.74rem',
            fontWeight: 800,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            margin: '0 0 0.5rem',
          }}
        >
          Why You, {recipientName}
        </p>
        <TapToRelease
          template="proposal"
          type="heart"
          photos={photos}
          reasonLines={reasonLines}
          title="Tap each heart"
          subtitle="Little reasons my heart picked you"
          nextLabel="Next heart"
          completeLabel="See our surprise"
          onComplete={onNext}
        />
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────
   SCENE 4: SCRATCH REVEAL (MAIN / RING PHOTO)
───────────────────────────────────────────────────────── */
function Scene4Scratch({ recipientName, photoUrl, onNext }) {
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
        <p
          style={{
            color: '#be123c',
            fontSize: '0.74rem',
            fontWeight: 800,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            margin: '0 0 0.4rem',
          }}
        >
          A Moment Just For Us
        </p>
        <h2
          style={{
            fontFamily: "'Dancing Script', cursive",
            fontSize: 'clamp(1.9rem, 6vw, 2.5rem)',
            color: '#881337',
            margin: '0 0 1.25rem',
          }}
        >
          Scratch to reveal, {recipientName}
        </h2>

        <ScratchReveal
          template="proposal"
          imageUrl={photoUrl}
          photoAlt={`Special memory with ${recipientName}`}
          text="Here is to forever, starting with us. 💍💕"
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
                ? 'linear-gradient(135deg, #f43f5e, #be123c)'
                : 'rgba(136, 19, 55, 0.1)',
              border: revealed ? 'none' : '1px solid rgba(136, 19, 55, 0.25)',
              color: revealed ? '#fff' : '#881337',
              fontSize: '0.96rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: revealed ? '0 6px 20px rgba(225, 29, 72, 0.35)' : 'none',
              touchAction: 'manipulation',
            }}
          >
            Read my letter 💌
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────
   SCENE 5: TYPEWRITER LETTER -> END
───────────────────────────────────────────────────────── */
function Scene5Letter({ letter, senderName, recipientName, onCompleteLetter, onEnd, hasReactAction }) {
  const [letterDone, setLetterDone] = useState(false);

  const handleLetterDone = useCallback(() => {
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
        <p
          style={{
            color: '#be123c',
            fontSize: '0.74rem',
            fontWeight: 800,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            margin: '0 0 0.75rem',
          }}
        >
          From My Heart
        </p>

        <TypewriterLetter
          template="proposal"
          greeting={`Dear ${recipientName},`}
          message={letter}
          signOff="Always yours,"
          senderName={senderName || 'Someone who loves you'}
          minHeight="240px"
          maxHeight="360px"
          onComplete={handleLetterDone}
        />

        {letterDone && (
          <div style={{ marginTop: '1.25rem' }}>
            <ReactionMemeStrip mood="love" size={68} />
            <button
              type="button"
              id="proposal-final-wrap-btn"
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
                background: 'linear-gradient(135deg, #f43f5e 0%, #be123c 100%)',
                border: 'none',
                color: '#fff',
                fontSize: '1rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 8px 26px rgba(225, 29, 72, 0.35)',
                touchAction: 'manipulation',
              }}
            >
              {hasReactAction ? 'Share Your Reaction 💍' : 'Always & Forever ♥'}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
