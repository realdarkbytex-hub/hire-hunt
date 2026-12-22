'use client';
import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    try { setDismissed(localStorage.getItem('hirehunt_install_dismissed') === '1'); } catch { setDismissed(false); }
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as BeforeInstallPromptEvent); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);
  if (!deferred || dismissed) return null;
  return (
    <div className="fixed bottom-[calc(140px+env(safe-area-inset-bottom))] md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 rounded-[14px] bg-[var(--color-emerald-deep)] text-white p-4 shadow-xl flex items-center gap-3 max-w-sm ml-auto">
      <div className="flex-1 min-w-0">
        <p className="font-display font-bold text-sm">Install HireHunt</p>
        <p className="text-[12px] text-[var(--color-emerald-pale)]">Jobs, alerts and tracker on your home screen.</p>
      </div>
      <button className="min-h-[44px] px-4 rounded-[10px] bg-[var(--color-emerald-mint)] text-[var(--color-emerald-base)] font-bold text-sm inline-flex items-center gap-1.5"
        onClick={async () => { await deferred.prompt(); await deferred.userChoice; setDeferred(null); }}>
        <Download className="h-4 w-4" /> Install
      </button>
      <button aria-label="Dismiss install prompt" className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[8px] hover:bg-white/10"
        onClick={() => { setDismissed(true); try { localStorage.setItem('hirehunt_install_dismissed', '1'); } catch { /* ignore */ } }}>
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
