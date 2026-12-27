import { mulberry32 } from '../art/pixelUtils';
import { GALLERY } from './gallery';
import type { Point } from './worldData';

/**
 * The view beyond the gallery: minarets, mountains, desert and the paved plaza. It is only scenery:
 * nothing here can be entered or walked to. The mountains are stylized, not surveyed.
 */

export interface Minaret extends Point {
  /** Height in meters (about 89 m in reality). */
  height: number;
}

/** Distant buildings fade toward this color (the horizon haze). */
export const HAZE_COLOR = 0xeadfc4;

/** Width of the paved plaza around the mosque, in meters. */
export const PLAZA_WIDTH_M = 30;

const MINARET_HEIGHT_M = 89;
const MAX_MINARETS = 8;
const MIN_MINARET_SPACING_M = 55;
/** Only real corners get a minaret (outline turns by at least this many degrees). */
const MIN_CORNER_TURN_DEG = 25;

/** How far outside the corner of the gallery's back wall each tower stands (negative = pushed outward, onto the plaza). */
const INSET_M = -2.5;

function turnAngleDeg(prev: Point, corner: Point, next: Point): number {
  const a = Math.atan2(corner.y - prev.y, corner.x - prev.x);
  const b = Math.atan2(next.y - corner.y, next.x - corner.x);
  let d = Math.abs(((b - a) * 180) / Math.PI);
  if (d > 180) d = 360 - d;
  return d;
}

/**
 * Minarets rise from the corners of the building, spread evenly: the sharpest corners are chosen first,
 * and no two towers stand closer than a minimum distance.
 */
export function chooseMinarets(outline: readonly Point[]): Minaret[] {
  const n = outline.length;
  const cx = outline.reduce((t, p) => t + p.x, 0) / n;
  const cy = outline.reduce((t, p) => t + p.y, 0) / n;
  const corners = outline
    .map((p, i) => ({ p, turn: turnAngleDeg(outline[(i + n - 1) % n], p, outline[(i + 1) % n]) }))
    .filter((c) => c.turn >= MIN_CORNER_TURN_DEG)
    .sort((a, b) => b.turn - a.turn);

  const chosen: Minaret[] = [];
  for (const { p } of corners) {
    if (chosen.length >= MAX_MINARETS) break;
    if (chosen.some((m) => Math.hypot(m.x - p.x, m.y - p.y) < MIN_MINARET_SPACING_M)) continue;
    const dx = cx - p.x;
    const dy = cy - p.y;
    const len = Math.hypot(dx, dy) || 1;
    chosen.push({ x: p.x + (dx / len) * INSET_M, y: p.y + (dy / len) * INSET_M, height: MINARET_HEIGHT_M });
  }
  // Draw order follows depth: far towers first.
  return chosen.sort((a, b) => a.y - b.y);
}

export const MINARETS: readonly Minaret[] = chooseMinarets(GALLERY.outer);

export interface MountainLayer {
  seed: number;
  /** World y of the foot line. */
  baseline: number;
  /** Width covered, centered on x = 0. */
  width: number;
  /** Tallest peak height in meters. */
  peak: number;
  /** 0 = clear colors, 1 = fully faded into the haze. */
  haze: number;
  /** Base rock color. */
  color: number;
  depth: number;
}

/** Three layers of mountains, far to near, like the ranges around Makkah. */
export const MOUNTAINS: readonly MountainLayer[] = [
  { seed: 5, baseline: -250, width: 1500, peak: 100, haze: 0.62, color: 0x9a8f86, depth: -960 },
  { seed: 17, baseline: -236, width: 1500, peak: 72, haze: 0.4, color: 0xa8967c, depth: -950 },
  { seed: 29, baseline: -222, width: 1500, peak: 44, haze: 0.2, color: 0xb59f7d, depth: -940 },
];

/** Smooth value noise helper for the shape of ridges (shared by the painter and the tests). */
export function ridgeHeight(x: number, seed: number, peak: number): number {
  const rng = mulberry32(seed);
  const phases = Array.from({ length: 4 }, () => rng() * Math.PI * 2);
  let h = 0;
  let amp = 1;
  let freq = 0.0075;
  let norm = 0;
  for (let i = 0; i < 4; i++) {
    h += amp * (0.5 + 0.5 * Math.sin(x * freq + phases[i] + Math.sin(x * freq * 0.37 + phases[(i + 2) % 4]) * 1.2));
    norm += amp;
    amp *= 0.4;
    freq *= 2.0;
  }
  const t = h / norm;
  return Math.pow(t, 1.35) * peak;
}
