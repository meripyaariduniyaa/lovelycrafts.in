'use client';

const ALLOWED_EVENTS = new Set([
  'gift_open',
  'gift_locked_view',
  'scratch_complete',
  'game_complete',
  'letter_complete',
  'voice_played',
  'reply_cta_click',
  'gift_complete',
  'theme_selected',
  'interaction_complete',
  'purchase_complete',
  'template_view',
  'creator_step_complete',
  'preview_view',
  'checkout_start',
  'receiver_open',
  'scene_advance',
  'promises_all_revealed',
]);

// Explicitly allowlisted non-PII parameter keys only (per spec §7 & §8).
const ALLOWED_PARAM_KEYS = new Set([
  'template',
  'templateId',
  'themeId',
  'variant',
  'value',
  'step',
  'scene',
  'mechanicsVersion',
  'hasVoice',
  'hasCountdown',
  'method',
  'game',
  'durationSec',
]);

/**
 * Filter params to strictly non-PII allowlisted fields.
 */
export function sanitizeGiftEventParams(params = {}) {
  const clean = {};
  if (!params || typeof params !== 'object') return clean;

  for (const [key, value] of Object.entries(params)) {
    if (!ALLOWED_PARAM_KEYS.has(key)) continue;
    if (value === undefined || value === null) continue;

    if (typeof value === 'string') {
      clean[key] = value.slice(0, 64);
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      clean[key] = value;
    } else if (typeof value === 'boolean') {
      clean[key] = value;
    }
  }
  return clean;
}

/**
 * Fire a privacy-safe GA4 event for receiver gift mechanics.
 * Never sends names, message text, voice content, or exact gift IDs.
 */
export function trackGiftEvent(eventName, params = {}) {
  if (!ALLOWED_EVENTS.has(eventName)) return false;
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return false;

  const cleanParams = sanitizeGiftEventParams(params);
  window.gtag('event', eventName, cleanParams);
  return true;
}

export { ALLOWED_EVENTS, ALLOWED_PARAM_KEYS };
