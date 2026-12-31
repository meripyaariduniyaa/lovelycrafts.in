import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isAllowedPreviewBot,
  isSuspiciousScraper,
  isHoneypotTriggered,
  checkRateLimit,
} from '../lib/bot-guard.js';
import { resetCacheStatsForTest } from '../lib/cache-store.js';

test('preview bots are allowed and not flagged as scrapers', () => {
  assert.equal(isAllowedPreviewBot('WhatsApp/2.23.0 A'), true);
  assert.equal(isSuspiciousScraper('WhatsApp/2.23.0 A'), false);
  assert.equal(isSuspiciousScraper('facebookexternalhit/1.1'), false);
  assert.equal(isSuspiciousScraper('python-requests/2.31.0'), true);
  assert.equal(isSuspiciousScraper(''), true);
});

test('isHoneypotTriggered detects filled hidden fields', () => {
  assert.equal(isHoneypotTriggered({ company_name: 'Acme' }), false);
  assert.equal(isHoneypotTriggered({ website_url_confirm: '' }), false);
  assert.equal(isHoneypotTriggered({ website_url_confirm: 'https://spam.example' }), true);
});

test('checkRateLimit enforces limit and returns 429 response', () => {
  resetCacheStatsForTest();
  const req = { headers: new Map([['x-forwarded-for', '10.0.0.5']]) };
  const r1 = checkRateLimit(req, { bucket: 'test_rl', limit: 2, windowSeconds: 60 });
  const r2 = checkRateLimit(req, { bucket: 'test_rl', limit: 2, windowSeconds: 60 });
  const r3 = checkRateLimit(req, { bucket: 'test_rl', limit: 2, windowSeconds: 60 });
  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
  assert.equal(r3.response.status, 429);
  assert.ok(r3.response.headers.get('Retry-After'));
});
