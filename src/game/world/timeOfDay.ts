/**
 * Day and night in Makkah. Lighting follows the real sun for Makkah's position, using the visitor's clock
 * (so it matches real Makkah time wherever the game is played), or can be forced to day or night.
 */

export const MAKKAH = { latitude: 21.4225, longitude: 39.8262 };

export type TimeMode = 'auto' | 'day' | 'night';

export interface Lighting {
  /** 0 = full night, 1 = full day. */
  daylight: number;
  /** 1 - daylight. */
  night: number;
  /** Warm sunrise/sunset glow: 0 at midday and midnight, strongest with the sun near the horizon. */
  warmth: number;
  /** Height of the sun above the horizon in degrees (negative = below). */
  elevation: number;
}

const rad = Math.PI / 180;
const smoothstep = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Sun elevation in degrees at a given instant (NOAA solar position formulas). */
export function solarElevationDeg(date: Date, latitude = MAKKAH.latitude, longitude = MAKKAH.longitude): number {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1);
  const dayOfYear = Math.floor((date.getTime() - startOfYear) / 86400000) + 1;
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (utcHours - 12) / 24);
  const eqTime =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);
  const trueSolarMinutes = utcHours * 60 + eqTime + 4 * longitude;
  const hourAngle = (trueSolarMinutes / 4 - 180) * rad;
  const lat = latitude * rad;
  const cosZenith = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(hourAngle);
  return 90 - Math.acos(Math.max(-1, Math.min(1, cosZenith))) / rad;
}

export function lightingForElevation(elevation: number): Lighting {
  const daylight = smoothstep(-6, 7, elevation);
  const warmth = Math.exp(-(((elevation - 1.5) / 7.5) ** 2));
  return { daylight, night: 1 - daylight, warmth: elevation > 30 ? 0 : warmth, elevation };
}

export const FULL_DAY: Lighting = { daylight: 1, night: 0, warmth: 0, elevation: 60 };
export const FULL_NIGHT: Lighting = { daylight: 0, night: 1, warmth: 0, elevation: -40 };

export function resolveLighting(mode: TimeMode, now: Date): Lighting {
  if (mode === 'day') return FULL_DAY;
  if (mode === 'night') return FULL_NIGHT;
  return lightingForElevation(solarElevationDeg(now));
}

export function nextTimeMode(mode: TimeMode): TimeMode {
  return mode === 'auto' ? 'day' : mode === 'day' ? 'night' : 'auto';
}

export function parseTimeMode(value: unknown): TimeMode {
  return value === 'day' || value === 'night' ? value : 'auto';
}
