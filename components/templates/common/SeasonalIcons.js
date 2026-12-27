'use client';

import React from 'react';

/**
 * In-house inline SVG icon set for New Year Wishes & Valentine's Week pack.
 * Drawn locally — zero external stock assets or emoji-as-image assets (§9).
 */
export default function SeasonalIcon({ name = 'valentine-heart', size = 36, color = 'currentColor', accent = '#fbbf24', className = '', style = {} }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 48 48',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    className,
    style,
    'aria-hidden': true,
  };

  switch (name) {
    case 'rose':
      return (
        <svg {...common}>
          <path d="M24 27V42" stroke="#15803d" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 34C20 34 17 31 17 28C20.5 28 23 30 24 34Z" fill="#16a34a" />
          <path d="M24 36C28 36 31 33 31 30C27.5 30 25 32 24 36Z" fill="#15803d" />
          <circle cx="24" cy="18" r="10" fill={color} />
          <path d="M18 16C19.5 11.5 28.5 11.5 30 16C30 21 26.5 24 24 24C21.5 24 18 21 18 16Z" fill="#ffffff" fillOpacity="0.24" />
          <path d="M21 17C22 14.5 26 14.5 27 17" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'ring':
      return (
        <svg {...common}>
          <path d="M24 7L30 13L24 19L18 13L24 7Z" fill={accent} stroke="#ffffff" strokeWidth="1.2" />
          <circle cx="24" cy="29" r="11" stroke={color} strokeWidth="4" />
          <path d="M20 19L24 17L28 19" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'chocolate':
      return (
        <svg {...common}>
          <rect x="10" y="8" width="28" height="32" rx="5" fill={color} />
          <rect x="14" y="12" width="8" height="7" rx="1.5" fill="#ffffff" fillOpacity="0.18" />
          <rect x="26" y="12" width="8" height="7" rx="1.5" fill="#ffffff" fillOpacity="0.18" />
          <rect x="14" y="22" width="8" height="7" rx="1.5" fill="#ffffff" fillOpacity="0.18" />
          <rect x="26" y="22" width="8" height="7" rx="1.5" fill="#ffffff" fillOpacity="0.18" />
          <path d="M8 28L40 24V40C40 41.66 38.66 43 37 43H11C9.34 43 8 41.66 8 40V28Z" fill={accent} />
        </svg>
      );

    case 'teddy':
      return (
        <svg {...common}>
          <circle cx="14" cy="14" r="5" fill={accent} />
          <circle cx="34" cy="14" r="5" fill={accent} />
          <circle cx="24" cy="24" r="13" fill={color} />
          <ellipse cx="24" cy="28" rx="6" ry="4.5" fill="#fff7ed" />
          <circle cx="19" cy="22" r="2" fill="#27272a" />
          <circle cx="29" cy="22" r="2" fill="#27272a" />
          <ellipse cx="24" cy="26.5" rx="2.2" ry="1.6" fill="#451a03" />
          <path d="M21 30C22.5 31.5 25.5 31.5 27 30" stroke="#451a03" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'seal':
      return (
        <svg {...common}>
          <path d="M19 31L15 42L24 38L33 42L29 31" fill={accent} />
          <circle cx="24" cy="21" r="13" fill={color} />
          <circle cx="24" cy="21" r="9.5" stroke="#ffffff" strokeWidth="1.6" strokeDasharray="3 2.5" strokeOpacity="0.7" />
          <path d="M19.5 21.5L22.5 24.5L28.5 18" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'hug':
      return (
        <svg {...common}>
          <circle cx="24" cy="22" r="11" fill={color} fillOpacity="0.2" />
          <path d="M11 25C11 19 16 14 24 14C32 14 37 19 37 25C37 33 24 40 24 40C24 40 11 33 11 25Z" fill={color} />
          <path d="M16 25C19 29 29 29 32 25" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="19" cy="21" r="1.6" fill="#ffffff" />
          <circle cx="29" cy="21" r="1.6" fill="#ffffff" />
        </svg>
      );

    case 'kiss-heart':
      return (
        <svg {...common}>
          <path d="M24 39C24 39 9 29.8 9 18.8C9 13.5 13.2 9.5 18.2 9.5C21.1 9.5 23.1 11 24 12.7C24.9 11 26.9 9.5 29.8 9.5C34.8 9.5 39 13.5 39 18.8C39 29.8 24 39 24 39Z" fill={color} />
          <path d="M34 11L35.2 13.8L38 15L35.2 16.2L34 19L32.8 16.2L30 15L32.8 13.8L34 11Z" fill={accent} />
        </svg>
      );

    case 'fireworks':
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="4" fill={color} />
          <path d="M24 6V14M24 34V42M6 24H14M34 24H42" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M11.5 11.5L17 17M31 31L36.5 36.5M36.5 11.5L31 17M17 31L11.5 36.5" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="4" r="1.6" fill="#ffffff" />
          <circle cx="43" cy="24" r="1.6" fill="#ffffff" />
          <circle cx="5" cy="24" r="1.6" fill="#ffffff" />
        </svg>
      );

    case 'valentine-heart':
    default:
      return (
        <svg {...common}>
          <path d="M24 40C24 40 8 30.2 8 18.5C8 12.7 12.6 8 18.3 8C21.5 8 23.4 9.7 24 11.2C24.6 9.7 26.5 8 29.7 8C35.4 8 40 12.7 40 18.5C40 30.2 24 40 24 40Z" fill={color} />
          <path d="M14.5 18C14.5 15.2 16.8 13 19.6 13" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.65" />
          <circle cx="33" cy="14" r="2.2" fill={accent} />
        </svg>
      );
  }
}
