import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const noteId = searchParams.get('noteId')?.trim();

    if (!noteId) {
      return NextResponse.json({ error: 'noteId is required.' }, { status: 400 });
    }

    const adminDb = getAdminDb();
    const noteSnap = await adminDb.collection('notes').doc(noteId).get();
    if (!noteSnap.exists) {
      return NextResponse.json({ error: 'Experience not found.' }, { status: 404 });
    }

    const noteData = noteSnap.data();
    const isPaid = Boolean(noteData.is_paid);

    if (!isPaid) {
      return NextResponse.json({
        isPaid: false,
        status: 'pending',
        templateId: noteData.template || 'proposal',
      });
    }

    let order = null;
    try {
      const orderSnap = await adminDb
        .collection('orders')
        .where('note_id', '==', noteId)
        .limit(1)
        .get();

      if (!orderSnap.empty) {
        const doc = orderSnap.docs[0];
        const data = doc.data();
        const paidAtDate = data.paid_at?.toDate?.() || data.created_at?.toDate?.() || null;
        order = {
          orderId: doc.id,
          invoiceId: data.invoice_id || doc.id,
          invoiceNumber: data.invoice_number || null,
          templateId: data.template_id || noteData.template || 'proposal',
          baseAmount: Number(data.base_amount || data.final_amount || noteData.amount_paid || 0),
          discountPercent: Number(data.discount_percent || noteData.discount_percent || 0),
          discountAmount: Number(data.discount_amount || 0),
          finalAmount: Number(data.final_amount ?? noteData.amount_paid ?? 0),
          couponCode: data.coupon_code || noteData.coupon_code || null,
          paymentMethod: data.payment_method || noteData.payment_method || 'razorpay',
          paidAt: paidAtDate ? paidAtDate.toISOString() : null,
        };
      }
    } catch (err) {
      console.error('Order lookup error in status route:', err);
    }

    if (!order) {
      const paidAtDate = noteData.paid_at?.toDate?.() || null;
      order = {
        orderId: noteData.razorpay_order_id || noteData.cashfree_order_id || noteId,
        invoiceId: noteId,
        invoiceNumber: null,
        templateId: noteData.template || 'proposal',
        baseAmount: Number(noteData.amount_paid || 0),
        discountPercent: Number(noteData.discount_percent || 0),
        discountAmount: 0,
        finalAmount: Number(noteData.amount_paid || 0),
        couponCode: noteData.coupon_code || null,
        paymentMethod: noteData.payment_method || 'razorpay',
        paidAt: paidAtDate ? paidAtDate.toISOString() : null,
      };
    }

    return NextResponse.json({
      isPaid: true,
      status: 'paid',
      order,
    });
  } catch (error) {
    console.error('Order status API error:', error);
    return NextResponse.json({ error: 'Unable to check order status.' }, { status: 500 });
  }
}
