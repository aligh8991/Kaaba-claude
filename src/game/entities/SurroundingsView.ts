import Phaser from 'phaser';
import {
  paintCloud,
  paintDesert,
  paintGlow,
  paintMinaret,
  paintMoon,
  paintMountain,
  paintPlaza,
  paintSkyGradient,
  type Painted,
} from '../art/skylineArt';
import { mulberry32 } from '../art/pixelUtils';
import { GALLERY, offsetOutline } from '../world/gallery';
import { HAZE_COLOR, MINARETS, MOUNTAINS, PLAZA_WIDTH_M } from '../world/surroundings';
import type { Lighting } from '../world/timeOfDay';

/**
 * Everything beyond the gallery: sky (day, dusk and night, with sun, moon, stars and drifting clouds), mountains,
 * desert, the paved plaza and the minarets. It is always behind the play area and cannot be reached.
 * Pieces are painted a few at a time so the first frame appears quickly.
 */

const BACKGROUND_DEPTH = -600;
const FRAME_BUDGET_MS = 7;
const SKY_TOP = -240;
const SKY_HEIGHT = 330;

const depthFor = (y: number): number => BACKGROUND_DEPTH + y * 0.001;

interface Cloud {
  image: Phaser.GameObjects.Image;
  speed: number;
  baseAlpha: number;
}

export class SurroundingsView {
  private readonly queue: Array<() => void> = [];
  private readonly clouds: Cloud[] = [];
  private textureCount = 0;
  private skyDay!: Phaser.GameObjects.Image;
  private skyDusk!: Phaser.GameObjects.Image;
  private sun!: Phaser.GameObjects.Image;
  private moon!: Phaser.GameObjects.Image;
  private stars!: Phaser.GameObjects.Graphics;
  private readonly minaretGlows: Phaser.GameObjects.Image[] = [];
  private lighting?: Lighting;

  constructor(private readonly scene: Phaser.Scene) {
    this.drawSky();
    this.queue.push(() => this.drawDesert());
    this.queue.push(() => this.drawPlaza());
    for (const layer of MOUNTAINS) {
      this.queue.push(() => {
        const painted = paintMountain(layer, 1.5, HAZE_COLOR);
        this.place(painted, 0, layer.baseline, 1.5, layer.depth);
      });
    }
    for (const minaret of MINARETS) {
      this.queue.push(() => {
        this.place(paintMinaret(minaret, 14), minaret.x, minaret.y, 14, depthFor(minaret.y));
        this.addMinaretGlow(minaret.x, minaret.y, minaret.height);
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

  /** Blends the sky, sun, moon, stars and clouds between day, dusk and night. */
  setLighting(l: Lighting): void {
    this.lighting = l;
    this.skyDay.setAlpha(l.daylight);
    this.skyDusk.setAlpha(Math.min(1, l.warmth * 1.1));
    this.sun.setAlpha(Math.min(1, l.daylight * 1.1)).setTint(l.warmth > 0.3 ? 0xffb26a : 0xffffff);
    this.moon.setAlpha(Math.max(0, l.night * 1.2 - 0.1));
    this.stars.setAlpha(Math.max(0, l.night * 1.3 - 0.3));
    for (const cloud of this.clouds) cloud.image.setAlpha(cloud.baseAlpha * (0.35 + 0.65 * l.daylight));
    for (const glow of this.minaretGlows) glow.setAlpha(l.night * 0.9);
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

  private addMinaretGlow(x: number, y: number, height: number): void {
    if (!this.scene.textures.exists('warm-glow')) this.scene.textures.addCanvas('warm-glow', paintGlow(255, 214, 140));
    const glow = this.scene.add
      .image(x, y - height * 0.7 * 0.97, 'warm-glow')
      .setDisplaySize(16, 16)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(depthFor(y) + 0.01)
      .setAlpha(this.lighting ? this.lighting.night * 0.9 : 0);
    this.minaretGlows.push(glow);
  }

  private drawDesert(): void {
    const painted = paintDesert(1400, 700, 1);
    this.place(painted, 0, 80, 1, -1095);
  }

  private drawPlaza(): void {
    const outline = offsetOutline(GALLERY.outer, PLAZA_WIDTH_M);
    this.place(paintPlaza(outline, 4), 0, 0, 4, -1050);
  }

  private drawSky(): void {
    const sky = (key: string, kind: 'day' | 'night' | 'dusk', depth: number): Phaser.GameObjects.Image => {
      this.scene.textures.addCanvas(key, paintSkyGradient(kind, HAZE_COLOR));
      return this.scene.add.image(0, SKY_TOP, key).setOrigin(0.5, 1).setDisplaySize(2400, SKY_HEIGHT).setDepth(depth);
    };
    sky('sky-night', 'night', -1101);
    this.skyDay = sky('sky-day', 'day', -1100);
    this.skyDusk = sky('sky-dusk', 'dusk', -1099);

    // Stars, moon and sun.
    const rng = mulberry32(8);
    this.stars = this.scene.add.graphics().setDepth(-1097);
    for (let i = 0; i < 260; i++) {
      const size = rng() < 0.12 ? 0.9 : 0.45;
      this.stars.fillStyle(0xfff6dc, 0.55 + rng() * 0.45);
      this.stars.fillCircle(-900 + rng() * 1800, SKY_TOP - 8 - rng() * (SKY_HEIGHT - 20), size);
    }
    this.scene.textures.addCanvas('moon', paintMoon());
    this.moon = this.scene.add.image(-120, -392, 'moon').setDisplaySize(30, 30).setDepth(-1096);
    this.scene.textures.addCanvas('sun-glow', paintGlow(255, 244, 205));
    this.sun = this.scene.add.image(150, -395, 'sun-glow').setDisplaySize(200, 200).setDepth(-1094).setBlendMode(Phaser.BlendModes.ADD);

    // Drifting clouds.
    const crng = mulberry32(99);
    for (let i = 0; i < 8; i++) {
      const key = `cloud-${i}`;
      this.scene.textures.addCanvas(key, paintCloud(1000 + i));
      const width = 80 + crng() * 120;
      const baseAlpha = 0.55 + crng() * 0.35;
      const image = this.scene.add
        .image(-800 + crng() * 1600, -285 - crng() * 120, key)
        .setDisplaySize(width, width * 0.375)
        .setAlpha(baseAlpha)
        .setDepth(-1085);
      this.clouds.push({ image, speed: 1 + crng() * 2.2, baseAlpha });
    }
  }
}
