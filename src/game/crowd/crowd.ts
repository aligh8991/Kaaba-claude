import type { Point } from '../world/worldData';

/**
 * Crowd settings. Pilgrims circle the Kaaba counterclockwise (tawaf) on rings at these radii, in meters from the
 * Kaaba's center. The rings were chosen to pass between the Kaaba (with the Hijr Ismail) and the Maqam Ibrahim,
 * or well beyond the Maqam, and to stay inside the courtyard. Tests check that every ring is walkable.
 */
export const TAWAF_RADII: readonly number[] = [13.9, 14.7, 24, 27, 30, 33, 37, 41, 45, 49];

/** Rings are weighted so the inner ring is busy and the outer rings fill in. */
export const TAWAF_COUNT = 30;
export const WANDERER_COUNT = 16;

/** Walking speeds in meters per second (game speed, a little brisker than real life so the crowd looks alive). */
export const TAWAF_SPEED_RANGE: readonly [number, number] = [1.4, 2.0];
export const WANDER_SPEED_RANGE: readonly [number, number] = [1.8, 2.6];

/** Pause, in seconds, a wanderer takes before choosing the next place to go. */
export const WANDER_PAUSE_RANGE: readonly [number, number] = [2, 9];

/** Position on a tawaf ring. Counterclockwise on screen means the angle decreases over time (screen y points down). */
export function ringPoint(radius: number, angle: number): Point {
  return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
}
