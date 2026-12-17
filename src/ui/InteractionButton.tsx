import { useEffect, useState } from 'react';
import { eventBus, type InteractionPrompt } from '../core/eventBus';
import { useI18n } from '../i18n/I18nProvider';

/** The contextual button that appears next to something the player can use. Nothing triggers automatically. */
export function InteractionButton() {
  const { t } = useI18n();
  const [prompt, setPrompt] = useState<InteractionPrompt | null>(null);

  useEffect(() => eventBus.on('interaction:available', setPrompt), []);

  if (!prompt) return null;
  const label = t(prompt.labelKey).replace('{name}', prompt.nameKey ? t(prompt.nameKey) : '');
  return (
    <button type="button" className="btn btn--primary interact-btn" onClick={() => eventBus.emit('interaction:activate', null)}>
      {label}
    </button>
  );
}
