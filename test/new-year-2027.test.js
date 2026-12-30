import test from 'node:test';
import assert from 'node:assert/strict';

import {
  NEW_YEAR_2027_ID,
  NEW_YEAR_2027_TITLE,
  NEW_YEAR_2027_REPLY_CTA_URL,
  DEFAULT_WISHES,
  DEFAULT_PROMISES,
  resolveNames,
  normalizeNewYear2027Note,
  isNewYear2027Visible,
  getNewYear2027Countdown,
  buildNewYear2027WhatsAppText,
} from '../lib/new-year-2027.js';
import { templates } from '../lib/templates.js';
import { sanitizeGiftEventParams } from '../lib/analytics.js';

test('name mapping never swaps sender and receiver (both directions)', () => {
  const caseA = resolveNames({ senderName: 'Aarav', receiverName: 'Meera' });
  assert.equal(caseA.senderName, 'Aarav');
  assert.equal(caseA.receiverName, 'Meera');

  const caseB = resolveNames({ senderName: 'Meera', receiverName: 'Aarav' });
  assert.equal(caseB.senderName, 'Meera');
  assert.equal(caseB.receiverName, 'Aarav');

  const legacy = resolveNames({
    recipient_name: 'Priya',
    custom_details: { sender_name: 'Rohan' },
  });
  assert.equal(legacy.senderName, 'Rohan');
  assert.equal(legacy.receiverName, 'Priya');
});

test('presets and normalized payload match spec defaults', () => {
  const n = normalizeNewYear2027Note({ senderName: 'Aarav', receiverName: 'Meera' });
  assert.equal(n.wishes.health, DEFAULT_WISHES.health);
  assert.equal(n.wishes.love, DEFAULT_WISHES.love);
  assert.equal(n.wishes.success, DEFAULT_WISHES.success);
  assert.equal(n.promises.length, 6);
  assert.deepEqual(n.promises, DEFAULT_PROMISES);
  assert.deepEqual(n.photos, []);
});

test('countdown is never negative and gracefully marks after midnight IST', () => {
  const before = getNewYear2027Countdown(new Date('2026-12-31T23:59:50+05:30').getTime());
  assert.equal(before.isAfterMidnight, false);
  assert.equal(before.seconds, 10);

  const after = getNewYear2027Countdown(new Date('2027-01-01T00:05:00+05:30').getTime());
  assert.equal(after.isAfterMidnight, true);
  assert.equal(after.days, 0);
  assert.equal(after.hours, 0);
  assert.equal(after.minutes, 0);
  assert.equal(after.seconds, 0);
});

test('auto-hide hides new-year-2027 after 7 Jan 2027 IST', () => {
  assert.equal(isNewYear2027Visible('2026-12-28T00:00:00+05:30'), true);
  assert.equal(isNewYear2027Visible('2027-01-07T23:59:59+05:30'), true);
  assert.equal(isNewYear2027Visible('2027-01-08T00:00:00+05:30'), false);
});

test('catalog entry, pricing, WhatsApp text, UTMs, and analytics allowlist', () => {
  const entry = templates.find((t) => t.id === NEW_YEAR_2027_ID);
  assert.ok(entry);
  assert.equal(entry.title, NEW_YEAR_2027_TITLE);
  assert.equal(entry.price, 99);
  assert.equal(entry.basePrice, 199);
  assert.equal(entry.steps.length, 4);

  const wa = buildNewYear2027WhatsAppText('https://lovelycrafts.in/p/abc', { receiverName: 'Meera' });
  assert.ok(wa.includes('https://lovelycrafts.in/p/abc'));
  assert.ok(wa.includes('Meera'));

  const url = new URL(NEW_YEAR_2027_REPLY_CTA_URL);
  assert.equal(url.searchParams.get('utm_source'), 'gift_link');
  assert.equal(url.searchParams.get('utm_medium'), 'receiver');
  assert.equal(url.searchParams.get('utm_campaign'), 'new_year_2027');

  const clean = sanitizeGiftEventParams({
    templateId: 'new-year-2027',
    step: 2,
    scene: 'promises',
    senderName: 'Aarav',
    receiverName: 'Meera',
  });
  assert.deepEqual(clean, { templateId: 'new-year-2027', step: 2, scene: 'promises' });
});
