'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import PasscodeLock from '@/components/PasscodeLock';
import { getTemplateMechanicsMeta, truncateDisplayName } from '@/lib/mechanics-config';

export default function WaxSealEnvelope({
  recipientName,
  onOpen,
  senderName,
  showSenderName = true,
  template = 'proposal',
  preloadImageUrl = null,
  isLocked = false,
  passcode,
  secretQuestion,
  onUnlocked,
}) {
  const [isOpening, setIsOpening] = useState(false);
  const hasOpenedRef = useRef(false);
  const envelopeRef = useRef(null);
  const flapRef = useRef(null);
  const sealRef = useRef(null);
  const letterRef = useRef(null);
  const burstRef = useRef(null);
  const timelineRef = useRef(null);

  const meta = getTemplateMechanicsMeta(template);
  const isGiftBox = meta.coverType === 'gift-box';
  const displayRecipient = truncateDisplayName(recipientName, 24) || 'Someone Special';
  const displaySender = showSenderName && senderName ? truncateDisplayName(senderName, 24) : '';
  const initial = displayRecipient.trim().charAt(0).toUpperCase() || '♥';

  // Preload first game photo while cover is visible (§6)
  useEffect(() => {
    if (!preloadImageUrl || typeof window === 'undefined') return;
    const img = new window.Image();
    img.src = preloadImageUrl;
  }, [preloadImageUrl]);

  useEffect(() => () => timelineRef.current?.kill(), []);

  const handleBreakSeal = () => {
    // Double-tap guard: never fire onOpen twice or skip a screen (§3.1)
    if (hasOpenedRef.current || isOpening || isLocked) return;
    hasOpenedRef.current = true;
    setIsOpening(true);

    // Reduced-motion path: simple fast fade (§3.1, §6)
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      if (envelopeRef.current) {
        gsap.to(envelopeRef.current, {
          opacity: 0,
          duration: 0.25,
          ease: 'power1.out',
          onComplete: () => onOpen?.(),
        });
      } else {
        onOpen?.();
      }
      return;
    }

    // Total animation strictly <= 1.2s (§3.1)
    const timeline = gsap.timeline({ onComplete: () => onOpen?.() });
    timelineRef.current = timeline;

    if (isGiftBox) {
      timeline
        .to(sealRef.current, { scale: 0.6, opacity: 0, duration: 0.22, ease: 'back.in(1.8)' })
        .to(flapRef.current, { y: -76, rotation: -14, opacity: 0.9, duration: 0.42, ease: 'back.out(1.6)' }, '-=0.06')
        .fromTo(burstRef.current, { scale: 0.25, opacity: 0 }, { scale: 1.35, opacity: 1, duration: 0.3, ease: 'power2.out' }, '-=0.2')
        .to(burstRef.current, { scale: 1.85, opacity: 0, duration: 0.32, ease: 'power2.in' })
        .to(envelopeRef.current, { y: -22, scale: 1.03, opacity: 0, duration: 0.28, ease: 'power2.in' }, '-=0.2');
    } else {
      timeline
        .to(sealRef.current, { scale: 0.25, rotation: 28, opacity: 0, duration: 0.22, ease: 'back.in(2)' })
        .to(flapRef.current, { rotationX: -165, duration: 0.4, ease: 'power3.inOut', transformOrigin: '50% 0%' }, '-=0.06')
        .to(letterRef.current, { y: -96, scale: 1.04, opacity: 1, duration: 0.38, ease: 'back.out(1.3)' }, '-=0.14')
        .fromTo(burstRef.current, { scale: 0.25, opacity: 0 }, { scale: 1.25, opacity: 1, duration: 0.24, ease: 'power2.out' }, '-=0.14')
        .to(burstRef.current, { scale: 1.7, opacity: 0, duration: 0.28, ease: 'power2.in' })
        .to(envelopeRef.current, { y: -20, scale: 1.03, opacity: 0, duration: 0.26, ease: 'power2.in' }, '-=0.2');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleBreakSeal();
    }
  };

  return (
    <div
      className="wax-seal-wrapper"
      role={!isLocked ? 'button' : undefined}
      tabIndex={!isLocked ? 0 : undefined}
      aria-label={!isLocked ? `Tap to open surprise for ${displayRecipient}` : undefined}
      onClick={!isLocked ? handleBreakSeal : undefined}
      onKeyDown={!isLocked ? handleKeyDown : undefined}
      style={{
        background: meta.bgGradient,
        '--mc-accent': meta.accent,
        '--mc-accent-2': meta.accentSecondary,
        '--mc-ink': meta.ink,
        '--mc-muted': meta.mutedInk,
        '--mc-border': meta.border,
      }}
    >
      <div className="cover-column">
        <div
          ref={envelopeRef}
          className={`envelope-container ${isGiftBox ? 'is-gift-box' : ''} ${isOpening ? 'is-opening' : ''}`}
        >
          {/* Top Lid (Gift Box) or Envelope Flap */}
          <div ref={flapRef} className={isGiftBox ? 'gift-lid' : 'envelope-flap'}>
            {isGiftBox && <span className="gift-bow" aria-hidden="true">🎀</span>}
          </div>

          {isGiftBox && <div className="gift-ribbon-vertical" aria-hidden="true" />}

          {/* Body */}
          <div className="envelope-body">
            <span className="stamp-badge">{meta.coverEmoji} {meta.coverBadge}</span>
            <h1 className="recipient-name-heading">
              For {displayRecipient} 💌
            </h1>
            {displaySender && <p className="from-label">from {displaySender}</p>}
          </div>

          {!isGiftBox && (
            <div ref={letterRef} className="envelope-letter" aria-hidden="true">
              <span>✉</span>
              <strong>A little note, made just for you</strong>
            </div>
          )}

          {/* Burst symbols */}
          <div ref={burstRef} className="envelope-burst" aria-hidden="true">
            {meta.burstSymbols.slice(0, 6).map((sym, i) => (
              <span key={i}>{sym}</span>
            ))}
          </div>

          {/* Center Seal / Ribbon Button */}
          <button
            ref={sealRef}
            type="button"
            className={isGiftBox ? 'gift-seal-btn' : 'wax-seal-stamp'}
            onClick={(e) => {
              e.stopPropagation();
              handleBreakSeal();
            }}
            disabled={isOpening || isLocked}
            aria-label={isGiftBox ? 'Tap to open gift box' : 'Break wax seal to open envelope'}
          >
            {isGiftBox ? (
              <span className="gift-seal-emoji" aria-hidden="true">🎁</span>
            ) : (
              <div className="wax-seal-inner">
                <span className="wax-initial">{initial}</span>
              </div>
            )}
          </button>
        </div>

        <p className="tap-hint">
          {isOpening
            ? 'Opening your surprise…'
            : isGiftBox
              ? 'Tap anywhere to unwrap'
              : 'Tap anywhere to open'}
        </p>
      </div>

      {isLocked && (
        <div className="envelope-lock-overlay" onClick={(e) => e.stopPropagation()}>
          <PasscodeLock
            passcode={passcode}
            secretQuestion={secretQuestion}
            recipientName={recipientName}
            onUnlocked={onUnlocked}
          />
        </div>
      )}

      <style jsx>{`
        .wax-seal-wrapper {
          position: relative;
          min-height: 100dvh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px 16px;
          perspective: 1200px;
          cursor: pointer;
          user-select: none;
          -webkit-tap-highlight-color: transparent;
          overflow: hidden;
        }

        .wax-seal-wrapper:focus-visible {
          outline: 3px solid var(--mc-accent);
          outline-offset: -4px;
        }

        .cover-column {
          width: 100%;
          max-width: 430px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 28px;
        }

        .envelope-container {
          position: relative;
          width: min(92vw, 390px);
          min-height: 290px;
          background: #fffdf9;
          border-radius: 22px;
          box-shadow: 0 24px 56px rgba(0, 0, 0, 0.14), 0 6px 20px rgba(0, 0, 0, 0.06);
          border: 2px solid var(--mc-border);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 86px 20px 32px;
          box-sizing: border-box;
          transform-style: preserve-3d;
        }

        .envelope-container.is-gift-box {
          background: linear-gradient(180deg, #fffdf7 0%, #fff7ed 100%);
          padding-top: 96px;
        }

        .envelope-flap {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 112px;
          background: linear-gradient(180deg, #f8f2e8 0%, #f1e6d6 100%);
          clip-path: polygon(0 0, 50% 100%, 100% 0);
          border-top-left-radius: 20px;
          border-top-right-radius: 20px;
          z-index: 2;
          backface-visibility: hidden;
        }

        .gift-lid {
          position: absolute;
          top: -16px;
          left: -8px;
          right: -8px;
          height: 62px;
          background: linear-gradient(135deg, var(--mc-accent) 0%, var(--mc-accent-2) 100%);
          border-radius: 16px;
          z-index: 5;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18);
        }

        .gift-bow {
          font-size: 40px;
          transform: translateY(-22px);
          filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.18));
        }

        .gift-ribbon-vertical {
          position: absolute;
          top: 0;
          bottom: 0;
          left: 50%;
          width: 24px;
          transform: translateX(-50%);
          background: linear-gradient(90deg, rgba(245, 158, 11, 0.14), rgba(236, 72, 153, 0.2), rgba(245, 158, 11, 0.14));
          z-index: 0;
          pointer-events: none;
        }

        .envelope-body {
          position: relative;
          z-index: 2;
          width: 100%;
          text-align: center;
        }

        .stamp-badge {
          display: inline-block;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.14em;
          color: var(--mc-muted);
          background: rgba(255, 255, 255, 0.85);
          border: 1px dashed var(--mc-accent);
          padding: 4px 10px;
          border-radius: 999px;
          margin-bottom: 12px;
        }

        .recipient-name-heading {
          font-size: clamp(1.5rem, 6.2vw, 2rem);
          font-family: 'Playfair Display', Georgia, serif;
          font-weight: 700;
          color: var(--mc-ink);
          margin: 0 0 8px;
          line-height: 1.2;
          overflow-wrap: anywhere;
        }

        .from-label {
          font-size: 0.95rem;
          color: var(--mc-muted);
          font-style: italic;
          margin: 0;
        }

        .wax-seal-stamp,
        .gift-seal-btn {
          position: absolute;
          z-index: 10;
          width: 68px;
          height: 68px;
          border-radius: 50%;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
          animation: gentlePulse 2.6s ease-in-out infinite;
        }

        .wax-seal-stamp {
          top: 76px;
          background: radial-gradient(circle at 35% 30%, var(--mc-accent) 0%, var(--mc-accent-2) 70%, #3b0a1a 100%);
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.28), inset 0 2px 4px rgba(255, 255, 255, 0.35);
        }

        .gift-seal-btn {
          top: 22px;
          background: #ffffff;
          border: 3px solid var(--mc-border);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.16);
        }

        .gift-seal-emoji {
          font-size: 28px;
        }

        .wax-seal-inner {
          width: 50px;
          height: 50px;
          border-radius: 50%;
          border: 1.5px dashed rgba(255, 255, 255, 0.55);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .wax-initial {
          font-family: 'Playfair Display', Georgia, serif;
          font-size: 24px;
          font-weight: 700;
          color: #ffffff;
        }

        .envelope-letter {
          position: absolute;
          z-index: 3;
          left: 10%;
          right: 10%;
          bottom: 24px;
          min-height: 108px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 6px;
          padding: 14px;
          box-sizing: border-box;
          border: 1px solid #e7d5c4;
          border-radius: 10px;
          background: linear-gradient(145deg, #fffdf8, #f5eadc);
          box-shadow: 0 8px 20px rgba(86, 57, 38, 0.16);
          color: #5b4033;
          text-align: center;
          opacity: 0;
          transform: translateY(28px);
          pointer-events: none;
        }

        .envelope-letter span { color: var(--mc-accent); font-size: 1.8rem; }
        .envelope-letter strong { font: 600 0.85rem/1.4 'Playfair Display', Georgia, serif; }

        .envelope-burst {
          position: absolute;
          z-index: 12;
          left: 50%;
          top: 42%;
          width: 180px;
          height: 180px;
          margin: -90px;
          display: grid;
          grid-template: repeat(3, 1fr) / repeat(3, 1fr);
          place-items: center;
          font-size: 1.65rem;
          pointer-events: none;
          opacity: 0;
        }

        .envelope-burst span:nth-child(1) { transform: translate(-55px, -42px); }
        .envelope-burst span:nth-child(2) { transform: translate(0, -68px); }
        .envelope-burst span:nth-child(3) { transform: translate(58px, -38px); }
        .envelope-burst span:nth-child(4) { transform: translate(-68px, 28px); }
        .envelope-burst span:nth-child(5) { transform: translate(0, 60px); }
        .envelope-burst span:nth-child(6) { transform: translate(64px, 34px); }

        .tap-hint {
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--mc-ink);
          background: rgba(255, 255, 255, 0.9);
          padding: 10px 20px;
          border-radius: 999px;
          border: 1px solid var(--mc-border);
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
          margin: 0;
          min-height: 44px;
          display: inline-flex;
          align-items: center;
        }

        .envelope-lock-overlay {
          position: fixed;
          z-index: 40;
          inset: 0;
          display: grid;
          place-items: center;
          padding: 16px;
          background: rgba(247, 240, 232, 0.78);
          backdrop-filter: blur(6px);
          cursor: default;
        }

        @media (prefers-reduced-motion: reduce) {
          .wax-seal-stamp,
          .gift-seal-btn {
            animation: none;
          }
        }

        @media (max-width: 359px) {
          .envelope-container {
            padding: 78px 14px 24px;
            min-height: 256px;
          }
          .recipient-name-heading {
            font-size: 1.35rem;
          }
        }

        @keyframes gentlePulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.06); }
        }
      `}</style>
    </div>
  );
}
