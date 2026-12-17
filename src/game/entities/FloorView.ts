import Phaser from 'phaser';
import { LodImage, type LodLevel } from '../art/LodImage';
import { floorSeams, renderFloorTexture } from '../art/floorArt';
import { PIXEL_RATIO } from '../render/pixelRatio';
import { COURTYARD_OUTLINE } from '../world/worldData';

// Floor textures are large, so the finest level stays at a size every phone GPU can hold.
const LEVELS: readonly LodLevel[] = [
  { ppm: 5, belowZoom: 7 * PIXEL_RATIO },
  { ppm: 15, belowZoom: Infinity },
];

/** The marble courtyard floor, drawn behind everything else, with sharp vector seams and edge line. */
export class FloorView extends LodImage {
  private readonly seams: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    super(scene, 'floor', LEVELS, renderFloorTexture, -1000);

    this.seams = scene.add.graphics().setDepth(-999);
    this.seams.lineStyle(0.045, 0x6e6250, 0.2);
    for (const [a, b] of floorSeams()) {
      this.seams.beginPath();
      this.seams.moveTo(a.x, a.y);
      this.seams.lineTo(b.x, b.y);
      this.seams.strokePath();
    }

    const edge = scene.add.graphics().setDepth(-998);
    edge.lineStyle(0.2, 0x604f36, 0.6);
    edge.strokePoints(
      COURTYARD_OUTLINE.map((p) => new Phaser.Math.Vector2(p.x, p.y)),
      true,
    );
  }

  override update(cameraZoom: number): void {
    super.update(cameraZoom);
    // Seams fade in as the camera gets close enough to see them.
    const cssZoom = cameraZoom / PIXEL_RATIO;
    this.seams.setAlpha(Math.max(0, Math.min(1, (cssZoom - 5) / 6)));
  }
}
