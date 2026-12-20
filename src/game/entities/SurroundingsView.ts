import Phaser from 'phaser';
import {
  paintBlock,
  paintClockTower,
  paintCloud,
  paintHills,
  paintMinaret,
  paintSkyGradient,
  type Painted,
} from '../art/skylineArt';
import { mulberry32 } from '../art/pixelUtils';
import { GALLERY, offsetOutline } from '../world/gallery';
import { BLOCKS, CLOCK_TOWER, HAZE_COLOR, MINARETS, hillRidge, type Block } from '../world/surroundings';

/**
 * The scenery beyond the gallery: sky with drifting clouds, hills, a paved plaza around the mosque, a skyline,
 * minarets and the clock tower. Everything is behind the play area and cannot be reached.
 * Pieces are painted a few at a time so the first frame appears quickly.
 */

const BACKGROUND_DEPTH = -600;
const PLAZA_WIDTH_M = 30;
const FRAME_BUDGET_MS = 7;

const depthFor = (y: number): number => BACKGROUND_DEPTH + y * 0.001;

interface Cloud {
  image: Phaser.GameObjects.Image;
  speed: number;
}

export class SurroundingsView {
  private readonly queue: Array<() => void> = [];
  private readonly clouds: Cloud[] = [];
  private textureCount = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.drawGround();
    this.drawSky();
    this.drawHills();

    for (const block of BLOCKS) this.queue.push(() => this.addBlock(block));
    this.queue.push(() => this.addClockTower());
    for (const minaret of MINARETS) {
      this.queue.push(() => {
        const painted = paintMinaret(minaret, 14);
        this.place(painted, minaret.x, minaret.y, 14, depthFor(minaret.y));
      });
    }
  }

  /** Paints queued pieces within a small time budget per frame, and drifts the clouds. */
  update(deltaMs: number): void {
    const start = performance.now();
    while (this.queue.length > 0 && performance.now() - start < FRAME_BUDGET_MS) this.queue.shift()?.();
    const dt = deltaMs / 1000;
    for (const cloud of this.clouds) {
      cloud.image.x += cloud.speed * dt;
      if (cloud.image.x > 900) cloud.image.x = -900;
    }
  }

  private place(painted: Painted, x: number, y: number, ppm: number, depth: number): Phaser.GameObjects.Image {
    const key = `scenery-${this.textureCount++}`;
    this.scene.textures.addCanvas(key, painted.canvas);
    return this.scene.add
      .image(x, y, key)
      .setOrigin(painted.originX / painted.canvas.width, painted.originY / painted.canvas.height)
      .setScale(1 / ppm)
      .setDepth(depth);
  }

  private addBlock(block: Block): void {
    const ppm = Math.abs(block.y) < 170 ? 6 : 4;
    this.place(paintBlock(block, ppm, block.haze, HAZE_COLOR), block.x, block.y, ppm, depthFor(block.y));
  }

  private addClockTower(): void {
    const t = CLOCK_TOWER;
    const flanks: Block[] = [
      { x: t.x - 50, y: t.y - 6, w: 28, d: 20, h: 66, tone: 0xd2c6a6, glass: false, haze: 0.05 },
      { x: t.x + 52, y: t.y - 6, w: 28, d: 20, h: 54, tone: 0xcbbf9f, glass: false, haze: 0.05 },
    ];
    for (const f of flanks) this.addBlock(f);
    this.place(paintClockTower(t, 9), t.x, t.y, 9, depthFor(t.y) + 0.05);
  }

  /** Ground patches and the paved plaza around the mosque. */
  private drawGround(): void {
    const rng = mulberry32(5);
    const patches = this.scene.add.graphics().setDepth(-1095);
    for (let i = 0; i < 46; i++) {
      patches.fillStyle(rng() < 0.5 ? 0xe2d5b4 : 0xf0e6cc, 0.45);
      patches.fillEllipse(-480 + rng() * 960, -250 + rng() * 620, 60 + rng() * 120, 22 + rng() * 40);
    }
    const plaza = offsetOutline(GALLERY.outer, PLAZA_WIDTH_M).map((p) => new Phaser.Math.Vector2(p.x, p.y));
    const g = this.scene.add.graphics().setDepth(-1050);
    g.fillStyle(0xf3ecd8, 1);
    g.fillPoints(plaza, true);
    g.lineStyle(0.8, 0xd5c7a2, 1);
    g.strokePoints(plaza, true);
  }

  private drawSky(): void {
    this.scene.textures.addCanvas('sky-gradient', paintSkyGradient(HAZE_COLOR));
    this.scene.add
      .image(0, -240, 'sky-gradient')
      .setOrigin(0.5, 1)
      .setDisplaySize(2400, 330)
      .setDepth(-1100);

    // A soft sun glow and drifting clouds.
    const glow = document.createElement('canvas');
    glow.width = glow.height = 256;
    const gctx = glow.getContext('2d');
    if (gctx) {
      const g = gctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,248,214,0.95)');
      g.addColorStop(0.25, 'rgba(255,238,180,0.45)');
      g.addColorStop(1, 'rgba(255,238,180,0)');
      gctx.fillStyle = g;
      gctx.fillRect(0, 0, 256, 256);
      this.scene.textures.addCanvas('sun-glow', glow);
      this.scene.add.image(150, -395, 'sun-glow').setDisplaySize(200, 200).setDepth(-1090).setBlendMode(Phaser.BlendModes.ADD);
    }

    const rng = mulberry32(99);
    for (let i = 0; i < 8; i++) {
      const key = `cloud-${i}`;
      this.scene.textures.addCanvas(key, paintCloud(1000 + i));
      const width = 80 + rng() * 120;
      const image = this.scene.add
        .image(-800 + rng() * 1600, -285 - rng() * 120, key)
        .setDisplaySize(width, width * 0.375)
        .setAlpha(0.55 + rng() * 0.35)
        .setDepth(-1085);
      this.clouds.push({ image, speed: 1 + rng() * 2.2 });
    }
  }

  private drawHills(): void {
    const layers = [
      { baseline: -262, color: 0xcdc1a4, seed: 11, scale: 1.9, depth: -950 },
      { baseline: -248, color: 0xd9ccae, seed: 23, scale: 1.0, depth: -940 },
      { baseline: 350, color: 0xdacdae, seed: 31, scale: 0.7, depth: -950 },
    ];
    for (const layer of layers) {
      const ridge = hillRidge(layer.seed, -520, 520).map(([x, h]) => [x, h * layer.scale] as [number, number]);
      const painted = paintHills(ridge, layer.color, 2, 140);
      this.place(painted, 0, layer.baseline, 2, layer.depth);
    }
  }
}
