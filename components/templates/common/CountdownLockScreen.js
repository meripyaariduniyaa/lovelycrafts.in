'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { getTemplateMechanicsMeta, truncateDisplayName } from '@/lib/mechanics-config';
import { formatUnlockTimeForReceiver } from '@/lib/countdown';
import { trackGiftEvent } from '@/lib/analytics';

function splitRemaining(remainingMs) {
  const safe = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return { days, hours, minutes, seconds, totalSec: safe };
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Themed server-locked countdown screen.
 * Receives ONLY allowlisted metadata (no photos, message, voice, music, or passcode).
 */
export default function CountdownLockScreen({ note, onUnlocked }) {
  const reduceMotion = useReducedMotion();
  const firedViewRef = useRef(false);
  const unlockedRef = useRef(false);

  const templateId = note?.template || 'birthday';
  const meta = getTemplateMechanicsMeta(templateId);
  const displayRecipient = truncateDisplayName(note?.recipient_name, 24) || 'Someone Special';
  const displaySender = note?.sender_name ? truncateDisplayName(note.sender_name, 24) : '';
  const slug = note?.slug || note?.id || '';
  const unlockAtIso = note?.unlockAt || null;

  // Compute initial offset between server clock and local clock to guard against device clock drift
  const skewRef = useRef(0);
  useEffect(() => {
    if (note?.serverNow) {
      const serverMs = Date.parse(note.serverNow);
      if (Number.isFinite(serverMs)) {
        skewRef.current = serverMs - Date.now();
      }
    }
  }, [note?.serverNow]);

  const targetMs = unlockAtIso ? Date.parse(unlockAtIso) : 0;
  const [remaining, setRemaining] = useState(() => {
    if (!Number.isFinite(targetMs) || targetMs <= 0) {
      return splitRemaining(0);
    }
    const baseServerMs = note?.serverNow ? Date.parse(note.serverNow) : Date.now();
    return splitRemaining(targetMs - (Number.isFinite(baseServerMs) ? baseServerMs : Date.now()));
  });
  const [localLabel, setLocalLabel] = useState('');
  const [isCheckingUnlock, setIsCheckingUnlock] = useState(false);

  // Format in receiver's local timezone after mount to prevent SSR hydration mismatch
  useEffect(() => {
    if (!unlockAtIso) return;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const formatted = formatUnlockTimeForReceiver(unlockAtIso, undefined, tz);
    setLocalLabel(formatted.label);
  }, [unlockAtIso]);

  // Fire GA4 locked view event once
  useEffect(() => {
    if (firedViewRef.current) return;
    firedViewRef.current = true;
    trackGiftEvent('gift_locked_view', { template: templateId });
  }, [templateId]);

  // Tick countdown every second
  useEffect(() => {
    if (!Number.isFinite(targetMs) || targetMs <= 0) return;

    const tick = () => {
      const nowServerMs = Date.now() + skewRef.current;
      const next = splitRemaining(targetMs - nowServerMs);
      setRemaining(next);
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetMs]);

  // Poll server once countdown reaches 0 to confirm authoritative unlock
  useEffect(() => {
    if (remaining.totalSec > 0 || !slug || unlockedRef.current) return;

    let cancelled = false;
    let timerId = null;

    const checkStatus = async () => {
      if (cancelled || unlockedRef.current) return;
      setIsCheckingUnlock(true);
      try {
        const res = await fetch(`/api/gifts/${encodeURIComponent(slug)}/status`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;

        if (data?.locked === false && !data?.isLocked) {
          unlockedRef.current = true;
          onUnlocked?.();
          return;
        }

        if (data?.serverNow) {
          const sMs = Date.parse(data.serverNow);
          if (Number.isFinite(sMs)) {
            skewRef.current = sMs - Date.now();
          }
        }
      } catch {
        // Retry quietly on transient network errors
      }
      if (!cancelled && !unlockedRef.current) {
        timerId = setTimeout(checkStatus, 3000);
      }
    };

    checkStatus();

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [remaining.totalSec, slug, onUnlocked]);

  const timeUnits = [
    { label: 'Days', value: String(remaining.days) },
    { label: 'Hrs', value: pad2(remaining.hours) },
    { label: 'Min', value: pad2(remaining.minutes) },
    { label: 'Sec', value: pad2(remaining.seconds) },
  ];

  return (
    <section
      aria-label="Surprise countdown lock"
      style={{
        minHeight: '100dvh',
        width: '100%',
        background: meta.bgGradient,
        color: meta.ink,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem 1rem',
        boxSizing: 'border-box',
      }}
    >
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
        style={{
          width: '100%',
          maxWidth: '400px',
          background: 'rgba(255, 255, 255, 0.86)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          border: `1.5px solid ${meta.border}`,
          borderRadius: '28px',
          padding: '2rem 1.5rem',
          textAlign: 'center',
          boxShadow: '0 20px 44px rgba(0, 0, 0, 0.08)',
          boxSizing: 'border-box',
        }}
      >
        <p
          style={{
            margin: '0 0 1rem',
            fontSize: '0.72rem',
            fontWeight: 800,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: meta.mutedInk,
          }}
        >
          {meta.coverBadge}
        </p>

        {/* Generic themed illustration only — zero real photos or blurred teasers */}
        <motion.div
          aria-hidden="true"
          animate={reduceMotion ? undefined : { y: [0, -5, 0] }}
          transition={reduceMotion ? undefined : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            width: '92px',
            height: '92px',
            margin: '0 auto 1.25rem',
            borderRadius: '26px',
            background: meta.bgGradient,
            border: `2px solid ${meta.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2.75rem',
            boxShadow: '0 10px 24px rgba(0, 0, 0, 0.08)',
          }}
        >
          {meta.coverEmoji}
        </motion.div>

        <h1
          style={{
            margin: '0 0 0.35rem',
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 'clamp(1.5rem, 6vw, 1.85rem)',
            fontWeight: 700,
            color: meta.ink,
            lineHeight: 1.25,
            overflowWrap: 'anywhere',
          }}
        >
          For {displayRecipient}
        </h1>

        {displaySender && (
          <p
            style={{
              margin: '0 0 1.25rem',
              fontSize: '0.92rem',
              color: meta.mutedInk,
              fontStyle: 'italic',
            }}
          >
            from {displaySender}
          </p>
        )}

        <div
          role="timer"
          aria-live="off"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '8px',
            margin: displaySender ? '0 0 1.25rem' : '1.25rem 0',
          }}
        >
          {timeUnits.map((unit) => (
            <div
              key={unit.label}
              style={{
                background: '#ffffff',
                border: `1px solid ${meta.border}`,
                borderRadius: '16px',
                padding: '12px 6px',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.04)',
              }}
            >
              <div
                style={{
                  fontSize: 'clamp(1.25rem, 5vw, 1.65rem)',
                  fontWeight: 800,
                  color: meta.ink,
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.1,
                }}
              >
                {unit.value}
              </div>
              <div
                style={{
                  marginTop: '4px',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: meta.mutedInk,
                }}
              >
                {unit.label}
              </div>
            </div>
          ))}
        </div>

        {localLabel && (
          <p
            style={{
              margin: '0 0 0.75rem',
              fontSize: '0.88rem',
              fontWeight: 700,
              color: meta.ink,
            }}
          >
            {localLabel}
          </p>
        )}

        <p
          style={{
            margin: 0,
            fontSize: '0.92rem',
            color: meta.mutedInk,
            lineHeight: 1.5,
          }}
        >
          {remaining.totalSec === 0 && isCheckingUnlock
            ? 'Opening your surprise… ✨'
            : 'Come back at the right moment 💌'}
        </p>
      </motion.div>
    </section>
  );
}
