import { FEATURE_FLAGS } from './mechanics-config.js';

const COUNTDOWN_ALLOWED_SET = new Set(FEATURE_FLAGS.countdownEnabledTemplates || ['birthday', 'anniversary']);

/**
 * Returns true ONLY for templates approved for countdown lock ('birthday' | 'anniversary').
 */
export function isCountdownAllowedTemplate(templateId) {
  if (typeof templateId !== 'string') return false;
  return COUNTDOWN_ALLOWED_SET.has(templateId);
}

/**
 * Parse an unlockAt value from Firestore Timestamp, Date, ISO string, or epoch ms.
 * Returns finite epoch milliseconds or null.
 */
export function parseUnlockAtMs(value) {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : null;
  }

  if (typeof value === 'object') {
    if (typeof value.toMillis === 'function') {
      const ms = value.toMillis();
      return typeof ms === 'number' && Number.isFinite(ms) ? ms : null;
    }
    if (typeof value.toDate === 'function') {
      const d = value.toDate();
      const ms = d instanceof Date ? d.getTime() : NaN;
      return Number.isFinite(ms) ? ms : null;
    }
    if (typeof value.seconds === 'number' && Number.isFinite(value.seconds)) {
      const nanos = typeof value.nanoseconds === 'number' && Number.isFinite(value.nanoseconds)
        ? value.nanoseconds
        : 0;
      return value.seconds * 1000 + Math.floor(nanos / 1e6);
    }
    return null;
  }

  if (typeof value === 'string') {
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : null;
  }

  return null;
}

/**
 * Returns true ONLY if:
 * 1) note.template is in the countdown allowlist ('birthday' | 'anniversary'), AND
 * 2) note.unlockAt is a valid timestamp strictly in the future relative to nowMs.
 */
export function isGiftLocked(note, nowMs = Date.now()) {
  if (!note || typeof note !== 'object') return false;
  if (!isCountdownAllowedTemplate(note.template)) return false;

  const unlockMs = parseUnlockAtMs(note.unlockAt);
  if (unlockMs === null) return false;

  return unlockMs > nowMs;
}

/**
 * Build the strictly allowlisted payload sent to the client when a gift is locked.
 * NEVER includes custom_message, image_urls, voiceNoteUrl, musicTrack, passcode,
 * custom_details, shagun_qr_url, or any other private gift content.
 */
export function buildLockedGiftPayload(note, id, slug, nowMs = Date.now()) {
  const safeNote = note && typeof note === 'object' ? note : {};
  const unlockMs = parseUnlockAtMs(safeNote.unlockAt);
  const showSenderName = safeNote.mechanicConfig?.showSenderName !== false;
  const rawSender = showSenderName
    ? (safeNote.custom_details?.sender_name || safeNote.sender_name || '')
    : '';

  return {
    id: String(id ?? safeNote.id ?? ''),
    slug: String(slug ?? safeNote.custom_slug ?? id ?? ''),
    template: String(safeNote.template || 'birthday'),
    recipient_name: typeof safeNote.recipient_name === 'string' ? safeNote.recipient_name : '',
    sender_name: typeof rawSender === 'string' ? rawSender : '',
    unlockAt: unlockMs !== null ? new Date(unlockMs).toISOString() : null,
    serverNow: new Date(nowMs).toISOString(),
    isLocked: true,
  };
}

/**
 * Format a UTC unlockAt ISO string in the receiver's local timezone (or explicit timeZone).
 * Returns { date, time, label }.
 */
export function formatUnlockTimeForReceiver(unlockAtIso, locale = 'en-IN', timeZone) {
  const ms = parseUnlockAtMs(unlockAtIso);
  if (ms === null) {
    return { date: '', time: '', label: '' };
  }

  const instant = new Date(ms);
  const tzOptions = timeZone ? { timeZone } : {};

  let date = '';
  let time = '';
  try {
    date = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...tzOptions,
    }).format(instant);

    time = new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      ...tzOptions,
    }).format(instant);
  } catch {
    date = new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(instant);
    time = new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(instant);
  }

  return {
    date,
    time,
    label: `Opens ${date} at ${time}`,
  };
}
