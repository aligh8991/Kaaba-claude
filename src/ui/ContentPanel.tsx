import { useEffect, useRef, useState } from 'react';
import { eventBus, type ContentRequest } from '../core/eventBus';
import { useI18n } from '../i18n/I18nProvider';

/** A full-width panel for books, articles and other educational content (placeholder text for now). */
export function ContentPanel() {
  const { t } = useI18n();
  const [content, setContent] = useState<ContentRequest | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => eventBus.on('content:open', setContent), []);
  useEffect(() => {
    if (!content) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setContent(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [content]);

  if (!content) return null;
  return (
    <div className="overlay" onClick={() => setContent(null)}>
      <section className="panel" role="dialog" aria-modal="true" aria-labelledby="content-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="content-title" className="panel__title">
          {t(content.titleKey)}
        </h2>
        <p>{t(content.bodyKey)}</p>
        <button ref={closeRef} type="button" className="btn btn--primary" onClick={() => setContent(null)}>
          {t('content.close')}
        </button>
      </section>
    </div>
  );
}
