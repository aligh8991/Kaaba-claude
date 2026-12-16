import { useEffect, useState } from 'react';
import { eventBus, type CameraMode } from '../core/eventBus';
import { PhaserGame } from '../game/PhaserGame';
import { WORLD_IS_PROVISIONAL } from '../game/world/worldData';
import { useI18n } from '../i18n/I18nProvider';

interface Props {
  onBack: () => void;
  onOpenSettings: () => void;
}

export function WorldScreen({ onBack, onOpenSettings }: Props) {
  const { t } = useI18n();
  const [cameraMode, setCameraMode] = useState<CameraMode>('navigation');

  useEffect(() => eventBus.on('camera:mode', setCameraMode), []);

  return (
    <main className="screen screen--world">
      <PhaserGame />
      <header className="topbar">
        <button type="button" className="btn btn--small" onClick={onBack}>
          {t('world.back')}
        </button>
        <button type="button" className="btn btn--small" onClick={onOpenSettings}>
          {t('world.settings')}
        </button>
      </header>
      <button type="button" className="btn btn--small camera-btn" onClick={() => eventBus.emit('camera:toggle', null)}>
        {cameraMode === 'navigation' ? t('world.zoomIn') : t('world.zoomOut')}
      </button>
      <div className="notice">
        <p>{t('world.hint')}</p>
        {WORLD_IS_PROVISIONAL && <p>{t('world.provisional')}</p>}
      </div>
    </main>
  );
}
