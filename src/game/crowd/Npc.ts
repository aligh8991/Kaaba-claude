import type Phaser from 'phaser';
import type { Appearance } from '../character/appearance';
import { Person } from '../entities/Person';
import { advance } from '../entities/movement';
import { PIXEL_RATIO } from '../render/pixelRatio';
import { findPath } from '../world/pathfinding';
import type { NavGrid } from '../world/NavGrid';
import type { Point } from '../world/worldData';
import { WANDER_PAUSE_RANGE, ringPoint } from './crowd';

/** Crowd members stay small; the player is the one made easy to spot. */
const MIN_SCREEN_HEIGHT_PX = 13 * PIXEL_RATIO;

/** A person who only adds atmosphere: they never talk, react, or block anything. */
export interface Npc {
  update(deltaMs: number, cameraZoom: number): void;
}

/** Walks around the Kaaba on a ring, counterclockwise, forever. */
export class TawafWalker extends Person implements Npc {
  private angle: number;

  constructor(
    scene: Phaser.Scene,
    appearance: Appearance,
    private readonly radius: number,
    startAngle: number,
    private readonly speed: number,
  ) {
    super(scene, ringPoint(radius, startAngle), appearance, MIN_SCREEN_HEIGHT_PX);
    this.angle = startAngle;
  }

  update(deltaMs: number, cameraZoom: number): void {
    const before = this.container.x;
    this.angle -= ((this.speed * deltaMs) / 1000) / this.radius;
    const p = ringPoint(this.radius, this.angle);
    this.container.setPosition(p.x, p.y);
    this.animate(deltaMs, true, p.x - before, cameraZoom);
  }
}

/** Strolls between random spots in the courtyard, resting in between. */
export class Wanderer extends Person implements Npc {
  private waypoints: Point[] = [];
  private pause: number;

  constructor(
    scene: Phaser.Scene,
    start: Point,
    appearance: Appearance,
    private readonly speed: number,
    private readonly grid: NavGrid,
    private readonly pickTarget: () => Point,
    private readonly rng: () => number,
  ) {
    super(scene, start, appearance, MIN_SCREEN_HEIGHT_PX);
    this.pause = this.randomPause();
  }

  private randomPause(): number {
    const [lo, hi] = WANDER_PAUSE_RANGE;
    return (lo + this.rng() * (hi - lo)) * 1000;
  }

  update(deltaMs: number, cameraZoom: number): void {
    const before = this.container.x;
    const moving = this.waypoints.length > 0;
    if (moving) {
      advance(this.container, this.waypoints, (this.speed * deltaMs) / 1000);
      if (this.waypoints.length === 0) this.pause = this.randomPause();
    } else {
      this.pause -= deltaMs;
      if (this.pause <= 0) {
        const path = findPath(this.grid, this.position, this.pickTarget());
        if (path) this.waypoints = path;
        else this.pause = this.randomPause();
      }
    }
    this.animate(deltaMs, moving, this.container.x - before, cameraZoom);
  }
}

/** Stands in one place, breathing and looking calm. Used for staff and learners in the rooms. */
export class Stander extends Person implements Npc {
  constructor(scene: Phaser.Scene, start: Point, appearance: Appearance, private readonly faceLeft: boolean) {
    super(scene, start, appearance, MIN_SCREEN_HEIGHT_PX);
    this.animate(0, false, faceLeft ? -1 : 1, 1);
  }

  update(deltaMs: number, cameraZoom: number): void {
    this.animate(deltaMs, false, this.faceLeft ? -1 : 1, cameraZoom);
  }
}
