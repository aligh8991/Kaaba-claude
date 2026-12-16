import Phaser from 'phaser';
import { kaabaGeometry, renderKaabaTexture } from '../art/kaabaArt';

interface Level {
  /** Pixels per meter the texture is drawn at. */
  ppm: number;
  /** Used while the camera zoom (screen pixels per meter) is below this value. */
  belowZoom: number;
}

// A coarse texture when zoomed out (sharper, no shimmer) and a fine one when zoomed in.
const LEVELS: readonly Level[] = [
  { ppm: 10, belowZoom: 9 },
  { ppm: 40, belowZoom: Infinity },
];

/** Shows the Kaaba using the texture that suits the current zoom, and sorts it against the player by depth. */
export class KaabaView {
  private readonly images: Array<{ image: Phaser.GameObjects.Image; belowZoom: number }> = [];

  constructor(scene: Phaser.Scene) {
    const sortY = kaabaGeometry().sortY;
    for (const level of LEVELS) {
      const key = `kaaba-${level.ppm}`;
      if (scene.textures.exists(key)) scene.textures.remove(key);
      const art = renderKaabaTexture(level.ppm);
      scene.textures.addCanvas(key, art.canvas);
      const image = scene.add
        .image(0, 0, key)
        .setOrigin(art.originX / art.canvas.width, art.originY / art.canvas.height)
        .setScale(1 / level.ppm)
        .setDepth(sortY)
        .setVisible(false);
      this.images.push({ image, belowZoom: level.belowZoom });
    }
  }

  update(cameraZoom: number): void {
    const active = this.images.find((i) => cameraZoom < i.belowZoom) ?? this.images[this.images.length - 1];
    for (const i of this.images) i.image.setVisible(i === active);
  }
}
