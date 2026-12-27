import Phaser from 'phaser';
import { createCanvas } from '../art/pixelUtils';
import { paintGlow } from '../art/skylineArt';
import { GALLERY } from '../world/gallery';
import type { Lighting } from '../world/timeOfDay';
import { COURTYARD_OUTLINE, type Point } from '../world/worldData';
import type { GalleryView } from './GalleryView';
import type { SurroundingsView } from './SurroundingsView';

/**
 * Applies the time of day to the whole scene. A "light map" covers the world: it starts as the color of the
 * ambient light (white in the day, blue at night, orange at sunset) and warm pools of light are painted into it
 * where the courtyard, the arcade and the Kaaba are lit. The scene is multiplied by this map, so lit places stay
 * readable at night while everything else gets dark.
 */

const WORLD_HALF_M = 1200;
const MAP_SIZE_PX = 1200; // 2 meters per pixel
const METERS_PER_PX = (WORLD_HALF_M * 2) / MAP_SIZE_PX;

const NIGHT_TINT: [number, number, number] = [0.34, 0.42, 0.7];
const DUSK_TINT: [number, number, number] = [1.0, 0.78, 0.6];

const hex = (c: [number, number, number]): number => (Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255);
const lerp3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** A soft pool of light shaped like an outline: solid inside, fading out beyond the edge. */
function paintLightPool(outline: readonly Point[], spreadM: number, ppm: number): { canvas: HTMLCanvasElement; centerX: number; centerY: number; widthM: number; heightM: number } {
  const xs = outline.map((p) => p.x);
  const ys = outline.map((p) => p.y);
  const pad = spreadM * 1.3;
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const widthM = Math.max(...xs) + pad - minX;
  const heightM = Math.max(...ys) + pad - minY;
  const { canvas, ctx } = createCanvas(Math.ceil(widthM * ppm), Math.ceil(heightM * ppm));
  const path = (): void => {
    ctx.beginPath();
    outline.forEach((p, i) => {
      const x = (p.x - minX) * ppm;
      const y = (p.y - minY) * ppm;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  const steps = 18;
  for (let i = steps; i >= 1; i--) {
    path();
    ctx.strokeStyle = `rgba(255,236,205,${(0.9 / steps) * 0.9})`;
    ctx.lineWidth = (i / steps) * spreadM * 2 * ppm;
    ctx.stroke();
  }
  path();
  ctx.fillStyle = 'rgba(255,236,205,0.92)';
  ctx.fill();
  return { canvas, centerX: minX + widthM / 2, centerY: minY + heightM / 2, widthM, heightM };
}

interface Light {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  /** How strongly this light shows at full night (0 to 1). */
  strength: number;
  /** Fraction of night this light needs before it shows (so lamps come on a little after dusk). */
  skyOnly?: boolean;
}

export class LightingView {
  private readonly map: Phaser.GameObjects.RenderTexture;
  private readonly lights: Light[] = [];
  private lastKey = '';

  constructor(
    scene: Phaser.Scene,
    private readonly surroundings: SurroundingsView,
    private readonly gallery: GalleryView,
  ) {
    this.map = scene.add
      .renderTexture(-WORLD_HALF_M, -WORLD_HALF_M, MAP_SIZE_PX, MAP_SIZE_PX)
      .setOrigin(0, 0)
      .setScale(METERS_PER_PX)
      .setDepth(1e7)
      .setBlendMode(Phaser.BlendModes.MULTIPLY)
      .setVisible(false);

    const make = (key: string, canvas: HTMLCanvasElement, x: number, y: number, widthM: number, heightM: number, strength: number): void => {
      if (!scene.textures.exists(key)) scene.textures.addCanvas(key, canvas);
      const image = scene.make.image({ key, add: false }).setOrigin(0.5, 0.5).setDisplaySize(widthM / METERS_PER_PX, heightM / METERS_PER_PX);
      this.lights.push({ image, x, y, strength });
    };

    // The courtyard is floodlit, the arcade glows, and the Kaaba has its own spotlight.
    const courtyard = paintLightPool(COURTYARD_OUTLINE, 22, 2);
    make('light-courtyard', courtyard.canvas, courtyard.centerX, courtyard.centerY, courtyard.widthM, courtyard.heightM, 0.82);
    const arcade = paintLightPool(GALLERY.outer, 14, 2);
    make('light-arcade', arcade.canvas, arcade.centerX, arcade.centerY, arcade.widthM, arcade.heightM, 0.8);
    make('light-kaaba', paintGlow(255, 238, 205), 0, 0, 70, 70, 0.95);

    // The sky itself stays bright at night (the stars and moon are painted in it).
    const skyLight = createCanvas(4, 128);
    const g = skyLight.ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    skyLight.ctx.fillStyle = g;
    skyLight.ctx.fillRect(0, 0, 4, 128);
    const sky = { widthM: 2400, heightM: 260 };
    make('light-sky', skyLight.canvas, 0, -310 - sky.heightM / 2, sky.widthM, sky.heightM, 0.97);
    this.lights[this.lights.length - 1].skyOnly = true;
  }

  /** Applies a time of day. Cheap when nothing visible has changed. */
  apply(l: Lighting): void {
    this.surroundings.setLighting(l);
    this.gallery.setNight(l.night);

    const key = `${Math.round(l.night * 60)}:${Math.round(l.warmth * 60)}`;
    if (key === this.lastKey) return;
    this.lastKey = key;

    if (l.night < 0.015 && l.warmth < 0.03) {
      this.map.setVisible(false);
      return;
    }
    const dusk = lerp3([1, 1, 1], DUSK_TINT, Math.min(1, l.warmth * 0.7));
    const night = lerp3([1, 1, 1], NIGHT_TINT, l.night);
    const tint: [number, number, number] = [dusk[0] * night[0], dusk[1] * night[1], dusk[2] * night[2]];
    this.map.setVisible(true).clear();
    this.map.fill(hex(tint), 1);
    for (const light of this.lights) {
      const alpha = Math.max(0, Math.min(1, light.strength * Math.pow(l.night, light.skyOnly ? 0.8 : 1.15)));
      if (alpha <= 0.01) continue;
      this.map.draw(light.image, (light.x + WORLD_HALF_M) / METERS_PER_PX, (light.y + WORLD_HALF_M) / METERS_PER_PX, alpha);
    }
  }
}
