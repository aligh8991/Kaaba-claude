import { COURTYARD_OUTLINE } from '../world/worldData';
import type { LodArt } from './LodImage';
import { createCanvas, hardenAlpha, mulberry32 } from './pixelUtils';

/**
 * Procedural white-marble courtyard floor: slab seams, soft tonal variation, fine veins,
 * and a stone threshold band where the floor meets the surrounding galleries.
 * Slab size and colors are provisional until verified against references.
 */

const SLAB_M = 1.2;
const EDGE_BAND_M = 1.0;
const MARGIN_M = 0.6;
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

export function renderFloorTexture(ppm: number): LodArt {
  const xs = COURTYARD_OUTLINE.map((p) => p.x);
  const ys = COURTYARD_OUTLINE.map((p) => p.y);
  const minX = Math.min(...xs) - MARGIN_M;
  const minY = Math.min(...ys) - MARGIN_M;
  const width = Math.ceil((Math.max(...xs) + MARGIN_M - minX) * ppm);
  const height = Math.ceil((Math.max(...ys) + MARGIN_M - minY) * ppm);
  const { canvas, ctx } = createCanvas(width, height);

  // 1. Marble tone: soft large patches, medium variation, per-slab shifts and fine grain.
  const image = ctx.createImageData(width, height);
  const data = image.data;
  for (let py = 0; py < height; py++) {
    const wy = py / ppm + minY;
    const slabY = Math.floor(wy / SLAB_M);
    for (let px = 0; px < width; px++) {
      const wx = px / ppm + minX;
      const slabX = Math.floor(wx / SLAB_M);
      const patches = (valueNoise(wx / 11, wy / 11, 1) - 0.5) * 0.035;
      const medium = (valueNoise(wx / 2.6, wy / 2.6, 2) - 0.5) * 0.02;
      const perSlab = (hash2(slabX, slabY, 7) - 0.5) * 0.016 + ((slabX + slabY) & 1) * 0.004;
      const grain = (hash2(px, py, 13) - 0.5) * 0.02;
      const f = 1 + patches + medium + perSlab + grain;
      const i = (py * width + px) * 4;
      data[i] = Math.min(255, BASE.r * f);
      data[i + 1] = Math.min(255, BASE.g * f);
      data[i + 2] = Math.min(255, BASE.b * f * 0.99);
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  // Everything below is drawn in world meters.
  ctx.setTransform(ppm, 0, 0, ppm, -minX * ppm, -minY * ppm);
  const outline = () => {
    ctx.beginPath();
    COURTYARD_OUTLINE.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
  };

  // 2. Slab seams.
  ctx.strokeStyle = 'rgba(110, 98, 80, 0.2)';
  ctx.lineWidth = 0.04;
  ctx.beginPath();
  for (let x = Math.ceil(minX / SLAB_M) * SLAB_M; x < minX + width / ppm; x += SLAB_M) {
    ctx.moveTo(x, minY);
    ctx.lineTo(x, minY + height / ppm);
  }
  for (let y = Math.ceil(minY / SLAB_M) * SLAB_M; y < minY + height / ppm; y += SLAB_M) {
    ctx.moveTo(minX, y);
    ctx.lineTo(minX + width / ppm, y);
  }
  ctx.stroke();

  // 3. Fine veins: short wandering lines.
  const rng = mulberry32(2024);
  ctx.strokeStyle = 'rgba(150, 138, 118, 0.13)';
  ctx.lineCap = 'round';
  for (let n = 0; n < 220; n++) {
    let x = minX + rng() * (width / ppm);
    let y = minY + rng() * (height / ppm);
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

  // 4. Stone threshold band along the edge, clipped to the inside of the outline.
  ctx.save();
  outline();
  ctx.clip();
  ctx.lineJoin = 'miter';
  outline();
  ctx.strokeStyle = 'rgba(176, 156, 120, 0.5)';
  ctx.lineWidth = EDGE_BAND_M * 2;
  ctx.stroke();
  outline();
  ctx.strokeStyle = 'rgba(96, 80, 56, 0.55)';
  ctx.lineWidth = 0.16;
  ctx.stroke();
  ctx.restore();

  // 5. Cut away everything outside the courtyard and keep crisp pixel edges.
  ctx.globalCompositeOperation = 'destination-in';
  outline();
  ctx.fillStyle = '#000';
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  hardenAlpha(ctx, width, height);

  return { canvas, originX: -minX * ppm, originY: -minY * ppm };
}
