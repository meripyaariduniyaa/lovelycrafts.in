import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { isMarketingRoute } from '../lib/marketing-routes.js';

describe('Gift-paper marketing route scope', () => {
  test('styles public marketing and discovery routes', () => {
    for (const route of [
      '/', '/about', '/arcade', '/business', '/contact', '/content-ideas',
      '/creators', '/creators/artist', '/faq', '/templates',
      '/templates/birthday', '/blog', '/blog/gift-guide', '/tools',
      '/tools/love-calculator', '/wedding-invitations',
      '/wedding-invitations/templates', '/wedding-invitations/templates/floral',
    ]) {
      assert.equal(isMarketingRoute(route), true, route);
    }
    assert.equal(isMarketingRoute('/templates/'), true);
  });

  test('leaves account, legal, recipient, game, and transaction routes out', () => {
    for (const route of [
      '/business/activate', '/checkout', '/create', '/creator/dashboard',
      '/dashboard/weddings', '/invoice/123', '/p/private-gift', '/privacy',
      '/profile', '/success', '/terms', '/arcade/heart-rush',
      '/wedding-invitations/create', '/wedding-invitations/editor/123',
      '/wedding-invitations/checkout/123', '/tools-extra',
    ]) {
      assert.equal(isMarketingRoute(route), false, route);
    }
    assert.equal(isMarketingRoute(''), false);
  });
});
