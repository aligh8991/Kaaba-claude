import Phaser from 'phaser';
import type { Appearance } from '../character/appearance';
import { PIXEL_RATIO } from '../render/pixelRatio';
import type { Point } from '../world/worldData';
import { advance, walkSpeedFor } from './movement';
import { Person } from './Person';

/** The figure is always drawn at true size; a ring marks the player instead of enlarging them. */
const MIN_SCREEN_HEIGHT_PX = 0;
const RING_RADIUS_M = 0.9;
/** Smallest on-screen radius of the ring, in device pixels, so the player stays easy to find when zoomed out. */
const MIN_RING_RADIUS_PX = 9 * PIXEL_RATIO;

/** The player's character: walks along a path chosen by tapping. */
export class Player extends Person {
  private waypoints: Point[] = [];
  onArrive: (() => void) | null = null;
  /** Called each time a foot lands (used for footstep sounds). */
  onStep: (() => void) | null = null;
  private readonly ring: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, start: Point, appearance: Appearance) {
    super(scene, start, appearance, MIN_SCREEN_HEIGHT_PX);
    this.ring = scene.add.graphics();
    this.ring.fillStyle(0x1f4b4a, 0.16);
    this.ring.fillCircle(0, 0, RING_RADIUS_M);
    this.ring.lineStyle(RING_RADIUS_M * 0.16, 0x1f4b4a, 0.9);
    this.ring.strokeCircle(0, 0, RING_RADIUS_M);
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
    if (this.stepped()) this.onStep?.();
    this.ring
      .setPosition(this.container.x, this.container.y)
      .setScale(Math.max(1, MIN_RING_RADIUS_PX / (cameraZoom * RING_RADIUS_M)))
      .setDepth(this.container.y - 0.01);
    if (wasMoving && !this.isMoving) this.onArrive?.();
  }
}
