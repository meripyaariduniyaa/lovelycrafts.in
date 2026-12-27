/**
 * Inject Cloudinary delivery transforms (w_*,q_auto,f_auto) into Cloudinary URLs.
 * Non-Cloudinary URLs are returned unchanged.
 */
export function optimizeGiftImage(url, width = 1080) {
  if (typeof url !== 'string' || !url.trim()) return url;

  const trimmed = url.trim();
  const marker = '/upload/';
  if (!trimmed.includes('res.cloudinary.com') || !trimmed.includes(marker)) {
    return trimmed;
  }

  const safeWidth = Math.max(200, Math.min(1600, Math.round(Number(width) || 1080)));
  const transform = `w_${safeWidth},q_auto,f_auto`;

  const idx = trimmed.indexOf(marker);
  const before = trimmed.slice(0, idx + marker.length);
  const after = trimmed.slice(idx + marker.length);

  // Already has width/quality/format transform segment at start
  const firstSegment = after.split('/')[0] || '';
  if (/(^|,)(w_\d+|q_auto|f_auto)(,|$)/.test(firstSegment)) {
    return trimmed;
  }

  return `${before}${transform}/${after}`;
}
