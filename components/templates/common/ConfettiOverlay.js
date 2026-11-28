'use client';

import React, { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

/**
 * 60 FPS Canvas Confetti & Heart Rain Overlay
 * Pauses automatically when off-screen via IntersectionObserver.
 * Respects prefers-reduced-motion by rendering a light static/gentle fade.
 */
export default function ConfettiOverlay({
  active = true,
  mode = 'confetti', // 'confetti' | 'hearts' | 'petals'
  colors = ['#fbbf24', '#f43f5e', '#a855f7', '#38bdf8', '#4ade80', '#ffffff'],
  count = 42,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduce = prefersReducedMotion();
    const effectiveCount = reduce ? Math.min(12, count) : count;

    let width = (canvas.width = canvas.offsetWidth || window.innerWidth);
    let height = (canvas.height = canvas.offsetHeight || window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth || window.innerWidth;
      height = canvas.height = canvas.offsetHeight || window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const particles = Array.from({ length: effectiveCount }, (_, i) => ({
      x: Math.random() * width,
      y: reduce ? Math.random() * height : -Math.random() * height,
      size: 6 + (i % 5) * 2.2,
      speedY: reduce ? 0 : 1.4 + (i % 4) * 0.75,
      speedX: reduce ? 0 : ((i % 2 === 0 ? 1 : -1) * (0.4 + (i % 3) * 0.3)),
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: reduce ? 0 : (Math.random() - 0.5) * 0.08,
      color: colors[i % colors.length],
      shape: mode === 'hearts' ? 'heart' : mode === 'petals' ? 'petal' : i % 3 === 0 ? 'circle' : 'rect',
      alpha: 0.72 + (i % 3) * 0.08,
    }));

    let isVisible = true;
    let rafId = null;

    const drawHeart = (size) => {
      const s = size * 0.55;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.4);
      ctx.bezierCurveTo(0, -s * 0.4, -s, -s * 0.4, -s, s * 0.25);
      ctx.bezierCurveTo(-s, s * 0.85, 0, s * 1.1, 0, s * 1.35);
      ctx.bezierCurveTo(0, s * 1.1, s, s * 0.85, s, s * 0.25);
      ctx.bezierCurveTo(s, -s * 0.4, 0, -s * 0.4, 0, s * 0.4);
      ctx.fill();
    };

    const render = () => {
      if (!isVisible) return;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'heart') {
          drawHeart(p.size);
        } else if (p.shape === 'petal') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.75, p.size * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size * 0.45, -p.size * 0.28, p.size * 0.9, p.size * 0.56);
        }

        ctx.restore();

        if (!reduce) {
          p.y += p.speedY;
          p.x += p.speedX + Math.sin(p.y * 0.02) * 0.45;
          p.rotation += p.rotSpeed;

          if (p.y > height + 24) {
            p.y = -20;
            p.x = Math.random() * width;
          }
        }
      }

      if (!reduce) {
        rafId = requestAnimationFrame(render);
      }
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              isVisible = Boolean(entry?.isIntersecting);
              if (isVisible && !reduce && !rafId) {
                rafId = requestAnimationFrame(render);
              } else if (!isVisible && rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
              }
            },
            { threshold: 0.01 }
          )
        : null;

    observer?.observe(canvas);
    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [active, mode, colors, count]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    />
  );
}
