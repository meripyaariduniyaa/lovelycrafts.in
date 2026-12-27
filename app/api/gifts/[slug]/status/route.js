import { NextResponse } from 'next/server';
import { resolveNoteSlug } from '@/lib/resolve-note-slug';
import { isGiftLocked, buildLockedGiftPayload } from '@/lib/countdown';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET(_request, { params }) {
  try {
    const { slug } = await params;
    const resolvedNote = await resolveNoteSlug(slug);
    const apology = resolvedNote?.data || null;

    const nowMs = Date.now();
    const expires =
      apology?.expires_at?.toDate?.() ||
      (apology?.expires_at ? new Date(apology.expires_at) : null);
    const valid = apology?.is_paid === true && expires && expires.getTime() > nowMs;

    if (!valid || !apology) {
      return NextResponse.json(
        { error: 'Gift not found or unavailable' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    if (isGiftLocked(apology, nowMs)) {
      return NextResponse.json(
        buildLockedGiftPayload(apology, resolvedNote.id, slug, nowMs),
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { locked: false, serverNow: new Date(nowMs).toISOString() },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error('Error checking gift lock status:', err);
    return NextResponse.json(
      { error: 'Could not check gift status' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
