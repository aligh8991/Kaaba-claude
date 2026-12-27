import { useEffect, useRef, useState } from 'react';
import { AUDIO_CATEGORIES, type AudioCategory, type AudioSettings } from '../audio/audioSettings';
import { audioEngine } from '../audio/AudioEngine';
import { loadSettings, saveSettings } from '../settings/storage';
import { LOCALES } from '../i18n/config';
import { useI18n } from '../i18n/I18nProvider';

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const { t, locale, setLocale } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [audio, setAudio] = useState<AudioSettings>(() => loadSettings().audio);

  const changeAudio = (category: AudioCategory, change: Partial<AudioSettings[AudioCategory]>) => {
    const next = { ...audio, [category]: { ...audio[category], ...change } };
    setAudio(next);
    saveSettings({ ...loadSettings(), audio: next });
    audioEngine.setSettings(next);
  };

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
        <div className="choice-group">
          <p className="choice-group__label">{t('settings.sound')}</p>
          {AUDIO_CATEGORIES.map((category) => {
            const label = t(`audio.${category}` as const);
            const { volume, muted } = audio[category];
            return (
              <div key={category} className="sound-row">
                <span className="sound-row__label">{label}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(volume * 100)}
                  aria-label={label}
                  disabled={muted}
                  onChange={(e) => changeAudio(category, { volume: Number(e.target.value) / 100 })}
                />
                <button
                  type="button"
                  className={`choice sound-row__toggle ${muted ? '' : 'choice--on'}`}
                  aria-pressed={!muted}
                  aria-label={`${label}: ${t(muted ? 'audio.off' : 'audio.on')}`}
                  onClick={() => changeAudio(category, { muted: !muted })}
                >
                  {t(muted ? 'audio.off' : 'audio.on')}
                </button>
              </div>
            );
          })}
        </div>
        <button ref={closeRef} type="button" className="btn btn--primary" onClick={onClose}>
          {t('settings.close')}
        </button>
      </section>
    </div>
  );
}
