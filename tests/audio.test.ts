import { describe, expect, it } from 'vitest';
import { AUDIO_CATEGORIES, DEFAULT_AUDIO, categoryLevel, parseAudioSettings } from '../src/audio/audioSettings';

describe('sound settings', () => {
  it('falls back to the defaults for missing or broken data', () => {
    expect(parseAudioSettings(null)).toEqual(DEFAULT_AUDIO);
    expect(parseAudioSettings('loud')).toEqual(DEFAULT_AUDIO);
    expect(parseAudioSettings({ wind: { volume: 'max', muted: 5 } }).wind).toEqual(DEFAULT_AUDIO.wind);
  });

  it('keeps valid values and limits volume to 0..1', () => {
    const parsed = parseAudioSettings({ crowd: { volume: 3, muted: true }, wind: { volume: -2, muted: false }, footsteps: { volume: 0.25, muted: false } });
    expect(parsed.crowd).toEqual({ volume: 1, muted: true });
    expect(parsed.wind.volume).toBe(0);
    expect(parsed.footsteps.volume).toBe(0.25);
    expect(parsed.mosque).toEqual(DEFAULT_AUDIO.mosque);
  });

  it('does not share objects with the defaults', () => {
    const parsed = parseAudioSettings(undefined);
    parsed.crowd.volume = 0;
    expect(DEFAULT_AUDIO.crowd.volume).toBe(0.6);
  });
});

describe('what each category plays at', () => {
  it('is silent when muted, and follows the volume slider', () => {
    const muted = { ...DEFAULT_AUDIO, crowd: { volume: 1, muted: true } };
    expect(categoryLevel('crowd', muted, 'courtyard', 0, 1)).toBe(0);
    const half = { ...DEFAULT_AUDIO, footsteps: { volume: 0.5, muted: false } };
    expect(categoryLevel('footsteps', half, 'courtyard', 0, 0)).toBeCloseTo(0.5);
  });

  it('stops the wind indoors and muffles the crowd', () => {
    expect(categoryLevel('wind', DEFAULT_AUDIO, 'interior', 0, 0.5)).toBe(0);
    expect(categoryLevel('crowd', DEFAULT_AUDIO, 'interior', 0, 0.5)).toBeLessThan(categoryLevel('crowd', DEFAULT_AUDIO, 'courtyard', 0, 0.5));
  });

  it('has a quieter crowd and more wind at night, and a louder crowd up close', () => {
    expect(categoryLevel('crowd', DEFAULT_AUDIO, 'courtyard', 1, 0.5)).toBeLessThan(categoryLevel('crowd', DEFAULT_AUDIO, 'courtyard', 0, 0.5));
    expect(categoryLevel('wind', DEFAULT_AUDIO, 'courtyard', 1, 0.5)).toBeGreaterThan(categoryLevel('wind', DEFAULT_AUDIO, 'courtyard', 0, 0.5));
    expect(categoryLevel('crowd', DEFAULT_AUDIO, 'courtyard', 0, 1)).toBeGreaterThan(categoryLevel('crowd', DEFAULT_AUDIO, 'courtyard', 0, 0));
  });

  it('always stays between 0 and 1', () => {
    const loud = parseAudioSettings({ wind: { volume: 1, muted: false }, crowd: { volume: 1, muted: false } });
    for (const category of AUDIO_CATEGORIES) {
      for (const night of [0, 1]) {
        const level = categoryLevel(category, loud, 'courtyard', night, 1);
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(1);
      }
    }
  });
});
