/**
 * Unified config for Seasonal Templates:
 * - New Year Wishes (`new-year`) — theme swap, hidden from /templates after NEW_YEAR_HIDE_AFTER
 * - Valentine's Week Pack (`valentine-week`) — 1 engine, 8 switchable day-themes
 *
 * Flat ₹99 everywhere. No musicTrackId until compressed/licensed tracks ship.
 */

export const NEW_YEAR_HIDE_AFTER = '2027-01-07T23:59:59+05:30';

export const NEW_YEAR_THEME = {
  id: 'new-year',
  templateId: 'new-year',
  dayName: 'New Year Wishes',
  dateLabel: '1 January',
  monthDay: '01-01',
  palette: {
    bg: '#0b1026',
    surface: '#141b3d',
    primary: '#fbbf24',
    accent: '#f59e0b',
    text: '#f8fafc',
    mutedText: '#cbd5e1',
    border: 'rgba(251, 191, 36, 0.35)',
  },
  icon: 'fireworks',
  headline: 'Happy New Year, {receiverName} 🎆',
  subHeadline: 'Here is to another bright year ahead together.',
  openingVariant: 'gift-box',
  interactionVariant: 'fireworks',
  defaultMessages: [
    'New year, same favourite person. Happy New Year, {receiverName} — may this year give you everything you quietly wished for.',
    'Thank you for making last year brighter just by being in it, {receiverName}. Cheers to fresh starts and happy memories in 2027!',
    'Wishing you peace, big laughs, and every dream coming true in 2027, {receiverName}. Happy New Year!',
  ],
  reasonLines: [
    'Here is to late-night laughs and new adventures together.',
    'Every small moment with you made last year special.',
    'May 2027 bring you calm mornings and joyful nights.',
    'So grateful to step into a new year with you in my life.',
  ],
  finalLine: 'Cheers to 2027 together 🎆',
  musicTrackId: null,
};

export const VALENTINE_WEEK_THEMES = [
  {
    id: 'rose-day',
    templateId: 'valentine-week',
    dayName: 'Rose Day',
    dateLabel: '7 February',
    monthDay: '02-07',
    palette: {
      bg: '#fff1f2',
      surface: '#ffffff',
      primary: '#be123c',
      accent: '#e11d48',
      text: '#4c0519',
      mutedText: '#9f1239',
      border: '#fecdd3',
    },
    icon: 'rose',
    headline: 'A rose for {receiverName}',
    subHeadline: 'Tap each rose bud to bloom a little memory.',
    openingVariant: 'envelope',
    interactionVariant: 'tap-release',
    defaultMessages: [
      'One rose is never enough for you, {receiverName}. So I sent you a whole garden. Happy Rose Day.',
      'Every time I think of you, life feels a little softer and brighter, {receiverName}. Happy Rose Day!',
      'This rose is just a tiny reminder that you are deeply appreciated, {receiverName}. Happy Rose Day.',
    ],
    reasonLines: [
      'Your smile lights up even the busiest day.',
      'You make ordinary moments feel worth remembering.',
      'Thank you for being kind, genuine, and wonderfully you.',
      'Life feels warmer with you in it.',
    ],
    finalLine: 'Every rose reminded me of you 🌹',
    musicTrackId: null,
  },
  {
    id: 'propose-day',
    templateId: 'valentine-week',
    dayName: 'Propose Day',
    dateLabel: '8 February',
    monthDay: '02-08',
    palette: {
      bg: '#fdf4ff',
      surface: '#ffffff',
      primary: '#7e22ce',
      accent: '#d97706',
      text: '#3b0764',
      mutedText: '#6b21a8',
      border: '#e9d5ff',
    },
    icon: 'ring',
    headline: 'A question for {receiverName}',
    subHeadline: 'Just one simple question today.',
    openingVariant: 'envelope',
    interactionVariant: 'yes-game',
    defaultMessages: [
      "I don't need a special day to ask, but today felt right. {receiverName}, will you be mine — today and every day?",
      'Out of everyone in the world, you are the one I want to share my days with, {receiverName}. Happy Propose Day!',
      'No grand speech needed — just me asking if you will be my Valentine this year, {receiverName}.',
    ],
    reasonLines: [
      'You are the first person I want to tell good news to.',
      'Everything feels easier when we talk about it together.',
      'My favourite days usually involve you.',
      'You make me smile without even trying.',
    ],
    finalLine: 'You said yes. Best day ever 💍',
    musicTrackId: null,
  },
  {
    id: 'chocolate-day',
    templateId: 'valentine-week',
    dayName: 'Chocolate Day',
    dateLabel: '9 February',
    monthDay: '02-09',
    palette: {
      bg: '#fef3c7',
      surface: '#fffbeb',
      primary: '#78350f',
      accent: '#b45309',
      text: '#451a03',
      mutedText: '#78350f',
      border: '#fcd34d',
    },
    icon: 'chocolate',
    headline: 'Something sweet for {receiverName}',
    subHeadline: 'Scratch the wrapper to unwrap your surprise.',
    openingVariant: 'gift-box',
    interactionVariant: 'scratch',
    defaultMessages: [
      'Life with you is sweeter than any chocolate, {receiverName}. Happy Chocolate Day.',
      'Sending you digital sweetness today — real chocolates soon, {receiverName}!',
      'Here is a little treat for my favourite person, {receiverName}. Happy Chocolate Day.',
    ],
    reasonLines: [
      'You bring sweetness into every room.',
      'Better than dark, milk, or hazelnut chocolate.',
      'Every conversation with you feels like a treat.',
      'Saving the last piece always makes me think of you.',
    ],
    finalLine: 'Sweetest person I know 🍫',
    musicTrackId: null,
  },
  {
    id: 'teddy-day',
    templateId: 'valentine-week',
    dayName: 'Teddy Day',
    dateLabel: '10 February',
    monthDay: '02-10',
    palette: {
      bg: '#fff1f2',
      surface: '#fffaf5',
      primary: '#9d174d',
      accent: '#f472b6',
      text: '#500724',
      mutedText: '#9d174d',
      border: '#fbcfe8',
    },
    icon: 'teddy',
    headline: 'A teddy for {receiverName}',
    subHeadline: 'Tap the teddy for cozy hugs & little notes.',
    openingVariant: 'gift-box',
    interactionVariant: 'tap-release',
    defaultMessages: [
      'Sending you a teddy that hugs like me, {receiverName} — until I can do it myself. Happy Teddy Day.',
      'Whenever you need comfort, remember I am just a message away, {receiverName}. Happy Teddy Day!',
      'Soft, warm, and always cheering for you — just like my heart for you, {receiverName}.',
    ],
    reasonLines: [
      'Instant comfort whenever life gets loud.',
      'A cozy hug saved just for you.',
      'Always here to listen without rushing you.',
      'You deserve softness and warmth every single day.',
    ],
    finalLine: 'A hug you can keep 🧸',
    musicTrackId: null,
  },
  {
    id: 'promise-day',
    templateId: 'valentine-week',
    dayName: 'Promise Day',
    dateLabel: '11 February',
    monthDay: '02-11',
    palette: {
      bg: '#f0fdfa',
      surface: '#ffffff',
      primary: '#0f766e',
      accent: '#b45309',
      text: '#134e4a',
      mutedText: '#0f766e',
      border: '#99f6e4',
    },
    icon: 'seal',
    headline: 'Promises for {receiverName}',
    subHeadline: 'Tap each card to seal my promise.',
    openingVariant: 'envelope',
    interactionVariant: 'promise-seal',
    defaultMessages: [
      'I promise to choose you, every ordinary day, {receiverName}. Not just today.',
      'I promise to listen patiently, laugh loudly, and stay on your team, {receiverName}. Happy Promise Day.',
      'Big dreams or tough days — I promise to stand beside you through all of them, {receiverName}.',
    ],
    reasonLines: [
      'I promise to always hear you out with kindness.',
      'I promise to celebrate your smallest wins.',
      'I promise to show up honestly, every single day.',
    ],
    finalLine: 'Sealed with a promise 🤝',
    musicTrackId: null,
  },
  {
    id: 'hug-day',
    templateId: 'valentine-week',
    dayName: 'Hug Day',
    dateLabel: '12 February',
    monthDay: '02-12',
    palette: {
      bg: '#fff7ed',
      surface: '#ffffff',
      primary: '#c2410c',
      accent: '#fb923c',
      text: '#431407',
      mutedText: '#9a3412',
      border: '#fed7aa',
    },
    icon: 'hug',
    headline: 'A warm hug for {receiverName}',
    subHeadline: 'Hold or tap to fill your hug meter.',
    openingVariant: 'envelope',
    interactionVariant: 'hug-meter',
    defaultMessages: [
      "This hug travels any distance, {receiverName}. Hold on, it's coming. Happy Hug Day.",
      'If I could teleport right now, I would just give you the longest hug, {receiverName}.',
      'Wrap up in this little message like a warm hug, {receiverName}. Happy Hug Day!',
    ],
    reasonLines: [
      'A tight hug for the hard days.',
      'A happy squeeze for the good days.',
      'Distance never shrinks how much I care.',
    ],
    finalLine: 'Hug delivered 🤗',
    musicTrackId: null,
  },
  {
    id: 'kiss-day',
    templateId: 'valentine-week',
    dayName: 'Kiss Day',
    dateLabel: '13 February',
    monthDay: '02-13',
    palette: {
      bg: '#fff1f2',
      surface: '#ffffff',
      primary: '#be123c',
      accent: '#f43f5e',
      text: '#4c0519',
      mutedText: '#9f1239',
      border: '#fecdd3',
    },
    icon: 'kiss-heart',
    headline: 'A sweet note for {receiverName}',
    subHeadline: 'Tap each floating heart to open a sweet thought.',
    openingVariant: 'envelope',
    interactionVariant: 'tap-release',
    defaultMessages: [
      'A kiss sent with this, {receiverName} — collect it in person soon. Happy Kiss Day.',
      'Sending you all my warmth and affection today, {receiverName}. Happy Kiss Day!',
      'One day closer to seeing your smile in person, {receiverName}. Happy Kiss Day.',
    ],
    reasonLines: [
      'You always make my heart skip a little.',
      'Thinking of you makes any day sweeter.',
      'Saving the biggest smile for when we meet.',
      'Thank you for being my favourite feeling.',
    ],
    finalLine: 'Sealed with a kiss 💋',
    musicTrackId: null,
  },
  {
    id: 'valentines-day',
    templateId: 'valentine-week',
    dayName: "Valentine's Day",
    dateLabel: '14 February',
    monthDay: '02-14',
    palette: {
      bg: '#fff8f6',
      surface: '#ffffff',
      primary: '#991b1b',
      accent: '#b45309',
      text: '#450a0a',
      mutedText: '#7f1d1d',
      border: '#fecaca',
    },
    icon: 'valentine-heart',
    headline: "Happy Valentine's Day, {receiverName}",
    subHeadline: 'A complete little journey made just for you.',
    openingVariant: 'envelope',
    interactionVariant: 'full-sequence',
    defaultMessages: [
      "Happy Valentine's Day, {receiverName}. Of all the people in the world, my heart chose you.",
      'Every memory with you is my favourite story, {receiverName}. Happy Valentine’s Day!',
      "Thank you for being my partner in smiles, laughter, and calm days, {receiverName}. Happy Valentine's Day.",
    ],
    reasonLines: [
      'My favourite hello and hardest goodbye.',
      'You turn simple moments into keepsakes.',
      'I love how genuinely kind you are.',
      'Every season feels brighter beside you.',
    ],
    finalLine: 'My Valentine, today and always ❤️',
    musicTrackId: null,
  },
];

export const ALL_SEASONAL_THEMES = [NEW_YEAR_THEME, ...VALENTINE_WEEK_THEMES];

export function getSeasonalTheme(themeId, templateId = 'valentine-week') {
  if (templateId === 'new-year' || themeId === 'new-year') {
    return NEW_YEAR_THEME;
  }
  return (
    VALENTINE_WEEK_THEMES.find((t) => t.id === themeId) ||
    VALENTINE_WEEK_THEMES[VALENTINE_WEEK_THEMES.length - 1]
  );
}

/**
 * Substitute {receiverName} and {senderName} placeholders cleanly.
 */
export function formatThemeCopy(templateStr, { receiverName = 'you', senderName = '' } = {}) {
  if (typeof templateStr !== 'string') return '';
  const safeReceiver = (receiverName || 'you').trim() || 'you';
  const safeSender = (senderName || '').trim();
  return templateStr
    .replaceAll('{receiverName}', safeReceiver)
    .replaceAll('{senderName}', safeSender);
}

/**
 * Determine whether New Year Wishes should remain visible on /templates.
 * Purchased /p/[slug] links keep working regardless of this flag.
 */
export function isNewYearVisible(now = new Date()) {
  const hideAt = new Date(NEW_YEAR_HIDE_AFTER).getTime();
  const current = now instanceof Date ? now.getTime() : new Date(now).getTime();
  return Number.isFinite(current) ? current <= hideAt : true;
}

/**
 * Auto-suggest the Valentine's Week theme based on Asia/Kolkata date (§6.1):
 * - Before 7 Feb  -> 'rose-day'
 * - 7–14 Feb      -> matching day theme
 * - After 14 Feb  -> 'valentines-day'
 */
export function getSuggestedValentineTheme(now = new Date()) {
  const dateObj = now instanceof Date ? now : new Date(now);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(dateObj);

  const month = Number(parts.find((p) => p.type === 'month')?.value || 1);
  const day = Number(parts.find((p) => p.type === 'day')?.value || 1);
  const mmdd = month * 100 + day;

  if (mmdd < 207) return 'rose-day';
  if (mmdd > 214) return 'valentines-day';

  const key = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const match = VALENTINE_WEEK_THEMES.find((t) => t.monthDay === key);
  return match ? match.id : 'valentines-day';
}

export function isBeforeValentineWeek(now = new Date()) {
  const dateObj = now instanceof Date ? now : new Date(now);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(dateObj);

  const month = Number(parts.find((p) => p.type === 'month')?.value || 1);
  const day = Number(parts.find((p) => p.type === 'day')?.value || 1);
  return month * 100 + day < 207;
}
