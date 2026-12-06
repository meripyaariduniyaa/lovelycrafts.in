const publicExactRoutes = new Set([
  '/',
  '/about',
  '/business',
  '/contact',
  '/faq',
  '/wedding-invitations',
]);

const publicRoutePrefixes = [
  '/templates',
  '/blog',
  '/content-ideas',
  '/arcade',
  '/creators',
  '/wedding-invitations/templates',
];

export function isPublicDiscoveryRoute(pathname) {
  if (typeof pathname !== 'string' || !pathname) return false;
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  return publicExactRoutes.has(path) || publicRoutePrefixes.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}
