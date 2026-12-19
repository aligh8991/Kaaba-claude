import type { Point } from '../world/worldData';

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/**
 * How fast the player walks, in meters per second. The speed adapts to the zoom so the character always
 * crosses the screen at a comfortable pace: quick when zoomed out over the big courtyard, steady up close.
 */
export function walkSpeedFor(zoomDevicePxPerM: number, pixelRatio: number): number {
  const cssPxPerM = zoomDevicePxPerM / pixelRatio;
  return clamp(130 / cssPxPerM, 8, 28);
}

/** Moves `pos` along `waypoints` by `distance` meters, removing waypoints as they are reached. */
export function advance(pos: Point, waypoints: Point[], distance: number): void {
  let budget = distance;
  while (budget > 0 && waypoints.length > 0) {
    const next = waypoints[0];
    const dx = next.x - pos.x;
    const dy = next.y - pos.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= budget) {
      pos.x = next.x;
      pos.y = next.y;
      waypoints.shift();
      budget -= dist;
    } else {
      pos.x += (dx / dist) * budget;
      pos.y += (dy / dist) * budget;
      budget = 0;
    }
  }
}
