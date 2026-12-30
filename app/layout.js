import './globals.css';
import './mobile-compact.css';
import './gift-paper.css';
import './lc-design-system.css';
import { AuthProvider } from '@/components/AuthProvider';
import SiteChrome from '@/components/SiteChrome';
import Oneko from '@/components/Oneko';
import CustomCursor from '@/components/CustomCursor';
import { siteMetadata, SITE_URL, SITE_NAME, DEFAULT_DESCRIPTION, CONTACT_EMAIL, INSTAGRAM_URL, X_URL } from '@/lib/seo';
import GoogleAnalytics from '@/components/GoogleAnalytics';

// ─── Google Analytics 4 ────────────────────────────────────────────────────
// TODO: Replace GA_MEASUREMENT_ID with your real ID (e.g. G-XXXXXXXXXX)
// Get it at: https://analytics.google.com → Admin → Data Streams → Web stream → Measurement ID
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID || '';

export const metadata = siteMetadata;

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f0e8' },
    { media: '(prefers-color-scheme: dark)', color: '#292521' },
  ],
};

export default function RootLayout({ children }) {
  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    description: DEFAULT_DESCRIPTION,
  };

  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/lovelycrafts-logo.png`,
    description: DEFAULT_DESCRIPTION,
    email: CONTACT_EMAIL,
    sameAs: [INSTAGRAM_URL, X_URL],
    contactPoint: {
      '@type': 'ContactPoint',
      email: CONTACT_EMAIL,
      contactType: 'customer support',
      availableLanguage: ['English', 'Hindi'],
    },
  };

  const siteNavigationSchema = {
    '@context': 'https://schema.org',
    '@type': 'SiteNavigationElement',
    '@id': `${SITE_URL}/#navigation`,
    name: [
      'Virtual Birthday Bash',
      'The Perfect Proposal',
      'Anniversary Special',
      "I'm Sorry",
    ],
    url: [
      `${SITE_URL}/templates/birthday`,
      `${SITE_URL}/templates/proposal`,
      `${SITE_URL}/templates/anniversary`,
      `${SITE_URL}/templates/emotional-apology`,
    ],
  };

  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Inter:wght@400;500;600&family=Playfair+Display:wght@500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="lc-responsive-app">
        <AuthProvider>
          <SiteChrome>{children}</SiteChrome>
          <Oneko />
          <CustomCursor />
        </AuthProvider>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema).replace(/</g, '\\u003c') }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema).replace(/</g, '\\u003c') }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteNavigationSchema).replace(/</g, '\\u003c') }} />

        <GoogleAnalytics measurementId={GA_MEASUREMENT_ID} />
      </body>
    </html>
  );
}
