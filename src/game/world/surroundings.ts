import { mulberry32 } from '../art/pixelUtils';
import { GALLERY } from './gallery';
import type { Point } from './worldData';

/**
 * The view beyond the gallery: minarets, a clock tower with its neighbors, other buildings and hills.
 * It is only scenery: nothing here can be entered or walked to. Positions are STYLIZED, not surveyed: the real
 * city is far larger and the minaret count is uncertain, so the skyline is compressed to be seen from the courtyard.
 */

export interface Minaret extends Point {
  /** Height in meters (about 89 m in reality). */
  height: number;
}

export interface Block {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  tone: number;
  glass: boolean;
  /** 0 = crisp, 1 = fully faded into the sky color (distant buildings are hazier). */
  haze: number;
}

export interface ClockTower extends Point {
  /** Heights of the parts, in meters (a compressed version of the real tower). */
  podiumHeight: number;
  shaftHeight: number;
  crownHeight: number;
  spireHeight: number;
}

function pointInPolygon(p: Point, poly: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

const outer = GALLERY.outer;
const centroid: Point = {
  x: outer.reduce((t, p) => t + p.x, 0) / outer.length,
  y: outer.reduce((t, p) => t + p.y, 0) / outer.length,
};

/** Minarets rise just outside the corners on the far side (the near side stays clear so nothing blocks the view). */
export const MINARETS: readonly Minaret[] = [...outer]
  .sort((a, b) => a.y - b.y)
  .slice(0, 5)
  .map((corner) => {
    const dx = corner.x - centroid.x;
    const dy = corner.y - centroid.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: corner.x + (dx / len) * 7, y: corner.y + (dy / len) * 7, height: 89 };
  });

/** The clock tower stands beyond the far side, with taller neighbors beside it. */
export const CLOCK_TOWER: ClockTower = {
  x: -90,
  y: -122,
  podiumHeight: 30,
  shaftHeight: 100,
  crownHeight: 18,
  spireHeight: 20,
};

/** Distant buildings fade toward this color (the scene background). */
export const HAZE_COLOR = 0xeadfc4;

function mix(a: number, b: number, t: number): number {
  const ch = (shift: number): number => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

const TONES = [0xd9ceb4, 0xcfc4a8, 0xe2d8c0, 0xc9bda0, 0xdcd2ba] as const;
const GLASS = [0xb9cfd6, 0xa9c2cc] as const;

function buildBlocks(): Block[] {
  const rng = mulberry32(777);
  const blocks: Block[] = [];
  const rows: Array<{ y: number; hMin: number; hMax: number; step: [number, number]; haze: number }> = [
    { y: -135, hMin: 25, hMax: 50, step: [38, 58], haze: 0.08 },
    { y: -178, hMin: 35, hMax: 65, step: [42, 64], haze: 0.25 },
    { y: -222, hMin: 45, hMax: 80, step: [46, 70], haze: 0.42 },
    // Low buildings on the near side so they never rise over the play area.
    { y: 105, hMin: 10, hMax: 22, step: [34, 50], haze: 0.1 },
    { y: 150, hMin: 12, hMax: 28, step: [38, 56], haze: 0.3 },
  ];
  for (const row of rows) {
    let x = -330 + rng() * 30;
    while (x < 330) {
      const w = 20 + rng() * 20;
      const d = 14 + rng() * 10;
      const h = row.hMin + rng() * (row.hMax - row.hMin);
      const block: Block = {
        x,
        y: row.y + (rng() - 0.5) * 10,
        w,
        d,
        h,
        glass: rng() < 0.3,
        tone: 0,
        haze: row.haze,
      };
      const base = block.glass ? GLASS[Math.floor(rng() * GLASS.length)] : TONES[Math.floor(rng() * TONES.length)];
      block.tone = mix(base, HAZE_COLOR, row.haze); // farther rows fade toward the sky color
      const nearClock = Math.abs(block.x - CLOCK_TOWER.x) < 90 && Math.abs(block.y - CLOCK_TOWER.y) < 70;
      const insideMosque = [
        { x: block.x - w / 2, y: block.y },
        { x: block.x + w / 2, y: block.y },
        { x: block.x, y: block.y - d },
      ].some((p) => pointInPolygon(p, outer));
      if (!nearClock && !insideMosque) blocks.push(block);
      x += row.step[0] + rng() * (row.step[1] - row.step[0]);
    }
  }
  return blocks;
}

export const BLOCKS: readonly Block[] = buildBlocks();

/** Ridge lines of the hills around the city: [x, height above the baseline] pairs. */
export function hillRidge(seed: number, from: number, to: number): Array<[number, number]> {
  const rng = mulberry32(seed);
  const pts: Array<[number, number]> = [];
  for (let x = from; x <= to; x += 24 + rng() * 22) pts.push([x, 10 + rng() * 38]);
  return pts;
}
