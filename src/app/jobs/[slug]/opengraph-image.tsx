import { ImageResponse } from 'next/og';
import { resolveJobDetailBySlug } from '@/lib/jobs/repository';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Job on HireHunt';

/** Per-job share card (WhatsApp/LinkedIn preview) — real title/company/location only. */
export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const resolved = await resolveJobDetailBySlug(slug).catch(() => null);
  const job = resolved?.job;
  const title = job?.title ?? 'Jobs on HireHunt';
  const sub = job ? `${job.company} · ${job.location}` : 'Every profession. Fresher first.';
  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
        justifyContent: 'center', padding: 72, background: 'linear-gradient(145deg,#071D16,#0E3B2E)',
        color: '#FFFFFF', fontFamily: 'sans-serif',
      }}>
        <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, color: '#5EBE97' }}>HireHunt</div>
        <div style={{ display: 'flex', marginTop: 28, fontSize: 62, fontWeight: 700, lineHeight: 1.15 }}>{title}</div>
        <div style={{ display: 'flex', marginTop: 22, fontSize: 36, color: '#D6F7E8' }}>{sub}</div>
        <div style={{ display: 'flex', marginTop: 40, fontSize: 28, color: '#5EBE97' }}>Every profession. Fresher first.</div>
      </div>
    ),
    size,
  );
}
