'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playSfx } from '@/lib/sfx';
import { triggerHaptic } from '@/lib/haptics';
import { BUBU_MEMES, BubuSticker } from './MemeStickers';
import ScratchReveal from './ScratchReveal';

/**
 * 3D Interactive Polaroid Cards with shared ScratchReveal mechanic
 */
export default function PolaroidStack({
  photos = [],
  caption = '',
  maxDisplay = 4,
  accentColor = '#f43f5e',
  template = 'proposal',
  defaultPhotos: customDefaultPhotos,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [showRevealSticker, setShowRevealSticker] = useState(false);

  const fallbackPhotos = customDefaultPhotos || [
    { url: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?q=80&w=800&auto=format&fit=crop', caption: 'The smile that changed everything' },
    { url: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?q=80&w=800&auto=format&fit=crop', caption: 'Our late night talks & warm chai' },
    { url: 'https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?q=80&w=800&auto=format&fit=crop', caption: 'Every memory feels like home' }
  ];

  // Defensive extraction for string URLs or object photo items
  const photoList = (photos && photos.length > 0)
    ? photos.map((p, idx) => (typeof p === 'string' ? { url: p, caption: `Memory #${idx + 1}` } : (p?.url ? p : { url: p, caption: `Memory #${idx + 1}` })))
    : fallbackPhotos;

  const currentPhoto = photoList[activeIndex % photoList.length];

  const handleScratchDone = () => {
    setShowRevealSticker(true);
    setTimeout(() => setShowRevealSticker(false), 2200);
  };

  const nextPhoto = () => {
    setDirection(1);
    setShowRevealSticker(false);
    playSfx('whoosh');
    triggerHaptic('selection');
    setActiveIndex((prev) => (prev + 1) % photoList.length);
  };

  const prevPhoto = () => {
    setDirection(-1);
    setShowRevealSticker(false);
    playSfx('whoosh');
    triggerHaptic('selection');
    setActiveIndex((prev) => (prev - 1 + photoList.length) % photoList.length);
  };

  const revealMemes = [BUBU_MEMES.happySmile, BUBU_MEMES.blowHearts, BUBU_MEMES.loveyDovey];
  const activeRevealMeme = revealMemes[activeIndex % revealMemes.length];

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: '360px', margin: '0 auto', perspective: '1200px' }}>
      {/* Decorative fairy light string above */}
      <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: '8px', padding: '0 20px' }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <motion.div
            key={i}
            animate={{
              opacity: [0.4, 1, 0.4],
              scale: [0.9, 1.2, 0.9],
            }}
            transition={{ duration: 1.8 + i * 0.3, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#fef08a',
              boxShadow: '0 0 10px #f59e0b, 0 0 20px #fbbf24',
            }}
          />
        ))}
      </div>

      {/* Main Polaroid Frame */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={activeIndex}
          custom={direction}
          initial={{ opacity: 0, rotate: direction * -4, scale: 0.92, x: direction * 24 }}
          animate={{ opacity: 1, rotate: activeIndex % 2 === 0 ? 2 : -2, scale: 1, x: 0 }}
          exit={{ opacity: 0, rotate: direction * 5, scale: 0.92, x: direction * -24 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          style={{
            background: '#ffffff',
            padding: '14px 14px 22px 14px',
            borderRadius: '16px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0,0,0,0.05)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Shared ScratchReveal replacing duplicate canvas logic */}
          <ScratchReveal
            template={template}
            imageUrl={currentPhoto.url}
            photoAlt={currentPhoto.caption || 'Polaroid moment'}
            foilLabel="Scratch to reveal memory"
            foilSublabel="Rub with finger or mouse"
            foilColors={['#f59e0b', '#fbbf24', '#f43f5e', '#be185d']}
            accentColor={accentColor}
            height="260px"
            borderRadius="10px"
            onComplete={handleScratchDone}
          />

          {/* Momentary GIF celebration badge on scratch reveal */}
          <AnimatePresence>
            {showRevealSticker && (
              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.85 }}
                style={{
                  position: 'absolute',
                  top: '18px',
                  right: '18px',
                  zIndex: 10,
                  pointerEvents: 'none',
                }}
              >
                <BubuSticker src={activeRevealMeme} size={74} caption="Aww! 💕" loading="eager" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Handwritten Caption */}
          <div style={{ marginTop: '14px', textAlign: 'center' }}>
            <p
              style={{
                margin: 0,
                fontFamily: 'var(--font-caveat), "Caveat", "Dancing Script", cursive',
                fontSize: '1.45rem',
                color: '#1e293b',
                lineHeight: 1.2,
                fontWeight: 700,
              }}
            >
              {caption || currentPhoto.caption}
            </p>
            <span
              style={{
                fontSize: '0.72rem',
                color: '#94a3b8',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                display: 'block',
                marginTop: '4px',
              }}
            >
              Memory {activeIndex + 1} of {photoList.length}
            </span>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation Controls: Arrows & Thumb Dots */}
      {photoList.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', marginTop: '16px' }}>
          <button
            type="button"
            onClick={prevPhoto}
            aria-label="Previous memory"
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '50%',
              width: '44px',
              height: '44px',
              color: '#fff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
              touchAction: 'manipulation',
              transition: 'background-color 0.2s ease, border-color 0.2s ease, transform 0.2s ease',
            }}
          >
            ←
          </button>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            {photoList.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setDirection(i > activeIndex ? 1 : -1);
                  setShowRevealSticker(false);
                  triggerHaptic('selection');
                  setActiveIndex(i);
                }}
                style={{
                  width: activeIndex === i ? '22px' : '10px',
                  height: '10px',
                  borderRadius: '99px',
                  background: activeIndex === i ? accentColor : 'rgba(255, 255, 255, 0.35)',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'width 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), background-color 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                }}
                aria-label={`View photo ${i + 1}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={nextPhoto}
            aria-label="Next memory"
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '50%',
              width: '44px',
              height: '44px',
              color: '#fff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
              touchAction: 'manipulation',
              transition: 'background-color 0.2s ease, border-color 0.2s ease, transform 0.2s ease',
            }}
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}
