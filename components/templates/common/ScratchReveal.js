'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { playSfx } from '@/lib/sfx';
import { triggerHaptic } from '@/lib/haptics';
import { trackGiftEvent } from '@/lib/analytics';
import { getTemplateMechanicsMeta } from '@/lib/mechanics-config';

const DEFAULT_CHECK_INTERVAL_MS = 300;
const ALPHA_SAMPLE_STRIDE = 16; // sample every 16th pixel (~4x4 grid density)

function hexToRgba(hex, alpha = 1) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) {
    return `rgba(244, 63, 94, ${alpha})`;
  }
  const clean = hex.slice(1);
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Shared HTML canvas scratch-to-reveal overlay supporting BOTH photo and text reveals.
 * - Pointer events (touch-action: none) for Android WhatsApp WebView & iOS Safari
 * - DPR-capped canvas sizing (element * min(devicePixelRatio, 2))
 * - Brush radius ~36px, destination-out compositing
 * - Throttled alpha-grid check every 300ms (no idle rAF)
 * - Auto-reveal at >=45% cleared with 400ms fade
 * - Always renders a "Tap to reveal" fallback button underneath (>=44px tap target)
 * - Auto-fallback if canvas 2D is unavailable
 * - Preloads photo before enabling foil
 * - Fires trackGiftEvent('scratch_complete', { template, method }) and onComplete?.() once
 */
export default function ScratchReveal({
  template = 'proposal',
  imageUrl = null,
  photoAlt = 'Memory photo',
  text = '',
  children = null,
  foilLabel = 'Scratch to reveal',
  foilSublabel = 'Rub with your finger',
  foilColors = null,
  brushRadius = 36,
  revealThreshold = 0.45,
  height = '260px',
  borderRadius = '16px',
  accentColor = null,
  showTapFallback = true,
  onComplete = null,
  className = '',
  style = {},
}) {
  const meta = getTemplateMechanicsMeta(template);
  const accent = accentColor || meta.accent;
  const secondary = meta.accentSecondary || '#f43f5e';
  const contentKey = `${imageUrl || ''}::${text || ''}`;

  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const lastCheckTimeRef = useRef(0);
  const trailingCheckRef = useRef(null);
  const completedRef = useRef(false);
  const canvasReadyRef = useRef(false);
  const dprRef = useRef(1);

  const [isRevealed, setIsRevealed] = useState(false);
  const [isFading, setIsFading] = useState(false);
  const [foilSupported, setFoilSupported] = useState(true);
  const [imageLoaded, setImageLoaded] = useState(!imageUrl);
  const [imageError, setImageError] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Detect reduced motion preference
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

  // Reset state when revealed content changes (e.g., PolaroidStack cycling photos)
  useEffect(() => {
    completedRef.current = false;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    lastCheckTimeRef.current = 0;
    canvasReadyRef.current = false;
    if (trailingCheckRef.current) {
      clearTimeout(trailingCheckRef.current);
      trailingCheckRef.current = null;
    }
    setIsRevealed(false);
    setIsFading(false);
    setImageError(false);
    setImageLoaded(!imageUrl);
  }, [contentKey, imageUrl]);

  // Preload photo before enabling foil
  useEffect(() => {
    if (!imageUrl) {
      setImageLoaded(true);
      setImageError(false);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) {
        setImageLoaded(true);
        setImageError(false);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setImageLoaded(true);
        setImageError(true);
      }
    };
    img.src = imageUrl;
    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  const finishReveal = useCallback((method = 'scratch') => {
    if (completedRef.current) return;
    completedRef.current = true;
    isDrawingRef.current = false;
    lastPointRef.current = null;

    if (trailingCheckRef.current) {
      clearTimeout(trailingCheckRef.current);
      trailingCheckRef.current = null;
    }

    try {
      playSfx('sparkle');
      triggerHaptic('success');
    } catch {
      // Ignore audio/haptic errors in restricted WebViews
    }

    trackGiftEvent('scratch_complete', {
      template,
      method: method === 'tap' ? 'tap' : 'scratch',
    });

    if (typeof onComplete === 'function') {
      onComplete(method);
    }

    if (prefersReducedMotion) {
      setIsFading(true);
      setIsRevealed(true);
      return;
    }

    setIsFading(true);
    setTimeout(() => {
      setIsRevealed(true);
    }, 400);
  }, [onComplete, prefersReducedMotion, template]);

  // Paint metallic foil layer on canvas
  const paintFoil = useCallback((canvas) => {
    if (!canvas) return false;
    const rect = containerRef.current?.getBoundingClientRect();
    const cssWidth = Math.max(1, Math.round(rect?.width || 320));
    const cssHeight = Math.max(1, Math.round(rect?.height || 260));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dprRef.current = dpr;

    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);

    let ctx = null;
    try {
      ctx = canvas.getContext('2d', { willReadFrequently: true });
    } catch {
      ctx = null;
    }
    if (!ctx) {
      try {
        ctx = canvas.getContext('2d');
      } catch {
        ctx = null;
      }
    }
    if (!ctx) {
      setFoilSupported(false);
      return false;
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // Gradient foil surface
    const colors = Array.isArray(foilColors) && foilColors.length >= 2
      ? foilColors
      : [accent, secondary, '#be185d'];
    const grad = ctx.createLinearGradient(0, 0, cssWidth, cssHeight);
    colors.forEach((c, idx) => {
      grad.addColorStop(idx / Math.max(1, colors.length - 1), c);
    });
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    // Subtle shimmer streaks
    const sheen = ctx.createLinearGradient(0, 0, cssWidth, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.22)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    // Decorative sparkle dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 53 + 17) % Math.max(10, cssWidth));
      const sy = ((i * 71 + 11) % Math.max(10, cssHeight));
      const r = (i % 3) + 1.2;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center prompt copy
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 8;

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 17px Inter, system-ui, -apple-system, sans-serif';
    ctx.fillText(`✨ ${foilLabel} ✨`, cssWidth / 2, cssHeight / 2 - 11);

    ctx.shadowBlur = 4;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.font = '500 13px Inter, system-ui, -apple-system, sans-serif';
    ctx.fillText(foilSublabel, cssWidth / 2, cssHeight / 2 + 15);

    ctx.restore();
    canvasReadyRef.current = true;
    return true;
  }, [accent, foilColors, foilLabel, foilSublabel, secondary]);

  // Initialize foil when image is preloaded & container is mounted
  useEffect(() => {
    if (isRevealed || !imageLoaded || !foilSupported) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ok = paintFoil(canvas);
    if (!ok) {
      setFoilSupported(false);
    }

    // Re-size canvas cleanly if container changes size before user starts scratching
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      let lastWidth = Math.round(containerRef.current.getBoundingClientRect().width);
      ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry || isRevealed || completedRef.current) return;
        const nextWidth = Math.round(entry.contentRect.width);
        if (Math.abs(nextWidth - lastWidth) > 4 && !isDrawingRef.current) {
          lastWidth = nextWidth;
          paintFoil(canvas);
        }
      });
      ro.observe(containerRef.current);
    }

    return () => {
      if (ro) ro.disconnect();
    };
  }, [contentKey, foilSupported, imageLoaded, isRevealed, paintFoil]);

  // Throttled alpha-grid check
  const checkClearedRatio = useCallback(() => {
    if (completedRef.current || isRevealed) return;
    const canvas = canvasRef.current;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return;

    let ctx = null;
    try {
      ctx = canvas.getContext('2d', { willReadFrequently: true }) || canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    let pixels = null;
    try {
      pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    } catch {
      // Fallback safely if WebView blocks getImageData
      return;
    }

    let cleared = 0;
    let total = 0;
    const byteStep = ALPHA_SAMPLE_STRIDE * 4;
    for (let i = 3; i < pixels.length; i += byteStep) {
      total += 1;
      if (pixels[i] < 128) cleared += 1;
    }

    if (total > 0 && cleared / total >= revealThreshold) {
      finishReveal('scratch');
    }
  }, [finishReveal, isRevealed, revealThreshold]);

  const scheduleCheck = useCallback(() => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const elapsed = now - lastCheckTimeRef.current;
    if (elapsed >= DEFAULT_CHECK_INTERVAL_MS) {
      lastCheckTimeRef.current = now;
      checkClearedRatio();
    } else if (!trailingCheckRef.current) {
      trailingCheckRef.current = setTimeout(() => {
        trailingCheckRef.current = null;
        lastCheckTimeRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
        checkClearedRatio();
      }, DEFAULT_CHECK_INTERVAL_MS - elapsed);
    }
  }, [checkClearedRatio]);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (trailingCheckRef.current) {
        clearTimeout(trailingCheckRef.current);
        trailingCheckRef.current = null;
      }
    };
  }, []);

  const scratchAt = useCallback((clientX, clientY) => {
    if (completedRef.current || isRevealed || !canvasReadyRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let ctx = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = dprRef.current || 1;
    const x = (clientX - rect.left) * dpr;
    const y = (clientY - rect.top) * dpr;
    const radius = brushRadius * dpr;

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#000';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = radius * 2;

    if (lastPointRef.current) {
      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    lastPointRef.current = { x, y };
    scheduleCheck();
  }, [brushRadius, isRevealed, scheduleCheck]);

  const handlePointerDown = (e) => {
    if (completedRef.current || isRevealed || !imageLoaded) return;
    isDrawingRef.current = true;
    lastPointRef.current = null;
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Some WebViews throw on setPointerCapture
    }
    scratchAt(e.clientX, e.clientY);
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current) return;
    scratchAt(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    checkClearedRatio();
  };

  const handleTapReveal = () => {
    finishReveal('tap');
  };

  const frameStyle = {
    position: 'relative',
    width: '100%',
    height: typeof height === 'number' ? `${height}px` : height,
    borderRadius,
    overflow: 'hidden',
    background: '#f8fafc',
    boxShadow: `0 12px 28px -12px ${hexToRgba(accent, 0.35)}`,
    border: `1px solid ${meta.border || 'rgba(0,0,0,0.08)'}`,
    userSelect: 'none',
    WebkitUserSelect: 'none',
    ...style,
  };

  const showFoilOverlay = foilSupported && !isRevealed && imageLoaded;

  return (
    <div className={className} style={{ width: '100%' }}>
      <div ref={containerRef} style={frameStyle}>
        {/* Revealed Content Layer */}
        {children ? (
          <div style={{ width: '100%', height: '100%', position: 'relative' }}>
            {children}
          </div>
        ) : imageUrl && !imageError ? (
          <img
            src={imageUrl}
            alt={photoAlt}
            draggable={false}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              textAlign: 'center',
              background: meta.bgGradient || 'linear-gradient(160deg, #fff1f2 0%, #ffe4e6 100%)',
              color: meta.ink || '#1e293b',
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: '1.125rem',
                lineHeight: 1.5,
                fontWeight: 600,
                wordBreak: 'break-word',
              }}
            >
              {text || 'A special surprise just for you ✨'}
            </p>
          </div>
        )}

        {/* Preload Placeholder (prevents scratching before photo loads) */}
        {imageUrl && !imageLoaded && !isRevealed && (
          <div
            aria-label="Loading memory"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: meta.bgGradient || '#f1f5f9',
              color: meta.mutedInk || '#475569',
              fontSize: '0.9rem',
              fontWeight: 600,
              zIndex: 3,
            }}
          >
            Preparing surprise…
          </div>
        )}

        {/* Scratch Foil Canvas */}
        {showFoilOverlay && (
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerUp}
            aria-label={foilLabel}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              display: 'block',
              cursor: 'crosshair',
              touchAction: 'none',
              zIndex: 2,
              opacity: isFading ? 0 : 1,
              pointerEvents: isFading ? 'none' : 'auto',
              transition: prefersReducedMotion ? 'none' : 'opacity 400ms ease-out',
            }}
          />
        )}

        {/* Subtle sheen on revealed photo */}
        {isRevealed && imageUrl && !imageError && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 55%)',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />
        )}
      </div>

      {/* Always-accessible Tap to Reveal fallback (>=44px tap target) */}
      {showTapFallback && !isRevealed && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '10px' }}>
          <button
            type="button"
            onClick={handleTapReveal}
            style={{
              minHeight: '44px',
              padding: '10px 20px',
              borderRadius: '999px',
              border: `1px solid ${hexToRgba(accent, 0.35)}`,
              background: 'rgba(255, 255, 255, 0.9)',
              color: meta.ink || '#1e293b',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
              touchAction: 'manipulation',
            }}
          >
            Tap to reveal
          </button>
        </div>
      )}
    </div>
  );
}
