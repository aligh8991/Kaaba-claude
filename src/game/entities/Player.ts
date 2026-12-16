import Phaser from 'phaser';
import { PIXEL_RATIO } from '../render/pixelRatio';
import { PLAYER_RADIUS_M, PLAYER_SPEED_MPS, type Point } from '../world/worldData';

/** Smallest on-screen radius (in pixels) so the player stays visible when zoomed out. */
const MIN_SCREEN_RADIUS_PX = 6 * PIXEL_RATIO;

/** Placeholder player: a figure in white. Real character art and animation come later. */
export class Player {
  readonly container: Phaser.GameObjects.Container;
  private waypoints: Point[] = [];
  onArrive: (() => void) | null = null;

  constructor(scene: Phaser.Scene, start: Point) {
    const shadow = scene.add.ellipse(0, PLAYER_RADIUS_M * 0.5, PLAYER_RADIUS_M * 2.4, PLAYER_RADIUS_M * 1.4, 0x000000, 0.22);
    const body = scene.add.circle(0, 0, PLAYER_RADIUS_M, 0xfdfbf4);
    body.setStrokeStyle(PLAYER_RADIUS_M * 0.3, 0x17130f);
    this.container = scene.add.container(start.x, start.y, [shadow, body]);
  }

  get position(): Point {
    return { x: this.container.x, y: this.container.y };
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

  /** Advances along the path. `cameraZoom` keeps the figure readable at any zoom level. */
  update(deltaMs: number, cameraZoom: number): void {
    this.container.setScale(Math.max(1, MIN_SCREEN_RADIUS_PX / (cameraZoom * PLAYER_RADIUS_M)));
    this.container.setDepth(this.container.y); // lower on screen = in front
    if (!this.isMoving) return;

    let budget = (PLAYER_SPEED_MPS * deltaMs) / 1000;
    while (budget > 0 && this.waypoints.length > 0) {
      const next = this.waypoints[0];
      const dx = next.x - this.container.x;
      const dy = next.y - this.container.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= budget) {
        this.container.setPosition(next.x, next.y);
        this.waypoints.shift();
        budget -= dist;
      } else {
        this.container.x += (dx / dist) * budget;
        this.container.y += (dy / dist) * budget;
        budget = 0;
      }
    }
    if (this.waypoints.length === 0) this.onArrive?.();
  }
}
