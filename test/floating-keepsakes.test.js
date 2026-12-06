import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { isPublicDiscoveryRoute } from '../lib/floating-keepsakes.js';

describe('Floating keepsake route visibility', () => {
  test('allows public marketing and discovery pages', () => {
    for (const route of [
      '/', '/about', '/business', '/contact', '/faq', '/templates',
      '/templates/birthday', '/blog/gift-ideas', '/content-ideas',
      '/arcade', '/creators/example', '/wedding-invitations',
      '/wedding-invitations/templates/classic',
    ]) {
      assert.equal(isPublicDiscoveryRoute(route), true, route);
    }
    assert.equal(isPublicDiscoveryRoute('/templates/'), true);
  });

  test('excludes private, account, transactional, and non-marketing routes', () => {
    for (const route of [
      '/p/surprise', '/creator/dashboard', '/profile', '/business/activate',
      '/dashboard/weddings', '/wedding-invitations/create',
      '/wedding-invitations/editor/123', '/wedding-invitations/checkout/123',
      '/create', '/checkout', '/terms', '/privacy', '/templates-extra',
    ]) {
      assert.equal(isPublicDiscoveryRoute(route), false, route);
    }
    assert.equal(isPublicDiscoveryRoute(''), false);
  });
});
