import test from 'node:test';
import assert from 'node:assert/strict';

import { sanitizeLogContext, logEvent } from '../lib/logger.js';
import { checkRateLimitMemory, resetRateLimitMemory } from '../lib/rate-limit.js';

test('sanitizeLogContext redacts secrets, signatures, tokens, and PII', () => {
  const safe = sanitizeLogContext({
    noteId: 'abc123',
    orderId: 'order_123',
    amount: 9900,
    razorpay_signature: 'deadbeef',
    apiSecret: 'supersecret',
    authToken: 'jwt.token.here',
    buyerEmail: 'user@example.com',
    buyerPhone: '+919999999999',
    custom_message: 'private love letter',
  });

  assert.equal(safe.noteId, 'abc123');
  assert.equal(safe.orderId, 'order_123');
  assert.equal(safe.amount, 9900);
  assert.equal(safe.razorpay_signature, '[REDACTED]');
  assert.equal(safe.apiSecret, '[REDACTED]');
  assert.equal(safe.authToken, '[REDACTED]');
  assert.equal(safe.buyerEmail, '[REDACTED]');
  assert.equal(safe.buyerPhone, '[REDACTED]');
  assert.equal(safe.custom_message, '[REDACTED]');
});

test('logEvent returns structured JSON object with timestamp, level, and event', () => {
  const entry = logEvent('info', 'order_created', { noteId: 'n1', amount: 9900, secret: 'nope' });
  assert.ok(entry.ts);
  assert.equal(entry.level, 'info');
  assert.equal(entry.event, 'order_created');
  assert.equal(entry.noteId, 'n1');
  assert.equal(entry.secret, '[REDACTED]');
});

test('checkRateLimitMemory blocks over cap and resets after window', () => {
  resetRateLimitMemory();
  const key = 'quote:test-ip';
  const t0 = 1_000_000;

  assert.equal(checkRateLimitMemory(key, { limit: 2, windowMs: 60_000, nowMs: t0 }).allowed, true);
  assert.equal(checkRateLimitMemory(key, { limit: 2, windowMs: 60_000, nowMs: t0 + 100 }).allowed, true);

  const blocked = checkRateLimitMemory(key, { limit: 2, windowMs: 60_000, nowMs: t0 + 200 });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSec >= 1);

  const reset = checkRateLimitMemory(key, { limit: 2, windowMs: 60_000, nowMs: t0 + 61_000 });
  assert.equal(reset.allowed, true);
});
