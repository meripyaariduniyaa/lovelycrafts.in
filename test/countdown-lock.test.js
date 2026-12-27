import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isCountdownAllowedTemplate,
  parseUnlockAtMs,
  isGiftLocked,
  buildLockedGiftPayload,
  formatUnlockTimeForReceiver,
} from '../lib/countdown.js';

test('isCountdownAllowedTemplate allows ONLY birthday and anniversary', () => {
  assert.equal(isCountdownAllowedTemplate('birthday'), true);
  assert.equal(isCountdownAllowedTemplate('anniversary'), true);

  assert.equal(isCountdownAllowedTemplate('proposal'), false);
  assert.equal(isCountdownAllowedTemplate('emotional-apology'), false);
  assert.equal(isCountdownAllowedTemplate('i-miss-you'), false);
  assert.equal(isCountdownAllowedTemplate(''), false);
  assert.equal(isCountdownAllowedTemplate(null), false);
  assert.equal(isCountdownAllowedTemplate(undefined), false);
});

test('isGiftLocked handles Firestore Timestamp, ISO string, Date, number, past, and null', () => {
  const nowMs = Date.parse('2026-12-27T10:00:00.000Z');
  const futureMs = Date.parse('2026-12-28T10:00:00.000Z');
  const pastMs = Date.parse('2026-12-26T10:00:00.000Z');

  // Firestore Timestamp (.toMillis)
  assert.equal(
    isGiftLocked({ template: 'birthday', unlockAt: { toMillis: () => futureMs } }, nowMs),
    true
  );
  assert.equal(
    isGiftLocked({ template: 'birthday', unlockAt: { toMillis: () => pastMs } }, nowMs),
    false
  );

  // Firestore Timestamp (.toDate)
  assert.equal(
    isGiftLocked({ template: 'anniversary', unlockAt: { toDate: () => new Date(futureMs) } }, nowMs),
    true
  );

  // ISO string
  assert.equal(
    isGiftLocked({ template: 'birthday', unlockAt: new Date(futureMs).toISOString() }, nowMs),
    true
  );
  assert.equal(
    isGiftLocked({ template: 'birthday', unlockAt: new Date(pastMs).toISOString() }, nowMs),
    false
  );

  // Date object
  assert.equal(
    isGiftLocked({ template: 'anniversary', unlockAt: new Date(futureMs) }, nowMs),
    true
  );

  // Epoch number
  assert.equal(
    isGiftLocked({ template: 'birthday', unlockAt: futureMs }, nowMs),
    true
  );

  // Null / undefined / invalid
  assert.equal(isGiftLocked({ template: 'birthday', unlockAt: null }, nowMs), false);
  assert.equal(isGiftLocked({ template: 'birthday', unlockAt: undefined }, nowMs), false);
  assert.equal(isGiftLocked({ template: 'birthday', unlockAt: 'not-a-date' }, nowMs), false);
  assert.equal(parseUnlockAtMs('invalid'), null);

  // Non-allowlisted templates are NEVER locked even with a future unlockAt
  assert.equal(
    isGiftLocked({ template: 'proposal', unlockAt: new Date(futureMs).toISOString() }, nowMs),
    false
  );
  assert.equal(
    isGiftLocked({ template: 'emotional-apology', unlockAt: new Date(futureMs).toISOString() }, nowMs),
    false
  );
  assert.equal(
    isGiftLocked({ template: 'i-miss-you', unlockAt: new Date(futureMs).toISOString() }, nowMs),
    false
  );
});

test('buildLockedGiftPayload strips all sensitive content fields', () => {
  const nowMs = Date.parse('2026-12-27T10:00:00.000Z');
  const futureIso = '2026-12-28T18:30:00.000Z';

  const note = {
    id: 'doc-123',
    custom_slug: 'riya-bday',
    template: 'birthday',
    recipient_name: 'Riya',
    custom_message: 'SECRET MESSAGE DO NOT LEAK',
    image_urls: ['https://res.cloudinary.com/demo/image/upload/secret.jpg'],
    voiceNoteUrl: 'https://res.cloudinary.com/demo/video/upload/secret.mp3',
    voice_note_url: 'https://res.cloudinary.com/demo/video/upload/secret.mp3',
    musicTrack: 'birthday-joy',
    shagun_qr_url: 'https://example.com/qr.png',
    custom_details: {
      sender_name: 'Arjun',
      passcode: '1234',
      secret_question: 'Where did we meet?',
    },
    mechanicConfig: {
      showSenderName: true,
      distanceKm: 500,
    },
    unlockAt: futureIso,
  };

  const payload = buildLockedGiftPayload(note, 'doc-123', 'riya-bday', nowMs);

  assert.deepEqual(
    Object.keys(payload).sort(),
    ['id', 'isLocked', 'recipient_name', 'sender_name', 'serverNow', 'slug', 'template', 'unlockAt']
  );

  assert.equal(payload.id, 'doc-123');
  assert.equal(payload.slug, 'riya-bday');
  assert.equal(payload.template, 'birthday');
  assert.equal(payload.recipient_name, 'Riya');
  assert.equal(payload.sender_name, 'Arjun');
  assert.equal(payload.unlockAt, futureIso);
  assert.equal(payload.serverNow, '2026-12-27T10:00:00.000Z');
  assert.equal(payload.isLocked, true);

  assert.equal('custom_message' in payload, false);
  assert.equal('image_urls' in payload, false);
  assert.equal('voiceNoteUrl' in payload, false);
  assert.equal('voice_note_url' in payload, false);
  assert.equal('musicTrack' in payload, false);
  assert.equal('passcode' in payload, false);
  assert.equal('custom_details' in payload, false);
  assert.equal('shagun_qr_url' in payload, false);
  assert.equal('mechanicConfig' in payload, false);
});

test('formatUnlockTimeForReceiver formats instant in receiver timezone', () => {
  const iso = '2026-12-28T18:30:00.000Z';

  const ist = formatUnlockTimeForReceiver(iso, 'en-IN', 'Asia/Kolkata');
  assert.ok(ist.date.includes('29')); // 18:30 UTC == 00:00 IST next day
  assert.ok(ist.label.startsWith('Opens '));

  const utc = formatUnlockTimeForReceiver(iso, 'en-IN', 'UTC');
  assert.ok(utc.date.includes('28'));
  assert.notEqual(ist.date, utc.date);

  const empty = formatUnlockTimeForReceiver(null, 'en-IN', 'UTC');
  assert.deepEqual(empty, { date: '', time: '', label: '' });
});
