import { useState } from 'react';
import { OUTFITS, SKIN_TONES, type Appearance, type Gender } from '../game/character/appearance';
import { audioEngine } from '../audio/AudioEngine';
import { useI18n } from '../i18n/I18nProvider';
import { loadAppearance, saveAppearance } from '../settings/storage';
import { CharacterPreview } from './CharacterPreview';

interface Props {
  onConfirm: () => void;
  onBack: () => void;
}

const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;

/** Create or change your character: gender, skin tone and clothing color. */
export function CharacterScreen({ onConfirm, onBack }: Props) {
  const { t } = useI18n();
  const [appearance, setAppearance] = useState<Appearance>(loadAppearance);

  const setGender = (gender: Gender) => setAppearance((a) => (a.gender === gender ? a : { ...a, gender, outfit: 0 }));
  const confirm = () => {
    audioEngine.start();
    saveAppearance(appearance);
    onConfirm();
  };

  return (
    <main className="screen char-screen">
      <h1 className="panel__title">{t('character.title')}</h1>
      <CharacterPreview appearance={appearance} />

      <div role="radiogroup" aria-label={t('character.gender')} className="choice-row">
        {(['male', 'female'] as const).map((g) => (
          <button
            key={g}
            type="button"
            role="radio"
            aria-checked={appearance.gender === g}
            className={`choice ${appearance.gender === g ? 'choice--on' : ''}`}
            onClick={() => setGender(g)}
          >
            {t(g === 'male' ? 'character.male' : 'character.female')}
          </button>
        ))}
      </div>

      <div role="radiogroup" aria-label={t('character.skin')} className="swatch-row">
        {SKIN_TONES.map((tone, i) => (
          <button
            key={tone}
            type="button"
            role="radio"
            aria-checked={appearance.skin === i}
            aria-label={t('character.skinOption').replace('{name}', String(i + 1))}
            className={`swatch ${appearance.skin === i ? 'swatch--on' : ''}`}
            style={{ backgroundColor: hex(tone) }}
            onClick={() => setAppearance((a) => ({ ...a, skin: i }))}
          />
        ))}
      </div>

      <div role="radiogroup" aria-label={t('character.outfit')} className="choice-row">
        {OUTFITS[appearance.gender].map((o, i) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={appearance.outfit === i}
            className={`choice choice--outfit ${appearance.outfit === i ? 'choice--on' : ''}`}
            onClick={() => setAppearance((a) => ({ ...a, outfit: i }))}
          >
            <span className="outfit-dot" style={{ backgroundColor: hex(o.color) }} />
            {t(o.labelKey)}
          </button>
        ))}
      </div>

      <div className="actions">
        <button type="button" className="btn btn--primary" onClick={confirm}>
          {t('character.confirm')}
        </button>
        <button type="button" className="btn" onClick={onBack}>
          {t('character.back')}
        </button>
      </div>
    </main>
  );
}
