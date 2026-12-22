import type { Metadata } from 'next';
import { seoMetadata } from '@/lib/phase5';
import { PageShell } from '@/components/phase5/JobMiniList';
import { ChannelFollow } from '@/components/channels/ChannelFollow';
import { ScamCheckerClient } from './ScamCheckerClient';

export const metadata: Metadata = seoMetadata(
  'Job Scam Checker — Risk Signals',
  'Paste a job post or WhatsApp forward and see risk signals: fee asks, WhatsApp-only contact, unrealistic salary, no company domain, urgency and document asks. Local check, no sign-in, signals only — never a fake/genuine verdict.',
  '/scam-checker',
);

export default function ScamCheckerPage() {
  return (
    <PageShell
      title="Job scam checker"
      sub="Koi job post shak wala lag raha hai? Yahan paste karo — hum risk signals dikhayenge (paise mangna, sirf WhatsApp contact, hadd se zyada salary, company domain na hona, jaldi ka pressure, documents mangna) aur verify karne ki checklist denge."
    >
      <ScamCheckerClient />
      <div className="mt-6">
        <ChannelFollow />
      </div>
    </PageShell>
  );
}
