import { COURTYARD_OUTLINE, type Point } from '../world/worldData';
import type { LodArt } from './LodImage';
import { createCanvas, hardenAlpha, mulberry32 } from './pixelUtils';

/**
 * Procedural white-marble courtyard floor: soft tonal variation, per-slab tints, fine veins, fine grain and a stone
 * threshold band where the floor meets the surrounding galleries. Slab seams are NOT painted here: they are
 * drawn as sharp vector lines by FloorView, so they stay crisp at any zoom.
 * Slab size and colors are provisional until verified against references.
 */

export const SLAB_M = 1.2;
const EDGE_BAND_M = 1.0;
const MARGIN_M = 0.6;
const TONE_PPM = 4;
const BASE = { r: 241, g: 235, b: 220 };

function hash2(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise in [0, 1]. */
function valueNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

interface FloorBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function floorBounds(): FloorBounds {
  const xs = COURTYARD_OUTLINE.map((p) => p.x);
  const ys = COURTYARD_OUTLINE.map((p) => p.y);
  return {
    minX: Math.min(...xs) - MARGIN_M,
    minY: Math.min(...ys) - MARGIN_M,
    maxX: Math.max(...xs) + MARGIN_M,
    maxY: Math.max(...ys) + MARGIN_M,
  };
}

let toneCanvas: HTMLCanvasElement | null = null;

/** Large-scale marble tone, computed once at low resolution and stretched to any detail level. */
function getTone(b: FloorBounds): HTMLCanvasElement {
  if (toneCanvas) return toneCanvas;
  const width = Math.ceil((b.maxX - b.minX) * TONE_PPM);
  const height = Math.ceil((b.maxY - b.minY) * TONE_PPM);
  const { canvas, ctx } = createCanvas(width, height);
  const image = ctx.createImageData(width, height);
  const data = image.data;
  for (let py = 0; py < height; py++) {
    const wy = py / TONE_PPM + b.minY;
    for (let px = 0; px < width; px++) {
      const wx = px / TONE_PPM + b.minX;
      const f = 1 + (valueNoise(wx / 11, wy / 11, 1) - 0.5) * 0.035 + (valueNoise(wx / 2.6, wy / 2.6, 2) - 0.5) * 0.02;
      const i = (py * width + px) * 4;
      data[i] = Math.min(255, BASE.r * f);
      data[i + 1] = Math.min(255, BASE.g * f);
      data[i + 2] = Math.min(255, BASE.b * f * 0.99);
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  toneCanvas = canvas;
  return canvas;
}

function grainPattern(ctx: CanvasRenderingContext2D): CanvasPattern {
  const { canvas, ctx: tile } = createCanvas(128, 128);
  const rng = mulberry32(77);
  const image = tile.createImageData(128, 128);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = 225 + rng() * 30;
    image.data[i] = v;
    image.data[i + 1] = v;
    image.data[i + 2] = v;
    image.data[i + 3] = 255;
  }
  tile.putImageData(image, 0, 0);
  const pattern = ctx.createPattern(canvas, 'repeat');
  if (!pattern) throw new Error('Could not create the marble grain pattern');
  return pattern;
}

export function renderFloorTexture(ppm: number): LodArt {
  const b = floorBounds();
  const width = Math.ceil((b.maxX - b.minX) * ppm);
  const height = Math.ceil((b.maxY - b.minY) * ppm);
  const { canvas, ctx } = createCanvas(width, height);

  // 1. Tone, stretched smoothly from the low-resolution field.
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(getTone(b), 0, 0, width, height);

  // Everything below is drawn in world meters.
  ctx.setTransform(ppm, 0, 0, ppm, -b.minX * ppm, -b.minY * ppm);
  const outline = () => {
    ctx.beginPath();
    COURTYARD_OUTLINE.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
  };

  // 2. Each slab gets a slightly different tint.
  const x0 = Math.floor(b.minX / SLAB_M);
  const x1 = Math.ceil(b.maxX / SLAB_M);
  const y0 = Math.floor(b.minY / SLAB_M);
  const y1 = Math.ceil(b.maxY / SLAB_M);
  for (let sy = y0; sy < y1; sy++) {
    for (let sx = x0; sx < x1; sx++) {
      const h = hash2(sx, sy, 7);
      const alpha = 0.008 + (Math.abs(h - 0.5) * 2) * 0.026;
      ctx.fillStyle = h > 0.5 ? `rgba(255,255,255,${alpha.toFixed(3)})` : `rgba(96,80,50,${alpha.toFixed(3)})`;
      ctx.fillRect(sx * SLAB_M, sy * SLAB_M, SLAB_M, SLAB_M);
    }
  }

  // 3. Fine veins: short wandering lines.
  const rng = mulberry32(2024);
  ctx.strokeStyle = 'rgba(150, 138, 118, 0.13)';
  ctx.lineCap = 'round';
  const widthM = b.maxX - b.minX;
  const heightM = b.maxY - b.minY;
  const veinCount = Math.round((widthM * heightM) / 190);
  for (let n = 0; n < veinCount; n++) {
    let x = b.minX + rng() * widthM;
    let y = b.minY + rng() * heightM;
    let angle = rng() * Math.PI * 2;
    ctx.lineWidth = 0.02 + rng() * 0.04;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      angle += (rng() - 0.5) * 0.7;
      x += Math.cos(angle) * 0.5;
      y += Math.sin(angle) * 0.5;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // 4. Fine grain (a small repeating noise tile, cheap at any size).
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = grainPattern(ctx);
  ctx.fillRect(b.minX, b.minY, widthM, heightM);
  ctx.globalAlpha = 1;

  // 5. Stone threshold band along the edge, clipped to the inside of the outline.
  ctx.save();
  outline();
  ctx.clip();
  ctx.lineJoin = 'miter';
  outline();
  ctx.strokeStyle = 'rgba(176, 156, 120, 0.5)';
  ctx.lineWidth = EDGE_BAND_M * 2;
  ctx.stroke();
  ctx.restore();

  // 6. Cut away everything outside the courtyard.
  ctx.globalCompositeOperation = 'destination-in';
  outline();
  ctx.fillStyle = '#000';
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  hardenAlpha(ctx, width, height);

  return { canvas, originX: -b.minX * ppm, originY: -b.minY * ppm };
}

/** Slab seams as straight segments clipped to the courtyard outline (drawn as sharp vector lines). */
export function floorSeams(): Array<[Point, Point]> {
  const b = floorBounds();
  const poly = COURTYARD_OUTLINE;
  const seams: Array<[Point, Point]> = [];

  const crossings = (axis: 'x' | 'y', c: number): number[] => {
    const other = axis === 'x' ? 'y' : 'x';
    const out: number[] = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const d = poly[(i + 1) % poly.length];
      if ((a[axis] - c) * (d[axis] - c) < 0) out.push(a[other] + ((c - a[axis]) * (d[other] - a[other])) / (d[axis] - a[axis]));
    }
    return out.sort((p, q) => p - q);
  };

  for (let x = Math.ceil(b.minX / SLAB_M) * SLAB_M; x < b.maxX; x += SLAB_M) {
    const ys = crossings('x', x);
    for (let i = 0; i + 1 < ys.length; i += 2) seams.push([{ x, y: ys[i] }, { x, y: ys[i + 1] }]);
  }
  for (let y = Math.ceil(b.minY / SLAB_M) * SLAB_M; y < b.maxY; y += SLAB_M) {
    const xs = crossings('y', y);
    for (let i = 0; i + 1 < xs.length; i += 2) seams.push([{ x: xs[i], y }, { x: xs[i + 1], y }]);
  }
  return seams;
}
