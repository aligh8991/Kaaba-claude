import { OUTFITS, SKIN_TONES, type Appearance } from '../character/appearance';
import { createCanvas, hardenAlpha } from './pixelUtils';

/**
 * Procedural art for people: the player and the crowd share it. Drawn in meters with y pointing UP and the feet
 * at the origin. Men wear a two-piece white Ihram; women wear modest full-body clothing and a headscarf.
 */

/** Height of the figure on screen, in meters (feet to top of head). */
export const FIGURE_HEIGHT_M = 1.72;
const CANVAS_W_M = 1.3;
const CANVAS_H_M = 2.0;
const FEET_PAD_M = 0.1;

/** Where the feet are inside the character texture, as a fraction of its size (Phaser origin). */
export const CHARACTER_ORIGIN = { x: 0.5, y: (CANVAS_H_M - FEET_PAD_M) / CANVAS_H_M } as const;

const css = (hex: number): string => `#${hex.toString(16).padStart(6, '0')}`;

export interface CharacterArt {
  canvas: HTMLCanvasElement;
  /** Pixel position of the feet inside the canvas. */
  originX: number;
  originY: number;
}

type Ctx = CanvasRenderingContext2D;

function polygon(ctx: Ctx, pts: ReadonlyArray<readonly [number, number]>): void {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function clothGradient(ctx: Ctx, main: string, shade: string, x0: number, x1: number): CanvasGradient {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, main);
  g.addColorStop(0.55, main);
  g.addColorStop(1, shade);
  return g;
}

function drawFace(ctx: Ctx, skin: string, cy: number, rx: number, ry: number): void {
  ctx.fillStyle = skin;
  ellipse(ctx, 0, cy, rx, ry);
  ctx.fill();
  ctx.fillStyle = '#2a1d14';
  ellipse(ctx, -0.045, cy + 0.01, 0.012, 0.017);
  ctx.fill();
  ellipse(ctx, 0.045, cy + 0.01, 0.012, 0.017);
  ctx.fill();
}

function drawMale(ctx: Ctx, a: Appearance): void {
  const outfit = OUTFITS.male[a.outfit];
  const main = css(outfit.color);
  const shade = css(outfit.shade);
  const skin = css(SKIN_TONES[a.skin]);
  const cloth = clothGradient(ctx, main, shade, -0.32, 0.32);

  ctx.fillStyle = '#5a4028'; // sandals
  ellipse(ctx, -0.11, 0.055, 0.1, 0.055);
  ctx.fill();
  ellipse(ctx, 0.11, 0.055, 0.1, 0.055);
  ctx.fill();

  ctx.fillStyle = cloth; // lower garment (izar)
  polygon(ctx, [[-0.29, 0.1], [0.29, 0.1], [0.25, 0.94], [-0.25, 0.94]]);
  ctx.fill();
  ctx.strokeStyle = shade;
  ctx.lineWidth = 0.012;
  ctx.globalAlpha = 0.55;
  for (const x of [-0.12, 0.03, 0.15]) {
    ctx.beginPath();
    ctx.moveTo(x, 0.14);
    ctx.lineTo(x * 0.85, 0.9);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = skin; // forearms and hands
  ellipse(ctx, -0.355, 0.92, 0.052, 0.13);
  ctx.fill();
  ellipse(ctx, 0.355, 0.92, 0.052, 0.13);
  ctx.fill();
  ellipse(ctx, -0.355, 0.78, 0.05, 0.05);
  ctx.fill();
  ellipse(ctx, 0.355, 0.78, 0.05, 0.05);
  ctx.fill();

  ctx.fillStyle = cloth; // upper garment (rida) and upper arms
  polygon(ctx, [[-0.27, 0.88], [0.27, 0.88], [0.3, 1.28], [0.17, 1.38], [-0.17, 1.38], [-0.3, 1.28]]);
  ctx.fill();
  ellipse(ctx, -0.335, 1.17, 0.07, 0.17);
  ctx.fill();
  ellipse(ctx, 0.335, 1.17, 0.07, 0.17);
  ctx.fill();
  ctx.strokeStyle = shade;
  ctx.lineWidth = 0.02;
  ctx.beginPath();
  ctx.moveTo(0.2, 1.36);
  ctx.lineTo(-0.2, 0.96);
  ctx.stroke();

  ctx.fillStyle = skin; // neck and head
  ctx.fillRect(-0.05, 1.36, 0.1, 0.1);
  ellipse(ctx, -0.122, 1.57, 0.03, 0.04);
  ctx.fill();
  ellipse(ctx, 0.122, 1.57, 0.03, 0.04);
  ctx.fill();
  drawFace(ctx, skin, 1.58, 0.12, 0.145);
  ctx.save(); // short dark hair
  ctx.beginPath();
  ctx.rect(-0.3, 1.63, 0.6, 0.3);
  ctx.clip();
  ctx.fillStyle = '#241812';
  ellipse(ctx, 0, 1.585, 0.132, 0.155);
  ctx.fill();
  ctx.restore();
}

function drawFemale(ctx: Ctx, a: Appearance): void {
  const outfit = OUTFITS.female[a.outfit];
  const main = css(outfit.color);
  const shade = css(outfit.shade);
  const skin = css(SKIN_TONES[a.skin]);
  const cloth = clothGradient(ctx, main, shade, -0.34, 0.34);

  ctx.fillStyle = '#3a2d22'; // shoe tips
  ellipse(ctx, -0.1, 0.045, 0.08, 0.045);
  ctx.fill();
  ellipse(ctx, 0.1, 0.045, 0.08, 0.045);
  ctx.fill();

  ctx.fillStyle = cloth; // full-length gown
  polygon(ctx, [[-0.34, 0.04], [0.34, 0.04], [0.26, 0.95], [0.3, 1.28], [0.17, 1.38], [-0.17, 1.38], [-0.3, 1.28], [-0.26, 0.95]]);
  ctx.fill();
  ctx.strokeStyle = shade;
  ctx.lineWidth = 0.012;
  ctx.globalAlpha = 0.6;
  for (const x of [-0.16, -0.04, 0.09, 0.2]) {
    ctx.beginPath();
    ctx.moveTo(x, 0.08);
    ctx.lineTo(x * 0.75, 0.9);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = cloth; // long sleeves, close to the body
  polygon(ctx, [[-0.27, 1.34], [-0.36, 1.2], [-0.37, 0.76], [-0.29, 0.76], [-0.25, 1.1]]);
  ctx.fill();
  polygon(ctx, [[0.27, 1.34], [0.36, 1.2], [0.37, 0.76], [0.29, 0.76], [0.25, 1.1]]);
  ctx.fill();
  ctx.fillStyle = skin; // hands
  ellipse(ctx, -0.33, 0.72, 0.045, 0.05);
  ctx.fill();
  ellipse(ctx, 0.33, 0.72, 0.045, 0.05);
  ctx.fill();

  ctx.fillStyle = cloth; // headscarf with shoulder drape
  polygon(ctx, [[-0.2, 1.5], [0.2, 1.5], [0.28, 1.25], [-0.28, 1.25]]);
  ctx.fill();
  ellipse(ctx, 0, 1.585, 0.166, 0.19);
  ctx.fill();
  drawFace(ctx, skin, 1.56, 0.095, 0.115);
  ctx.strokeStyle = shade;
  ctx.lineWidth = 0.016;
  ctx.beginPath();
  ctx.ellipse(0, 1.56, 0.105, 0.125, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/** Renders a person at `ppm` pixels per meter. */
export function renderCharacter(appearance: Appearance, ppm: number): CharacterArt {
  const width = Math.ceil(CANVAS_W_M * ppm);
  const height = Math.ceil(CANVAS_H_M * ppm);
  const { canvas, ctx } = createCanvas(width, height);
  const originX = (CANVAS_W_M / 2) * ppm;
  const originY = (CANVAS_H_M - FEET_PAD_M) * ppm;
  ctx.setTransform(ppm, 0, 0, -ppm, originX, originY);

  if (appearance.gender === 'male') drawMale(ctx, appearance);
  else drawFemale(ctx, appearance);

  // Soft light from the left and a little shade on the right, only on the figure itself.
  ctx.globalCompositeOperation = 'source-atop';
  const light = ctx.createLinearGradient(-0.4, 0, 0.4, 0);
  light.addColorStop(0, 'rgba(255,255,255,0.12)');
  light.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = light;
  ctx.fillRect(-0.7, -0.1, 1.4, 2.1);
  ctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  hardenAlpha(ctx, width, height);

  // Crisp dark outline: a tinted copy of the silhouette drawn underneath, offset in every direction.
  const silhouette = createCanvas(width, height);
  silhouette.ctx.drawImage(canvas, 0, 0);
  silhouette.ctx.globalCompositeOperation = 'source-in';
  silhouette.ctx.fillStyle = '#20150d';
  silhouette.ctx.fillRect(0, 0, width, height);
  const r = Math.max(1, Math.round(ppm * 0.016));
  ctx.globalCompositeOperation = 'destination-over';
  for (const [dx, dy] of [[-r, 0], [r, 0], [0, -r], [0, r], [-r, -r], [r, -r], [-r, r], [r, r]]) {
    ctx.drawImage(silhouette.canvas, dx, dy);
  }
  ctx.globalCompositeOperation = 'source-over';

  return { canvas, originX, originY };
}
