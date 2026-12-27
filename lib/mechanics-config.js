/**
 * Single source of truth for LovelyCrafts Immersive Mechanics (v2).
 * Decisions locked 27 Dec 2026:
 * - Voice note included under same price point (no extra charge)
 * - Per-template sender choice music (3 tracks + 'none')
 * - Countdown lock enabled for Birthday & Anniversary only
 * - Gift link expiry / retention: 90 days
 */

export const MECHANICS_VERSION = 2;
export const GIFT_RETENTION_DAYS = 90;

export const FEATURE_FLAGS = {
  voiceNoteEnabled: true,
  voiceNoteIncludedInPrice: true, // No add-on charge
  countdownEnabledTemplates: ['birthday', 'anniversary'],
};

export const TEMPLATE_MECHANICS_META = {
  birthday: {
    id: 'birthday',
    label: 'Virtual Birthday Bash',
    coverType: 'gift-box',
    coverBadge: 'BIRTHDAY SURPRISE',
    coverEmoji: '🎁',
    accent: '#f59e0b',
    accentSecondary: '#ec4899',
    bgGradient: 'linear-gradient(160deg, #fffbeb 0%, #fef3c7 45%, #fce7f3 100%)',
    ink: '#451a03',
    mutedInk: '#92400e',
    border: '#fde68a',
    burstSymbols: ['🎉', '✨', '🎈', '💛', '🎊', '⭐'],
    defaultMusicTrack: 'birthday-joy',
    musicChoices: ['birthday-joy', 'lofi-sunset', 'celestial-ambient'],
    countdownAllowed: true,
  },
  proposal: {
    id: 'proposal',
    label: 'The Perfect Proposal',
    coverType: 'envelope',
    coverBadge: 'A SPECIAL QUESTION',
    coverEmoji: '💌',
    accent: '#e11d48',
    accentSecondary: '#be123c',
    bgGradient: 'linear-gradient(160deg, #fff1f2 0%, #ffe4e6 50%, #fdf2f8 100%)',
    ink: '#881337',
    mutedInk: '#9f1239',
    border: '#fecdd3',
    burstSymbols: ['❤️', '✨', '🌹', '💕', '✦', '♡'],
    defaultMusicTrack: 'romantic-piano',
    musicChoices: ['romantic-piano', 'sincere-acoustic', 'celestial-ambient'],
    countdownAllowed: false,
  },
  anniversary: {
    id: 'anniversary',
    label: 'Anniversary Special',
    coverType: 'envelope',
    coverBadge: 'HAPPY ANNIVERSARY',
    coverEmoji: '🥂',
    accent: '#b45309',
    accentSecondary: '#d97706',
    bgGradient: 'linear-gradient(160deg, #fefce8 0%, #fef3c7 48%, #f5efe6 100%)',
    ink: '#451a03',
    mutedInk: '#78350f',
    border: '#fcd34d',
    burstSymbols: ['✨', '🥂', '💛', '✦', '🤍', '⭐'],
    defaultMusicTrack: 'romantic-piano',
    musicChoices: ['romantic-piano', 'celestial-ambient', 'lofi-sunset'],
    countdownAllowed: true,
  },
  'emotional-apology': {
    id: 'emotional-apology',
    label: "I'm Sorry",
    coverType: 'envelope',
    coverBadge: 'FROM THE HEART',
    coverEmoji: '🕊️',
    accent: '#0f766e',
    accentSecondary: '#14b8a6',
    bgGradient: 'linear-gradient(160deg, #f0fdfa 0%, #e0f2fe 55%, #f8fafc 100%)',
    ink: '#134e4a',
    mutedInk: '#0f766e',
    border: '#99f6e4',
    burstSymbols: ['🤍', '✨', '🌿', '♡', '✦', '💫'],
    defaultMusicTrack: 'sincere-acoustic',
    musicChoices: ['sincere-acoustic', 'romantic-piano', 'celestial-ambient'],
    countdownAllowed: false,
  },
  'i-miss-you': {
    id: 'i-miss-you',
    label: 'I Miss You',
    coverType: 'envelope',
    coverBadge: 'THINKING OF YOU',
    coverEmoji: '🌙',
    accent: '#4f46e5',
    accentSecondary: '#38bdf8',
    bgGradient: 'linear-gradient(160deg, #eef2ff 0%, #e0f2fe 52%, #f5f3ff 100%)',
    ink: '#1e1b4b',
    mutedInk: '#3730a3',
    border: '#c7d2fe',
    burstSymbols: ['✨', '🌙', '💙', '⭐', '♡', '✦'],
    defaultMusicTrack: 'celestial-ambient',
    musicChoices: ['celestial-ambient', 'lofi-sunset', 'sincere-acoustic'],
    countdownAllowed: false,
  },
  'new-year': {
    id: 'new-year',
    label: 'New Year Wishes',
    coverType: 'gift-box',
    coverBadge: 'HAPPY NEW YEAR',
    coverEmoji: '🎆',
    accent: '#fbbf24',
    accentSecondary: '#f59e0b',
    bgGradient: 'linear-gradient(160deg, #0b1026 0%, #141b3d 55%, #1e2a5a 100%)',
    ink: '#fef3c7',
    mutedInk: '#fde68a',
    border: 'rgba(251, 191, 36, 0.45)',
    burstSymbols: ['🎆', '✨', '⭐', '🥂', '🎉', '💫'],
    defaultMusicTrack: 'none',
    musicChoices: ['none'],
    countdownAllowed: false,
  },
  'valentine-week': {
    id: 'valentine-week',
    label: "Valentine's Week",
    coverType: 'envelope',
    coverBadge: "VALENTINE'S WEEK",
    coverEmoji: '💝',
    accent: '#e11d48',
    accentSecondary: '#be123c',
    bgGradient: 'linear-gradient(160deg, #fff1f2 0%, #ffe4e6 50%, #fdf2f8 100%)',
    ink: '#881337',
    mutedInk: '#9f1239',
    border: '#fecdd3',
    burstSymbols: ['❤️', '🌹', '✨', '💕', '✦', '♡'],
    defaultMusicTrack: 'none',
    musicChoices: ['none'],
    countdownAllowed: false,
  },
};

export function getTemplateMechanicsMeta(templateId) {
  return TEMPLATE_MECHANICS_META[templateId] || TEMPLATE_MECHANICS_META.proposal;
}

/**
 * Truncate display name in UI only (never mutate stored data).
 * Spec §3.1: max 24 chars with ellipsis.
 */
export function truncateDisplayName(name, maxLen = 24) {
  if (typeof name !== 'string') return '';
  const cleaned = name.trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen).trimEnd()}…`;
}

/**
 * Normalize a note object from Firestore (legacy or v2) for receiver rendering.
 */
export function normalizeGiftNote(note = {}) {
  const customDetails = note.custom_details || {};
  const mechanicConfig = note.mechanicConfig || {};
  const voiceNoteUrl = note.voiceNoteUrl || note.voice_note_url || null;
  const showSenderName = mechanicConfig.showSenderName !== undefined
    ? Boolean(mechanicConfig.showSenderName)
    : true;

  return {
    ...note,
    voiceNoteUrl,
    voiceNoteDurationSec: note.voiceNoteDurationSec ?? null,
    musicTrack: note.musicTrack ?? null,
    unlockTimezone: note.unlockTimezone ?? null,
    mechanicsVersion: Number(note.mechanicsVersion) || 1,
    mechanicConfig: {
      ...mechanicConfig,
      showSenderName,
      distanceKm: mechanicConfig.distanceKm ?? customDetails.distance_km ?? null,
      reasonLines: Array.isArray(mechanicConfig.reasonLines) ? mechanicConfig.reasonLines : null,
    },
    hasVoice: Boolean(voiceNoteUrl),
    hasCountdown: Boolean(note.unlockAt),
  };
}

/**
 * Build the §3.8 Reply CTA URL with UTM parameters.
 */
export function buildReplyCtaUrl(templateOrThemeId) {
  const cleaned = typeof templateOrThemeId === 'string' && /^[a-z0-9-]+$/.test(templateOrThemeId.trim())
    ? templateOrThemeId.trim()
    : 'proposal';
  const params = new URLSearchParams({
    utm_source: 'gift',
    utm_medium: 'reply_cta',
    utm_campaign: cleaned,
  });
  return `https://lovelycrafts.in/templates?${params.toString()}`;
}
