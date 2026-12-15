import { useEffect, useRef } from 'react';
import { LOCALES } from '../i18n/config';
import { useI18n } from '../i18n/I18nProvider';

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const { t, locale, setLocale } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="overlay" onClick={onClose}>
      <section
        className="panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="settings-title" className="panel__title">
          {t('settings.title')}
        </h2>
        <div role="radiogroup" aria-label={t('settings.language')} className="choice-group">
          <p className="choice-group__label">{t('settings.language')}</p>
          {LOCALES.map((l) => (
            <button
              key={l.code}
              type="button"
              role="radio"
              aria-checked={locale === l.code}
              lang={l.code}
              dir={l.dir}
              className={`choice ${locale === l.code ? 'choice--on' : ''}`}
              onClick={() => setLocale(l.code)}
            >
              {l.nativeName}
            </button>
          ))}
        </div>
        <button ref={closeRef} type="button" className="btn btn--primary" onClick={onClose}>
          {t('settings.close')}
        </button>
      </section>
    </div>
  );
}
