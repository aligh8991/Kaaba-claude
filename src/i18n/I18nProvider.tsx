import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MESSAGES, detectLocale, localeInfo, type Direction, type Locale } from './config';
import type { MessageKey } from './locales/en';
import { loadSettings, saveSettings } from '../settings/storage';

interface I18nValue {
  locale: Locale;
  dir: Direction;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => loadSettings().locale ?? detectLocale());
  const dir = localeInfo(locale).dir;

  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = dir;
    document.title = MESSAGES[locale]['app.title'];
  }, [locale, dir]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    saveSettings({ ...loadSettings(), locale: next });
  }, []);

  const value = useMemo<I18nValue>(
    () => ({ locale, dir, setLocale, t: (key) => MESSAGES[locale][key] }),
    [locale, dir, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
