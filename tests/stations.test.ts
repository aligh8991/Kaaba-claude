import { describe, expect, it } from 'vitest';
import { STATIONS, STATION_DOORS } from '../src/game/stations/stations';
import { GALLERY } from '../src/game/world/gallery';
import { NavGrid } from '../src/game/world/NavGrid';
import { findPath } from '../src/game/world/pathfinding';
import { NAV_CELL_M, OBSTACLES, PLAYER_RADIUS_M, SPAWN } from '../src/game/world/worldData';

const courtyardGrid = new NavGrid({
  cellSize: NAV_CELL_M,
  polygon: GALLERY.outer,
  obstacles: [...OBSTACLES, ...GALLERY.columns],
  clearance: PLAYER_RADIUS_M,
});

describe('station doors', () => {
  it('gives every station one door behind a bay of a camera-facing side', () => {
    expect(STATION_DOORS).toHaveLength(STATIONS.length);
    for (const door of STATION_DOORS) {
      const edge = GALLERY.edges[door.edgeIndex];
      expect(edge.kind).toBe('far');
      expect(door.bay).toBeGreaterThanOrEqual(0);
      expect(door.bay).toBeLessThan(edge.bays);
    }
  });

  it('puts each door on a different spot', () => {
    const keys = new Set(STATION_DOORS.map((d) => `${d.edgeIndex}:${d.bay}`));
    expect(keys.size).toBe(STATION_DOORS.length);
  });

  it('lets the player reach the spot in front of every door', () => {
    for (const door of STATION_DOORS) {
      expect(courtyardGrid.isWalkablePoint(door.stand)).toBe(true);
      expect(findPath(courtyardGrid, SPAWN, door.stand)).not.toBeNull();
    }
  });
});

describe('station interiors', () => {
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
    const spawn = { x: 0, y: d - 3.6 };

    it(`${station.id}: furniture stays inside the room`, () => {
      for (const f of room.furniture) {
        expect(f.x - f.w / 2).toBeGreaterThanOrEqual(-w);
        expect(f.x + f.w / 2).toBeLessThanOrEqual(w);
        expect(f.y - f.d / 2).toBeGreaterThanOrEqual(-d);
        expect(f.y + f.d / 2).toBeLessThanOrEqual(d);
      }
    });

    it(`${station.id}: the player can reach and use every piece of interactive furniture`, () => {
      expect(grid.isWalkablePoint(spawn)).toBe(true);
      for (const f of room.furniture.filter((x) => x.interaction)) {
        const front = { x: f.x, y: f.y + f.d / 2 + 1.0 };
        expect(grid.isWalkablePoint(front)).toBe(true);
        expect(findPath(grid, spawn, front)).not.toBeNull();
      }
    });

    it(`${station.id}: the exit is reachable`, () => {
      expect(findPath(grid, spawn, { x: 0, y: d })).not.toBeNull();
    });
  }
});
