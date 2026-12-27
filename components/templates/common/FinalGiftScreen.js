'use client';

import React, { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  buildReplyCtaUrl,
  getTemplateMechanicsMeta,
  truncateDisplayName,
} from '@/lib/mechanics-config';
import { trackGiftEvent } from '@/lib/analytics';

/**
 * Final Screen (§3.8 + §3.9):
 * - Screenshot-ready keepsake frame (9:16 friendly, no "screenshot now" text inside frame)
 * - Optional VoiceNotePlayer slot (wired in Phase 3)
 * - Reply CTA -> https://lovelycrafts.in/templates?utm_source=gift&utm_medium=reply_cta&utm_campaign={template}
 * - Secondary link to react page (/p/[slug]/react) & "Create your own for ₹99"
 * - Footer branding (only screen with LovelyCrafts branding)
 */
export default function FinalGiftScreen({
  template = 'proposal',
  themeId = null,
  recipientName = '',
  senderName = '',
  showSenderName = true,
  photoUrl = null,
  reactUrl = null,
  onGoToReact = null,
  voicePlayerSlot = null,
}) {
  const reduceMotion = useReducedMotion();
  const firedCompleteRef = useRef(false);
  const meta = getTemplateMechanicsMeta(template);
  const campaignId = themeId || template;
  const replyUrl = buildReplyCtaUrl(campaignId);

  const displayRecipient = truncateDisplayName(recipientName, 24) || 'You';
  const displaySender = showSenderName && senderName ? truncateDisplayName(senderName, 24) : '';
  const displayDate = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  useEffect(() => {
    if (firedCompleteRef.current) return;
    firedCompleteRef.current = true;
    trackGiftEvent('gift_complete', { template, templateId: template, ...(themeId ? { themeId } : {}) });
  }, [template, themeId]);

  const handleReplyClick = () => {
    trackGiftEvent('reply_cta_click', { template, templateId: template, ...(themeId ? { themeId } : {}) });
  };

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
      style={{
        width: '100%',
        maxWidth: '430px',
        margin: '0 auto',
        padding: '1.5rem 1rem 3rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1.25rem',
        boxSizing: 'border-box',
      }}
      aria-label="Keepsake and reply"
    >
      {/* §3.9 Screenshot-Ready Keepsake Frame */}
      <div
        style={{
          width: '100%',
          maxWidth: '340px',
          aspectRatio: '9 / 12',
          background: meta.bgGradient,
          border: `2px solid ${meta.border}`,
          borderRadius: '28px',
          padding: '22px 20px 18px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          textAlign: 'center',
          position: 'relative',
          boxShadow: '0 20px 44px rgba(0, 0, 0, 0.14)',
        }}
      >
        <div style={{ fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.16em', color: meta.mutedInk, textTransform: 'uppercase' }}>
          {meta.coverEmoji} {meta.label}
        </div>

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          {photoUrl && (
            <div
              style={{
                width: '164px',
                height: '164px',
                borderRadius: '22px',
                overflow: 'hidden',
                border: `3px solid #ffffff`,
                boxShadow: '0 10px 24px rgba(0, 0, 0, 0.12)',
              }}
            >
              <img
                src={photoUrl}
                alt={`Keepsake for ${displayRecipient}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
          )}

          <div>
            <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.12em', color: meta.mutedInk, textTransform: 'uppercase' }}>
              For
            </p>
            <h2
              style={{
                margin: '4px 0',
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 'clamp(1.5rem, 6vw, 1.9rem)',
                fontWeight: 700,
                color: meta.ink,
                lineHeight: 1.2,
                overflowWrap: 'anywhere',
              }}
            >
              {displayRecipient}
            </h2>
            {displaySender && (
              <p style={{ margin: '4px 0 0', fontSize: '0.92rem', color: meta.mutedInk, fontStyle: 'italic' }}>
                with love from {displaySender}
              </p>
            )}
          </div>
        </div>

        <div
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.68rem',
            color: meta.mutedInk,
            opacity: 0.85,
          }}
        >
          <span>{displayDate}</span>
          <span style={{ fontWeight: 700, letterSpacing: '0.04em' }}>LovelyCrafts</span>
        </div>
      </div>

      {/* Subtle hint outside the frame (§3.9) */}
      <p style={{ margin: '-6px 0 0', fontSize: '0.78rem', color: '#64748b', fontWeight: 500 }}>
        Screenshot &amp; share 📸
      </p>

      {/* Voice note slot (§3.7) */}
      {voicePlayerSlot}

      {/* §3.8 Primary Reply CTA */}
      <a
        href={replyUrl}
        onClick={handleReplyClick}
        style={{
          width: '100%',
          minHeight: '52px',
          padding: '14px 24px',
          borderRadius: '999px',
          background: `linear-gradient(135deg, ${meta.accent} 0%, ${meta.accentSecondary} 100%)`,
          color: '#ffffff',
          fontSize: '1rem',
          fontWeight: 800,
          textDecoration: 'none',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          boxShadow: '0 10px 26px rgba(0, 0, 0, 0.16)',
          boxSizing: 'border-box',
        }}
      >
        <span>Reply with a surprise 💌</span>
      </a>

      {/* Secondary links */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', width: '100%' }}>
        <a
          href={replyUrl}
          onClick={handleReplyClick}
          style={{
            fontSize: '0.9rem',
            fontWeight: 700,
            color: meta.ink,
            textDecoration: 'underline',
            minHeight: '44px',
            display: 'inline-flex',
            alignItems: 'center',
          }}
        >
          Create your own for ₹99
        </a>

        {reactUrl && (
          <a
            href={reactUrl}
            onClick={(e) => {
              if (onGoToReact) {
                e.preventDefault();
                onGoToReact();
              }
            }}
            style={{
              fontSize: '0.84rem',
              fontWeight: 600,
              color: '#475569',
              textDecoration: 'none',
              minHeight: '44px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>Send a reaction back</span>
            <span aria-hidden="true">→</span>
          </a>
        )}
      </div>

      {/* §3.8 Footer branding — only screen with LovelyCrafts branding */}
      <footer
        style={{
          marginTop: '0.5rem',
          fontSize: '0.75rem',
          color: '#64748b',
          textAlign: 'center',
        }}
      >
        Made with LovelyCrafts ·{' '}
        <a href="https://lovelycrafts.in" style={{ color: '#475569', textDecoration: 'underline' }}>
          lovelycrafts.in
        </a>
      </footer>
    </motion.section>
  );
}
