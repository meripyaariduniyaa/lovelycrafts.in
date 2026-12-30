import test from 'node:test';
import assert from 'node:assert/strict';

import {
  NEW_YEAR_THEME,
  VALENTINE_WEEK_THEMES,
  getSeasonalTheme,
  formatThemeCopy,
  isNewYearVisible,
  getSuggestedValentineTheme,
} from '../lib/seasonal-themes.js';
import { sanitizeGiftEventParams } from '../lib/analytics.js';
import { buildReplyCtaUrl } from '../lib/mechanics-config.js';
import { templates } from '../lib/templates.js';

test('seasonal theme config integrity (1 New Year + 8 Valentine themes)', () => {
  assert.equal(VALENTINE_WEEK_THEMES.length, 8);
  const ids = new Set(VALENTINE_WEEK_THEMES.map((t) => t.id));
  assert.equal(ids.size, 8);

  for (const theme of [NEW_YEAR_THEME, ...VALENTINE_WEEK_THEMES]) {
    assert.ok(theme.id);
    assert.ok(theme.palette?.bg && theme.palette?.primary && theme.palette?.text);
    assert.equal(theme.defaultMessages.length, 3);
    assert.ok(theme.reasonLines.length >= 3);
    assert.equal(theme.musicTrackId, null);
    assert.ok(theme.finalLine);
  }
});

test('getSuggestedValentineTheme follows Asia/Kolkata date rules', () => {
  assert.equal(getSuggestedValentineTheme('2027-01-20T10:00:00+05:30'), 'rose-day');
  assert.equal(getSuggestedValentineTheme('2027-02-07T00:05:00+05:30'), 'rose-day');
  assert.equal(getSuggestedValentineTheme('2027-02-08T12:00:00+05:30'), 'propose-day');
  assert.equal(getSuggestedValentineTheme('2027-02-09T12:00:00+05:30'), 'chocolate-day');
  assert.equal(getSuggestedValentineTheme('2027-02-10T12:00:00+05:30'), 'teddy-day');
  assert.equal(getSuggestedValentineTheme('2027-02-11T12:00:00+05:30'), 'promise-day');
  assert.equal(getSuggestedValentineTheme('2027-02-12T12:00:00+05:30'), 'hug-day');
  assert.equal(getSuggestedValentineTheme('2027-02-13T12:00:00+05:30'), 'kiss-day');
  assert.equal(getSuggestedValentineTheme('2027-02-14T23:59:00+05:30'), 'valentines-day');
  assert.equal(getSuggestedValentineTheme('2027-02-20T12:00:00+05:30'), 'valentines-day');
});

test('isNewYearVisible hides New Year Wishes after 7 Jan 2027', () => {
  assert.equal(isNewYearVisible('2026-12-27T12:00:00+05:30'), true);
  assert.equal(isNewYearVisible('2027-01-01T00:00:00+05:30'), true);
  assert.equal(isNewYearVisible('2027-01-07T23:59:59+05:30'), true);
  assert.equal(isNewYearVisible('2027-01-08T00:00:00+05:30'), false);
});

test('formatThemeCopy substitutes placeholders cleanly', () => {
  const out = formatThemeCopy('Happy Rose Day, {receiverName} from {senderName}', {
    receiverName: 'Riya',
    senderName: 'Aarav',
  });
  assert.equal(out, 'Happy Rose Day, Riya from Aarav');
  assert.equal(getSeasonalTheme('unknown', 'new-year').id, 'new-year');
  assert.equal(getSeasonalTheme('chocolate-day', 'valentine-week').id, 'chocolate-day');
});

test('templates catalog lists new-year-2027 and valentine-week at flat ₹99', () => {
  const ny = templates.find((t) => t.id === 'new-year-2027');
  const vw = templates.find((t) => t.id === 'valentine-week');
  assert.ok(ny);
  assert.ok(vw);
  assert.equal(ny.price, 99);
  assert.equal(vw.price, 99);
});

test('analytics allowlist accepts seasonal fields and strips PII', () => {
  const clean = sanitizeGiftEventParams({
    templateId: 'valentine-week',
    themeId: 'rose-day',
    variant: 'tap-release',
    value: 99,
    recipient_name: 'Secret',
    custom_message: 'Private note',
  });
  assert.deepEqual(clean, {
    templateId: 'valentine-week',
    themeId: 'rose-day',
    variant: 'tap-release',
    value: 99,
  });

  const url = new URL(buildReplyCtaUrl('rose-day'));
  assert.equal(url.searchParams.get('utm_campaign'), 'rose-day');
});
