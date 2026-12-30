'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';

/**
 * SceneHeadline
 * Bold Inter sans headline with ONE italic gold Playfair Display accent word.
 */
export function SceneHeadline({
  before = '',
  accent = '',
  after = '',
  as: Tag = 'h1',
  align = 'center',
  className = '',
  style,
}) {
  return (
    <Tag
      className={`lc-headline ${className}`.trim()}
      style={{ textAlign: align, ...style }}
    >
      {before ? <span>{before}</span> : null}
      {accent ? (
        <>
          {before ? ' ' : ''}
          <em className="lc-accent">{accent}</em>
          {after ? ' ' : ''}
        </>
      ) : null}
      {after ? <span>{after}</span> : null}
    </Tag>
  );
}

/**
 * ProgressDots
 * Minimal plum/gold step indicator dots.
 */
export function ProgressDots({ total = 1, current = 0, className = '', style }) {
  const safeTotal = Math.max(1, Number(total) || 1);
  const safeCurrent = Math.max(0, Math.min(safeTotal - 1, Number(current) || 0));

  return (
    <div
      className={`lc-progress-dots ${className}`.trim()}
      style={style}
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={safeTotal}
      aria-valuenow={safeCurrent + 1}
      aria-label={`Step ${safeCurrent + 1} of ${safeTotal}`}
    >
      {Array.from({ length: safeTotal }).map((_, idx) => {
        const isActive = idx === safeCurrent;
        const isDone = idx < safeCurrent;
        const cls = isActive
          ? 'lc-progress-dot lc-progress-dot--active'
          : isDone
            ? 'lc-progress-dot lc-progress-dot--done'
            : 'lc-progress-dot';
        return <span key={idx} className={cls} aria-hidden="true" />;
      })}
    </div>
  );
}

/**
 * PinnedCTA
 * Gradient pill pinned bottom with safe-area padding, >=48px height, 120ms scale(.97) tap feedback.
 */
export function PinnedCTA({
  label,
  onClick,
  disabled = false,
  href,
  note,
  className = '',
  style,
  type = 'button',
}) {
  const isInternalLink = typeof href === 'string' && href.startsWith('/');

  return (
    <div className={`lc-pinned-cta ${className}`.trim()} style={style}>
      {href && !disabled ? (
        isInternalLink ? (
          <Link href={href} className="lc-pinned-cta__button" onClick={onClick}>
            {label}
          </Link>
        ) : (
          <a href={href} className="lc-pinned-cta__button" onClick={onClick}>
            {label}
          </a>
        )
      ) : (
        <button
          type={type}
          className="lc-pinned-cta__button"
          onClick={onClick}
          disabled={disabled}
          aria-disabled={disabled ? 'true' : undefined}
        >
          {label}
        </button>
      )}
      {note ? <p className="lc-pinned-cta__note">{note}</p> : null}
    </div>
  );
}

/**
 * StepCard
 * Plum card container with 20px radius and subtle cream border.
 */
export function StepCard({ children, className = '', style }) {
  return (
    <div className={`lc-step-card ${className}`.trim()} style={style}>
      {children}
    </div>
  );
}

/**
 * PresetAccordion
 * 3 preset alternatives + write-your-own option; selected state has gold border + check.
 */
export function PresetAccordion({
  title,
  value = '',
  options = [],
  onChange,
  maxLength = 400,
  placeholder = 'Write your own message…',
  className = '',
  style,
}) {
  const isPreset = options.includes(value);
  const [customOpen, setCustomOpen] = useState(!isPreset && value.length > 0);
  const visibleOptions = options.slice(0, 3);

  const handleSelectOption = (option) => {
    setCustomOpen(false);
    onChange?.(option);
  };

  const handleToggleCustom = () => {
    setCustomOpen(true);
    if (isPreset) {
      onChange?.('');
    }
  };

  return (
    <div className={`lc-preset-accordion ${className}`.trim()} style={style}>
      {title ? <p className="lc-preset-accordion__title">{title}</p> : null}
      <div className="lc-preset-accordion__list">
        {visibleOptions.map((option, idx) => {
          const selected = !customOpen && value === option;
          return (
            <button
              key={idx}
              type="button"
              className={`lc-preset-option${selected ? ' lc-preset-option--selected' : ''}`}
              onClick={() => handleSelectOption(option)}
              aria-pressed={selected}
            >
              <span>{option}</span>
              <span className="lc-preset-option__check" aria-hidden="true">
                {selected ? '✓' : ''}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          className={`lc-preset-option${customOpen ? ' lc-preset-option--selected' : ''}`}
          onClick={handleToggleCustom}
          aria-expanded={customOpen}
        >
          <span>Write my own</span>
          <span className="lc-preset-option__check" aria-hidden="true">
            {customOpen ? '✓' : ''}
          </span>
        </button>
      </div>

      {customOpen ? (
        <div className="lc-preset-accordion__custom">
          <textarea
            className="lc-preset-textarea"
            value={value}
            maxLength={maxLength}
            placeholder={placeholder}
            onChange={(e) => onChange?.(e.target.value)}
            aria-label={title || 'Custom message'}
          />
          {maxLength ? (
            <span className="lc-preset-counter">
              {value.length}/{maxLength}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * RecipientPicker
 * Relationship / tone chips with >=44px tap targets.
 */
export function RecipientPicker({
  options = [],
  value,
  onChange,
  className = '',
  style,
}) {
  return (
    <div
      className={`lc-recipient-picker ${className}`.trim()}
      style={style}
      role="radiogroup"
    >
      {options.map((opt) => {
        const optValue = typeof opt === 'string' ? opt : opt.value;
        const optLabel = typeof opt === 'string' ? opt : opt.label;
        const optEmoji = typeof opt === 'object' && opt?.emoji ? opt.emoji : null;
        const selected = value === optValue;

        return (
          <button
            key={optValue}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`lc-recipient-chip${selected ? ' lc-recipient-chip--selected' : ''}`}
            onClick={() => onChange?.(optValue)}
          >
            {optEmoji ? <span aria-hidden="true">{optEmoji}</span> : null}
            <span>{optLabel}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * PhotoSlots
 * Optional photo slots (up to `max`) with a visible "Skip for now" action.
 */
export function PhotoSlots({
  photos = [],
  onChange,
  onSkip,
  max = 3,
  className = '',
  style,
}) {
  const inputRef = useRef(null);
  const activeSlotRef = useRef(0);

  const handleOpenSlot = (idx) => {
    activeSlotRef.current = idx;
    inputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const next = [...photos];
      next[activeSlotRef.current] = reader.result;
      onChange?.(next.filter(Boolean).slice(0, max));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemove = (e, idx) => {
    e.stopPropagation();
    const next = photos.filter((_, i) => i !== idx);
    onChange?.(next);
  };

  return (
    <div className={`lc-photo-slots ${className}`.trim()} style={style}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        style={{ display: 'none' }}
        aria-hidden="true"
      />
      <div className="lc-photo-slots__grid">
        {Array.from({ length: max }).map((_, idx) => {
          const src = photos[idx];
          return (
            <button
              key={idx}
              type="button"
              className="lc-photo-slot"
              onClick={() => handleOpenSlot(idx)}
              aria-label={src ? `Replace photo ${idx + 1}` : `Add photo ${idx + 1}`}
            >
              {src ? (
                <>
                  <img src={src} alt={`Uploaded memory ${idx + 1}`} />
                  <span
                    role="button"
                    tabIndex={0}
                    className="lc-photo-slot__remove"
                    aria-label={`Remove photo ${idx + 1}`}
                    onClick={(e) => handleRemove(e, idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleRemove(e, idx);
                      }
                    }}
                  >
                    ×
                  </span>
                </>
              ) : (
                <>
                  <span aria-hidden="true" style={{ fontSize: '1.35rem', lineHeight: 1 }}>
                    +
                  </span>
                  <span>Photo {idx + 1}</span>
                </>
              )}
            </button>
          );
        })}
      </div>

      {onSkip ? (
        <button type="button" className="lc-photo-slot-skip" onClick={onSkip}>
          Skip for now
        </button>
      ) : null}
    </div>
  );
}

/**
 * PhoneFramePreview
 * Phone frame container with auto-play/pause toggle and "Back to editing".
 */
export function PhoneFramePreview({
  children,
  paused = false,
  onTogglePause,
  onBack,
  className = '',
  style,
}) {
  return (
    <div className={`lc-phone-frame ${className}`.trim()} style={style}>
      <div className="lc-phone-frame__body">
        <div className="lc-phone-notch" aria-hidden="true" />
        <div className="lc-phone-screen">{children}</div>
      </div>

      <div className="lc-phone-controls">
        {onBack ? (
          <button type="button" className="lc-phone-control-btn" onClick={onBack}>
            ← Back to editing
          </button>
        ) : (
          <span />
        )}
        {onTogglePause ? (
          <button
            type="button"
            className="lc-phone-control-btn"
            onClick={onTogglePause}
            aria-pressed={paused}
          >
            {paused ? '▶ Play preview' : '⏸ Pause'}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/**
 * PaywallSheet
 * LIGHT conversion surface (#FFFFFF bg, #241026 ink).
 * Honest reassurances: Valid 90 days · One-time · No subscription (never "no expiry").
 */
export function PaywallSheet({
  receiverName = 'Their',
  price = 99,
  mrp = 199,
  discountCode = '',
  onDiscountChange,
  onPay,
  onBack,
  busy = false,
  className = '',
  style,
}) {
  const safeName = String(receiverName || '').trim() || 'Their';
  const headlineText = safeName.toLowerCase() === 'their'
    ? 'Their surprise is ready'
    : `${safeName}'s surprise is ready`;

  const numericPrice = Number(price) || 99;
  const numericMrp = Number(mrp) || 199;
  const showDiscount = numericMrp > numericPrice;
  const percentOff = showDiscount
    ? Math.round(((numericMrp - numericPrice) / numericMrp) * 100)
    : 0;

  return (
    <section
      className={`lc-paywall-sheet ${className}`.trim()}
      style={style}
      aria-label="Unlock private link"
    >
      <h2 className="lc-paywall-sheet__headline">{headlineText}</h2>

      <div className="lc-paywall-price-row">
        <span className="lc-paywall-price">₹{numericPrice}</span>
        {showDiscount ? (
          <>
            <span className="lc-paywall-mrp">₹{numericMrp}</span>
            <span className="lc-paywall-off">{percentOff}% off</span>
          </>
        ) : null}
      </div>

      <p className="lc-paywall-reassure">
        Secure payment · Instant link · Valid 90 days · One-time · No subscription
      </p>

      {onDiscountChange ? (
        <div className="lc-paywall-discount">
          <label htmlFor="lc-creator-code">Creator code (optional)</label>
          <input
            id="lc-creator-code"
            type="text"
            className="lc-paywall-discount-input"
            value={discountCode}
            onChange={(e) => onDiscountChange(e.target.value)}
            placeholder="Enter code"
            autoComplete="off"
          />
        </div>
      ) : null}

      <button
        type="button"
        className="lc-paywall-cta"
        onClick={onPay}
        disabled={busy}
      >
        {busy ? 'Opening payment…' : 'Unlock your private link →'}
      </button>

      {onBack ? (
        <button type="button" className="lc-paywall-back" onClick={onBack}>
          ← Back to editing
        </button>
      ) : null}
    </section>
  );
}

/**
 * PolaroidPhoto
 * White frame (6px radius), tape corner, Caveat handwritten caption,
 * and a designed no-photo fallback (never blank).
 */
export function PolaroidPhoto({
  src,
  caption = '',
  rotation = -2,
  fallbackText = 'A cherished moment',
  className = '',
  style,
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <figure
      className={`lc-polaroid ${className}`.trim()}
      style={{
        '--lc-polaroid-rot': `${rotation}deg`,
        ...style,
      }}
    >
      <span className="lc-polaroid-tape" aria-hidden="true" />
      <div className="lc-polaroid-frame">
        {showImage ? (
          <img
            src={src}
            alt={caption || fallbackText}
            onError={() => setFailed(true)}
            loading="lazy"
          />
        ) : (
          <div className="lc-polaroid-fallback" role="img" aria-label={fallbackText}>
            <span aria-hidden="true" style={{ fontSize: '1.5rem' }}>✦</span>
            <span>{fallbackText}</span>
          </div>
        )}
      </div>
      <figcaption className="lc-polaroid-caption">
        {caption || fallbackText}
      </figcaption>
    </figure>
  );
}
