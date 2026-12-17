import { describe, expect, it } from 'vitest';
import { GALLERY, GALLERY_DEPTH_M } from '../src/game/world/gallery';
import { NavGrid } from '../src/game/world/NavGrid';
import { findPath } from '../src/game/world/pathfinding';
import { COURTYARD_OUTLINE, NAV_CELL_M, OBSTACLES, PLAYER_RADIUS_M, SPAWN } from '../src/game/world/worldData';

const grid = new NavGrid({
  cellSize: NAV_CELL_M,
  polygon: GALLERY.outer,
  obstacles: [...OBSTACLES, ...GALLERY.columns],
  clearance: PLAYER_RADIUS_M,
});

describe('gallery geometry', () => {
  it('surrounds the courtyard with a back wall about one gallery depth away', () => {
    expect(GALLERY.outer).toHaveLength(COURTYARD_OUTLINE.length);
    for (const edge of GALLERY.edges) {
      const mid = { x: (edge.a.x + edge.b.x) / 2, y: (edge.a.y + edge.b.y) / 2 };
      const outerMid = { x: (edge.oa.x + edge.ob.x) / 2, y: (edge.oa.y + edge.ob.y) / 2 };
      const gap = (outerMid.x - mid.x) * edge.normal.x + (outerMid.y - mid.y) * edge.normal.y;
      expect(gap).toBeGreaterThan(GALLERY_DEPTH_M * 0.8);
    }
  });

  it('has sides facing the camera and sides facing away', () => {
    expect(GALLERY.edges.some((e) => e.kind === 'far')).toBe(true);
    expect(GALLERY.edges.some((e) => e.kind === 'near')).toBe(true);
  });

  it('places a column at the start of every bay', () => {
    const expected = GALLERY.edges.reduce((sum, e) => sum + e.bays, 0);
    expect(GALLERY.columns).toHaveLength(expected);
  });
});

describe('walking in the gallery', () => {
  const edge = GALLERY.edges.find((e) => e.length > 40) ?? GALLERY.edges[0];
  const step = edge.length / edge.bays;
  const mid = (t: number, push: number) => ({
    x: edge.a.x + edge.dir.x * step * t + edge.normal.x * push,
    y: edge.a.y + edge.dir.y * step * t + edge.normal.y * push,
  });

  it('blocks columns but leaves the gaps between them open', () => {
    expect(grid.isWalkablePoint(mid(0, 0))).toBe(false);
    expect(grid.isWalkablePoint(mid(0.5, 0))).toBe(true);
  });

  it('lets the player walk from the courtyard into the arcade between two columns', () => {
    const target = mid(1.5, 4);
    expect(grid.isWalkablePoint(target)).toBe(true);
    expect(findPath(grid, SPAWN, target)).not.toBeNull();
  });

  it('keeps the player in front of the back wall', () => {
    expect(grid.isWalkablePoint(mid(1.5, GALLERY_DEPTH_M + 0.3))).toBe(false);
  });
});
