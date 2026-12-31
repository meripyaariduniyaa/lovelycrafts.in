'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { templates } from '@/lib/templates';
import { triggerHaptic } from '@/lib/haptics';

const formatRupees = (paise) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(Math.round(Number(paise || 0) / 100));

export default function CheckoutContent() {
  const params = useSearchParams();
  const router = useRouter();
  const noteId = params.get('id');
  const returnedCashfreeOrderId = params.get('cashfree_order_id');

  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quote, setQuote] = useState(null);

  const [couponCode, setCouponCode] = useState('');
  const [showCoupon, setShowCoupon] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [showEmail, setShowEmail] = useState(false);
  const [buyerStateCode, setBuyerStateCode] = useState('');
  const [buyerStateName, setBuyerStateName] = useState('');

  const [busy, setBusy] = useState(false);
  const [couponBusy, setCouponBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [initialQuoteDone, setInitialQuoteDone] = useState(false);

  const quoteLoaded = useRef(false);
  const retentionChecked = useRef(false);
  const returnChecked = useRef(false);

  useEffect(() => {
    if (!noteId) { setLoading(false); return; }
    return onSnapshot(doc(db, 'notes', noteId), (snapshot) => {
      if (snapshot.exists()) {
        const data = { id: snapshot.id, ...snapshot.data() };
        setNote(data);
        const sender = data.custom_details?.sender_name;
        if (sender) setBuyerName((prev) => prev || sender);
      }
      setLoading(false);
    }, () => setLoading(false));
  }, [noteId]);

  // Silently detect billing state from geo (no form dropdown required)
  useEffect(() => {
    fetch('/api/geo', { cache: 'no-store' })
      .then((res) => res.json())
      .then((geo) => {
        if (geo?.stateCode) setBuyerStateCode((prev) => prev || String(geo.stateCode).padStart(2, '0'));
        if (geo?.stateName || geo?.region) setBuyerStateName((prev) => prev || String(geo.stateName || geo.region));
      })
      .catch(() => {});
  }, []);

  const fetchQuote = useCallback(async (code = '') => {
    const response = await fetch('/api/checkout/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ noteId, couponCode: code }),
      cache: 'no-store',
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Unable to calculate checkout amount.');
    setQuote(data);
    return data;
  }, [noteId]);

  // Single clean initial quote load
  useEffect(() => {
    if (!noteId || !note || quoteLoaded.current) return;
    quoteLoaded.current = true;
    const savedCoupon = new URLSearchParams(window.location.search).get('coupon')
      || localStorage.getItem('lc_saved_coupon') || '';
    if (savedCoupon) {
      setCouponCode(savedCoupon);
      setShowCoupon(true);
    }
    fetchQuote(savedCoupon)
      .then(() => setInitialQuoteDone(true))
      .catch((err) => {
        if (savedCoupon) {
          setCouponCode('');
          localStorage.removeItem('lc_saved_coupon');
          fetchQuote('')
            .then(() => setInitialQuoteDone(true))
            .catch((qErr) => { setError(qErr.message); setInitialQuoteDone(true); });
        } else {
          setError(err.message);
          setInitialQuoteDone(true);
        }
      });
  }, [noteId, note, fetchQuote]);

  // Auto-apply eligible referral / retention coupon silently once
  useEffect(() => {
    if (!noteId || !note || !initialQuoteDone || retentionChecked.current) return;
    retentionChecked.current = true;
    if (couponCode || quote?.couponCode) return;
    let active = true;
    fetch('/api/coupons/organic-retention', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ noteId, action: 'get_or_create' }),
    })
      .then((res) => res.json())
      .then((data) => {
        const code = data?.referralCoupon?.code || (data?.eligible ? data?.coupon?.code : '');
        if (active && code) {
          setCouponCode(code);
          fetchQuote(code)
            .then(() => setMessage(data.hasReferral ? 'Creator offer applied automatically.' : '10% discount applied automatically.'))
            .catch(() => {});
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [noteId, note, initialQuoteDone, couponCode, quote?.couponCode, fetchQuote]);

  // Handle any in-flight Cashfree return redirect gracefully
  useEffect(() => {
    if (!returnedCashfreeOrderId || !noteId || returnChecked.current) return;
    returnChecked.current = true;
    setBusy(true);
    fetch('/api/cashfree/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: 'cashfree', apologyId: noteId, cashfree_order_id: returnedCashfreeOrderId }),
    }).then(async (response) => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Payment is still being confirmed.');
      router.replace(`/success?id=${encodeURIComponent(noteId)}`);
    }).catch((err) => setError(err.message)).finally(() => setBusy(false));
  }, [returnedCashfreeOrderId, noteId, router]);

  useEffect(() => {
    if (note?.is_paid) router.replace(`/success?id=${encodeURIComponent(noteId)}`);
  }, [note, noteId, router]);

  async function applyCoupon() {
    triggerHaptic('light');
    setCouponBusy(true); setError(''); setMessage('');
    try {
      const data = await fetchQuote(couponCode.trim());
      setCouponCode(data.couponCode || '');
      if (data.couponCode) {
        localStorage.setItem('lc_saved_coupon', data.couponCode);
        triggerHaptic('success');
      } else {
        localStorage.removeItem('lc_saved_coupon');
      }
      setMessage(data.free ? '100% discount applied! Unlock your gift free.' : data.couponCode ? 'Coupon applied.' : 'Coupon removed.');
    } catch (err) {
      triggerHaptic('warning');
      setError(err.message);
    } finally {
      setCouponBusy(false);
    }
  }

  async function unlockFreeGift(appliedCouponCode = quote?.couponCode) {
    const response = await fetch('/api/razorpay/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apologyId: noteId,
        couponCode: appliedCouponCode,
        free: true,
        buyerName,
        buyerEmail,
        buyerStateCode,
        buyerStateName,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Could not unlock this gift.');
    router.push(`/success?id=${encodeURIComponent(noteId)}`);
  }

  async function payNow() {
    setBusy(true); setError('');
    try {
      const trimmedInput = couponCode.trim().toUpperCase();
      let activeQuote = quote;
      if (!activeQuote || (trimmedInput && trimmedInput !== (activeQuote.couponCode || '').toUpperCase())) {
        activeQuote = await fetchQuote(trimmedInput);
      }
      if (activeQuote?.free) return await unlockFreeGift(activeQuote.couponCode);
      if (!window.Razorpay) throw new Error('Payment window is still loading. Please tap again in a second.');

      const response = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apologyId: noteId,
          couponCode: activeQuote?.couponCode || '',
          buyerName,
          buyerEmail,
          buyerStateCode,
          buyerStateName,
        }),
      });
      const order = await response.json().catch(() => ({}));
      if (!response.ok || order.invalidCoupon) throw new Error(order.error || 'Could not start checkout. Please retry.');
      if (order.free) return await unlockFreeGift(order.couponCode);

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'LovelyCrafts',
        description: `Private gift${note?.recipient_name ? ` for ${note.recipient_name}` : ''}`,
        order_id: order.orderId,
        prefill: {
          name: buyerName || undefined,
          email: buyerEmail || undefined,
        },
        theme: { color: '#a83d46' },
        handler: async (payment) => {
          try {
            const verify = await fetch('/api/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                apologyId: noteId,
                ...payment,
                buyerName,
                buyerEmail,
                buyerStateCode,
                buyerStateName,
              }),
            });
            const result = await verify.json().catch(() => ({}));
            if (!verify.ok) throw new Error(result.error || 'Payment verification failed.');
            router.push(`/success?id=${encodeURIComponent(noteId)}`);
          } catch (err) {
            setError(err.message);
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      checkout.on('payment.failed', (failure) => {
        setError(failure.error?.description || 'Payment failed. Please tap again to retry.');
        setBusy(false);
      });
      checkout.open();
    } catch (err) {
      setError(err.message || 'Unable to start payment.');
      setBusy(false);
    }
  }

  const template = templates.find((item) => item.id === note?.template);

  if (loading || (!quote && !error)) {
    return (
      <main className="co-loading">
        <div className="co-spinner" />
        <p>Preparing secure checkout…</p>
        <style jsx>{`
          .co-loading { min-height: 65vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; color: #78695f; padding: 2rem; }
          .co-spinner { width: 34px; height: 34px; border: 3px solid #eadfd2; border-top-color: #a83d46; border-radius: 50%; animation: spin 0.75s linear infinite; }
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </main>
    );
  }

  if (!noteId || !note) {
    return (
      <main className="co-loading">
        <div style={{ fontSize: '2.5rem' }}>💌</div>
        <h1 style={{ margin: '0.5rem 0', color: '#3f3029', fontSize: '1.6rem', fontFamily: 'var(--font-playfair), Georgia, serif' }}>Gift not found</h1>
        <p style={{ color: '#78695f', maxWidth: '340px', textAlign: 'center', margin: '0 auto 1.2rem' }}>This gift may have expired. Return to create a new gift.</p>
        <Link href="/create" style={{ display: 'inline-block', background: '#a83d46', color: '#fff', padding: '10px 24px', borderRadius: '999px', textDecoration: 'none', fontWeight: 700, fontSize: '0.9rem' }}>
          Create a gift
        </Link>
        <style jsx>{`
          .co-loading { min-height: 60vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.4rem; padding: 2rem; }
        `}</style>
      </main>
    );
  }

  return (
    <main className="co-page">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />

      <div className="co-card">
        <span className="co-kicker">SECURE CHECKOUT</span>
        <div className="co-emoji">{template?.emoji || '🎁'}</div>
        <h1>{template?.title || 'Your LovelyCrafts gift'}</h1>
        <p className="co-sub">Made for <strong>{note.recipient_name || 'someone special'}</strong></p>

        <div className="co-price-box">
          {quote?.discountPercent > 0 && (
            <div className="co-discount-row">
              <span>Original {formatRupees(quote.baseAmount)}</span>
              <span className="co-save-pill">−{quote.discountPercent}% ({quote.couponCode})</span>
            </div>
          )}
          <div className="co-total-row">
            <span>Total to pay</span>
            <strong>{quote?.free ? 'Free' : formatRupees(quote?.amount)}</strong>
          </div>
          <p className="co-methods-line">GPay · PhonePe · Paytm · Cards · Netbanking</p>
        </div>

        {message && <p className="co-msg" role="status">{message}</p>}
        {error && <p className="co-err" role="alert">{error}</p>}

        <button
          type="button"
          className="co-pay-btn"
          data-analytics-event="begin_checkout"
          disabled={busy || couponBusy || !quote}
          onClick={payNow}
        >
          {busy
            ? 'Opening secure payment…'
            : quote?.free
            ? 'Unlock gift for free →'
            : `Unlock & Share Gift · ${formatRupees(quote?.amount)}`}
        </button>

        {/* Lightweight optional toggles */}
        <div className="co-toggles">
          <button type="button" onClick={() => setShowEmail((v) => !v)}>
            {showEmail ? '− Hide email' : '+ Email for receipt (optional)'}
          </button>
          <button type="button" onClick={() => setShowCoupon((v) => !v)}>
            {showCoupon ? '− Hide coupon' : '+ Have a coupon?'}
          </button>
        </div>

        {showEmail && (
          <div className="co-inline-panel">
            <input
              type="email"
              value={buyerEmail}
              onChange={(e) => setBuyerEmail(e.target.value)}
              placeholder="you@example.com (for receipt)"
              autoComplete="email"
            />
          </div>
        )}

        {showCoupon && (
          <div className="co-inline-panel">
            <div className="co-coupon-row">
              <input
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Enter coupon code"
                autoComplete="off"
              />
              <button type="button" disabled={couponBusy} onClick={applyCoupon}>
                {couponBusy ? '…' : 'Apply'}
              </button>
            </div>
            {quote?.couponCode && (
              <span className="co-coupon-active">
                ✓ {quote.couponCode} applied{' '}
                <button
                  type="button"
                  onClick={() => {
                    setCouponCode('');
                    fetchQuote('')
                      .then(() => { localStorage.removeItem('lc_saved_coupon'); setMessage('Coupon removed.'); })
                      .catch((err) => setError(err.message));
                  }}
                >
                  Remove
                </button>
              </span>
            )}
          </div>
        )}

        <p className="co-trust">
          🔒 Secured by Razorpay · Link unlocks instantly after payment
        </p>

        <div className="co-links">
          <Link href={`/preview?id=${encodeURIComponent(noteId)}`}>← Back to preview</Link>
          <span> · </span>
          <Link href="/refund">Payment help</Link>
        </div>
      </div>

      <style jsx>{`
        .co-page { min-height: 75vh; display: flex; align-items: center; justify-content: center; padding: 2rem 1.25rem 4rem; color: #43332b; }
        .co-card { width: 100%; max-width: 440px; padding: clamp(1.5rem, 4vw, 2.25rem); border: 1px solid #eadfd2; border-radius: 26px; background: #fffdf9; box-shadow: 0 18px 48px rgba(91, 58, 39, 0.08); text-align: center; }
        .co-kicker { color: #9d382f; font-size: 0.7rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; }
        .co-emoji { width: 58px; height: 58px; display: grid; place-items: center; margin: 1rem auto 0.75rem; border-radius: 18px; background: #f7e9df; font-size: 1.9rem; }
        .co-card h1 { margin: 0; color: #3f3029; font: 500 1.7rem/1.2 var(--font-playfair), Georgia, serif; }
        .co-sub { margin: 0.4rem 0 1.25rem; color: #746258; font-size: 0.92rem; }
        .co-sub strong { color: #43332b; }
        .co-price-box { padding: 1rem 1.15rem; border: 1px solid #efe3d7; border-radius: 16px; background: #fcf8f2; margin-bottom: 1.15rem; text-align: left; }
        .co-discount-row { display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; color: #78695f; margin-bottom: 0.35rem; }
        .co-save-pill { background: #e7f0e5; color: #2f6b41; padding: 2px 8px; border-radius: 999px; font-weight: 700; font-size: 0.72rem; }
        .co-total-row { display: flex; justify-content: space-between; align-items: center; color: #514238; font-weight: 600; font-size: 0.95rem; }
        .co-total-row strong { color: #3f3029; font: 600 1.85rem/1 var(--font-playfair), Georgia, serif; }
        .co-methods-line { margin: 0.65rem 0 0; padding-top: 0.6rem; border-top: 1px dashed #dfd0c3; color: #78695f; font-size: 0.76rem; text-align: center; font-weight: 500; }
        .co-msg { margin: 0 0 0.75rem; color: #2f6b41; font-size: 0.84rem; font-weight: 600; }
        .co-err { margin: 0 0 0.75rem; color: #a32e2e; background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; padding: 0.6rem 0.8rem; font-size: 0.82rem; line-height: 1.45; }
        .co-pay-btn { width: 100%; min-height: 54px; border: 0; border-radius: 15px; background: #a83d46; color: #fffaf5; font-size: 1rem; font-weight: 800; cursor: pointer; box-shadow: 0 6px 20px rgba(168, 61, 70, 0.28); transition: transform 140ms cubic-bezier(0.23, 1, 0.32, 1), background-color 150ms ease; }
        .co-pay-btn:hover:not(:disabled) { background: #8f323a; transform: translateY(-1px); }
        .co-pay-btn:active:not(:disabled) { transform: scale(0.975); }
        .co-pay-btn:disabled { opacity: 0.65; cursor: wait; }
        .co-toggles { display: flex; justify-content: center; gap: 1rem; flex-wrap: wrap; margin-top: 0.9rem; }
        .co-toggles button { background: none; border: none; color: #8e4437; font-size: 0.78rem; font-weight: 600; cursor: pointer; padding: 4px; }
        .co-inline-panel { margin-top: 0.75rem; text-align: left; }
        .co-inline-panel input { width: 100%; min-height: 44px; border: 1px solid #dfd0c3; border-radius: 11px; padding: 0.6rem 0.8rem; background: #fff; color: #43332b; font-size: 16px; outline: none; }
        .co-inline-panel input:focus { border-color: #a83d46; }
        .co-coupon-row { display: flex; gap: 0.5rem; }
        .co-coupon-row button { border: 1px solid #d9c6b5; border-radius: 11px; padding: 0 1rem; background: #f1e4d7; color: #653d32; font-weight: 700; cursor: pointer; }
        .co-coupon-active { display: block; margin-top: 0.45rem; color: #2f6b41; font-size: 0.78rem; font-weight: 700; }
        .co-coupon-active button { margin-left: 0.4rem; border: 0; background: none; color: #8e4437; text-decoration: underline; cursor: pointer; }
        .co-trust { margin: 1.15rem 0 0; color: #78695f; font-size: 0.76rem; }
        .co-links { margin-top: 0.85rem; color: #a5907d; font-size: 0.84rem; }
        .co-links a { color: #963b35; font-weight: 700; text-decoration: none; }
      `}</style>
    </main>
  );
}
