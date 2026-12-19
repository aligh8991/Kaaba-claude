import { useEffect, useState } from 'react';
import { eventBus } from '../core/eventBus';
import { useI18n } from '../i18n/I18nProvider';

/** Shown while the view has been dragged away from the character. */
export function RecenterButton() {
  const { t } = useI18n();
  const [detached, setDetached] = useState(false);

  useEffect(() => eventBus.on('camera:detached', setDetached), []);

  if (!detached) return null;
  return (
    <button type="button" className="btn btn--small recenter-btn" onClick={() => eventBus.emit('camera:recenter', null)}>
      {t('world.recenter')}
    </button>
  );
}
