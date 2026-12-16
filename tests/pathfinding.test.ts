import { describe, expect, it } from 'vitest';
import { NavGrid } from '../src/game/world/NavGrid';
import { findPath } from '../src/game/world/pathfinding';
import { COURTYARD_OUTLINE, NAV_CELL_M, OBSTACLES, PLAYER_RADIUS_M, SPAWN } from '../src/game/world/worldData';

const grid = new NavGrid({
  cellSize: NAV_CELL_M,
  polygon: COURTYARD_OUTLINE,
  obstacles: OBSTACLES,
  clearance: PLAYER_RADIUS_M,
});

function length(from: { x: number; y: number }, path: { x: number; y: number }[]): number {
  let total = 0;
  let prev = from;
  for (const p of path) {
    total += Math.hypot(p.x - prev.x, p.y - prev.y);
    prev = p;
  }
  return total;
}

describe('NavGrid', () => {
  it('blocks the Kaaba and keeps clear of it', () => {
    expect(grid.isWalkablePoint({ x: 0, y: 0 })).toBe(false);
    expect(grid.isWalkablePoint({ x: 6.2, y: 0 })).toBe(false); // inside the clearance margin
    expect(grid.isWalkablePoint({ x: 8, y: 0 })).toBe(true);
  });

  it('blocks everything outside the courtyard outline', () => {
    expect(grid.isWalkablePoint({ x: 100, y: 0 })).toBe(false);
    expect(grid.isWalkablePoint({ x: -55, y: -70 })).toBe(false); // cut corner of the octagon
  });

  it('allows the spawn point', () => {
    expect(grid.isWalkablePoint(SPAWN)).toBe(true);
  });
});

describe('findPath', () => {
  it('walks straight when nothing is in the way', () => {
    const path = findPath(grid, { x: -40, y: 40 }, { x: 40, y: 40 });
    expect(path).toEqual([{ x: 40, y: 40 }]);
  });

  it('goes around the Kaaba and never crosses blocked ground', () => {
    const from = { x: -40, y: 0 };
    const path = findPath(grid, from, { x: 40, y: 0 });
    expect(path).not.toBeNull();
    const route = path ?? [];
    expect(length(from, route)).toBeGreaterThan(80);
    let prev = from;
    for (const p of route) {
      expect(grid.lineOfSight(prev, p)).toBe(true);
      prev = p;
    }
  });

  it('moves a tap on the Kaaba to the nearest walkable spot', () => {
    const path = findPath(grid, SPAWN, { x: 0, y: 0 });
    expect(path).not.toBeNull();
    const end = (path ?? []).at(-1);
    expect(end && grid.isWalkablePoint(end)).toBe(true);
  });

  it('returns null when the tap is far outside the courtyard', () => {
    expect(findPath(grid, SPAWN, { x: 500, y: 500 })).toBeNull();
  });
});
