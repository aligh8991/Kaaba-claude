import Phaser from 'phaser';
import { COURTYARD_OUTLINE, KAABA } from '../world/worldData';

const COLORS = {
  background: 0xeadfc4,
  floor: 0xf6f0e0,
  edge: 0xb8892f,
  kaaba: 0x17130f,
  kaabaBand: 0xb8892f,
} as const;

/**
 * Step 1-2 smoke test: draws the provisional courtyard and Kaaba from world data
 * (in meters) and fits them to the screen. Real art, movement and collisions come later.
 * NOTE: no text is drawn in the canvas; all text is HTML so Arabic shapes correctly.
 */
export class WorldScene extends Phaser.Scene {
  constructor() {
    super('WorldScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.drawCourtyard();
    this.drawKaaba();
    this.fitToScreen();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.fitToScreen, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.fitToScreen, this);
    });
  }

  private drawCourtyard(): void {
    const g = this.add.graphics();
    const points = COURTYARD_OUTLINE.map((p) => new Phaser.Math.Vector2(p.x, p.y));
    g.fillStyle(COLORS.floor, 1);
    g.fillPoints(points, true);
    g.lineStyle(1.2, COLORS.edge, 1);
    g.strokePoints(points, true);
  }

  private drawKaaba(): void {
    const g = this.add.graphics();
    g.setRotation(Phaser.Math.DegToRad(KAABA.rotationDeg));
    g.fillStyle(COLORS.kaaba, 1);
    g.fillRect(-KAABA.width / 2, -KAABA.depth / 2, KAABA.width, KAABA.depth);
    g.lineStyle(0.5, COLORS.kaabaBand, 1);
    g.strokeRect(-KAABA.width / 2 + 1.2, -KAABA.depth / 2 + 1.2, KAABA.width - 2.4, KAABA.depth - 2.4);
  }

  /** Zoom so the whole courtyard is visible, leaving room for the top bar. */
  private fitToScreen(): void {
    const xs = COURTYARD_OUTLINE.map((p) => p.x);
    const ys = COURTYARD_OUTLINE.map((p) => p.y);
    const widthM = Math.max(...xs) - Math.min(...xs);
    const heightM = Math.max(...ys) - Math.min(...ys);
    const margin = 1.15;
    const { width, height } = this.scale;
    const zoom = Math.min(width / (widthM * margin), height / (heightM * margin));
    this.cameras.main.setZoom(zoom);
    this.cameras.main.centerOn(0, 0);
  }
}
