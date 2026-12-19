import type Phaser from 'phaser';
import { mulberry32 } from '../art/pixelUtils';
import { Stander, Wanderer, type Npc } from '../crowd/Npc';
import type { RoomDef } from '../stations/stations';
import type { NavGrid } from '../world/NavGrid';
import type { Point } from '../world/worldData';

/** Brings a room's staff and learners to life. They only add atmosphere; nobody can talk to them. */
export function createRoomPeople(scene: Phaser.Scene, room: RoomDef, grid: NavGrid): Npc[] {
  const rng = mulberry32(room.width * 1000 + room.depth);
  const w = room.width / 2;
  const d = room.depth / 2;

  const randomSpot = (): Point => {
    for (let tries = 0; tries < 60; tries++) {
      const p = { x: (rng() * 2 - 1) * (w - 1.5), y: -d + 3 + rng() * (room.depth - 7) };
      if (grid.isWalkablePoint(p)) return p;
    }
    return { x: 0, y: d - 4 };
  };

  return room.people.map((person, i) => {
    const start = { x: person.x, y: person.y };
    if (person.behavior === 'stand') return new Stander(scene, start, person.appearance, i % 2 === 0);
    if (person.behavior === 'patrol' && person.route && person.route.length > 0) {
      const route = person.route;
      let next = 0;
      return new Wanderer(scene, start, person.appearance, 1.3, grid, () => route[next++ % route.length], rng);
    }
    return new Wanderer(scene, start, person.appearance, 1.2, grid, randomSpot, rng);
  });
}
