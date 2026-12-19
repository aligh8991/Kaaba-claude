import type Phaser from 'phaser';
import type { Appearance } from '../character/appearance';
import { PIXEL_RATIO } from '../render/pixelRatio';
import type { Point } from '../world/worldData';
import { advance, walkSpeedFor } from './movement';
import { Person } from './Person';

/** Smallest on-screen height of the player's figure, in device pixels, so they stay easy to find when zoomed out. */
const MIN_SCREEN_HEIGHT_PX = 26 * PIXEL_RATIO;

/** The player's character: walks along a path chosen by tapping. */
export class Player extends Person {
  private waypoints: Point[] = [];
  onArrive: (() => void) | null = null;

  constructor(scene: Phaser.Scene, start: Point, appearance: Appearance) {
    super(scene, start, appearance, MIN_SCREEN_HEIGHT_PX);
  }

  get isMoving(): boolean {
    return this.waypoints.length > 0;
  }

  setPath(waypoints: Point[]): void {
    this.waypoints = [...waypoints];
  }

  stop(): void {
    this.waypoints = [];
  }

  /** Advances along the path. The walking speed adapts to the camera zoom. */
  update(deltaMs: number, cameraZoom: number): void {
    const wasMoving = this.isMoving;
    const before = this.container.x;
    if (wasMoving) advance(this.container, this.waypoints, (walkSpeedFor(cameraZoom, PIXEL_RATIO) * deltaMs) / 1000);
    this.animate(deltaMs, wasMoving, this.container.x - before, cameraZoom);
    if (wasMoving && !this.isMoving) this.onArrive?.();
  }
}
