import Link from 'next/link';
import { VALENTINE_WEEK_THEMES } from '@/lib/seasonal-themes';
import { SITE_URL, SITE_NAME, DEFAULT_OG_IMAGE } from '@/lib/seo';
import SeasonalIcon from '@/components/templates/common/SeasonalIcons';

export const metadata = {
  title: "Valentine's Week Surprise Gifts — Rose Day to Valentine's Day | LovelyCrafts",
  description:
    "Create personalised interactive Valentine's Week surprise gifts in 2 minutes. 8 switchable day themes from Rose Day to Valentine's Day — share a private WhatsApp link for flat ₹99.",
  alternates: { canonical: `${SITE_URL}/valentines-week` },
  openGraph: {
    title: "Valentine's Week Surprise Gifts — Rose Day to Valentine's Day | LovelyCrafts",
    description:
      '8 days, 8 interactive surprises for flat ₹99. Personalise with photos & a heartfelt message in 2 minutes and share on WhatsApp.',
    url: `${SITE_URL}/valentines-week`,
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_IN',
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: "Valentine's Week Gifts — LovelyCrafts" }],
  },
  robots: { index: true, follow: true },
};

export default function ValentinesWeekLandingPage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #fff1f2 0%, #fff8f6 55%, #ffffff 100%)',
        padding: 'clamp(2rem, 5vw, 4rem) 1rem 5rem',
      }}
    >
      <div style={{ maxWidth: '920px', margin: '0 auto' }}>
        <header style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <span
            style={{
              display: 'inline-block',
              background: '#ffe4e6',
              color: '#9f1239',
              border: '1px solid #fecdd3',
              borderRadius: '999px',
              padding: '6px 14px',
              fontSize: '0.78rem',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              marginBottom: '1rem',
            }}
          >
            7 Feb – 14 Feb 2027 · Flat ₹99
          </span>
          <h1
            style={{
              margin: '0 auto 0.75rem',
              maxWidth: '720px',
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 'clamp(2rem, 5vw, 3.1rem)',
              lineHeight: 1.12,
              letterSpacing: '-0.02em',
              color: '#4c0519',
            }}
          >
            Valentine&apos;s Week Surprise Gifts
          </h1>
          <p
            style={{
              margin: '0 auto 1.5rem',
              maxWidth: '580px',
              fontSize: '1rem',
              lineHeight: 1.55,
              color: '#881337',
            }}
          >
            Eight interactive day-themes in one simple experience. Add your names, photos, and message in 2 minutes, then send a private WhatsApp link — flat ₹99 every day.
          </p>
          <Link
            href="/create?template=valentine-week"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '50px',
              padding: '0 28px',
              borderRadius: '999px',
              background: 'linear-gradient(135deg, #be123c 0%, #e11d48 100%)',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '1rem',
              textDecoration: 'none',
              boxShadow: '0 10px 24px rgba(190, 18, 60, 0.28)',
            }}
          >
            Create a Valentine&apos;s Gift — ₹99
          </Link>
        </header>

        <section
          aria-label="8 Valentine's Week themes"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '14px',
          }}
        >
          {VALENTINE_WEEK_THEMES.map((theme) => (
            <Link
              key={theme.id}
              href={`/create?template=valentine-week&theme=${encodeURIComponent(theme.id)}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                padding: '18px',
                borderRadius: '20px',
                background: theme.palette.surface,
                border: `1.5px solid ${theme.palette.border}`,
                textDecoration: 'none',
                color: theme.palette.text,
                boxShadow: '0 6px 18px rgba(0, 0, 0, 0.04)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <SeasonalIcon name={theme.icon} size={36} color={theme.palette.primary} accent={theme.palette.accent} />
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: theme.palette.mutedText }}>
                  {theme.dateLabel}
                </span>
              </div>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '1.08rem', fontWeight: 700, color: theme.palette.text }}>
                  {theme.dayName}
                </h2>
                <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.45, color: theme.palette.mutedText }}>
                  {theme.subHeadline}
                </p>
              </div>
              <span style={{ marginTop: 'auto', fontSize: '0.8rem', fontWeight: 700, color: theme.palette.primary }}>
                Personalise · ₹99 →
              </span>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
