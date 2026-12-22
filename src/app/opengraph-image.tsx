import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'HireHunt — Every Profession, Fresher First';

/** Site-wide share card (WhatsApp/LinkedIn preview) as PNG, not SVG. */
export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
        justifyContent: 'center', padding: 72, background: 'linear-gradient(145deg,#071D16,#0E3B2E)',
        color: '#FFFFFF', fontFamily: 'sans-serif',
      }}>
        <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, color: '#5EBE97' }}>HireHunt</div>
        <div style={{ display: 'flex', marginTop: 28, fontSize: 64, fontWeight: 700, lineHeight: 1.15 }}>
          Every profession. Fresher first.
        </div>
        <div style={{ display: 'flex', marginTop: 22, fontSize: 36, color: '#D6F7E8' }}>
          Real jobs across India, direct apply links.
        </div>
      </div>
    ),
    size,
  );
}
