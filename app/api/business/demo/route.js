import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase-admin';
import { checkRateLimit, isHoneypotTriggered, isSuspiciousScraper } from '@/lib/bot-guard';

export async function POST(request) {
  try {
    const rl = checkRateLimit(request, { bucket: 'biz_demo', limit: 5, windowSeconds: 600 });
    if (!rl.allowed) return rl.response;

    const ua = request.headers.get('user-agent') || '';
    if (isSuspiciousScraper(ua)) {
      return NextResponse.json({ success: true }, { status: 201 });
    }

    const body = await request.json();
    if (isHoneypotTriggered(body)) {
      return NextResponse.json({ success: true }, { status: 201 });
    }
    const {
      company_name,
      contact_name,
      business_email,
      phone = '',
      designation = '',
      employee_count = '10-50',
      preferred_time = '',
      notes = '',
      message = '',
    } = body;

    // Basic Validation
    if (!company_name?.trim()) {
      return NextResponse.json({ error: 'Company name is required.' }, { status: 400 });
    }
    if (!contact_name?.trim()) {
      return NextResponse.json({ error: 'Contact person name is required.' }, { status: 400 });
    }
    if (!business_email?.trim() || !/^\S+@\S+\.\S+$/.test(business_email.trim())) {
      return NextResponse.json({ error: 'A valid work email is required.' }, { status: 400 });
    }
    if (phone?.trim() && phone.trim().length < 7) {
      return NextResponse.json({ error: 'Please enter a valid phone number (at least 7 digits).' }, { status: 400 });
    }

    const db = getAdminDb();
    const docRef = db.collection('business_demo_queries').doc();

    const queryData = {
      id: docRef.id,
      company_name: company_name.trim(),
      contact_name: contact_name.trim(),
      business_email: business_email.trim().toLowerCase(),
      phone: phone ? phone.trim() : '',
      designation: designation ? designation.trim() : '',
      employee_count: String(employee_count).trim(),
      preferred_time: String(preferred_time).trim(),
      notes: String(message || notes || '').trim(),
      message: String(message || notes || '').trim(),
      status: 'new', // 'new' | 'contacted' | 'scheduled' | 'completed' | 'closed'
      admin_notes: '',
      source: 'website_demo_modal',
      created_at: new Date().toISOString(),
      submitted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await docRef.set(queryData);

    return NextResponse.json({
      success: true,
      id: docRef.id,
      message: 'Demo query registered successfully. Our team will contact you shortly.',
    });
  } catch (error) {
    console.error('Business Demo Query API Error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to submit demo request. Please try again.' },
      { status: 500 }
    );
  }
}
