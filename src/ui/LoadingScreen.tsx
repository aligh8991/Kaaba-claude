import { useI18n } from '../i18n/I18nProvider';
import { GeometricStar } from './GeometricStar';

export function LoadingScreen() {
  const { t } = useI18n();
  return (
    <main className="screen screen--center" aria-busy="true">
      <GeometricStar />
      <p className="loading-text" role="status">
        {t('loading.message')}
      </p>
    </main>
  );
}
