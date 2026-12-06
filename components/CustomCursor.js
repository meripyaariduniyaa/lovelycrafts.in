'use client';

import { useEffect, useRef } from 'react';

const NATIVE_CURSOR_SELECTOR =
  'input, textarea, select, [contenteditable="true"], iframe, canvas, [data-native-cursor]';
const CLOSE_SELECTOR =
  '[data-cursor="close"], [aria-label*="close" i], [aria-label*="dismiss" i], [data-close], .modal-backdrop, .sheet-backdrop';
const VIEW_SELECTOR =
  '[data-cursor="view"], .template-card, a[href*="/templates/"], a[href*="/preview"], a[href*="/invoice/"]';
const OPEN_SELECTOR =
  '[data-cursor="open"], [aria-haspopup], a[target="_blank"], a[href*="/p/"], a[href*="/create"]';
const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], label[for], summary, .cursor-pointer';

const OPERATION_LABELS = {
  view: 'View',
  open: 'Open',
  close: 'Close',
};

function resolveCursorMode(target) {
  if (!(target instanceof Element)) return 'default';

  const explicit = target.closest('[data-cursor]');
  if (explicit) {
    const val = explicit.getAttribute('data-cursor');
    if (val === 'none' || val === 'hidden') return 'hidden';
    if (val === 'view' || val === 'open' || val === 'close') return val;
  }

  if (target.closest(NATIVE_CURSOR_SELECTOR)) return 'hidden';
  if (target.closest(CLOSE_SELECTOR)) return 'close';
  if (target.closest(VIEW_SELECTOR)) return 'view';
  if (target.closest(OPEN_SELECTOR)) return 'open';
  if (target.closest(INTERACTIVE_SELECTOR)) return 'pointer';

  return 'default';
}

export default function CustomCursor() {
  const rootRef = useRef(null);
  const dotPosRef = useRef(null);
  const followerPosRef = useRef(null);
  const labelRef = useRef(null);

  useEffect(() => {
    const finePointerMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (!finePointerMq.matches) return;

    const rootEl = rootRef.current;
    const dotEl = dotPosRef.current;
    const followerEl = followerPosRef.current;
    const labelEl = labelRef.current;
    if (!rootEl || !dotEl || !followerEl || !labelEl) return;

    document.documentElement.classList.add('lc-custom-cursor-active');

    let targetX = -100;
    let targetY = -100;
    let followerX = -100;
    let followerY = -100;
    let visible = false;
    let currentMode = 'default';
    let rafId = null;

    const setMode = (nextMode) => {
      if (nextMode === currentMode) return;
      currentMode = nextMode;
      rootEl.setAttribute('data-mode', nextMode);
      const text = OPERATION_LABELS[nextMode] || '';
      if (labelEl.textContent !== text) {
        labelEl.textContent = text;
      }
    };

    const setVisible = (nextVisible) => {
      if (visible === nextVisible) return;
      visible = nextVisible;
      rootEl.setAttribute('data-visible', nextVisible ? 'true' : 'false');
    };

    const tick = () => {
      const ease = reducedMotionMq.matches ? 1 : 0.22;
      followerX += (targetX - followerX) * ease;
      followerY += (targetY - followerY) * ease;

      dotEl.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
      followerEl.style.transform = `translate3d(${followerX}px, ${followerY}px, 0)`;

      if (Math.abs(targetX - followerX) > 0.1 || Math.abs(targetY - followerY) > 0.1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        followerX = targetX;
        followerY = targetY;
        followerEl.style.transform = `translate3d(${followerX}px, ${followerY}px, 0)`;
        rafId = null;
      }
    };

    const scheduleTick = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        setVisible(false);
        return;
      }
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        followerX = targetX;
        followerY = targetY;
        setVisible(true);
      }
      setMode(resolveCursorMode(e.target));
      scheduleTick();
    };

    const handlePointerOver = (e) => {
      setMode(resolveCursorMode(e.target));
    };

    const handlePointerDown = () => {
      rootEl.setAttribute('data-pressed', 'true');
    };

    const handlePointerUp = () => {
      rootEl.setAttribute('data-pressed', 'false');
    };

    const handlePointerLeave = () => {
      setVisible(false);
    };

    const handlePointerChange = (e) => {
      if (!e.matches) {
        setVisible(false);
        document.documentElement.classList.remove('lc-custom-cursor-active');
      } else {
        document.documentElement.classList.add('lc-custom-cursor-active');
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerover', handlePointerOver, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', handlePointerLeave);
    finePointerMq.addEventListener('change', handlePointerChange);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      document.documentElement.classList.remove('lc-custom-cursor-active');
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerover', handlePointerOver);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.documentElement.removeEventListener('mouseleave', handlePointerLeave);
      finePointerMq.removeEventListener('change', handlePointerChange);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="lc-cursor-root"
      data-visible="false"
      data-mode="default"
      data-pressed="false"
      aria-hidden="true"
    >
      <div ref={followerPosRef} className="lc-cursor-pos">
        <div className="lc-cursor-ring" />
        <div className="lc-cursor-badge">
          <span ref={labelRef} />
        </div>
      </div>
      <div ref={dotPosRef} className="lc-cursor-pos">
        <div className="lc-cursor-dot" />
      </div>
    </div>
  );
}
