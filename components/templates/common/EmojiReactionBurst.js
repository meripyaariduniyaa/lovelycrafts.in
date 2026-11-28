'use client';

import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { prefersReducedMotion } from '@/lib/motion';

/**
 * Compositor-only radial burst of emojis using transform + opacity.
 * Trigger by incrementing a numeric `burstKey` prop.
 */
export default function EmojiReactionBurst({
  burstKey = 0,
  emojis = ['💕', '✨', '💖', '🎉'],
  count = 10,
  radius = 90,
}) {
  const reduce = prefersReducedMotion();

  const particles = useMemo(() => {
    if (!burstKey || reduce) return [];
    return Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count + (i % 2 ? 0.15 : -0.15);
      const dist = radius * (0.75 + (i % 3) * 0.2);
      return {
        id: `${burstKey}-${i}`,
        x: Math.round(Math.cos(angle) * dist),
        y: Math.round(Math.sin(angle) * dist),
        rotate: (i % 2 === 0 ? 1 : -1) * (20 + (i % 4) * 15),
        emoji: emojis[i % emojis.length],
      };
    });
  }, [burstKey, count, radius, emojis, reduce]);

  if (!burstKey || reduce) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 40,
      }}
    >
      <AnimatePresence>
        {particles.map((p) => (
          <motion.span
            key={p.id}
            initial={{ transform: 'translate3d(0px, 0px, 0) scale(0.7)', opacity: 1 }}
            animate={{
              transform: `translate3d(${p.x}px, ${p.y}px, 0) scale(1.15) rotate(${p.rotate}deg)`,
              opacity: 0,
            }}
            transition={{ duration: 0.78, ease: [0.23, 1, 0.32, 1] }}
            style={{
              position: 'absolute',
              fontSize: '1.25rem',
              userSelect: 'none',
            }}
          >
            {p.emoji}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}
