'use client';

import { Suspense, useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { doc, onSnapshot } from 'firebase/firestore';
import QRCode from 'qrcode';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '@/lib/firebase';
import { templates } from '@/lib/templates';
import { buildNewYear2027WhatsAppText } from '@/lib/new-year-2027';
import { springs } from '@/lib/motion';
import { createKeepsakePoster } from '@/components/KeepsakePoster';
import ConfettiOverlay from '@/components/templates/common/ConfettiOverlay';
import { triggerHaptic } from '@/lib/haptics';
import TemplateClayIcon from '@/components/TemplateClayIcon';

const formatRupees = (paise) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(Number(paise || 0) / 100));

const FEEDBACK_OPTIONS = [
  { rating: 5, emoji: '😍', label: 'Loved it' },
  { rating: 4, emoji: '🥹', label: 'Emotional' },
  { rating: 4, emoji: '😂', label: 'So fun' },
  { rating: 3, emoji: '🙂', label: 'Good' },
];

export default function SuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="lc-success-loading">
          <div className="lc-success-spinner" />
          <p>Verifying your experience...</p>
          <style>{`
            .lc-success-loading { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #f8f3eb; flex-direction: column; gap: 1rem; font-family: 'Inter', sans-serif; color: #78695f; font-size: 0.92rem; font-weight: 600; }
            .lc-success-spinner { width: 38px; height: 38px; border-radius: 50%; border: 3px solid #eadfd2; border-top-color: #9d382f; animation: lcSpin 0.8s linear infinite; }
            @keyframes lcSpin { to { transform: rotate(360deg); } }
          `}</style>
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}

function SuccessContent() {
  const params = useSearchParams();
  const id = params.get('id');
  const statusParam = (params.get('status') || params.get('payment_status') || '').toLowerCase();
  const errorParam = params.get('error') || '';

  const [note, setNote] = useState(null);
  const [orderInfo, setOrderInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [downloadingQr, setDownloadingQr] = useState(false);
  const [downloadingKeepsake, setDownloadingKeepsake] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const [showConfetti, setShowConfetti] = useState(false);

  // Buyer feedback state
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const purchaseTracked = useRef('');
  const confettiShown = useRef(false);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    return onSnapshot(
      doc(db, 'notes', id),
      (snap) => {
        if (snap.exists()) {
          const raw = snap.data();
          setNote({
            id: snap.id,
            recipient_name: raw.recipient_name || '',
            custom_message: raw.custom_message || '',
            image_urls: Array.isArray(raw.image_urls) ? raw.image_urls : [],
            custom_details: raw.custom_details || null,
            template: raw.template || 'proposal',
            custom_slug: raw.custom_slug || null,
            is_paid: raw.is_paid === true,
            view_count: raw.view_count || 0,
            last_viewed_at: raw.last_viewed_at || null,
            recipient_reaction: raw.recipient_reaction || null,
            creator_feedback: raw.creator_feedback || null,
            voice_note_url: raw.voice_note_url || null,
          });
          if (raw.creator_feedback) {
            setFeedbackSubmitted(true);
            setSelectedFeedback(raw.creator_feedback);
          }
        } else {
          setNote(null);
        }
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [id]);

  const fetchOrderStatus = useCallback(async () => {
    if (!id) return;
    setCheckingStatus(true);
    try {
      const res = await fetch(`/api/orders/status?noteId=${encodeURIComponent(id)}`, {
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.isPaid && data.order) {
        setOrderInfo(data.order);
      }
    } catch {
      // Non-blocking fallback
    } finally {
      setCheckingStatus(false);
    }
  }, [id]);

  useEffect(() => {
    if (!id || !note?.is_paid) return;
    fetchOrderStatus();
  }, [id, note?.is_paid, fetchOrderStatus]);

  useEffect(() => {
    if (note?.is_paid && !confettiShown.current) {
      confettiShown.current = true;
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 3200);
      return () => clearTimeout(timer);
    }
  }, [note?.is_paid]);

  const getShareUrl = useCallback(
    (n = note) => {
      if (!n) return '';
      const slug = n?.custom_slug || n?.id;
      if (typeof window !== 'undefined') return `${window.location.origin}/p/${slug}`;
      return `/p/${slug}`;
    },
    [note]
  );

  useEffect(() => {
    if (!note?.is_paid) return;
    QRCode.toDataURL(getShareUrl(note), {
      width: 360,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: '#3f3029', light: '#fffdf9' },
    })
      .then(setQrCodeUrl)
      .catch(() => setQrCodeUrl(''));
  }, [note, getShareUrl]);

  useEffect(() => {
    if (!note?.is_paid || purchaseTracked.current === note.id) return;
    purchaseTracked.current = note.id;
    const storageKey = `lc_purchase_tracked_${note.id}`;
    try {
      if (window.localStorage.getItem(storageKey)) return;
      window.localStorage.setItem(storageKey, '1');
    } catch {
      // Keep tracking available if browser storage is disabled.
    }
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
    window.gtag('event', 'purchase', {
      currency: 'INR',
      items: [{ item_id: note.template || 'digital-gift', item_name: 'LovelyCrafts digital gift', quantity: 1 }],
    });
  }, [note]);

  const getShareText = () => {
    const link = getShareUrl();
    if (note?.template === 'new-year-2027') {
      return buildNewYear2027WhatsAppText(link, {
        receiverName: note?.receiverName || note?.recipient_name || '',
      });
    }
    const name = note?.recipient_name || 'you';
    return `Hey ${name}! 🎁 Someone crafted a beautiful private interactive experience just for you...\n\nTap here to unwrap your moment: ${link}\n\n✨ Made with love on LovelyCrafts`;
  };

  const getWhatsAppUrl = () => `https://api.whatsapp.com/send?text=${encodeURIComponent(getShareText())}`;

  const shareNative = async () => {
    triggerHaptic('light');
    const link = getShareUrl();
    const name = note?.recipient_name || 'Someone Special';
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${name}'s Special Surprise`,
          text: getShareText(),
          url: link,
        });
        triggerHaptic('success');
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    window.open(getWhatsAppUrl(), '_blank', 'noopener,noreferrer');
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(getShareUrl());
      triggerHaptic('success');
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      triggerHaptic('warning');
      setCopied(false);
    }
  };

  const getEmailShareUrl = () => {
    const name = note?.recipient_name || 'Someone Special';
    const subject = `A private surprise for ${name} 🎁`;
    return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(getShareText())}`;
  };

  const getSmsShareUrl = () => `sms:?&body=${encodeURIComponent(getShareText())}`;

  const downloadFileFromDataUrl = (dataUrl, filename) => {
    const arr = dataUrl.split(',');
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);
    const blob = new Blob([u8arr], { type: mime });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  };

  const downloadQrCode = async () => {
    if (!qrCodeUrl) return;
    setDownloadingQr(true);
    setDownloadError('');
    try {
      const branded = await createBrandedQrImage(qrCodeUrl);
      const filename = `lovelycrafts-qr-${(note?.recipient_name || 'moment').toLowerCase().replace(/\s+/g, '-')}.png`;
      downloadFileFromDataUrl(branded, filename);
    } catch {
      setDownloadError('Failed to download QR code. Please try again.');
    } finally {
      setDownloadingQr(false);
    }
  };

  const downloadKeepsake = async () => {
    setDownloadingKeepsake(true);
    setDownloadError('');
    try {
      const posterUrl = await createKeepsakePoster(note, qrCodeUrl);
      const filename = `lovelycrafts-keepsake-${(note?.recipient_name || 'moment').toLowerCase().replace(/\s+/g, '-')}.png`;
      downloadFileFromDataUrl(posterUrl, filename);
    } catch {
      setDownloadError('Failed to render keepsake poster. Please try again.');
    } finally {
      setDownloadingKeepsake(false);
    }
  };

  const submitCreatorFeedback = async (option) => {
    if (!note?.id || feedbackBusy) return;
    triggerHaptic('selection');
    setSelectedFeedback(option);
    setFeedbackBusy(true);
    try {
      const res = await fetch('/api/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          noteId: note.id,
          action: 'creator_feedback',
          feedbackRating: option.rating,
          feedbackEmoji: option.emoji,
          feedbackComment,
        }),
      });
      if (res.ok) {
        triggerHaptic('success');
        setFeedbackSubmitted(true);
      }
    } catch {
      // Keep UI responsive
    } finally {
      setFeedbackBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="lc-state-screen">
        <div className="lc-spinner" />
        <p>Checking payment confirmation...</p>
        <style jsx>{`
          .lc-state-screen { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; background: #f8f3eb; font-family: 'Inter', sans-serif; color: #78695f; font-weight: 600; }
          .lc-spinner { width: 38px; height: 38px; border-radius: 50%; border: 3px solid #eadfd2; border-top-color: #9d382f; animation: spin 0.8s linear infinite; }
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    );
  }

  if (!id || !note) {
    return (
      <div className="lc-state-screen">
        <div className="lc-state-card">
          <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>💔</div>
          <h1>Experience Not Found</h1>
          <p>We could not locate this gift record. Check your link or visit your dashboard.</p>
          <div className="lc-state-actions">
            <Link href="/profile" className="lc-btn-primary">Go to Dashboard</Link>
            <Link href="/templates" className="lc-btn-secondary">Browse Templates</Link>
          </div>
        </div>
        <style jsx global>{stateStyles}</style>
      </div>
    );
  }

  const isFailed = !note.is_paid && (statusParam === 'failed' || statusParam === 'cancelled' || Boolean(errorParam));
  const isPending = !note.is_paid && !isFailed;

  if (isFailed) {
    return (
      <div className="lc-state-screen">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springs.smooth}
          className="lc-state-card"
        >
          <div className="lc-badge-error">Payment Not Completed</div>
          <div style={{ fontSize: '3rem', margin: '0.75rem 0 0.4rem' }}>⚠️</div>
          <h1>We couldn&apos;t confirm your payment</h1>
          <p>
            {errorParam || 'Your payment was cancelled or declined before completion. Your gift draft is still safely saved.'}
          </p>
          <div className="lc-state-actions">
            <Link href={`/checkout?id=${encodeURIComponent(note.id)}`} className="lc-btn-primary">
              Retry Checkout →
            </Link>
            <Link href="/refund" className="lc-btn-secondary">
              Payment Help
            </Link>
          </div>
        </motion.div>
        <style jsx global>{stateStyles}</style>
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="lc-state-screen">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springs.smooth}
          className="lc-state-card"
        >
          <div className="lc-badge-pending">Payment Pending Verification</div>
          <div className="lc-spinner" style={{ margin: '1.25rem auto' }} />
          <h1>Confirming your payment…</h1>
          <p>
            We&apos;re waiting for payment confirmation for <strong>{note.recipient_name || 'your gift'}</strong>. Once verified, this page will unlock automatically.
          </p>
          <div className="lc-state-actions">
            <button
              type="button"
              onClick={fetchOrderStatus}
              disabled={checkingStatus}
              className="lc-btn-primary"
            >
              {checkingStatus ? 'Checking…' : 'Refresh Payment Status'}
            </button>
            <Link href={`/checkout?id=${encodeURIComponent(note.id)}`} className="lc-btn-secondary">
              Return to Checkout
            </Link>
          </div>
        </motion.div>
        <style jsx global>{stateStyles}</style>
      </div>
    );
  }

  const recipient = note.recipient_name || 'Someone Special';
  const templateMeta = templates.find((t) => t.id === note.template);
  const formattedPaidAt = orderInfo?.paidAt
    ? new Date(orderInfo.paidAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Just now';

  return (
    <div className="lc-success-shell">
      {showConfetti && <ConfettiOverlay active={showConfetti} count={48} />}

      <header className="lc-success-header">
        <div className="lc-header-inner">
          <Link href="/profile" className="lc-header-back">
            <span>←</span> Dashboard
          </Link>
          <div className="lc-header-brand">
            <span>💖</span>
            <span>LovelyCrafts</span>
          </div>
          <span className="lc-unlocked-pill">✓ Unlocked</span>
        </div>
      </header>

      <main className="lc-success-main">
        {/* Celebration Hero */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springs.smooth}
          className="lc-hero-card"
        >
          <div className="lc-hero-emoji">🎉 💌</div>
          <span className="lc-kicker">Verified Payment • Moment Live</span>
          <h1>{recipient}&apos;s Moment is Ready!</h1>
          <p className="lc-hero-sub">
            Your private interactive experience is permanently unlocked. Share the link below to deliver your surprise.
          </p>

          <div className="lc-link-box">
            <span className="lc-link-url">{getShareUrl()}</span>
            <button type="button" onClick={copyLink} className={`lc-copy-btn ${copied ? 'copied' : ''}`}>
              {copied ? '✓ Copied' : 'Copy Link'}
            </button>
            <AnimatePresence>
              {copied && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="lc-copy-toast"
                >
                  ✓ Copied to clipboard!
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.section>

        <div className="lc-success-grid">
          {/* Left Column: Sharing & Downloads */}
          <div className="lc-col">
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, ...springs.smooth }}
              className="lc-card"
            >
              <div className="lc-card-kicker">🚀 Instant Sharing Hub</div>
              <button type="button" onClick={shareNative} className="lc-whatsapp-btn">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
                <span>Share on WhatsApp · 1-Tap</span>
              </button>

              <div className="lc-btn-grid">
                <button type="button" onClick={copyLink} className="lc-action-btn">
                  {copied ? '✓ Link Copied!' : '🔗 Copy Link'}
                </button>
                <Link href={`/p/${note.custom_slug || note.id}`} target="_blank" className="lc-action-btn lc-action-accent">
                  👁️ View Live
                </Link>
                <a href={getEmailShareUrl()} className="lc-action-btn lc-action-muted">
                  ✉️ Email
                </a>
                <a href={getSmsShareUrl()} className="lc-action-btn lc-action-muted">
                  💬 SMS
                </a>
              </div>
            </motion.section>

            {/* Downloads & Keepsakes */}
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14, ...springs.smooth }}
              className="lc-card"
            >
              <div className="lc-card-kicker">🎁 Keepsakes &amp; Downloads</div>
              {downloadError && <div className="lc-error-banner">{downloadError}</div>}
              <div className="lc-downloads-grid">
                <div className="lc-download-tile">
                  {qrCodeUrl ? (
                    <img src={qrCodeUrl} alt="QR Code" className="lc-qr-thumb" />
                  ) : (
                    <div className="lc-qr-placeholder" />
                  )}
                  <div className="lc-tile-title">HD QR Card</div>
                  <button type="button" onClick={downloadQrCode} disabled={downloadingQr || !qrCodeUrl} className="lc-tile-btn">
                    {downloadingQr ? 'Generating…' : 'Download QR'}
                  </button>
                </div>

                <div className="lc-download-tile">
                  <div className="lc-poster-icon">🖼️ ✨</div>
                  <div className="lc-tile-title">Keepsake Poster</div>
                  <button type="button" onClick={downloadKeepsake} disabled={downloadingKeepsake} className="lc-tile-btn">
                    {downloadingKeepsake ? 'Rendering…' : 'Download Poster'}
                  </button>
                </div>
              </div>
            </motion.section>
          </div>

          {/* Right Column: Order Receipt, Live Tracker & Creator Feedback */}
          <div className="lc-col">
            {/* Order Summary Card */}
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12, ...springs.smooth }}
              className="lc-card"
            >
              <div className="lc-card-kicker">🧾 Order Summary</div>
              <div className="lc-receipt-rows">
                <div className="lc-receipt-row">
                  <span>Experience</span>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <TemplateClayIcon templateId={templateMeta?.id} size={20} />
                    <span>{templateMeta?.title || 'Interactive Gift'}</span>
                  </strong>
                </div>
                {orderInfo?.orderId && (
                  <div className="lc-receipt-row">
                    <span>Order ID</span>
                    <code className="lc-code">{orderInfo.orderId.slice(0, 14)}</code>
                  </div>
                )}
                {orderInfo?.discountPercent > 0 && (
                  <div className="lc-receipt-row lc-discount-row">
                    <span>Coupon ({orderInfo.couponCode || `${orderInfo.discountPercent}% OFF`})</span>
                    <strong>
                      {orderInfo.discountAmount > 0
                        ? `−${formatRupees(orderInfo.discountAmount)} (${orderInfo.discountPercent}% off)`
                        : `${orderInfo.discountPercent}% off`}
                    </strong>
                  </div>
                )}
                <div className="lc-receipt-row lc-total-row">
                  <span>Amount Paid</span>
                  <strong>{orderInfo ? (orderInfo.finalAmount === 0 ? 'FREE' : formatRupees(orderInfo.finalAmount)) : 'Paid'}</strong>
                </div>
                <div className="lc-receipt-row">
                  <span>Payment Method</span>
                  <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{orderInfo?.paymentMethod || 'Online'}</span>
                </div>
                <div className="lc-receipt-row">
                  <span>Date</span>
                  <span>{formattedPaidAt}</span>
                </div>
              </div>
              <Link href={`/invoice/${orderInfo?.invoiceId || note.id}`} target="_blank" className="lc-invoice-link">
                📄 View / Download Tax Invoice →
              </Link>
            </motion.section>

            {/* Live Recipient Reaction Tracker */}
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, ...springs.smooth }}
              className="lc-tracker-card"
            >
              <div className="lc-tracker-head">
                <div className="lc-tracker-icon">👀</div>
                <div>
                  <div className="lc-tracker-kicker">Live Reaction Tracker</div>
                  <h2>{recipient}&apos;s Response</h2>
                </div>
              </div>
              <div className="lc-status-pill">
                <span className={`lc-dot ${note.recipient_reaction ? 'reacted' : note.view_count > 0 ? 'viewed' : ''}`} />
                <span>
                  {note.recipient_reaction
                    ? `💌 ${recipient} reacted ${note.recipient_reaction.emoji} (${note.recipient_reaction.label})`
                    : note.view_count > 0
                      ? `👀 Opened ${note.view_count} time${note.view_count > 1 ? 's' : ''} · Waiting for reaction`
                      : 'Waiting for recipient to open link'}
                </span>
              </div>
              <Link href="/profile" className="lc-dashboard-btn">
                Open Profile Dashboard ➔
              </Link>
            </motion.section>

            {/* Buyer Experience Feedback */}
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22, ...springs.smooth }}
              className="lc-card"
            >
              <div className="lc-card-kicker">✨ Quick Feedback</div>
              <h3 className="lc-feedback-title">How was crafting this surprise?</h3>
              {feedbackSubmitted ? (
                <div className="lc-feedback-done">
                  <span>{selectedFeedback?.emoji || '😍'}</span>
                  <div>
                    <strong>Thank you for your feedback!</strong>
                    <p>We&apos;re thrilled to help you create unforgettable moments.</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="lc-emoji-row">
                    {FEEDBACK_OPTIONS.map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        disabled={feedbackBusy}
                        onClick={() => submitCreatorFeedback(opt)}
                        className={`lc-emoji-btn ${selectedFeedback?.label === opt.label ? 'active' : ''}`}
                      >
                        <span className="lc-emoji-char">{opt.emoji}</span>
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                    placeholder="Optional note for our team…"
                    className="lc-feedback-input"
                  />
                </>
              )}
            </motion.section>
          </div>
        </div>

        <div className="lc-footer-cta">
          <Link href="/templates">+ Craft another surprise</Link>
        </div>
      </main>

      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&display=swap');
        .lc-success-shell {
          min-height: 100vh;
          background: linear-gradient(180deg, #f8f3eb 0%, #faf6f0 50%, #f4ede4 100%);
          color: #3f3029;
          font-family: var(--font-inter), 'Inter', sans-serif;
          padding-bottom: 4.5rem;
        }
        .lc-success-shell .lc-success-header {
          position: sticky;
          top: 0;
          z-index: 40;
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          background: rgba(255, 252, 246, 0.92);
          border-bottom: 1px solid #eadfd2;
          padding: 0.85rem 1.25rem;
        }
        .lc-success-shell .lc-header-inner {
          max-width: 980px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .lc-success-shell .lc-header-back {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: #9d382f;
          text-decoration: none;
          font-size: 0.85rem;
          font-weight: 800;
        }
        .lc-success-shell .lc-header-brand {
          display: flex;
          align-items: center;
          gap: 6px;
          font-weight: 900;
          font-size: 0.95rem;
          color: #3f3029;
        }
        .lc-success-shell .lc-unlocked-pill {
          background: #eaf5eb;
          border: 1px solid #c7e8cc;
          color: #276738;
          font-size: 0.72rem;
          font-weight: 800;
          padding: 4px 10px;
          border-radius: 999px;
        }
        .lc-success-shell .lc-success-main {
          max-width: 980px;
          margin: 0 auto;
          padding: 1.5rem 1.25rem;
        }
        .lc-success-shell .lc-hero-card {
          background: linear-gradient(145deg, #fffdf9 0%, #fbf6ef 100%);
          border: 1.5px solid #eadfd2;
          border-radius: 28px;
          padding: 2rem 1.5rem;
          text-align: center;
          box-shadow: 0 16px 40px rgba(63, 48, 41, 0.07);
          margin-bottom: 1.5rem;
        }
        .lc-success-shell .lc-hero-emoji {
          font-size: 3rem;
          margin-bottom: 0.45rem;
        }
        .lc-success-shell .lc-kicker {
          font-size: 0.72rem;
          font-weight: 800;
          color: #9d382f;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          display: block;
          margin-bottom: 0.4rem;
        }
        .lc-success-shell .lc-hero-card h1 {
          font-family: 'Dancing Script', Georgia, serif;
          font-size: clamp(2.1rem, 5vw, 2.75rem);
          font-weight: 700;
          color: #3f3029;
          margin: 0 0 0.45rem;
          line-height: 1.15;
          text-align: center;
        }
        .lc-success-shell .lc-hero-sub {
          color: #78695f;
          font-size: 0.92rem;
          line-height: 1.55;
          margin: 0 auto 1.25rem;
          max-width: 460px;
          text-align: center;
        }
        .lc-success-shell .lc-link-box {
          max-width: 560px;
          margin: 0 auto;
          background: #ffffff;
          border: 1.5px solid #eadfd2;
          border-radius: 16px;
          padding: 8px 10px 8px 14px;
          display: flex;
          align-items: center;
          gap: 10px;
          position: relative;
        }
        .lc-success-shell .lc-link-url {
          font-size: 0.82rem;
          color: #9d382f;
          font-family: monospace;
          font-weight: 700;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          flex: 1;
          text-align: left;
        }
        .lc-success-shell .lc-copy-btn {
          min-height: 42px;
          background: #f8f3eb;
          border: 1px solid #eadfd2;
          color: #9d382f;
          padding: 8px 16px;
          border-radius: 12px;
          font-size: 0.84rem;
          font-weight: 800;
          cursor: pointer;
          white-space: nowrap;
          transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
        }
        .lc-success-shell .lc-copy-btn.copied {
          background: #ecfdf5;
          border-color: #a7f3d0;
          color: #059669;
        }
        .lc-success-shell .lc-copy-toast {
          position: absolute;
          top: -34px;
          right: 12px;
          background: #15803d;
          color: #ffffff;
          font-size: 0.75rem;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 999px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
        .lc-success-shell .lc-success-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1.25rem;
          align-items: start;
        }
        .lc-success-shell .lc-col {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }
        .lc-success-shell .lc-card {
          background: #ffffff;
          border: 1.5px solid #eadfd2;
          border-radius: 24px;
          padding: 1.4rem;
          box-shadow: 0 8px 28px rgba(63, 48, 41, 0.04);
        }
        .lc-success-shell .lc-card-kicker {
          font-size: 0.72rem;
          font-weight: 800;
          color: #9d382f;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          margin-bottom: 0.9rem;
        }
        .lc-success-shell .lc-whatsapp-btn {
          width: 100%;
          min-height: 52px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          background: linear-gradient(135deg, #25d366 0%, #128c7e 100%);
          color: #ffffff;
          padding: 13px 18px;
          border-radius: 16px;
          border: none;
          cursor: pointer;
          font-weight: 800;
          font-size: 1rem;
          box-shadow: 0 6px 20px rgba(37, 211, 102, 0.3);
          margin-bottom: 0.75rem;
          transition: transform 0.15s ease;
        }
        .lc-success-shell .lc-whatsapp-btn:active {
          transform: scale(0.98);
        }
        .lc-success-shell .lc-btn-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        .lc-success-shell .lc-action-btn {
          padding: 11px 12px;
          border-radius: 12px;
          background: #fffdf9;
          border: 1px solid #eadfd2;
          color: #3f3029;
          font-size: 0.84rem;
          font-weight: 700;
          cursor: pointer;
          text-decoration: none;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          box-sizing: border-box;
        }
        .lc-success-shell .lc-action-accent {
          background: #f8f3eb;
          color: #9d382f;
        }
        .lc-success-shell .lc-action-muted {
          color: #78695f;
          font-weight: 600;
        }
        .lc-success-shell .lc-downloads-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        .lc-success-shell .lc-download-tile {
          background: #fffdf9;
          border: 1px solid #eadfd2;
          border-radius: 16px;
          padding: 1rem;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .lc-success-shell .lc-qr-thumb {
          width: 88px;
          height: 88px;
          border-radius: 10px;
          border: 1px solid #eadfd2;
        }
        .lc-success-shell .lc-qr-placeholder {
          width: 88px;
          height: 88px;
          border-radius: 10px;
          background: #f8f3eb;
        }
        .lc-success-shell .lc-poster-icon {
          font-size: 2.3rem;
          margin: 12px 0;
        }
        .lc-success-shell .lc-tile-title {
          font-size: 0.82rem;
          font-weight: 800;
          color: #3f3029;
        }
        .lc-success-shell .lc-tile-btn {
          width: 100%;
          padding: 8px 10px;
          border-radius: 8px;
          background: #f8f3eb;
          border: 1px solid #eadfd2;
          color: #9d382f;
          font-size: 0.76rem;
          font-weight: 700;
          cursor: pointer;
        }
        .lc-success-shell .lc-receipt-rows {
          display: flex;
          flex-direction: column;
          gap: 0.65rem;
          margin-bottom: 1rem;
        }
        .lc-success-shell .lc-receipt-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 0.84rem;
          color: #78695f;
        }
        .lc-success-shell .lc-receipt-row strong {
          color: #3f3029;
        }
        .lc-success-shell .lc-discount-row strong {
          color: #276738;
        }
        .lc-success-shell .lc-total-row {
          border-top: 1px dashed #eadfd2;
          padding-top: 0.65rem;
          font-size: 0.92rem;
          color: #3f3029;
        }
        .lc-success-shell .lc-code {
          font-family: monospace;
          font-size: 0.78rem;
          background: #f8f3eb;
          padding: 2px 7px;
          border-radius: 6px;
          color: #3f3029;
        }
        .lc-success-shell .lc-invoice-link {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 10px 14px;
          border-radius: 12px;
          background: #f8f3eb;
          border: 1px solid #eadfd2;
          color: #9d382f;
          font-size: 0.82rem;
          font-weight: 800;
          text-decoration: none;
        }
        .lc-success-shell .lc-tracker-card {
          background: linear-gradient(135deg, #f2f9f3 0%, #ebf5ee 100%);
          border: 1.5px solid #c7e8cc;
          border-radius: 24px;
          padding: 1.4rem;
        }
        .lc-success-shell .lc-tracker-head {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 0.9rem;
        }
        .lc-success-shell .lc-tracker-icon {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: #daf0df;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.2rem;
          flex-shrink: 0;
        }
        .lc-success-shell .lc-tracker-kicker {
          font-size: 0.7rem;
          font-weight: 800;
          color: #1f6634;
          text-transform: uppercase;
          letter-spacing: 0.1em;
        }
        .lc-success-shell .lc-tracker-head h2 {
          font-size: 1.05rem;
          font-weight: 800;
          color: #164e27;
          margin: 2px 0 0;
        }
        .lc-success-shell .lc-status-pill {
          background: #ffffff;
          border: 1px solid #c7e8cc;
          border-radius: 12px;
          padding: 10px 12px;
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.82rem;
          font-weight: 700;
          color: #3f3029;
          margin-bottom: 0.9rem;
        }
        .lc-success-shell .lc-dot {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #a89d95;
          flex-shrink: 0;
        }
        .lc-success-shell .lc-dot.viewed {
          background: #16a34a;
        }
        .lc-success-shell .lc-dot.reacted {
          background: #9d382f;
        }
        .lc-success-shell .lc-dashboard-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 11px;
          border-radius: 12px;
          background: linear-gradient(135deg, #276738 0%, #1f6634 100%);
          color: #ffffff;
          font-size: 0.88rem;
          font-weight: 800;
          text-decoration: none;
        }
        .lc-success-shell .lc-feedback-title {
          font-size: 0.98rem;
          font-weight: 800;
          color: #3f3029;
          margin: 0 0 0.8rem;
        }
        .lc-success-shell .lc-emoji-row {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 8px;
          margin-bottom: 0.75rem;
        }
        .lc-success-shell .lc-emoji-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: 10px 6px;
          border-radius: 12px;
          border: 1px solid #eadfd2;
          background: #fffdf9;
          cursor: pointer;
          font-size: 0.72rem;
          font-weight: 700;
          color: #514238;
        }
        .lc-success-shell .lc-emoji-btn.active {
          border-color: #9d382f;
          background: #fff1f2;
        }
        .lc-success-shell .lc-emoji-char {
          font-size: 1.45rem;
        }
        .lc-success-shell .lc-feedback-input {
          width: 100%;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid #eadfd2;
          font-size: 0.84rem;
          color: #3f3029;
          background: #fffdf9;
          box-sizing: border-box;
        }
        .lc-success-shell .lc-feedback-done {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          border-radius: 14px;
          padding: 12px;
          font-size: 0.84rem;
          color: #166534;
        }
        .lc-success-shell .lc-feedback-done span {
          font-size: 1.8rem;
        }
        .lc-success-shell .lc-feedback-done p {
          margin: 2px 0 0;
          font-size: 0.78rem;
          color: #15803d;
        }
        .lc-success-shell .lc-error-banner {
          background: #fff1f0;
          border: 1px solid #fed7d7;
          color: #9d382f;
          padding: 8px 12px;
          border-radius: 10px;
          font-size: 0.8rem;
          font-weight: 600;
          margin-bottom: 0.85rem;
        }
        .lc-success-shell .lc-footer-cta {
          text-align: center;
          margin-top: 2rem;
        }
        .lc-success-shell .lc-footer-cta a {
          color: #78695f;
          font-size: 0.86rem;
          font-weight: 600;
          text-decoration: none;
        }
        @media (max-width: 760px) {
          .lc-success-shell .lc-success-grid {
            grid-template-columns: 1fr;
          }
          .lc-success-shell .lc-emoji-row {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .lc-success-shell .lc-whatsapp-btn, .lc-success-shell .lc-copy-btn {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}

const stateStyles = `
  .lc-state-screen {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f8f3eb;
    padding: 1.5rem;
    font-family: 'Inter', sans-serif;
  }
  .lc-state-card {
    max-width: 460px;
    width: 100%;
    background: #fffdf9;
    border: 1.5px solid #eadfd2;
    border-radius: 24px;
    padding: 2rem 1.5rem;
    text-align: center;
    box-shadow: 0 16px 40px rgba(63, 48, 41, 0.08);
  }
  .lc-state-card h1 {
    color: #3f3029;
    font-size: 1.45rem;
    font-weight: 800;
    margin: 0.4rem 0 0.6rem;
  }
  .lc-state-card p {
    color: #78695f;
    font-size: 0.9rem;
    line-height: 1.55;
    margin: 0 0 1.4rem;
  }
  .lc-badge-pending, .lc-badge-error {
    display: inline-block;
    font-size: 0.72rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    padding: 4px 12px;
    border-radius: 999px;
  }
  .lc-badge-pending {
    background: #fef3c7;
    color: #92400e;
    border: 1px solid #fde68a;
  }
  .lc-badge-error {
    background: #fee2e2;
    color: #991b1b;
    border: 1px solid #fecaca;
  }
  .lc-spinner {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    border: 3px solid #eadfd2;
    border-top-color: #9d382f;
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  .lc-state-actions {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
  }
  .lc-btn-primary {
    display: block;
    width: 100%;
    padding: 12px 20px;
    border-radius: 14px;
    background: #9d382f;
    color: #ffffff;
    font-weight: 800;
    font-size: 0.92rem;
    text-decoration: none;
    border: none;
    cursor: pointer;
    box-sizing: border-box;
  }
  .lc-btn-secondary {
    display: block;
    width: 100%;
    padding: 11px 20px;
    border-radius: 14px;
    background: #f8f3eb;
    border: 1px solid #eadfd2;
    color: #3f3029;
    font-weight: 700;
    font-size: 0.88rem;
    text-decoration: none;
    box-sizing: border-box;
  }
`;

function createBrandedQrImage(qrDataUrl) {
  return new Promise((resolve, reject) => {
    const qr = new Image();
    qr.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas error'));

      ctx.fillStyle = '#f8f3eb';
      ctx.fillRect(0, 0, 900, 1080);

      const glow = ctx.createRadialGradient(450, 500, 80, 450, 500, 520);
      glow.addColorStop(0, 'rgba(157, 56, 47, 0.12)');
      glow.addColorStop(1, 'rgba(248, 243, 235, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 900, 1080);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#3f3029';
      ctx.font = '800 34px Arial, sans-serif';
      ctx.fillText('LOVELYCRAFTS', 450, 90);

      roundedRect(ctx, 155, 130, 590, 590, 32);
      ctx.fillStyle = '#fffdf9';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#eadfd2';
      ctx.stroke();
      ctx.drawImage(qr, 185, 160, 530, 530);

      ctx.fillStyle = '#9d382f';
      ctx.font = '800 30px Arial, sans-serif';
      ctx.fillText('Scan to open', 450, 820);
      ctx.fillStyle = '#3f3029';
      ctx.font = '600 24px Arial, sans-serif';
      ctx.fillText('a private moment made just for them', 450, 860);
      ctx.fillStyle = '#78695f';
      ctx.font = '600 20px Arial, sans-serif';
      ctx.fillText('lovelycrafts.in', 450, 950);

      resolve(canvas.toDataURL('image/png'));
    };
    qr.onerror = () => reject(new Error('QR load error'));
    qr.src = qrDataUrl;
  });
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
