/**
 * Zero-dependency structured JSON logger for Vercel / server logs.
 * Automatically redacts secrets, signatures, tokens, and PII fields.
 */

const REDACTED_KEY_PATTERN =
  /secret|signature|token|password|authorization|cookie|email|phone|message|custom_message|passcode/i;

export function sanitizeLogContext(input = {}) {
  if (!input || typeof input !== 'object') return {};
  const out = {};
  for (const [key, value] of Object.entries(input)) {
    if (REDACTED_KEY_PATTERN.test(key)) {
      out[key] = '[REDACTED]';
      continue;
    }
    if (value === undefined) continue;
    if (value === null || typeof value === 'boolean' || typeof value === 'number') {
      out[key] = value;
    } else if (typeof value === 'string') {
      out[key] = value.slice(0, 200);
    } else if (value instanceof Error) {
      out[key] = value.message.slice(0, 200);
    }
  }
  return out;
}

export function logEvent(level, event, context = {}) {
  const safeLevel = level === 'error' || level === 'warn' ? level : 'info';
  const payload = {
    ts: new Date().toISOString(),
    level: safeLevel,
    event: String(event || 'unknown').slice(0, 80),
    ...sanitizeLogContext(context),
  };
  const line = JSON.stringify(payload);
  if (safeLevel === 'error') console.error(line);
  else if (safeLevel === 'warn') console.warn(line);
  else console.log(line);
  return payload;
}
