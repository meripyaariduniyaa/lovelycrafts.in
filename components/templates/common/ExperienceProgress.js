'use client';

import React from 'react';
import { getTemplateMechanicsMeta } from '@/lib/mechanics-config';

/**
 * Minimal, branding-free themed progress bar at top of receiver experience (§2).
 */
export default function ExperienceProgress({ template = 'proposal', currentStep = 1, totalSteps = 5 }) {
  const meta = getTemplateMechanicsMeta(template);
  const safeTotal = Math.max(1, totalSteps);
  const clampedStep = Math.max(0, Math.min(safeTotal, currentStep));
  const pct = (clampedStep / safeTotal) * 100;

  return (
    <div
      role="progressbar"
      aria-label="Experience progress"
      aria-valuemin={0}
      aria-valuemax={safeTotal}
      aria-valuenow={clampedStep}
      style={{
        position: 'fixed',
        top: 0,
        left: '50%',
        transform: 'translateX(-50%)',
        width: '100%',
        maxWidth: '430px',
        height: '4px',
        background: 'rgba(0, 0, 0, 0.12)',
        zIndex: 110,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          height: '100%',
          width: `${pct}%`,
          background: `linear-gradient(90deg, ${meta.accent}, ${meta.accentSecondary})`,
          transition: 'width 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </div>
  );
}
