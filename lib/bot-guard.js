import { incrWithTtl } from './cache-store.js';

const PREVIEW_BOT_RE =
  /whatsapp|facebookexternalhit|facebot|twitterbot|googlebot|bingbot|linkedinbot|slackbot|telegrambot|discordbot|applebot/i;

const SUSPICIOUS_SCRAPER_RE =
  /python-requests|python-urllib|scrapy|nikto|sqlmap|masscan|zgrab|curl\/|wget\/|headlesschrome|phantomjs|go-http-client|libwww-perl|httpclient/i;

export function getClientIp(request) {
  const fwd = request?.headers?.get?.('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  const realIp = request?.headers?.get?.('x-real-ip');
  if (realIp) return realIp.trim();
  const cfIp = request?.headers?.get?.('cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  return 'unknown';
}

export function isAllowedPreviewBot(userAgent = '') {
  return PREVIEW_BOT_RE.test(String(userAgent || ''));
}

export function isSuspiciousScraper(userAgent = '') {
  const ua = String(userAgent || '').trim();
  if (!ua) return true;
  if (isAllowedPreviewBot(ua)) return false;
  return SUSPICIOUS_SCRAPER_RE.test(ua);
}

export function isHoneypotTriggered(body) {
  if (!body || typeof body !== 'object') return false;
  const trap = body.website_url_confirm ?? body.company_website_hp ?? body._gotcha;
  return typeof trap === 'string' && trap.trim().length > 0;
}

export function checkRateLimit(request, { bucket = 'default', limit = 30, windowSeconds = 60 } = {}) {
  const ip = getClientIp(request);
  const key = `rl:${bucket}:${ip}`;
  const { count, resetAt } = incrWithTtl(key, windowSeconds);
  const allowed = count <= limit;
  const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));

  if (!allowed) {
    return {
      allowed: false,
      count,
      retryAfter,
      response: Response.json(
        { error: 'Too many requests. Please slow down and try again.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(retryAfter),
            'Cache-Control': 'no-store',
          },
        }
      ),
    };
  }

  return { allowed: true, count, retryAfter, response: null };
}
