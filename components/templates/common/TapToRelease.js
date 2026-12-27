'use client';

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { playSfx } from '@/lib/sfx';
import { triggerHaptic } from '@/lib/haptics';
import { getTemplateMechanicsMeta } from '@/lib/mechanics-config';

const DEFAULT_OBJECT_EMOJI = {
  balloon: '🎈',
  heart: '💖',
  star: '⭐',
  envelope: '💌',
};

const DEFAULT_REASONS_BY_TEMPLATE = {
  birthday: [
    'Your laugh lights up every single room you walk into.',
    'You make ordinary days feel worth celebrating.',
    'Grateful for every memory we share together.',
    'May this year bring you everything you secretly wish for.',
    'Never stop being the kind, wonderful person you are.',
  ],
  proposal: [
    'Every ordinary moment feels magical with you.',
    'You are my calm, my joy, and my favourite person.',
    'I love the way you care about the smallest things.',
    'With you, the future feels exciting and warm.',
    'I want to keep choosing you every single day.',
  ],
  anniversary: [
    'Thank you for every laugh and late-night conversation.',
    'Every chapter with you is my favourite one.',
    'You still give me butterflies just like day one.',
    'Here is to all the memories we still have to make.',
    'Thank you for being my home.',
  ],
  'emotional-apology': [
    'I truly care about how you feel and never want to hurt you.',
    'Our bond means more to me than being right.',
    'I promise to listen better and be more thoughtful.',
    'Thank you for your patience and your kind heart.',
    'I am genuinely sorry from the bottom of my heart.',
  ],
  'i-miss-you': [
    'No distance can change how much you mean to me.',
    'I still smile every time your name lights up my phone.',
    'Counting down the days until I see you again.',
    'Even miles apart, you are my favourite thought.',
    'Sending you the warmest virtual hug right now.',
  ],
};

function normalizePhotos(photos) {
  if (!Array.isArray(photos)) return [];
  return photos
    .map((item, idx) => {
      if (typeof item === 'string' && item.trim()) {
        return { url: item.trim(), caption: `Memory #${idx + 1}` };
      }
      if (item && typeof item === 'object' && typeof item.url === 'string' && item.url.trim()) {
        return {
          url: item.url.trim(),
          caption: item.caption || `Memory #${idx + 1}`,
        };
      }
      return null;
    })
    .filter(Boolean)
    .slice(0, 5);
}

/**
 * Generic themed mechanic for N tappable objects ('balloon' | 'heart' | 'star' | 'envelope').
 * - Handles 0-5 photos safely: pads with reason lines so count >= 3 and no object reveals blank
 * - Transform-only pop animation (reduced-motion safe)
 * - Displays reveal card (photo + caption, or reason line)
 * - Always includes a "Next" button so receiver can never get stuck
 */
export default function TapToRelease({
  template = 'proposal',
  type = 'heart',
  photos = [],
  reasonLines = null,
  count = null,
  title = '',
  subtitle = 'Tap each one to reveal a surprise',
  nextLabel = 'Next',
  completeLabel = 'Continue',
  onItemRevealed = null,
  onComplete = null,
  className = '',
  style = {},
}) {
  const meta = getTemplateMechanicsMeta(template);
  const emoji = DEFAULT_OBJECT_EMOJI[type] || DEFAULT_OBJECT_EMOJI.heart;

  // Build safe items list: 0-5 photos padded with reason lines so count >= 3 and nothing is blank
  const items = useMemo(() => {
    const cleanPhotos = normalizePhotos(photos);
    const customReasons = Array.isArray(reasonLines)
      ? reasonLines.map((r) => (typeof r === 'string' ? r.trim() : '')).filter(Boolean)
      : [];
    const fallbackReasons = DEFAULT_REASONS_BY_TEMPLATE[template] || DEFAULT_REASONS_BY_TEMPLATE.proposal;
    const reasonPool = customReasons.length > 0 ? [...customReasons, ...fallbackReasons] : fallbackReasons;

    const targetCount = count
      ? Math.max(3, Math.min(5, Number(count) || 3))
      : Math.max(3, Math.min(5, cleanPhotos.length || 3));

    const built = [];
    for (let i = 0; i < targetCount; i += 1) {
      const photo = cleanPhotos[i];
      if (photo) {
        built.push({
          id: `item-${i}`,
          kind: 'photo',
          url: photo.url,
          caption: photo.caption || reasonPool[i % reasonPool.length],
          text: customReasons[i] || null,
        });
      } else {
        built.push({
          id: `item-${i}`,
          kind: 'reason',
          url: null,
          caption: null,
          text: reasonPool[i % reasonPool.length],
        });
      }
    }
    return built;
  }, [count, photos, reasonLines, template]);

  const [poppedIndices, setPoppedIndices] = useState([]);
  const [activeIndex, setActiveIndex] = useState(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e) => setPrefersReducedMotion(e.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    mq.addListener?.(handler);
    return () => mq.removeListener?.(handler);
  }, []);

  const revealIndex = useCallback((idx) => {
    if (idx < 0 || idx >= items.length) return;
    try {
      playSfx('pop');
      triggerHaptic('selection');
    } catch {
      // Safe fallback
    }

    setActiveIndex(idx);
    setPoppedIndices((prev) => {
      if (prev.includes(idx)) return prev;
      const next = [...prev, idx];
      if (typeof onItemRevealed === 'function') {
        onItemRevealed(items[idx], idx, next.length, items.length);
      }
      return next;
    });
  }, [items, onItemRevealed]);

  const allPopped = poppedIndices.length >= items.length;
  const activeItem = activeIndex !== null ? items[activeIndex] : null;

  const handleNext = () => {
    const nextUnpopped = items.findIndex((_, idx) => !poppedIndices.includes(idx));
    if (nextUnpopped !== -1) {
      revealIndex(nextUnpopped);
      return;
    }

    if (!completedRef.current) {
      completedRef.current = true;
      try {
        triggerHaptic('success');
      } catch {
        // Safe fallback
      }
      if (typeof onComplete === 'function') {
        onComplete();
      }
    }
  };

  return (
    <div className={className} style={{ width: '100%', ...style }}>
      {(title || subtitle) && (
        <div style={{ textAlign: 'center', marginBottom: '14px' }}>
          {title && (
            <h3
              style={{
                margin: '0 0 4px 0',
                fontSize: '1.15rem',
                fontWeight: 700,
                color: meta.ink || '#1e293b',
              }}
            >
              {title}
            </h3>
          )}
          {subtitle && (
            <p
              style={{
                margin: 0,
                fontSize: '0.875rem',
                color: meta.mutedInk || '#64748b',
              }}
            >
              {subtitle} ({poppedIndices.length}/{items.length})
            </p>
          )}
        </div>
      )}

      {/* Tappable Objects Row / Grid (transform-only animation) */}
      <div
        role="group"
        aria-label={`Tap ${type}s to reveal`}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        {items.map((item, idx) => {
          const isPopped = poppedIndices.includes(idx);
          const isActive = activeIndex === idx;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => revealIndex(idx)}
              aria-label={isPopped ? `Open surprise ${idx + 1} again` : `Tap ${type} ${idx + 1}`}
              aria-pressed={isPopped}
              style={{
                minWidth: '58px',
                minHeight: '58px',
                borderRadius: '18px',
                border: isActive
                  ? `2px solid ${meta.accent}`
                  : `1px solid ${meta.border || 'rgba(0,0,0,0.1)'}`,
                background: isPopped
                  ? 'rgba(255, 255, 255, 0.72)'
                  : 'rgba(255, 255, 255, 0.96)',
                boxShadow: isPopped
                  ? '0 2px 8px rgba(15, 23, 42, 0.06)'
                  : '0 10px 20px -10px rgba(15, 23, 42, 0.25)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                gap: '2px',
                fontSize: '1.65rem',
                lineHeight: 1,
                touchAction: 'manipulation',
                opacity: isPopped && !isActive ? 0.6 : 1,
                transform: isPopped
                  ? (isActive ? 'scale(1.06)' : 'scale(0.92)')
                  : 'scale(1)',
                transition: prefersReducedMotion
                  ? 'none'
                  : 'transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 220ms ease',
              }}
            >
              <span aria-hidden="true">{isPopped ? '✨' : emoji}</span>
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: meta.mutedInk || '#64748b',
                }}
              >
                {idx + 1}
              </span>
            </button>
          );
        })}
      </div>

      {/* Reveal Card */}
      <div
        aria-live="polite"
        style={{
          minHeight: '128px',
          borderRadius: '18px',
          padding: activeItem?.kind === 'photo' ? '12px' : '20px',
          background: 'rgba(255, 255, 255, 0.95)',
          border: `1px solid ${meta.border || '#e2e8f0'}`,
          boxShadow: '0 12px 28px -16px rgba(15, 23, 42, 0.2)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        {!activeItem ? (
          <p
            style={{
              margin: 0,
              fontSize: '0.95rem',
              color: meta.mutedInk || '#64748b',
              fontWeight: 500,
            }}
          >
            Tap any {type} above — or press {nextLabel} below {emoji}
          </p>
        ) : activeItem.kind === 'photo' && activeItem.url ? (
          <div style={{ width: '100%' }}>
            <img
              src={activeItem.url}
              alt={activeItem.caption || 'Shared memory'}
              style={{
                width: '100%',
                maxHeight: '220px',
                objectFit: 'cover',
                borderRadius: '12px',
                display: 'block',
                marginBottom: '10px',
              }}
            />
            <p
              style={{
                margin: 0,
                fontSize: '0.95rem',
                fontWeight: 600,
                color: meta.ink || '#1e293b',
                lineHeight: 1.45,
                wordBreak: 'break-word',
              }}
            >
              {activeItem.caption || activeItem.text}
            </p>
          </div>
        ) : (
          <p
            style={{
              margin: 0,
              fontSize: '1.05rem',
              fontWeight: 600,
              color: meta.ink || '#1e293b',
              lineHeight: 1.55,
              wordBreak: 'break-word',
            }}
          >
            {activeItem.text || activeItem.caption}
          </p>
        )}
      </div>

      {/* Always-present Next button so receiver can never get stuck */}
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '14px' }}>
        <button
          type="button"
          onClick={handleNext}
          style={{
            minHeight: '44px',
            minWidth: '150px',
            padding: '10px 24px',
            borderRadius: '999px',
            border: 'none',
            background: meta.accent,
            color: '#ffffff',
            fontSize: '0.95rem',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 8px 18px -8px rgba(15, 23, 42, 0.35)',
            touchAction: 'manipulation',
          }}
        >
          {allPopped ? completeLabel : nextLabel} →
        </button>
      </div>
    </div>
  );
}
