'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playSfx } from '@/lib/sfx';
import { triggerHaptic } from '@/lib/haptics';
import { springs } from '@/lib/motion';
import PolaroidStack from '../common/PolaroidStack';
import { BUBU_MEMES, BubuSticker, ReactionMemeStrip } from '../common/MemeStickers';
import ExperienceAudioToggle from '../common/ExperienceAudioToggle';
import GifMomentOverlay from '../common/GifMomentOverlay';
import EmojiReactionBurst from '../common/EmojiReactionBurst';
import ConfettiOverlay from '../common/ConfettiOverlay';


/* ─────────────────────────────────────────────────────────
   APOLOGY EXPERIENCE ("I'm Sorry")
   4-Scene Full Emotion Journey:
   1. Wax Seal Envelope & Handwritten Typewriter Letter
   2. "Will You Forgive Me?" — Runaway impossible NO button
   3. Sacred Memory Gallery / Promise Polaroids
   4. "Thank You For Forgiving Me 🥺" Warm Glow & Heart Shower
───────────────────────────────────────────────────────── */
export default function ApologyExperience({ note, isPreview = false, onReachEnd, onGoToReact, reactUrl }) {
  const [scene, setScene] = useState(1);

  const targetSlug = note?.slug || note?.custom_slug || note?.id || '';
  const resolvedReactUrl = reactUrl || (targetSlug ? `/p/${encodeURIComponent(targetSlug)}/react` : '');

  const handleFinalEnd = () => {
    if (onGoToReact) {
      onGoToReact();
      return;
    }
    if (resolvedReactUrl && !isPreview) {
      window.location.href = resolvedReactUrl;
      return;
    }
    onReachEnd?.(true, () => setScene(1));
  };


  const recipientName = note?.recipient_name || 'My Love';
  const senderName = note?.custom_details?.sender_name || '';
  const whatHappenedType = note?.custom_details?.what_happened_type || '';
  const letter = note?.custom_details?.letter || note?.custom_message || "I know I messed up, and saying sorry doesn't automatically erase the hurt. But I want you to know how deeply I regret my mistakes. You mean everything to me, and I want to make things right.";
  const photos = note?.image_urls || [];

  // Notify recipient wrapper when reaching the final scene
  useEffect(() => {
    if (scene === 4) {
      onReachEnd?.(true, () => setScene(1));
    }
  }, [scene, onReachEnd]);



  const goNext = () => setScene((s) => s + 1);

  return (
    <div
      style={{
        background: '#f8f3eb',
        minHeight: '100vh',
        fontFamily: "'Inter', sans-serif",
        overflow: 'hidden',
        position: 'relative',
        color: '#f1f5f9',
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Dancing+Script:wght@600;700&family=Caveat:wght@500;600;700&display=swap');
        @keyframes softRain {
          0% { transform: translateY(-30px); opacity: 0; }
          20% { opacity: 0.4; }
          90% { opacity: 0.4; }
          100% { transform: translateY(105vh); opacity: 0; }
        }
        @keyframes floatHeart {
          0%, 100% { transform: translateY(0) rotate(-4deg); opacity: 0.7; }
          50% { transform: translateY(-14px) rotate(4deg); opacity: 1; }
        }
        @keyframes pulseGlow {
          0%, 100% { box-shadow: 0 0 20px rgba(45, 212, 191, 0.25), 0 0 40px rgba(45, 212, 191, 0.1); }
          50% { box-shadow: 0 0 35px rgba(45, 212, 191, 0.45), 0 0 65px rgba(45, 212, 191, 0.25); }
        }
        @keyframes typewriterCursor {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
      `}</style>

      {/* Ambient background particles (gentle glowing droplets/starlight) */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1, overflow: 'hidden' }}>
        {Array.from({ length: 22 }).map((_, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${(i * 19 + 7) % 100}%`,
              top: '-20px',
              width: `${(i % 3) + 1.5}px`,
              height: `${12 + (i % 4) * 8}px`,
              background: 'linear-gradient(to bottom, transparent, rgba(94, 234, 212, 0.35))',
              borderRadius: '999px',
              animation: `softRain ${3 + (i % 4) * 0.8}s linear ${(i * 0.35).toFixed(2)}s infinite`,
            }}
          />
        ))}
      </div>

      {/* Floating Audio Toggle */}
      <ExperienceAudioToggle accentColor="#2dd4bf" />

      {/* Scene Flow Container */}
      <div style={{ position: 'relative', zIndex: 2, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <AnimatePresence mode="wait">
          {scene === 1 && (
            <SceneEnvelopeLetter
              key="s1"
              recipientName={recipientName}
              senderName={senderName}
              whatHappenedType={whatHappenedType}
              letter={letter}
              onNext={goNext}
            />
          )}

          {scene === 2 && (
            <SceneForgiveness
              key="s2"
              recipientName={recipientName}
              senderName={senderName}
              onYes={goNext}
            />
          )}

          {scene === 3 && (
            <SceneMemories
              key="s3"
              photos={photos}
              recipientName={recipientName}
              senderName={senderName}
              onNext={goNext}
            />
          )}

          {scene === 4 && (
            <SceneThankYou
              key="s4"
              recipientName={recipientName}
              senderName={senderName}
              onGoToReact={handleFinalEnd}
              onReplay={() => setScene(1)}
              reactUrl={resolvedReactUrl}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   SCENE 1: WAX SEAL ENVELOPE & HANDWRITTEN APOLOGY LETTER
───────────────────────────────────────────────────────── */
function SceneEnvelopeLetter({ recipientName, senderName, whatHappenedType, letter, onNext }) {
  const [isOpened, setIsOpened] = useState(false);
  const [displayedText, setDisplayedText] = useState('');
  const [isTypingComplete, setIsTypingComplete] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  const handleOpenEnvelope = () => {
    setIsOpened(true);
    setBurstKey((k) => k + 1);
    playSfx('waxSeal');
    triggerHaptic('medium');
  };

  const whatHappenedLabels = {
    hurtful: 'I said something hurtful 😔',
    fight: 'We had an unnecessary fight 💔',
    not_there: "I wasn't there when you needed me 🥺",
    other: 'Something I deeply regret ✍️',
  };

  const reasonLabel = whatHappenedLabels[whatHappenedType] || '';

  // Typewriter effect when envelope opens
  useEffect(() => {
    if (!isOpened) return;
    setDisplayedText('');
    setIsTypingComplete(false);

    let currentIndex = 0;
    const speed = letter.length > 300 ? 18 : 28;
    const timer = setInterval(() => {
      if (currentIndex < letter.length) {
        setDisplayedText(letter.slice(0, currentIndex + 1));
        currentIndex++;
      } else {
        clearInterval(timer);
        setIsTypingComplete(true);
        playSfx('chime');
      }
    }, speed);

    return () => clearInterval(timer);
  }, [isOpened, letter]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.5 }}
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.25rem',
        background: 'radial-gradient(ellipse at 50% 35%, #f8f3eb 0%, #f8f3eb 100%)',
      }}
    >
      {!isOpened ? (
        /* Envelope State */
        <motion.div
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 20 }}
          style={{ textAlign: 'center', maxWidth: '380px', width: '100%', position: 'relative' }}
        >
          <EmojiReactionBurst burstKey={burstKey} emojis={['🕊️', '✨', '💚', '💌']} count={10} />
          <div style={{ marginBottom: '0.65rem' }}>
            <BubuSticker src={BUBU_MEMES.sorrySad} caption="I'm really sorry..." size={96} loading="eager" />
          </div>

          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              color: '#0f766e',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              display: 'block',
              marginBottom: '0.5rem',
            }}
          >
            A Private Sincere Message
          </span>

          <h1
            style={{
              fontFamily: "'Dancing Script', cursive",
              fontSize: 'clamp(2rem, 7vw, 2.75rem)',
              color: '#1c1917',
              margin: '0 0 0.5rem',
            }}
          >
            For {recipientName}
          </h1>

          <p style={{ color: '#57534e', fontSize: '0.9rem', marginBottom: '2rem', lineHeight: 1.5 }}>
            Someone who deeply cares about you left a message from their heart.
          </p>

          {/* Realistic Envelope Box with Wax Seal */}
          <div
            onClick={handleOpenEnvelope}
            style={{
              width: '100%',
              height: '210px',
              background: 'linear-gradient(145deg, #134e4a, #0f172a)',
              borderRadius: '20px',
              border: '1px solid rgba(94, 234, 212, 0.25)',
              position: 'relative',
              cursor: 'pointer',
              boxShadow: '0 20px 50px rgba(0,0,0,0.3), 0 0 30px rgba(45, 212, 191, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              transition: 'transform 0.3s ease',
            }}
          >
            {/* Envelope Flap Lines */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '110px',
                borderBottom: '1px solid rgba(94, 234, 212, 0.2)',
                clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                background: 'linear-gradient(180deg, #f8f3eb, #f8f3eb)',
              }}
            />

            {/* Glowing Wax Seal Button */}
            <motion.div
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              style={{
                width: '68px',
                height: '68px',
                borderRadius: '50%',
                background: 'radial-gradient(circle, #0d9488 0%, #f8f3eb 60%, #f8f3eb 100%)',
                border: '3px solid #5eead4',
                boxShadow: '0 0 25px rgba(94, 234, 212, 0.5), inset 0 2px 4px rgba(255,255,255,0.4)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 5,
                color: '#fff',
              }}
            >
              <span style={{ fontSize: '1.5rem', lineHeight: 1 }}>🥺</span>
              <span style={{ fontSize: '0.55rem', fontWeight: 800, letterSpacing: '0.05em', marginTop: '2px', color: '#ccfbf1' }}>
                OPEN
              </span>
            </motion.div>
          </div>

          <p style={{ color: '#5eead4', fontSize: '0.8rem', marginTop: '1.25rem', opacity: 0.85 }}>
            ✦ Tap the wax seal to unwrap ✦
          </p>
        </motion.div>
      ) : (
        /* Unfolded Letter State */
        <motion.div
          initial={{ scale: 0.85, opacity: 0, y: 30 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 22 }}
          style={{ maxWidth: '480px', width: '100%', position: 'relative' }}
        >
          {/* Parchment Letter Card */}
          <div
            style={{
              background: 'linear-gradient(170deg, #fdfbf7 0%, #f4eee1 100%)',
              color: '#292524',
              borderRadius: '24px',
              padding: 'clamp(1.5rem, 5vw, 2.25rem)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.7), 0 0 30px rgba(94, 234, 212, 0.15)',
              border: '1px solid rgba(226, 218, 203, 0.8)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Watermark seal behind letter */}
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                fontSize: '12rem',
                opacity: 0.04,
                pointerEvents: 'none',
                userSelect: 'none',
              }}
            >
              🕊️
            </div>

            {/* Letter Header */}
            <div style={{ borderBottom: '1px solid #e7e0d3', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0f766e', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  A Letter of Apology
                </span>
                <span style={{ fontSize: '1.2rem' }}>🕊️</span>
              </div>

              {reasonLabel && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: 'rgba(15, 118, 110, 0.08)',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    fontSize: '0.75rem',
                    color: '#0f766e',
                    fontWeight: 600,
                    marginTop: '0.5rem',
                  }}
                >
                  <span>Regarding: {reasonLabel}</span>
                </div>
              )}

              <h2
                style={{
                  fontFamily: "'Dancing Script', cursive",
                  fontSize: 'clamp(1.8rem, 6vw, 2.4rem)',
                  color: '#134e4a',
                  margin: '0.75rem 0 0',
                  lineHeight: 1.1,
                }}
              >
                Dearest {recipientName},
              </h2>
            </div>

            {/* Typewriter Body */}
            <div
              style={{
                minHeight: '130px',
                fontFamily: "'Caveat', cursive",
                fontSize: 'clamp(1.2rem, 4.2vw, 1.45rem)',
                lineHeight: 1.65,
                color: '#334155',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {displayedText}
              {!isTypingComplete && (
                <span
                  style={{
                    display: 'inline-block',
                    width: '2px',
                    height: '1.2em',
                    background: '#f8f3eb',
                    marginLeft: '2px',
                    verticalAlign: 'middle',
                    animation: 'typewriterCursor 0.8s infinite',
                  }}
                />
              )}
            </div>

            {/* Sender Sign-off */}
            <div style={{ marginTop: '1.75rem', textAlign: 'right', borderTop: '1px solid #e7e0d3', paddingTop: '1rem' }}>
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b', fontStyle: 'italic' }}>
                Sincerely & with all my regret,
              </p>
              <p
                style={{
                  fontFamily: "'Dancing Script', cursive",
                  fontSize: '1.6rem',
                  color: '#0f766e',
                  margin: '0.2rem 0 0',
                  fontWeight: 700,
                }}
              >
                {senderName || 'Yours Always'}
              </p>
            </div>
          </div>

          {/* Action button */}
          <motion.button
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onNext}
            style={{
              width: '100%',
              marginTop: '1.5rem',
              padding: '16px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #0d9488, #f8f3eb)',
              border: 'none',
              color: '#fff',
              fontSize: '1rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 25px rgba(13, 148, 136, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
            }}
          >
            <span>One more important question</span>
            <span>➔</span>
          </motion.button>
        </motion.div>
      )}
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────
   SCENE 2: FORGIVENESS SCREEN — RUNAWAY "NO" BUTTON
───────────────────────────────────────────────────────── */
function SceneForgiveness({ recipientName, senderName, onYes }) {
  const [noPosition, setNoPosition] = useState({ x: 0, y: 0 });
  const [evadeCount, setEvadeCount] = useState(0);
  const [yesScale, setYesScale] = useState(1);
  const [showForgiveMoment, setShowForgiveMoment] = useState(false);

  const evadePhrases = [
    'No 💔',
    'Wait, no! 🥺',
    'Are you sure? 😭',
    'Give me a chance! 🙏',
    'You missed! 😜',
    'Try clicking YES! 💕',
    'I promise to be better! ✨',
    'Pleeease? 🥹',
  ];

  const reactiveMemes = [
    { src: BUBU_MEMES.pleadingEyes, caption: 'Notice me please 🥺' },
    { src: BUBU_MEMES.cryTears, caption: 'Nooo don’t press that 😭' },
    { src: BUBU_MEMES.phoneCry, caption: 'I’m literally crying rn 💔' },
    { src: BUBU_MEMES.sorryBow, caption: 'Deepest apologies 🙏' },
  ];
  const activeMeme = reactiveMemes[Math.min(evadeCount, reactiveMemes.length - 1)];

  const currentNoPhrase = evadePhrases[Math.min(evadeCount, evadePhrases.length - 1)];

  // Runaway logic: moves away on hover or touch
  const handleEvade = useCallback(() => {
    playSfx('dodge');
    triggerHaptic('warning');
    setEvadeCount((prev) => prev + 1);
    setYesScale((prev) => Math.min(prev + 0.08, 1.45));

    const rangeX = typeof window !== 'undefined' ? Math.min(window.innerWidth * 0.35, 140) : 120;
    const rangeY = typeof window !== 'undefined' ? Math.min(window.innerHeight * 0.25, 120) : 100;

    const newX = (Math.random() - 0.5) * rangeX * 2;
    const newY = (Math.random() - 0.5) * rangeY * 2;

    setNoPosition({ x: Math.round(newX), y: Math.round(newY) });
  }, []);

  const handleForgiveYes = () => {
    playSfx('fanfare');
    triggerHaptic('success');
    setShowForgiveMoment(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.5 }}
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.5rem',
        background: 'radial-gradient(ellipse at 50% 40%, #f8f3eb 0%, #f8f3eb 100%)',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Floating gentle aura */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.3, 0.55, 0.3] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          position: 'absolute',
          width: '320px',
          height: '320px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(45, 212, 191, 0.18) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      <GifMomentOverlay
        open={showForgiveMoment}
        src={BUBU_MEMES.forgivenHug}
        caption="Thank you for giving us another chance 🫂💚"
        duration={1600}
        accentColor="#10b981"
        onComplete={() => {
          setShowForgiveMoment(false);
          onYes();
        }}
      />

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        style={{ maxWidth: '420px', width: '100%', position: 'relative', zIndex: 3 }}
      >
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
            fontSize: '0.75rem',
            fontWeight: 800,
            color: '#0f766e',
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            display: 'block',
            marginBottom: '0.5rem',
          }}
        >
          A Question From The Heart
        </span>

        <h1
          style={{
            fontFamily: "'Dancing Script', cursive",
            fontSize: 'clamp(2.2rem, 7vw, 3.2rem)',
            color: '#1c1917',
            margin: '0 0 0.75rem',
            lineHeight: 1.15,
          }}
        >
          Will You Forgive Me, {recipientName}?
        </h1>

        <p style={{ color: '#57534e', fontSize: '0.92rem', marginBottom: '2.25rem', lineHeight: 1.6 }}>
          {senderName ? `${senderName} promises` : 'I promise'} to make you smile again, listen with care, and never take your trust for granted.
        </p>

        {/* Buttons Container */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1.25rem',
            minHeight: '90px',
            position: 'relative',
          }}
        >
          {/* Pulsing Big YES Button */}
          <motion.button
            animate={{ scale: yesScale }}
            whileHover={{ scale: yesScale * 1.05 }}
            whileTap={{ scale: yesScale * 0.95 }}
            onClick={handleForgiveYes}
            style={{
              padding: '16px 36px',
              borderRadius: '999px',
              background: 'linear-gradient(135deg, #10b981, #059669)',
              border: 'none',
              color: '#fff',
              fontSize: '1.1rem',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 0 35px rgba(16, 185, 129, 0.4), 0 6px 20px rgba(0,0,0,0.18)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              zIndex: 10,
              touchAction: 'manipulation',
              transition: 'transform 0.2s cubic-bezier(0.23, 1, 0.32, 1)',
            }}
          >
            <span>YES, I Forgive You 💕</span>
          </motion.button>

          {/* Runaway Impossible NO Button */}
          <motion.button
            animate={{ x: noPosition.x, y: noPosition.y }}
            transition={springs.snappy}
            onMouseEnter={handleEvade}
            onTouchStart={handleEvade}
            onClick={handleEvade}
            style={{
              padding: '12px 24px',
              borderRadius: '999px',
              background: 'rgba(28, 25, 23, 0.08)',
              border: '1px solid rgba(28, 25, 23, 0.2)',
              color: '#57534e',
              fontSize: '0.9rem',
              fontWeight: 600,
              cursor: 'pointer',
              position: 'relative',
              userSelect: 'none',
              whiteSpace: 'nowrap',
              touchAction: 'manipulation',
            }}
          >
            {currentNoPhrase}
          </motion.button>
        </div>

        {evadeCount > 0 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ fontSize: '0.8rem', color: '#0f766e', marginTop: '1.5rem', fontStyle: 'italic', fontWeight: 600 }}
          >
            {evadeCount >= 4 ? '✨ It seems there’s only one true answer! 💖' : 'Hint: The green button is waiting for you! 😊'}
          </motion.p>
        )}
      </motion.div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────
   SCENE 3: SACRED MEMORY GALLERY / PROMISES
───────────────────────────────────────────────────────── */
function SceneMemories({ photos, recipientName, senderName, onNext }) {
  // Fallback promises if no photos uploaded
  const fallbackPromises = [
    {
      title: 'Active Listening',
      text: 'I promise to listen without getting defensive, and make you feel truly heard.',
      icon: '👂',
    },
    {
      title: 'Cherishing Your Peace',
      text: 'I promise to be your safe space and bring calm to your days, never storm.',
      icon: '🌿',
    },
    {
      title: 'Growing Together',
      text: 'I promise to learn from my mistakes and love you better with each passing day.',
      icon: '🤝',
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.25rem',
        background: 'radial-gradient(ellipse at 50% 40%, #f8f3eb 0%, #f8f3eb 100%)',
        textAlign: 'center',
      }}
    >
      <span
        style={{
          fontSize: '0.75rem',
          fontWeight: 800,
          color: '#5eead4',
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          display: 'block',
          marginBottom: '0.5rem',
        }}
      >
        {photos.length > 0 ? 'Cherished Memories' : 'Vows of Sincerity'}
      </span>

      <h2
        style={{
          fontFamily: "'Dancing Script', cursive",
          fontSize: 'clamp(2rem, 6vw, 2.75rem)',
          color: '#fff',
          margin: '0 0 1.5rem',
        }}
      >
        {photos.length > 0 ? `Moments Worth Protecting 📸` : `My Promises To You, ${recipientName} ✨`}
      </h2>

      {photos.length > 0 ? (
        <div style={{ width: '100%', maxWidth: '380px' }}>
          <PolaroidStack photos={photos} accentColor="#14b8a6" />
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              playSfx('whoosh');
              triggerHaptic('selection');
              onNext();
            }}
            style={{
              marginTop: '1.5rem',
              padding: '13px 32px',
              borderRadius: '999px',
              background: 'linear-gradient(135deg, #14b8a6, #0d9488)',
              border: 'none',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.98rem',
              boxShadow: '0 4px 20px rgba(13, 148, 136, 0.35)',
            }}
          >
            Continue ➔
          </motion.button>
        </div>
      ) : (
        /* Fallback Promise Cards */
        <div style={{ maxWidth: '420px', width: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ marginBottom: '0.25rem' }}>
            <BubuSticker src={BUBU_MEMES.holdingHands} caption="Always on your team 🤝" size={92} />
          </div>
          {fallbackPromises.map((p, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 * (i + 1) }}
              style={{
                background: 'rgba(28, 25, 23, 0.06)',
                border: '1px solid rgba(13, 148, 136, 0.25)',
                borderRadius: '16px',
                padding: '1.25rem',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
              }}
            >
              <span style={{ fontSize: '1.75rem', lineHeight: 1 }}>{p.icon}</span>
              <div>
                <h4 style={{ margin: '0 0 4px', fontSize: '0.95rem', color: '#0f766e', fontWeight: 700 }}>
                  {p.title}
                </h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#44403c', lineHeight: 1.5 }}>
                  {p.text}
                </p>
              </div>
            </motion.div>
          ))}

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              playSfx('whoosh');
              triggerHaptic('selection');
              onNext();
            }}
            style={{
              marginTop: '1rem',
              padding: '14px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #14b8a6, #0d9488)',
              border: 'none',
              color: '#fff',
              fontSize: '1rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 20px rgba(13, 148, 136, 0.35)',
            }}
          >
            Continue ➔
          </motion.button>
        </div>
      )}
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────
   SCENE 4: THANK YOU (FORGIVENESS EMBRACED)
───────────────────────────────────────────────────────── */
function SceneThankYou({ recipientName, senderName, onReplay, onGoToReact, reactUrl }) {
  useEffect(() => {
    playSfx('fanfare');
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.5rem',
        background: 'radial-gradient(ellipse at 50% 35%, #f8f3eb 0%, #f8f3eb 100%)',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <ConfettiOverlay active mode="hearts" colors={['#14b8a6', '#f43f5e', '#fbbf24', '#2dd4bf']} count={36} />

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, ...springs.smooth }}
        style={{ maxWidth: '420px', width: '100%', position: 'relative', zIndex: 3 }}
      >
        <div style={{ marginBottom: '0.75rem' }}>
          <BubuSticker src={BUBU_MEMES.forgivenHug} caption="Best hug ever 🫂💚" size={110} loading="eager" />
        </div>

        <h1
          style={{
            fontFamily: "'Dancing Script', cursive",
            fontSize: 'clamp(2.3rem, 7vw, 3.4rem)',
            color: '#0f766e',
            margin: '0 0 0.5rem',
            lineHeight: 1.15,
          }}
        >
          Thank You For Forgiving Me
        </h1>

        <p
          style={{
            fontFamily: "'Caveat', cursive",
            fontSize: '1.4rem',
            color: '#115e59',
            margin: '0 0 1.25rem',
            fontWeight: 600,
          }}
        >
          You mean the absolute world to me, {recipientName}.
        </p>

        <div
          style={{
            background: 'rgba(255, 255, 255, 0.72)',
            border: '1px solid rgba(13, 148, 136, 0.25)',
            borderRadius: '20px',
            padding: '1.35rem',
            marginBottom: '1.25rem',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
          }}
        >
          <p style={{ margin: 0, fontSize: '0.92rem', color: '#334155', lineHeight: 1.65 }}>
            &ldquo;Your grace and kindness give us a fresh start. I promise to cherish you, communicate honestly, and love you better each and every day.&rdquo;
          </p>

          <div style={{ marginTop: '1rem', color: '#0f766e', fontWeight: 700, fontSize: '0.9rem' }}>
            Forever grateful, {senderName || 'Me'} ✨
          </div>
        </div>

        <ReactionMemeStrip mood="sorry" size={68} />

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', marginTop: '1rem' }}>
          {onGoToReact && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => { triggerHaptic('success'); onGoToReact(); }}
              id="apology-final-wrap-btn"
              style={{
                padding: '16px 40px',
                borderRadius: '999px',
                background: 'linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)',
                border: 'none',
                color: '#ffffff',
                fontSize: '1.02rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                boxShadow: '0 8px 30px rgba(20, 184, 166, 0.45)',
              }}
            >
              <span>💌</span>
              <span>Send Your Reaction &amp; Thoughts</span>
              <span>➔</span>
            </motion.button>
          )}

          {/* Replay Button */}
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => { triggerHaptic('selection'); onReplay(); }}
            style={{
              padding: '12px 28px',
              borderRadius: '999px',
              background: 'rgba(13, 148, 136, 0.1)',
              border: '1px solid rgba(13, 148, 136, 0.3)',
              color: '#0f766e',
              fontSize: '0.88rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'background-color 0.2s ease, transform 0.2s ease',
            }}
          >
            <span>🔄 Replay Experience</span>
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
