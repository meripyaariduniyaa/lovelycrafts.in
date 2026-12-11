'use client';

import { useId } from 'react';

/**
 * Sculpted 3D-style Claymorphism SVG icons for LovelyCrafts templates.
 * Uses unique per-instance SVG gradient/filter IDs via useId() so multiple
 * instances on the same page never collide.
 */
export default function TemplateClayIcon({ templateId, size = 56, className = '', style = {} }) {
  const uid = useId().replace(/:/g, '');
  const wrapperStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: size,
    height: size,
    flexShrink: 0,
    ...style,
  };

  const renderSvg = () => {
    switch (templateId) {
      case 'proposal':
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <defs>
              <radialGradient id={`${uid}-p-main`} cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#ff9ebb" />
                <stop offset="52%" stopColor="#f43f5e" />
                <stop offset="100%" stopColor="#be123c" />
              </radialGradient>
              <radialGradient id={`${uid}-p-sub`} cx="34%" cy="26%" r="74%">
                <stop offset="0%" stopColor="#ffd1e0" />
                <stop offset="58%" stopColor="#fb7185" />
                <stop offset="100%" stopColor="#e11d48" />
              </radialGradient>
              <filter id={`${uid}-p-shadow`} x="-20%" y="-15%" width="140%" height="145%">
                <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="#9f1239" floodOpacity="0.28" />
              </filter>
            </defs>
            <g filter={`url(#${uid}-p-shadow)`}>
              {/* Back smaller clay heart */}
              <path
                d="M44 12c-3.1 0-5.6 1.8-6.8 4.2C36 13.8 33.5 12 30.4 12c-4.3 0-7.4 3.4-7.4 7.7 0 6.6 8.8 11.7 13.3 15.1.5.4 1.3.4 1.8 0 4.5-3.4 13.3-8.5 13.3-15.1 0-4.3-3.1-7.7-7.4-7.7z"
                fill={`url(#${uid}-p-sub)`}
              />
              <ellipse cx="32.5" cy="17.5" rx="3" ry="1.6" transform="rotate(-25 32.5 17.5)" fill="#fff" fillOpacity="0.55" />
              {/* Front larger clay heart */}
              <path
                d="M36.5 23c-3.9 0-7 2.2-8.5 5.2C26.5 25.2 23.4 23 19.5 23 14.1 23 10 27.3 10 32.8c0 8.6 11.4 15.1 17 19.5.6.5 1.5.5 2.1 0 5.6-4.4 16.9-10.9 16.9-19.5 0-5.5-4.1-9.8-9.5-9.8z"
                fill={`url(#${uid}-p-main)`}
              />
              {/* Glossy clay highlight */}
              <ellipse cx="19" cy="30" rx="4.2" ry="2.2" transform="rotate(-28 19 30)" fill="#fff" fillOpacity="0.62" />
              <circle cx="24" cy="27.5" r="1.4" fill="#fff" fillOpacity="0.45" />
            </g>
          </svg>
        );

      case 'birthday':
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id={`${uid}-b-base`} x1="16" y1="30" x2="48" y2="54" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="55%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id={`${uid}-b-icing`} x1="14" y1="24" x2="50" y2="40" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fff1f2" />
                <stop offset="55%" stopColor="#fda4af" />
                <stop offset="100%" stopColor="#f43f5e" />
              </linearGradient>
              <radialGradient id={`${uid}-b-flame`} cx="45%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="55%" stopColor="#facc15" />
                <stop offset="100%" stopColor="#ea580c" />
              </radialGradient>
              <filter id={`${uid}-b-shadow`} x="-20%" y="-15%" width="140%" height="145%">
                <feDropShadow dx="0" dy="6" stdDeviation="3.8" floodColor="#92400e" floodOpacity="0.25" />
              </filter>
            </defs>
            <g filter={`url(#${uid}-b-shadow)`}>
              {/* Plate */}
              <ellipse cx="32" cy="53" rx="22" ry="4.5" fill="#fef3c7" stroke="#fde68a" strokeWidth="1.5" />
              {/* Cake body */}
              <rect x="13" y="29" width="38" height="22" rx="9" fill={`url(#${uid}-b-base)`} />
              {/* Frosted clay icing */}
              <path
                d="M13 33c0-4.4 3.6-8 8-8h22c4.4 0 8 3.6 8 8v3c0 2.5-2 4.5-4.5 4.5-2 0-3.2-1.8-5.2-1.8s-3.1 2.3-5.3 2.3-3.2-2.3-5.2-2.3-3.1 2.3-5.3 2.3-3.2-1.8-5.2-1.8-2.8-1.5-2.8-3.8v-2.4z"
                fill={`url(#${uid}-b-icing)`}
              />
              {/* Specular highlight on icing */}
              <rect x="18" y="27.5" width="16" height="3" rx="1.5" fill="#fff" fillOpacity="0.6" />
              {/* Candles */}
              <rect x="22" y="16" width="4.5" height="11" rx="2.2" fill="#93c5fd" />
              <rect x="30" y="14" width="4.5" height="13" rx="2.2" fill="#f9a8d4" />
              <rect x="38" y="16" width="4.5" height="11" rx="2.2" fill="#a7f3d0" />
              {/* Flames */}
              <path d="M24.2 8.5c1.6 2 2.4 3.5 2.4 4.8a2.4 2.4 0 1 1-4.8 0c0-1.3.8-2.8 2.4-4.8z" fill={`url(#${uid}-b-flame)`} />
              <path d="M32.2 6.5c1.7 2.2 2.6 3.7 2.6 5.1a2.6 2.6 0 1 1-5.2 0c0-1.4.9-2.9 2.6-5.1z" fill={`url(#${uid}-b-flame)`} />
              <path d="M40.2 8.5c1.6 2 2.4 3.5 2.4 4.8a2.4 2.4 0 1 1-4.8 0c0-1.3.8-2.8 2.4-4.8z" fill={`url(#${uid}-b-flame)`} />
            </g>
          </svg>
        );

      case 'anniversary':
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id={`${uid}-a-gold`} x1="16" y1="14" x2="48" y2="52" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="50%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id={`${uid}-a-rose`} x1="20" y1="14" x2="44" y2="48" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ffe4e6" />
                <stop offset="55%" stopColor="#fda4af" />
                <stop offset="100%" stopColor="#e11d48" />
              </linearGradient>
              <filter id={`${uid}-a-shadow`} x="-20%" y="-15%" width="140%" height="145%">
                <feDropShadow dx="0" dy="6" stdDeviation="3.8" floodColor="#92400e" floodOpacity="0.24" />
              </filter>
            </defs>
            <g filter={`url(#${uid}-a-shadow)`}>
              {/* Left tilted flute */}
              <g transform="rotate(-14 23 34)">
                <path d="M16 14h14l-1.6 15a5.4 5.4 0 0 1-5.4 4.8 5.4 5.4 0 0 1-5.4-4.8L16 14z" fill={`url(#${uid}-a-gold)`} />
                <rect x="21.5" y="33" width="3" height="14" rx="1.5" fill="#fcd34d" />
                <rect x="16" y="46" width="14" height="4" rx="2" fill="#f59e0b" />
                <rect x="18.5" y="17" width="3" height="10" rx="1.5" fill="#fff" fillOpacity="0.55" />
              </g>
              {/* Right tilted flute */}
              <g transform="rotate(14 41 34)">
                <path d="M34 14h14l-1.6 15a5.4 5.4 0 0 1-5.4 4.8 5.4 5.4 0 0 1-5.4-4.8L34 14z" fill={`url(#${uid}-a-rose)`} />
                <rect x="39.5" y="33" width="3" height="14" rx="1.5" fill="#fda4af" />
                <rect x="34" y="46" width="14" height="4" rx="2" fill="#f43f5e" />
                <rect x="36.5" y="17" width="3" height="10" rx="1.5" fill="#fff" fillOpacity="0.55" />
              </g>
              {/* Clink clay sparkle */}
              <path d="M32 6l1.5 3.6L37 11l-3.5 1.4L32 16l-1.5-3.6L27 11l3.5-1.4L32 6z" fill="#fef08a" />
            </g>
          </svg>
        );

      case 'emotional-apology':
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id={`${uid}-e-env`} x1="10" y1="16" x2="54" y2="50" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#f8fafc" />
                <stop offset="60%" stopColor="#e2e8f0" />
                <stop offset="100%" stopColor="#cbd5e1" />
              </linearGradient>
              <radialGradient id={`${uid}-e-seal`} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#fda4af" />
                <stop offset="60%" stopColor="#f43f5e" />
                <stop offset="100%" stopColor="#be123c" />
              </radialGradient>
              <filter id={`${uid}-e-shadow`} x="-20%" y="-15%" width="140%" height="145%">
                <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="#475569" floodOpacity="0.25" />
              </filter>
            </defs>
            <g filter={`url(#${uid}-e-shadow)`}>
              {/* Puffy clay envelope */}
              <rect x="9" y="16" width="46" height="33" rx="10" fill={`url(#${uid}-e-env)`} />
              <path d="M12 18l17.6 13.8a4 4 0 0 0 4.8 0L52 18" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" fill="#fff" fillOpacity="0.45" />
              <rect x="13" y="18.5" width="18" height="2.8" rx="1.4" fill="#fff" fillOpacity="0.7" />
              {/* Rose clay heart wax seal */}
              <circle cx="32" cy="34" r="10" fill={`url(#${uid}-e-seal)`} />
              <path
                d="M35.2 29.8c-1.3 0-2.4.8-3.2 1.8-.8-1-1.9-1.8-3.2-1.8-2 0-3.5 1.6-3.5 3.6 0 3.2 4.2 5.7 6.3 7.3.2.2.6.2.8 0 2.1-1.6 6.3-4.1 6.3-7.3 0-2-1.5-3.6-3.5-3.6z"
                fill="#fff1f2"
              />
            </g>
          </svg>
        );

      case 'i-miss-you':
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <defs>
              <radialGradient id={`${uid}-m-moon`} cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#c7d2fe" />
                <stop offset="55%" stopColor="#818cf8" />
                <stop offset="100%" stopColor="#4338ca" />
              </radialGradient>
              <radialGradient id={`${uid}-m-star`} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="60%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#d97706" />
              </radialGradient>
              <filter id={`${uid}-m-shadow`} x="-20%" y="-15%" width="140%" height="145%">
                <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="#312e81" floodOpacity="0.3" />
              </filter>
            </defs>
            <g filter={`url(#${uid}-m-shadow)`}>
              {/* Sculpted crescent clay moon */}
              <path
                d="M36 11c-10.8 0-19.5 8.7-19.5 19.5S25.2 50 36 50c4.8 0 9.2-1.7 12.6-4.6-8.4-.7-15-7.7-15-16.3 0-6.8 4.1-12.7 10-15.2A19.4 19.4 0 0 0 36 11z"
                fill={`url(#${uid}-m-moon)`}
              />
              <ellipse cx="24" cy="23" rx="3.4" ry="1.8" transform="rotate(-35 24 23)" fill="#fff" fillOpacity="0.55" />
              {/* Puffy golden clay star */}
              <path
                d="M45 17l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7L45 17z"
                fill={`url(#${uid}-m-star)`}
                stroke="#fef08a"
                strokeWidth="1"
                strokeLinejoin="round"
              />
              <circle cx="17" cy="44" r="2.6" fill="#fbcfe8" />
            </g>
          </svg>
        );

      default:
        return (
          <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id={`${uid}-d-box`} x1="14" y1="22" x2="50" y2="52" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fbcfe8" />
                <stop offset="55%" stopColor="#ec4899" />
                <stop offset="100%" stopColor="#be185d" />
              </linearGradient>
              <filter id={`${uid}-d-shadow`} x="-20%" y="-15%" width="140%" height="145%">
                <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#9d174d" floodOpacity="0.24" />
              </filter>
            </defs>
            <g filter={`url(#${uid}-d-shadow)`}>
              <rect x="13" y="24" width="38" height="27" rx="8" fill={`url(#${uid}-d-box)`} />
              <rect x="11" y="19" width="42" height="9" rx="4.5" fill="#f472b6" />
              <rect x="29" y="19" width="6" height="32" rx="2" fill="#fff1f2" />
              <circle cx="26" cy="15" r="4.5" fill="#fbcfe8" />
              <circle cx="38" cy="15" r="4.5" fill="#fbcfe8" />
            </g>
          </svg>
        );
    }
  };

  return (
    <span className={`lc-clay-icon ${className}`.trim()} style={wrapperStyle} aria-hidden="true">
      {renderSvg()}
    </span>
  );
}

/**
 * Compact claymorphism UI icons (Preview, Sparkle/Personalize, Search)
 * to replace OS emojis inside template catalog controls.
 */
export function ClayActionIcon({ name, size = 16, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const style = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: size,
    height: size,
    flexShrink: 0,
  };

  if (name === 'preview') {
    return (
      <span className={className} style={style} aria-hidden="true">
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <defs>
            <linearGradient id={`${uid}-eye`} x1="3" y1="6" x2="21" y2="18" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="100%" stopColor="#be123c" />
            </linearGradient>
          </defs>
          <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" fill={`url(#${uid}-eye)`} fillOpacity="0.22" stroke={`url(#${uid}-eye)`} strokeWidth="2" />
          <circle cx="12" cy="12" r="3.2" fill={`url(#${uid}-eye)`} />
          <circle cx="11" cy="11" r="1" fill="#fff" />
        </svg>
      </span>
    );
  }

  if (name === 'sparkle') {
    return (
      <span className={className} style={style} aria-hidden="true">
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <defs>
            <radialGradient id={`${uid}-spk`} cx="35%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="100%" stopColor="#fbbf24" />
            </radialGradient>
          </defs>
          <path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2L12 2.5z" fill={`url(#${uid}-spk)`} />
        </svg>
      </span>
    );
  }

  return (
    <span className={className} style={style} aria-hidden="true">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle cx="11" cy="11" r="6.5" fill="#fce7f3" stroke="#db2777" strokeWidth="2.2" />
        <path d="M16 16l4.2 4.2" stroke="#db2777" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </span>
  );
}
