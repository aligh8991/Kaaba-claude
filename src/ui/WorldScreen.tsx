import { PhaserGame } from '../game/PhaserGame';
import { WORLD_IS_PROVISIONAL } from '../game/world/worldData';
import { ContentPanel } from './ContentPanel';
import { InteractionButton } from './InteractionButton';
import { RecenterButton } from './RecenterButton';
import { TimeToggle } from './TimeToggle';
import { useI18n } from '../i18n/I18nProvider';

interface Props {
  onBack: () => void;
  onOpenSettings: () => void;
}

export function WorldScreen({ onBack, onOpenSettings }: Props) {
  const { t } = useI18n();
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
      <TimeToggle />
      <RecenterButton />
      <InteractionButton />
      <ContentPanel />
      <div className="notice">
        <p>{t('world.hint')}</p>
        {WORLD_IS_PROVISIONAL && <p>{t('world.provisional')}</p>}
      </div>
    </main>
  );
}
