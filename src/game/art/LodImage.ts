import Phaser from 'phaser';

export interface LodLevel {
  /** Pixels per meter the texture is drawn at. */
  ppm: number;
  /** Used while the camera zoom (screen pixels per meter) is below this value. */
  belowZoom: number;
}

export interface LodArt {
  canvas: HTMLCanvasElement;
  /** Pixel position inside the canvas of the world point (0, 0). */
  originX: number;
  originY: number;
}

/**
 * For big objects that people walk around: the picture is cut into vertical strips, and each strip is drawn
 * in front of or behind a person depending on that strip's own ground line. This keeps people from appearing
 * to walk through slanted walls.
 */
export interface LodSlices {
  count: number;
  /** Depth for the strip centered at world x (use the y of the object's front edge at that x). */
  depthAtWorldX: (x: number) => number;
}

/**
 * Shows procedural art at several detail levels and picks the one that suits the camera zoom.
 * The coarsest level is built immediately; finer ones are built a moment later so the screen appears quickly.
 */
export class LodImage {
  private readonly entries: Array<{ level: LodLevel; images: Phaser.GameObjects.Image[] }>;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly name: string,
    levels: readonly LodLevel[],
    private readonly render: (ppm: number) => LodArt,
    private readonly depth: number,
    private readonly slices?: LodSlices,
  ) {
    this.entries = levels.map((level) => ({ level, images: [] }));
    this.build(0);
    for (let i = 1; i < this.entries.length; i++) {
      scene.time.delayedCall(120 * i, () => this.build(i));
    }
  }

  private build(index: number): void {
    const entry = this.entries[index];
    const ppm = entry.level.ppm;
    const key = `${this.name}-${ppm}`;
    if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    const art = this.render(ppm);
    this.scene.textures.addCanvas(key, art.canvas);
    const { width, height } = art.canvas;

    const make = (depth: number, cropX?: number, cropW?: number): Phaser.GameObjects.Image => {
      const image = this.scene.add
        .image(0, 0, key)
        .setOrigin(art.originX / width, art.originY / height)
        .setScale(1 / ppm)
        .setDepth(depth)
        .setVisible(false);
      if (cropX !== undefined && cropW !== undefined) image.setCrop(cropX, 0, cropW, height);
      return image;
    };

    if (!this.slices) {
      entry.images = [make(this.depth)];
      return;
    }
    const { count, depthAtWorldX } = this.slices;
    const stripW = Math.ceil(width / count);
    for (let s = 0; s < count; s++) {
      const x0 = s * stripW;
      const w = Math.min(stripW, width - x0);
      if (w <= 0) break;
      const worldX = (x0 + w / 2 - art.originX) / ppm;
      entry.images.push(make(depthAtWorldX(worldX), x0, w));
    }
  }

  update(cameraZoom: number): void {
    const ready = this.entries.filter((e) => e.images.length > 0);
    const active = ready.find((e) => cameraZoom < e.level.belowZoom) ?? ready[ready.length - 1];
    for (const e of ready) for (const image of e.images) image.setVisible(e === active);
  }
}
