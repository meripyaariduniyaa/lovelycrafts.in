import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';
import { enforceRateLimit } from '@/lib/rate-limit';
import { logEvent } from '@/lib/logger';

export async function POST(request) {
  try {
    const limited = await enforceRateLimit(request, { route: 'reactions', limit: 30, windowMs: 60_000 });
    if (limited) {
      logEvent('warn', 'rate_limited', { route: 'reactions' });
      return limited;
    }
    const { noteId, action, reactionEmoji, reactionLabel, reactionMessage, feedbackRating, feedbackEmoji, feedbackComment } = await request.json();

    if (!noteId) {
      return NextResponse.json({ error: 'Note ID is required.' }, { status: 400 });
    }

    const adminDb = getAdminDb();
    const noteRef = adminDb.collection('notes').doc(noteId);
    const snap = await noteRef.get();

    if (!snap.exists) {
      return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
    }

    if (action === 'view') {
      await noteRef.update({
        view_count: FieldValue.increment(1),
        last_viewed_at: new Date(),
      });
      return NextResponse.json({ ok: true });
    }

    if (action === 'react') {
      const reactionData = {
        emoji: reactionEmoji || '❤️',
        label: reactionLabel || 'Loved it',
        message: (reactionMessage || '').trim().slice(0, 500),
        timestamp: new Date(),
      };

      await noteRef.update({
        recipient_reaction: reactionData,
        reactions_history: FieldValue.arrayUnion(reactionData),
      });

      return NextResponse.json({ ok: true, reaction: reactionData });
    }

    if (action === 'creator_feedback') {
      const feedbackData = {
        rating: Math.min(5, Math.max(1, Number(feedbackRating) || 5)),
        emoji: String(feedbackEmoji || '😍').slice(0, 16),
        comment: String(feedbackComment || '').trim().slice(0, 500),
        submitted_at: new Date(),
      };

      await noteRef.update({
        creator_feedback: feedbackData,
      });

      return NextResponse.json({ ok: true, feedback: feedbackData });
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch (error) {
    console.error('Error recording reaction:', error);
    return NextResponse.json({ error: error.message || 'Failed to record reaction.' }, { status: 500 });
  }
}
