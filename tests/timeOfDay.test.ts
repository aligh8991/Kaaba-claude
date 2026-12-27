import { describe, expect, it } from 'vitest';
import {
  FULL_DAY,
  FULL_NIGHT,
  lightingForElevation,
  nextTimeMode,
  parseTimeMode,
  resolveLighting,
  solarElevationDeg,
} from '../src/game/world/timeOfDay';

describe('sun position in Makkah', () => {
  it('is nearly overhead at midday in midsummer and lower in midwinter', () => {
    expect(solarElevationDeg(new Date('2026-06-21T09:20:00Z'))).toBeGreaterThan(80);
    const winter = solarElevationDeg(new Date('2026-12-21T09:20:00Z'));
    expect(winter).toBeGreaterThan(40);
    expect(winter).toBeLessThan(50);
  });

  it('is well below the horizon at local midnight (21:00 UTC is midnight in Makkah)', () => {
    expect(solarElevationDeg(new Date('2026-12-21T21:00:00Z'))).toBeLessThan(-30);
  });

  it('rises in the morning and sets in the evening (Makkah is 3 hours ahead of UTC)', () => {
    expect(solarElevationDeg(new Date('2026-03-21T01:30:00Z'))).toBeLessThan(0); // 04:30 local
    expect(solarElevationDeg(new Date('2026-03-21T04:30:00Z'))).toBeGreaterThan(10); // 07:30 local
    expect(solarElevationDeg(new Date('2026-03-21T14:00:00Z'))).toBeGreaterThan(10); // 17:00 local, still day
    expect(solarElevationDeg(new Date('2026-03-21T16:00:00Z'))).toBeLessThan(0); // 19:00 local, after sunset
  });
});

describe('lighting', () => {
  it('is fully bright in daylight and fully dark at night', () => {
    expect(lightingForElevation(60).daylight).toBe(1);
    expect(lightingForElevation(-30).night).toBe(1);
  });

  it('glows warm near the horizon only', () => {
    expect(lightingForElevation(1).warmth).toBeGreaterThan(0.8);
    expect(lightingForElevation(60).warmth).toBe(0);
    expect(lightingForElevation(-40).warmth).toBeLessThan(0.01);
  });

  it('can be forced to day or night, and follows the sun in auto mode', () => {
    const night = new Date('2026-12-21T21:00:00Z');
    expect(resolveLighting('day', night)).toEqual(FULL_DAY);
    expect(resolveLighting('night', new Date('2026-06-21T09:20:00Z'))).toEqual(FULL_NIGHT);
    expect(resolveLighting('auto', night).night).toBe(1);
  });

  it('cycles auto, day, night and reads saved values safely', () => {
    expect(nextTimeMode('auto')).toBe('day');
    expect(nextTimeMode('day')).toBe('night');
    expect(nextTimeMode('night')).toBe('auto');
    expect(parseTimeMode('night')).toBe('night');
    expect(parseTimeMode('banana')).toBe('auto');
  });
});
