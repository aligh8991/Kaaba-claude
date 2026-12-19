import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../src/game/art/pixelUtils';
import { DEFAULT_APPEARANCE, OUTFITS, SKIN_TONES, parseAppearance, randomAppearance } from '../src/game/character/appearance';
import { TAWAF_RADII, ringPoint } from '../src/game/crowd/crowd';
import { advance, walkSpeedFor } from '../src/game/entities/movement';
import { FEATURE_OBSTACLES, HIJR, hijrLocalPoint } from '../src/game/world/features';
import { createCourtyardGrid } from '../src/game/world/obstacles';
import { findPath } from '../src/game/world/pathfinding';
import { SPAWN, kaabaPoint } from '../src/game/world/worldData';

const grid = createCourtyardGrid();

describe('appearance', () => {
  it('accepts a complete valid appearance and rejects broken ones', () => {
    expect(parseAppearance(DEFAULT_APPEARANCE)).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance({ gender: 'male', skin: 99, outfit: 0 })).toBeNull();
    expect(parseAppearance({ gender: 'robot', skin: 0, outfit: 0 })).toBeNull();
    expect(parseAppearance({ gender: 'female', skin: 0, outfit: OUTFITS.female.length })).toBeNull();
    expect(parseAppearance(null)).toBeNull();
  });

  it('makes valid, varied crowd members', () => {
    const rng = mulberry32(1);
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const a = randomAppearance(rng);
      expect(a.skin).toBeLessThan(SKIN_TONES.length);
      expect(a.outfit).toBeLessThan(OUTFITS[a.gender].length);
      seen.add(`${a.gender}-${a.skin}-${a.outfit}`);
    }
    expect(seen.size).toBeGreaterThan(8);
  });
});

describe('walking speed', () => {
  it('is quick zoomed out, steady up close, and always within limits', () => {
    expect(walkSpeedFor(2, 1)).toBe(28);
    expect(walkSpeedFor(14, 1)).toBeGreaterThan(8);
    expect(walkSpeedFor(40, 1)).toBe(8);
    expect(walkSpeedFor(28, 2)).toBe(walkSpeedFor(14, 1));
  });

  it('moves along waypoints and drops the ones it reaches', () => {
    const pos = { x: 0, y: 0 };
    const path = [{ x: 10, y: 0 }, { x: 10, y: 10 }];
    advance(pos, path, 15);
    expect(pos.x).toBeCloseTo(10);
    expect(pos.y).toBeCloseTo(5);
    expect(path).toHaveLength(1);
  });
});

describe('courtyard landmarks', () => {
  it('blocks the Hijr Ismail wall and the Maqam Ibrahim', () => {
    const wall = hijrLocalPoint(0, HIJR.innerRadius + HIJR.thickness / 2);
    expect(grid.isWalkablePoint(kaabaPoint(wall.x, wall.y))).toBe(false);
    const maqam = FEATURE_OBSTACLES.find((o) => o.id === 'maqam');
    expect(maqam).toBeDefined();
    expect(grid.isWalkablePoint({ x: maqam?.cx ?? 0, y: maqam?.cy ?? 0 })).toBe(false);
  });

  it('keeps the player start free and connected to the rest of the courtyard', () => {
    expect(grid.isWalkablePoint(SPAWN)).toBe(true);
    expect(findPath(grid, SPAWN, kaabaPoint(-20, -25))).not.toBeNull();
  });
});

describe('crowd', () => {
  it('keeps every tawaf ring on free, walkable ground all the way around', () => {
    for (const radius of TAWAF_RADII) {
      for (let a = 0; a < 360; a += 3) {
        const p = ringPoint(radius, (a * Math.PI) / 180);
        expect(grid.isWalkablePoint(p), `ring ${radius} m at ${a} degrees`).toBe(true);
      }
    }
  });
});

import { BLOCKS, CLOCK_TOWER, MINARETS } from '../src/game/world/surroundings';
import { GALLERY } from '../src/game/world/gallery';
import { kaabaFrontDepth, kaabaGeometry } from '../src/game/art/kaabaArt';
import { STATIONS } from '../src/game/stations/stations';
import { NavGrid } from '../src/game/world/NavGrid';
import { NAV_CELL_M, PLAYER_RADIUS_M } from '../src/game/world/worldData';

function insidePolygon(p: { x: number; y: number }, poly: readonly { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

describe('depth sorting around the Kaaba', () => {
  it('uses the lowest ground line at each x, so people in front of a slanted wall are drawn in front', () => {
    const base = kaabaGeometry().base;
    const lowest = Math.max(...base.map((p) => p.y));
    for (let x = -12; x <= 12; x += 0.5) {
      const depth = kaabaFrontDepth(x);
      expect(depth).toBeLessThanOrEqual(lowest + 1e-6);
      expect(Number.isFinite(depth)).toBe(true);
    }
    expect(kaabaFrontDepth(base[0].x)).toBeCloseTo(base[0].y, 3);
  });
});

describe('scenery', () => {
  it('stays outside the walkable area', () => {
    for (const b of BLOCKS) expect(insidePolygon({ x: b.x, y: b.y - b.d / 2 }, GALLERY.outer)).toBe(false);
    for (const m of MINARETS) expect(insidePolygon(m, GALLERY.outer)).toBe(false);
    expect(insidePolygon(CLOCK_TOWER, GALLERY.outer)).toBe(false);
    expect(MINARETS.length).toBeGreaterThan(0);
  });
});

describe('people inside the rooms', () => {
  for (const station of STATIONS) {
    const { room } = station;
    const w = room.width / 2;
    const d = room.depth / 2;
    const grid = new NavGrid({
      cellSize: NAV_CELL_M,
      polygon: [
        { x: -w, y: -d },
        { x: w, y: -d },
        { x: w, y: d + 0.8 },
        { x: -w, y: d + 0.8 },
      ],
      obstacles: room.furniture
        .filter((f) => f.kind !== 'rug')
        .map((f, i) => ({ id: `f${i}`, cx: f.x, cy: f.y, width: f.w, depth: f.d, rotationDeg: 0 })),
      clearance: PLAYER_RADIUS_M,
    });

    it(`${station.id}: everyone starts on free floor and patrol routes are walkable`, () => {
      expect(room.people.length).toBeGreaterThan(0);
      for (const person of room.people) {
        expect(grid.isWalkablePoint({ x: person.x, y: person.y })).toBe(true);
        for (const stop of person.route ?? []) expect(grid.isWalkablePoint(stop)).toBe(true);
      }
    });
  }
});
