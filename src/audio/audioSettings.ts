/** Sound categories the player can control separately (volume and mute each). */
export const AUDIO_CATEGORIES = ['footsteps', 'crowd', 'wind', 'mosque'] as const;
export type AudioCategory = (typeof AUDIO_CATEGORIES)[number];

export interface CategorySetting {
  /** 0 to 1. */
  volume: number;
  muted: boolean;
}

export type AudioSettings = Record<AudioCategory, CategorySetting>;

export const DEFAULT_AUDIO: AudioSettings = {
  footsteps: { volume: 0.7, muted: false },
  crowd: { volume: 0.6, muted: false },
  wind: { volume: 0.5, muted: false },
  mosque: { volume: 0.5, muted: false },
};

/** Reads saved sound settings, filling anything missing or invalid with the defaults. */
export function parseAudioSettings(value: unknown): AudioSettings {
  const result: AudioSettings = {
    footsteps: { ...DEFAULT_AUDIO.footsteps },
    crowd: { ...DEFAULT_AUDIO.crowd },
    wind: { ...DEFAULT_AUDIO.wind },
    mosque: { ...DEFAULT_AUDIO.mosque },
  };
  if (!value || typeof value !== 'object') return result;
  for (const category of AUDIO_CATEGORIES) {
    const entry = (value as Record<string, unknown>)[category];
    if (!entry || typeof entry !== 'object') continue;
    const { volume, muted } = entry as Record<string, unknown>;
    if (typeof volume === 'number' && Number.isFinite(volume)) result[category].volume = Math.max(0, Math.min(1, volume));
    if (typeof muted === 'boolean') result[category].muted = muted;
  }
  return result;
}

export type Place = 'courtyard' | 'interior';

/**
 * How loud a category should play right now (0 to 1): the player's own volume and mute choice, combined with what
 * fits the place (the wind stops indoors, the crowd is muffled), the time of day (a quieter crowd and more wind at
 * night) and the camera zoom (the crowd is louder when you are close to it).
 */
export function categoryLevel(
  category: AudioCategory,
  settings: AudioSettings,
  place: Place,
  night: number,
  zoomFactor: number,
): number {
  const own = settings[category];
  if (own.muted) return 0;
  let factor = 1;
  if (place === 'interior') {
    factor = category === 'wind' ? 0 : category === 'crowd' ? 0.18 : category === 'mosque' ? 0.7 : 1;
  } else if (category === 'crowd') {
    factor = (0.55 + 0.45 * zoomFactor) * (1 - 0.25 * night);
  } else if (category === 'wind') {
    factor = (0.8 + 0.2 * (1 - zoomFactor)) * (1 + 0.4 * night);
  }
  return Math.max(0, Math.min(1, own.volume * factor));
}
