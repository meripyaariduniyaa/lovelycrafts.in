import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MECHANICS_VERSION,
  GIFT_RETENTION_DAYS,
  FEATURE_FLAGS,
  getTemplateMechanicsMeta,
  truncateDisplayName,
  normalizeGiftNote,
  buildReplyCtaUrl,
} from '../lib/mechanics-config.js';
import { optimizeGiftImage } from '../lib/cloudinary-url.js';
import { sanitizeGiftEventParams } from '../lib/analytics.js';

test('mechanics config reflects approved decisions', () => {
  assert.equal(MECHANICS_VERSION, 2);
  assert.equal(GIFT_RETENTION_DAYS, 90);
  assert.equal(FEATURE_FLAGS.voiceNoteEnabled, true);
  assert.equal(FEATURE_FLAGS.voiceNoteIncludedInPrice, true);
  assert.deepEqual(FEATURE_FLAGS.countdownEnabledTemplates, ['birthday', 'anniversary']);

  assert.equal(getTemplateMechanicsMeta('birthday').coverType, 'gift-box');
  assert.equal(getTemplateMechanicsMeta('proposal').coverType, 'envelope');
  assert.equal(getTemplateMechanicsMeta('anniversary').countdownAllowed, true);
  assert.equal(getTemplateMechanicsMeta('emotional-apology').countdownAllowed, false);
  assert.equal(getTemplateMechanicsMeta('i-miss-you').countdownAllowed, false);
});

test('truncateDisplayName caps display at 24 chars with ellipsis', () => {
  assert.equal(truncateDisplayName('Anchan'), 'Anchan');
  const longName = 'A very very long recipient name indeed';
  const truncated = truncateDisplayName(longName, 24);
  assert.ok(truncated.endsWith('…'));
  assert.ok(truncated.length <= 25);
});

test('normalizeGiftNote preserves backward compatibility for legacy docs', () => {
  const legacy = normalizeGiftNote({
    id: 'abc',
    template: 'proposal',
    recipient_name: 'Riya',
    voice_note_url: 'https://res.cloudinary.com/demo/video/upload/note.mp3',
  });
  assert.equal(legacy.mechanicsVersion, 1);
  assert.equal(legacy.voiceNoteUrl, 'https://res.cloudinary.com/demo/video/upload/note.mp3');
  assert.equal(legacy.hasVoice, true);
  assert.equal(legacy.hasCountdown, false);
  assert.equal(legacy.mechanicConfig.showSenderName, true);
});

test('buildReplyCtaUrl includes required UTM params', () => {
  const url = new URL(buildReplyCtaUrl('birthday'));
  assert.equal(url.origin, 'https://lovelycrafts.in');
  assert.equal(url.pathname, '/templates');
  assert.equal(url.searchParams.get('utm_source'), 'gift');
  assert.equal(url.searchParams.get('utm_medium'), 'reply_cta');
  assert.equal(url.searchParams.get('utm_campaign'), 'birthday');
});

test('optimizeGiftImage transforms Cloudinary URLs without double-transforming', () => {
  const raw = 'https://res.cloudinary.com/vkcgnlm1/image/upload/v1234/user-uploads/photo.jpg';
  const optimized = optimizeGiftImage(raw, 1080);
  assert.equal(
    optimized,
    'https://res.cloudinary.com/vkcgnlm1/image/upload/w_1080,q_auto,f_auto/v1234/user-uploads/photo.jpg'
  );
  assert.equal(optimizeGiftImage(optimized, 1080), optimized);

  const external = 'https://images.unsplash.com/photo-123';
  assert.equal(optimizeGiftImage(external, 1080), external);
});

test('sanitizeGiftEventParams strips PII and allows only spec §7 keys', () => {
  const clean = sanitizeGiftEventParams({
    template: 'proposal',
    mechanicsVersion: 2,
    hasVoice: true,
    hasCountdown: false,
    recipient_name: 'Secret Name',
    custom_message: 'Private text',
    giftId: 'exact-doc-id',
  });
  assert.deepEqual(clean, {
    template: 'proposal',
    mechanicsVersion: 2,
    hasVoice: true,
    hasCountdown: false,
  });
});
