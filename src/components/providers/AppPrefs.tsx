'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { LANG_KEY, THEME_KEY, resolveLang, resolveTheme, t, type LabelKey, type Lang, type Theme } from '@/lib/prefs';

interface Prefs { theme: Theme; lang: Lang; toggleTheme: () => void; toggleLang: () => void; tr: (k: LabelKey) => string; }
const Ctx = createContext<Prefs>({ theme: 'light', lang: 'en', toggleTheme: () => {}, toggleLang: () => {}, tr: (k) => t('en', k) });
export const usePrefs = () => useContext(Ctx);

/** Inline pre-paint script: stored/OS theme + lang before first paint, no flash. */
export const PREFS_INIT_SCRIPT = `(function(){try{var th=localStorage.getItem('${THEME_KEY}');var dark=th==='dark'||(th!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=dark?'dark':'light';document.documentElement.lang=localStorage.getItem('${LANG_KEY}')==='hi'?'hi':'en-IN';}catch(e){}})();`;

export function AppPrefsProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');
  const [lang, setLang] = useState<Lang>('en');
  // Until storage is read, state holds SSR defaults. Applying them would
  // overwrite the pre-paint script's dark theme for a frame (flash).
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      setTheme(resolveTheme(localStorage.getItem(THEME_KEY), matchMedia('(prefers-color-scheme: dark)').matches));
      setLang(resolveLang(localStorage.getItem(LANG_KEY)));
      setReady(true);
    };
    sync();
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onOs = () => { if (!localStorage.getItem(THEME_KEY)) sync(); };
    mq.addEventListener('change', onOs);
    return () => mq.removeEventListener('change', onOs);
  }, []);

  useEffect(() => { if (ready) document.documentElement.dataset.theme = theme; }, [theme, ready]);
  useEffect(() => { if (ready) document.documentElement.lang = lang === 'hi' ? 'hi' : 'en-IN'; }, [lang, ready]);

  const toggleTheme = useCallback(() => setTheme((cur) => {
    const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : document.documentElement.dataset.theme === 'light' ? 'light' : cur;
    const next = current === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
    return next;
  }), []);
  const toggleLang = useCallback(() => setLang((cur) => {
    const current = document.documentElement.lang === 'hi' ? 'hi' : document.documentElement.lang ? 'en' : cur;
    const next = current === 'hi' ? 'en' : 'hi';
    try { localStorage.setItem(LANG_KEY, next); } catch { /* ignore */ }
    return next;
  }), []);
  const tr = useCallback((k: LabelKey) => t(lang, k), [lang]);

  return <Ctx.Provider value={{ theme, lang, toggleTheme, toggleLang, tr }}>{children}</Ctx.Provider>;
}
