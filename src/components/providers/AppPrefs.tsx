'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { LANG_KEY, THEME_KEY, resolveLang, resolveTheme, t, tf, type LabelKey, type Lang, type Theme } from '@/lib/prefs';

interface Prefs { theme: Theme; lang: Lang; toggleTheme: () => void; toggleLang: () => void; tr: (k: LabelKey) => string; trf: (k: LabelKey, vars?: Record<string, string | number>) => string; }
const Ctx = createContext<Prefs>({ theme: 'light', lang: 'en', toggleTheme: () => {}, toggleLang: () => {}, tr: (k) => t('en', k), trf: (k, v) => tf('en', k, v) });
/** Localized label for server components (footer, static pages): renders en until prefs load, then the stored language. */
export function Tr({ k, vars }: { k: LabelKey; vars?: Record<string, string | number> }) {
  const { trf } = usePrefs();
  return <>{trf(k, vars)}</>;
}
export const usePrefs = () => useContext(Ctx);

/** Inline pre-paint script: stored theme (light default) + lang before first paint, no flash. */
export const PREFS_INIT_SCRIPT = `(function(){try{document.documentElement.dataset.theme=localStorage.getItem('${THEME_KEY}')==='dark'?'dark':'light';document.documentElement.lang=localStorage.getItem('${LANG_KEY}')==='hi'?'hi':'en-IN';}catch(e){}})();`;

export function AppPrefsProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');
  const [lang, setLang] = useState<Lang>('en');
  // Until storage is read, state holds the light default. Applying it would
  // overwrite a stored dark theme from the pre-paint script for a frame.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setTheme(resolveTheme(localStorage.getItem(THEME_KEY)));
    setLang(resolveLang(localStorage.getItem(LANG_KEY)));
    setReady(true);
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
  const trf = useCallback((k: LabelKey, vars?: Record<string, string | number>) => tf(lang, k, vars), [lang]);

  return <Ctx.Provider value={{ theme, lang, toggleTheme, toggleLang, tr, trf }}>{children}</Ctx.Provider>;
}
