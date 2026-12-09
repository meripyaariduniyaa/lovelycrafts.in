const marketingExactRoutes = new Set([
  '/',
  '/about',
  '/arcade',
  '/business',
  '/contact',
  '/content-ideas',
  '/creators',
  '/faq',
  '/templates',
  '/tools',
  '/wedding-invitations',
]);

const marketingRoutePrefixes = [
  '/blog',
  '/creators',
  '/templates',
  '/tools',
  '/wedding-invitations/templates',
];

export function isMarketingRoute(pathname) {
  if (typeof pathname !== 'string' || !pathname) return false;
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  return marketingExactRoutes.has(path) || marketingRoutePrefixes.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}
