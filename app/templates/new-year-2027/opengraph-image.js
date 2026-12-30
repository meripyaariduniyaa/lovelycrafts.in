import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'My 2027 Begins With You — LovelyCrafts New Year Gift';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(160deg, #3b1442 0%, #1d0924 60%, #110416 100%)',
          color: '#fdf2f8',
          padding: '60px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontSize: 22,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: '#fde68a',
            marginBottom: 24,
          }}
        >
          New Year 2027 · Flat ₹99
        </div>
        <div
          style={{
            fontSize: 68,
            fontWeight: 700,
            color: '#fcd34d',
            lineHeight: 1.1,
            marginBottom: 22,
          }}
        >
          My 2027 Begins With You
        </div>
        <div style={{ fontSize: 28, color: '#fce7f3', maxWidth: 820 }}>
          Personalised wishes, promises &amp; photos — shared instantly on WhatsApp
        </div>
        <div style={{ fontSize: 22, color: '#f9a8d4', marginTop: 48 }}>
          LovelyCrafts.in
        </div>
      </div>
    ),
    { ...size }
  );
}
