import Phaser from 'phaser';
import { CHARACTER_ORIGIN, FIGURE_HEIGHT_M, renderCharacter } from '../art/characterArt';
import { appearanceKey, type Appearance } from '../character/appearance';
import type { Point } from '../world/worldData';

const CHARACTER_PPM = 72;

/**
 * Shared body for the player and the crowd: the figure, its shadow, and a simple walking sway.
 * It also keeps the figure readable by enlarging it when the camera is far away.
 */
export class Person {
  readonly container: Phaser.GameObjects.Container;
  private readonly sprite: Phaser.GameObjects.Image;
  private phase = Math.random() * Math.PI * 2;
  private lastStepIndex = 0;
  private stepFlag = false;

  /** `minScreenHeightPx` is the smallest the figure may appear on screen, in device pixels. */
  constructor(
    scene: Phaser.Scene,
    start: Point,
    appearance: Appearance,
    private readonly minScreenHeightPx: number,
  ) {
    const key = `person-${appearanceKey(appearance)}`;
    if (!scene.textures.exists(key)) scene.textures.addCanvas(key, renderCharacter(appearance, CHARACTER_PPM).canvas);
    const shadow = scene.add.ellipse(0, 0.03, 0.95, 0.36, 0x000000, 0.2);
    this.sprite = scene.add.image(0, 0, key).setOrigin(CHARACTER_ORIGIN.x, CHARACTER_ORIGIN.y).setScale(1 / CHARACTER_PPM);
    this.container = scene.add.container(start.x, start.y, [shadow, this.sprite]);
    this.container.setDepth(start.y);
  }

  get position(): Point {
    return { x: this.container.x, y: this.container.y };
  }

  /** True on the frame a foot landed. */
  stepped(): boolean {
    return this.stepFlag;
  }

  /** Updates size, facing, sway and draw order. `dirX` is the horizontal movement this frame. */
  animate(deltaMs: number, moving: boolean, dirX: number, cameraZoom: number): void {
    this.container.setScale(Math.max(1, this.minScreenHeightPx / (cameraZoom * FIGURE_HEIGHT_M)));
    this.container.setDepth(this.container.y);
    if (Math.abs(dirX) > 0.005) this.sprite.setFlipX(dirX < 0);
    this.stepFlag = false;
    if (moving) {
      this.phase += deltaMs * 0.013;
      const stepIndex = Math.floor(this.phase / Math.PI);
      if (stepIndex !== this.lastStepIndex) {
        this.lastStepIndex = stepIndex;
        this.stepFlag = true;
      }
      this.sprite.y = -Math.abs(Math.sin(this.phase)) * 0.07;
      this.sprite.rotation = Math.sin(this.phase) * 0.045;
    } else {
      this.sprite.y *= 0.8;
      this.sprite.rotation *= 0.8;
    }
  }
}
