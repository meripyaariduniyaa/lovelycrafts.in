'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springs, prefersReducedMotion } from '@/lib/motion';

/**
 * Full-screen momentary GIF reaction overlay for emotional peak beats
 * (e.g. Proposal YES, Apology Forgiveness, Birthday Wish, Champagne Clink).
 */
export default function GifMomentOverlay({
  open = false,
  src,
  caption = '',
  duration = 1600,
  accentColor = '#f43f5e',
  onComplete,
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (!open) {
      setImgFailed(false);
      return;
    }
    const timer = setTimeout(() => {
      onComplete?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [open, duration, onComplete]);

  const reduce = prefersReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={() => onComplete?.()}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 200,
            background: 'rgba(15, 10, 12, 0.78)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
            cursor: 'pointer',
          }}
        >
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.88, y: 12 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: -8 }}
            transition={reduce ? { duration: 0.18 } : springs.bouncy}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px',
              padding: '1.5rem',
              borderRadius: '28px',
              background: 'rgba(28, 25, 23, 0.92)',
              border: `2px solid ${accentColor}`,
              boxShadow: `0 24px 60px rgba(0,0,0,0.55), 0 0 40px ${accentColor}44`,
              maxWidth: '300px',
              width: '100%',
              textAlign: 'center',
            }}
          >
            {src && !imgFailed && (
              <img
                src={src}
                alt={caption || 'Celebration moment'}
                onError={() => setImgFailed(true)}
                style={{
                  width: '180px',
                  height: '180px',
                  objectFit: 'contain',
                  borderRadius: '18px',
                }}
              />
            )}
            {caption && (
              <p
                style={{
                  margin: 0,
                  fontFamily: "'Dancing Script', cursive",
                  fontSize: '1.6rem',
                  fontWeight: 700,
                  color: '#fef08a',
                  lineHeight: 1.2,
                }}
              >
                {caption}
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
