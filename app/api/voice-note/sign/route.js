import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { enforceRateLimit } from '@/lib/rate-limit';
import { logEvent } from '@/lib/logger';

export const runtime = 'nodejs';

const ALLOWED_AUDIO_FORMATS = 'webm,mp4,m4a,mp3,ogg,wav,aac';

function sanitizeGiftId(raw) {
  if (typeof raw !== 'string') return 'draft';
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  return cleaned || 'draft';
}

/**
 * Generate signed Cloudinary upload parameters restricted to audio uploads
 * (Cloudinary stores audio under resource_type: 'video').
 *
 * Returns { configured: false } cleanly when CLOUDINARY_API_KEY /
 * CLOUDINARY_API_SECRET are not set so the client can fall back to unsigned uploads.
 */
export async function POST(request) {
  const limited = await enforceRateLimit(request, { route: 'voice-note-sign', limit: 10, windowMs: 60_000 });
  if (limited) {
    logEvent('warn', 'rate_limited', { route: 'voice-note-sign' });
    return limited;
  }
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME?.trim() ||
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() ||
    'vkcgnlm1';

  if (!apiKey || !apiSecret) {
    return NextResponse.json({ configured: false }, { status: 200 });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const safeGiftId = sanitizeGiftId(body?.giftId);
  const timestamp = Math.floor(Date.now() / 1000);
  const randomSuffix = crypto.randomBytes(12).toString('hex');
  const folder = `lovelycrafts/voice-notes/${safeGiftId}`;
  const publicId = `vn_${timestamp}_${randomSuffix}`;

  const paramsToSign = {
    allowed_formats: ALLOWED_AUDIO_FORMATS,
    folder,
    public_id: publicId,
    timestamp,
  };

  const signatureBase = Object.keys(paramsToSign)
    .sort()
    .map((key) => `${key}=${paramsToSign[key]}`)
    .join('&');

  const signature = crypto
    .createHash('sha1')
    .update(`${signatureBase}${apiSecret}`)
    .digest('hex');

  return NextResponse.json(
    {
      configured: true,
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder,
      publicId,
      resourceType: 'video',
      allowedFormats: ALLOWED_AUDIO_FORMATS,
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`,
    },
    { status: 200 }
  );
}
