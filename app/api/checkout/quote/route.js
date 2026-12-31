import { NextResponse } from 'next/server';
import { getCheckoutQuote } from '@/lib/checkout-quote';
import { getAdminDb } from '@/lib/firebase-admin';
import { enforceRateLimit } from '@/lib/rate-limit';
import { logEvent } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const adminDb = getAdminDb();
    const limited = await enforceRateLimit(request, {
      route: 'checkout-quote',
      limit: 60,
      windowMs: 60_000,
      db: adminDb,
    });
    if (limited) {
      logEvent('warn', 'rate_limited', { route: 'checkout-quote' });
      return limited;
    }
    const { noteId, couponCode = '' } = await request.json();
    if (typeof noteId !== 'string' || !noteId.trim()) {
      return NextResponse.json({ error: 'Gift identifier is required.' }, { status: 400 });
    }
    const quote = await getCheckoutQuote({
      noteId: noteId.trim(),
      couponCode,
      referralCookie: request.cookies.get('lc_ref')?.value,
    });
    if (quote.error) {
      logEvent('info', 'coupon_invalid', { noteId: noteId.trim(), status: quote.status || 400 });
      return NextResponse.json(quote, { status: quote.status || 400 });
    }
    logEvent('info', 'quote_generated', {
      noteId: noteId.trim(),
      amount: quote.amount,
      discountPercent: quote.discountPercent,
      free: quote.free,
    });
    return NextResponse.json({
      amount: quote.amount,
      baseAmount: quote.baseAmount,
      currency: 'INR',
      discountPercent: quote.discountPercent,
      discountAmount: quote.discountAmount,
      free: quote.free,
      couponCode: quote.couponCode,
      couponId: quote.couponId,
      couponLabel: quote.couponLabel,
      creatorId: quote.creatorId,
      attributionSource: quote.attributionSource,
    });
  } catch (error) {
    console.error('Checkout quote error:', error);
    return NextResponse.json({ error: 'Unable to calculate checkout amount.' }, { status: 500 });
  }
}
