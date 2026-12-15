import { useI18n } from '../i18n/I18nProvider';
import { useMediaQuery } from './useMediaQuery';

/** Landscape phones are unsupported: cover the app with a clear notice (desktop windows are unaffected). */
export function OrientationNotice() {
  const { t } = useI18n();
  const blocked = useMediaQuery('(orientation: landscape) and (max-height: 520px)');
  if (!blocked) return null;
  return (
    <div className="orientation" role="alert">
      <h2>{t('orientation.title')}</h2>
      <p>{t('orientation.body')}</p>
    </div>
  );
}
