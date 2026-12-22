import { MessageCircle, Send } from 'lucide-react';
import { getChannelLinks, type ChannelLinks } from '@/lib/channels';

/**
 * WhatsApp/Telegram follow section. Renders nothing until a real channel
 * URL is set in env (NEXT_PUBLIC_WHATSAPP_CHANNEL_URL /
 * NEXT_PUBLIC_TELEGRAM_CHANNEL_URL) — never a placeholder link.
 */
export function ChannelFollow({ links = getChannelLinks(), compact = false }: { links?: ChannelLinks; compact?: boolean }) {
  if (!links.whatsapp && !links.telegram) return null;
  const btn =
    'inline-flex items-center gap-2 min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-emerald-mid)] hover:text-[var(--color-primary)] transition-colors';
  return (
    <section aria-label="Daily jobs on WhatsApp and Telegram" className={compact ? 'mt-8 max-w-xl' : 'rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm'}>
      <h2 className="font-display font-bold text-base text-[var(--color-heading)]">Roz ki jobs, seedha phone par</h2>
      <p className="mt-1 text-sm text-[var(--color-ink-secondary)]">
        Follow the HireHunt channel for a daily fresher-jobs post. Free hai, aur HireHunt kabhi job ke paise nahi mangta.
      </p>
      <div className="mt-3 flex flex-wrap gap-2.5">
        {links.whatsapp && (
          <a href={links.whatsapp} target="_blank" rel="noopener noreferrer" className={btn}>
            <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp channel
          </a>
        )}
        {links.telegram && (
          <a href={links.telegram} target="_blank" rel="noopener noreferrer" className={btn}>
            <Send className="h-4 w-4" aria-hidden="true" /> Telegram channel
          </a>
        )}
      </div>
    </section>
  );
}
