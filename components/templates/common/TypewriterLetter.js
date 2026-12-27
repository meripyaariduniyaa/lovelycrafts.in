'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { trackGiftEvent } from '@/lib/analytics';
import { getTemplateMechanicsMeta } from '@/lib/mechanics-config';

/**
 * Line-by-line fade/rise letter reveal on a themed paper card.
 * - ~600-900ms per line (default 750ms)
 * - Reserved min-height & pre-laid-out lines (zero layout jump)
 * - Internal scroll for long messages
 * - Tap anywhere or "Tap to read all" button reveals full text instantly
 * - Supports Hindi/Hinglish/emoji (splits by newline only, never slices code units)
 * - prefers-reduced-motion shows full letter immediately
 * - Fires trackGiftEvent('letter_complete', { template }) and onComplete?.() once
 */
export default function TypewriterLetter({
  template = 'proposal',
  message = '',
  greeting = '',
  signOff = '',
  senderName = '',
  lineIntervalMs = 750,
  minHeight = '240px',
  maxHeight = '380px',
  autoStart = true,
  onComplete = null,
  className = '',
  style = {},
}) {
  const meta = getTemplateMechanicsMeta(template);
  const clampedInterval = Math.max(300, Math.min(1200, Number(lineIntervalMs) || 750));

  // Preserve blank lines & Unicode/emoji/Devanagari sequences intact
  const lines = useMemo(() => {
    const raw = typeof message === 'string' ? message.replace(/\r\n/g, '\n') : '';
    const split = raw.split('\n');
    return split.length > 0 ? split : [''];
  }, [message]);

  const totalSteps = useMemo(() => {
    let count = lines.length;
    if (greeting) count += 1;
    if (signOff || senderName) count += 1;
    return Math.max(1, count);
  }, [greeting, lines.length, senderName, signOff]);

  const [revealedCount, setRevealedCount] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [hasCompleted, setHasCompleted] = useState(false);
  const completedRef = useRef(false);
  const scrollContainerRef = useRef(null);

  const fireCompleteOnce = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setHasCompleted(true);
    trackGiftEvent('letter_complete', { template });
    if (typeof onComplete === 'function') {
      onComplete();
    }
  }, [onComplete, template]);

  // Reset when message changes
  useEffect(() => {
    completedRef.current = false;
    setHasCompleted(false);
    setRevealedCount(0);
  }, [message, greeting, signOff, senderName]);

  // Detect reduced motion preference & show full letter immediately if enabled
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = (matches) => {
      setPrefersReducedMotion(matches);
      if (matches) {
        setRevealedCount(totalSteps);
        fireCompleteOnce();
      }
    };
    apply(mq.matches);

    const handler = (e) => apply(e.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    mq.addListener?.(handler);
    return () => mq.removeListener?.(handler);
  }, [fireCompleteOnce, totalSteps]);

  // Progressive line-by-line reveal timer
  useEffect(() => {
    if (!autoStart || prefersReducedMotion || hasCompleted) return;

    if (revealedCount >= totalSteps) {
      fireCompleteOnce();
      return;
    }

    const delay = revealedCount === 0 ? 180 : clampedInterval;
    const timer = setTimeout(() => {
      setRevealedCount((prev) => {
        const next = Math.min(totalSteps, prev + 1);
        if (next >= totalSteps) {
          fireCompleteOnce();
        }
        return next;
      });
    }, delay);

    return () => clearTimeout(timer);
  }, [autoStart, clampedInterval, fireCompleteOnce, hasCompleted, prefersReducedMotion, revealedCount, totalSteps]);

  const revealAll = useCallback(() => {
    setRevealedCount(totalSteps);
    fireCompleteOnce();
  }, [fireCompleteOnce, totalSteps]);

  const lineStyle = (isVisible) => ({
    opacity: isVisible ? 1 : 0,
    transform: isVisible ? 'translateY(0)' : 'translateY(10px)',
    transition: prefersReducedMotion
      ? 'none'
      : 'opacity 550ms ease-out, transform 550ms cubic-bezier(0.22, 1, 0.36, 1)',
  });

  let stepCursor = 0;
  const greetingVisible = greeting ? revealedCount > stepCursor++ : false;
  const lineVisibilities = lines.map(() => revealedCount > stepCursor++);
  const signOffVisible = (signOff || senderName) ? revealedCount > stepCursor++ : false;

  return (
    <div className={className} style={{ width: '100%', ...style }}>
      <div
        role="region"
        aria-label="Personal letter"
        onClick={!hasCompleted ? revealAll : undefined}
        style={{
          position: 'relative',
          width: '100%',
          minHeight,
          maxHeight,
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
          padding: '24px 20px',
          borderRadius: '20px',
          background: 'linear-gradient(180deg, #fffdf9 0%, #fffaf2 100%)',
          border: `1px solid ${meta.border || '#e5e7eb'}`,
          boxShadow: '0 16px 36px -18px rgba(15, 23, 42, 0.2), inset 0 1px 0 rgba(255,255,255,0.8)',
          color: meta.ink || '#1f2937',
          cursor: hasCompleted ? 'default' : 'pointer',
          boxSizing: 'border-box',
        }}
        ref={scrollContainerRef}
      >
        {/* Decorative top accent line */}
        <div
          aria-hidden="true"
          style={{
            width: '40px',
            height: '3px',
            borderRadius: '999px',
            background: meta.accent,
            opacity: 0.65,
            marginBottom: '16px',
          }}
        />

        {/* Greeting */}
        {greeting && (
          <p
            style={{
              margin: '0 0 12px 0',
              fontFamily: 'var(--font-caveat), "Caveat", "Dancing Script", Georgia, serif',
              fontSize: '1.4rem',
              fontWeight: 700,
              color: meta.accent,
              lineHeight: 1.3,
              ...lineStyle(greetingVisible),
            }}
          >
            {greeting}
          </p>
        )}

        {/* Body Lines (all rendered in DOM so card height never jumps) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {lines.map((line, index) => (
            <p
              key={`line-${index}`}
              style={{
                margin: 0,
                fontSize: '1.02rem',
                lineHeight: 1.65,
                minHeight: line.trim() === '' ? '0.6em' : undefined,
                wordBreak: 'break-word',
                whiteSpace: 'pre-wrap',
                fontFamily: 'var(--font-inter), Inter, "Noto Sans Devanagari", system-ui, sans-serif',
                ...lineStyle(lineVisibilities[index]),
              }}
            >
              {line.trim() === '' ? '\u00A0' : line}
            </p>
          ))}
        </div>

        {/* Sign-off */}
        {(signOff || senderName) && (
          <div style={{ marginTop: '20px', textAlign: 'right', ...lineStyle(signOffVisible) }}>
            {signOff && (
              <p
                style={{
                  margin: 0,
                  fontSize: '0.95rem',
                  color: meta.mutedInk || '#4b5563',
                }}
              >
                {signOff}
              </p>
            )}
            {senderName && (
              <p
                style={{
                  margin: '4px 0 0 0',
                  fontFamily: 'var(--font-caveat), "Caveat", "Dancing Script", Georgia, serif',
                  fontSize: '1.45rem',
                  fontWeight: 700,
                  color: meta.ink || '#111827',
                }}
              >
                {senderName}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Tap to read all fallback button (>=44px tap target) */}
      {!hasCompleted && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '12px' }}>
          <button
            type="button"
            onClick={revealAll}
            style={{
              minHeight: '44px',
              padding: '10px 20px',
              borderRadius: '999px',
              border: `1px solid ${meta.border || '#e2e8f0'}`,
              background: 'rgba(255, 255, 255, 0.92)',
              color: meta.ink || '#1e293b',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
              touchAction: 'manipulation',
            }}
          >
            Tap to read all
          </button>
        </div>
      )}
    </div>
  );
}
