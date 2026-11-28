'use client';

import React, { useState, useEffect } from 'react';
import { sfx } from '@/lib/sfx';
import { triggerHaptic } from '@/lib/haptics';

/**
 * Compact floating SFX mute/unmute toggle for interactive templates.
 */
export default function ExperienceAudioToggle({
  accentColor = '#f43f5e',
  style = {},
}) {
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setMuted(Boolean(sfx.muted));
  }, []);

  const handleToggle = () => {
    const nextMuted = sfx.toggleMute();
    setMuted(nextMuted);
    triggerHaptic('selection');
    if (!nextMuted) {
      sfx.play('sparkle');
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
      style={{
        position: 'fixed',
        top: '14px',
        right: '14px',
        zIndex: 120,
        minHeight: '40px',
        padding: '0 14px',
        borderRadius: '999px',
        background: muted ? 'rgba(28, 25, 23, 0.72)' : 'rgba(28, 25, 23, 0.85)',
        border: `1px solid ${muted ? 'rgba(255,255,255,0.18)' : accentColor}`,
        color: '#ffffff',
        fontSize: '0.78rem',
        fontWeight: 700,
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        boxShadow: '0 6px 20px rgba(0, 0, 0, 0.28)',
        touchAction: 'manipulation',
        transition: 'background-color 0.2s cubic-bezier(0.23, 1, 0.32, 1), border-color 0.2s cubic-bezier(0.23, 1, 0.32, 1), transform 0.15s cubic-bezier(0.23, 1, 0.32, 1)',
        ...style,
      }}
    >
      <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span>
      <span>{muted ? 'SFX Off' : 'SFX On'}</span>
    </button>
  );
}
