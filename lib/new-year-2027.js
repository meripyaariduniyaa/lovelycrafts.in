/**
 * Config & pure helpers for "My 2027 Begins With You" (`new-year-2027`).
 * Flat ₹99 / MRP ₹199. Creator 10% code -> ₹89.10.
 * Link expiry follows platform rule: 90 days from creation (never claim "no expiry").
 */

export const NEW_YEAR_2027_ID = 'new-year-2027';
export const NEW_YEAR_2027_TITLE = 'My 2027 Begins With You';
export const NEW_YEAR_2027_HIDE_AFTER = '2027-01-07T23:59:59+05:30';
export const NEW_YEAR_2027_MIDNIGHT_IST = '2027-01-01T00:00:00+05:30';

export const NEW_YEAR_2027_REPLY_CTA_URL =
  'https://lovelycrafts.in/templates?utm_source=gift_link&utm_medium=receiver&utm_campaign=new_year_2027';

export const DEFAULT_LOVE_NOTE =
  'Another year, and my favourite plan is still simple: more of life, with you in it. Thank you for every ordinary day you made feel special.';

export const DEFAULT_WISHES = {
  health:
    'In 2027, I wish you a body that keeps up with your dreams and a mind that finally gets to rest.',
  love:
    'May 2027 give us more ordinary days together — chai, long talks, and reasons to laugh for no reason.',
  success:
    'This is your year. I wish you work that respects you, money that stays, and doors that open before you knock twice.',
};

// Optional alternative presets (English + Hinglish) so senders never face a blank box.
export const WISH_ALTERNATIVES = {
  health: [
    DEFAULT_WISHES.health,
    '2027 mein tumhari neend poori ho, stress kam ho, aur sehat hamesha saath de.',
    'May you wake up rested, stay strong, and take care of yourself the way you care for everyone else.',
  ],
  love: [
    DEFAULT_WISHES.love,
    '2027 mein hum dono ke paas aur zyada shaant shaamein, chai aur lambi baatein hon.',
    'Wishing us softer mornings, louder laughs, and zero distance between our hearts.',
  ],
  success: [
    DEFAULT_WISHES.success,
    '2027 tumhara saal hai — jo mehnat ki hai, uska poora phal aur sukoon mile.',
    'May every big plan you kept quiet about finally come true this year.',
  ],
};

export const DEFAULT_PROMISES = [
  'I promise to listen first and react later.',
  "I promise more calls, fewer 'seen' ticks.",
  'I promise to celebrate your small wins like big ones.',
  'I promise to be your calm on hard days.',
  'I promise one plan every month that is only ours.',
  'I promise to choose us, again and again, all through 2027.',
];

export const PROMISE_ALTERNATIVES = [
  'Vaada hai — pehle tumhari poori baat sununga, baad mein apni bolunga.',
  'Zyada calls, kam double-ticks — time nikalna hamesha priority rahega.',
  'Chhoti khushi ho ya badi jeet, har baar sabse pehle celebrate karenge.',
  'Mushkil din ho to bina kuch puche tumhara sukoon banunga.',
  'Har mahine ek din sirf hamara — no distractions.',
  '2027 bhar, har haal mein, tumko aur humko choose karunga.',
];

export const WISH_LIMIT = 220;
export const PROMISE_LIMIT = 140;

/**
 * Resolve unambiguous sender & receiver names from any note shape (new or legacy).
 * NEVER swaps senderName and receiverName.
 */
export function resolveNames(note = {}) {
  const receiverRaw =
    typeof note.receiverName === 'string' && note.receiverName.trim()
      ? note.receiverName
      : typeof note.recipient_name === 'string'
        ? note.recipient_name
        : '';
  const senderRaw =
    typeof note.senderName === 'string' && note.senderName.trim()
      ? note.senderName
      : typeof note.custom_details?.sender_name === 'string'
        ? note.custom_details.sender_name
        : '';
  return {
    senderName: senderRaw.trim(),
    receiverName: receiverRaw.trim(),
  };
}

export function normalizeNewYear2027Note(note = {}) {
  const { senderName, receiverName } = resolveNames(note);
  const rawWishes = note.wishes || {};
  const wishes = {
    health: typeof rawWishes.health === 'string' && rawWishes.health.trim()
      ? rawWishes.health.trim()
      : DEFAULT_WISHES.health,
    love: typeof rawWishes.love === 'string' && rawWishes.love.trim()
      ? rawWishes.love.trim()
      : DEFAULT_WISHES.love,
    success: typeof rawWishes.success === 'string' && rawWishes.success.trim()
      ? rawWishes.success.trim()
      : DEFAULT_WISHES.success,
  };

  const rawPromises = Array.isArray(note.promises) ? note.promises : [];
  const promises = DEFAULT_PROMISES.map((fallback, idx) => {
    const candidate = rawPromises[idx];
    return typeof candidate === 'string' && candidate.trim() ? candidate.trim() : fallback;
  });

  const rawPhotos = Array.isArray(note.photos)
    ? note.photos
    : Array.isArray(note.image_urls)
      ? note.image_urls
      : [];
  const photos = rawPhotos
    .map((p) => (typeof p === 'string' ? p.trim() : p?.url || ''))
    .filter(Boolean)
    .slice(0, 3);

  const loveNote =
    typeof note.custom_message === 'string' && note.custom_message.trim()
      ? note.custom_message.trim()
      : DEFAULT_LOVE_NOTE;

  return {
    senderName,
    receiverName,
    wishes,
    promises,
    photos,
    loveNote,
  };
}

export function isNewYear2027Visible(now = new Date()) {
  const hideAt = new Date(NEW_YEAR_2027_HIDE_AFTER).getTime();
  const current = now instanceof Date ? now.getTime() : new Date(now).getTime();
  return Number.isFinite(current) ? current <= hideAt : true;
}

/**
 * Decorative-only countdown to 1 Jan 2027 00:00:00 IST.
 * NEVER returns negative values and NEVER locks content.
 */
export function getNewYear2027Countdown(nowMs = Date.now()) {
  const targetMs = new Date(NEW_YEAR_2027_MIDNIGHT_IST).getTime();
  const diff = targetMs - Number(nowMs);
  if (!Number.isFinite(diff) || diff <= 0) {
    return { isAfterMidnight: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSec = Math.floor(diff / 1000);
  return {
    isAfterMidnight: false,
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
  };
}

export function buildNewYear2027WhatsAppText(link, { receiverName = '' } = {}) {
  const cleanLink = typeof link === 'string' ? link.trim() : '';
  const target = receiverName ? ` for ${receiverName}` : '';
  return `I made something${target} for your New Year 💌 Open it when you have one quiet minute: ${cleanLink}`;
}
