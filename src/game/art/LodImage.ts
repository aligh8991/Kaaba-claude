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
 * Shows procedural art at several detail levels and picks the one that suits the camera zoom.
 * The coarsest level is built immediately; finer ones are built a moment later so the screen appears quickly.
 */
export class LodImage {
  private readonly entries: Array<{ level: LodLevel; image: Phaser.GameObjects.Image | null }>;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly name: string,
    levels: readonly LodLevel[],
    private readonly render: (ppm: number) => LodArt,
    private readonly depth: number,
  ) {
    this.entries = levels.map((level) => ({ level, image: null }));
    this.build(0);
    for (let i = 1; i < this.entries.length; i++) {
      scene.time.delayedCall(120 * i, () => this.build(i));
    }
  }

  private build(index: number): void {
    const entry = this.entries[index];
    const key = `${this.name}-${entry.level.ppm}`;
    if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    const art = this.render(entry.level.ppm);
    this.scene.textures.addCanvas(key, art.canvas);
    entry.image = this.scene.add
      .image(0, 0, key)
      .setOrigin(art.originX / art.canvas.width, art.originY / art.canvas.height)
      .setScale(1 / entry.level.ppm)
      .setDepth(this.depth)
      .setVisible(false);
  }

  update(cameraZoom: number): void {
    const ready = this.entries.filter((e) => e.image !== null);
    const active = ready.find((e) => cameraZoom < e.level.belowZoom) ?? ready[ready.length - 1];
    for (const e of ready) e.image?.setVisible(e === active);
  }
}
