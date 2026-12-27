import { audioEngine } from '../audio/AudioEngine';
import { useI18n } from '../i18n/I18nProvider';
import { GeometricStar } from './GeometricStar';

interface Props {
  onStart: () => void;
  onChangeCharacter: () => void;
  onOpenSettings: () => void;
}

export function MenuScreen({ onStart, onChangeCharacter, onOpenSettings }: Props) {
  const { t } = useI18n();
  return (
    <main className="screen screen--center">
      <GeometricStar size={132} />
      <h1 className="title">{t('app.title')}</h1>
      <p className="tagline">{t('app.tagline')}</p>
      <div className="actions">
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => {
            audioEngine.start(); // browsers only allow sound after a tap
            onStart();
          }}
        >
          {t('menu.start')}
        </button>
        <button type="button" className="btn" onClick={onChangeCharacter}>
          {t('menu.character')}
        </button>
        <button type="button" className="btn" onClick={onOpenSettings}>
          {t('menu.settings')}
        </button>
      </div>
    </main>
  );
}
