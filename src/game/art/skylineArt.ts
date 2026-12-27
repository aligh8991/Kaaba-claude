import { WALL_VIEW_SCALE } from './kaabaArt';
import { createCanvas, mulberry32 } from './pixelUtils';
import { ridgeHeight, type Minaret, type MountainLayer } from '../world/surroundings';
import type { Point } from '../world/worldData';

/**
 * Painted scenery for the view beyond the gallery: minarets, mountains, desert, the paved plaza, the sky.
 * Each piece is drawn once onto a canvas (smooth shading, fine detail), then shown as a picture.
 */

const K = WALL_VIEW_SCALE;

export interface Painted {
  canvas: HTMLCanvasElement;
  /** Pixel position of the object's anchor point inside the canvas. */
  originX: number;
  originY: number;
}

type Ctx = CanvasRenderingContext2D;

const css = (hex: number, alpha = 1): string => {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
};

function mix(a: number, b: number, t: number): number {
  const ch = (s: number): number => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

const smoothstep = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function hash(ix: number, iy: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/* ------------------------------------------------------------------- minaret */

function goldBar(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, '#f0d27c');
  g.addColorStop(0.5, '#c79a3b');
  g.addColorStop(1, '#8a6420');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/**
 * A slender minaret: a smoothly shaded octagonal shaft with pointed windows and stone courses, a gold-trimmed
 * collar under each balcony, balconies with arcaded railings, a lantern, and a lead-grey cap with a gold finial.
 * Anchor: the foot of the tower.
 */
export function paintMinaret(m: Minaret, ppm: number): Painted {
  const h = m.height;
  const shaftH = h * 0.8;
  const baseW = 5.6;
  const topW = 3.8;
  const W = Math.ceil(26 * ppm);
  const H = Math.ceil((h * 1.12 * K + 12) * ppm);
  const { canvas, ctx } = createCanvas(W, H);
  const ox = W * 0.62;
  const oy = (h * 1.12 * K + 7) * ppm;
  const X = (x: number): number => ox + x * ppm;
  const Y = (hgt: number): number => oy - hgt * K * ppm;
  const widthAt = (hgt: number): number => baseW + (topW - baseW) * (hgt / shaftH);

  // Soft shadow stretching to the lower left.
  const shadow = ctx.createLinearGradient(X(0), oy, X(-22), oy + 8 * ppm);
  shadow.addColorStop(0, 'rgba(60,45,25,0.26)');
  shadow.addColorStop(1, 'rgba(60,45,25,0)');
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.moveTo(X(-baseW / 2), oy);
  ctx.lineTo(X(baseW / 2), oy);
  ctx.lineTo(X(-10), oy + 9 * ppm);
  ctx.lineTo(X(-26), oy + 5 * ppm);
  ctx.closePath();
  ctx.fill();

  // Podium.
  const podium = ctx.createLinearGradient(X(-baseW / 2 - 1.4), 0, X(baseW / 2 + 1.4), 0);
  podium.addColorStop(0, '#efe6cd');
  podium.addColorStop(1, '#bfb393');
  ctx.fillStyle = podium;
  ctx.fillRect(X(-baseW / 2 - 1.4), Y(3.4), (baseW + 2.8) * ppm, 3.4 * K * ppm);
  ctx.fillStyle = 'rgba(70,55,30,0.35)';
  ctx.fillRect(X(-baseW / 2 - 1.4), Y(0.8), (baseW + 2.8) * ppm, 0.8 * K * ppm);

  // Shaft: three visible faces of the octagon, shaded smoothly (left lit, middle softer, right in shade).
  const faceEdges = [-1, -0.34, 0.34, 1];
  const faceColors = [
    ['#f6efdb', '#ebe1c6'],
    ['#ebe1c6', '#dccfae'],
    ['#d6c9a8', '#bcae8b'],
  ];
  for (let f = 0; f < 3; f++) {
    const a = faceEdges[f];
    const b = faceEdges[f + 1];
    const grad = ctx.createLinearGradient(X(a * baseW / 2), 0, X(b * baseW / 2), 0);
    grad.addColorStop(0, faceColors[f][0]);
    grad.addColorStop(1, faceColors[f][1]);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(X(a * widthAt(3.4) / 2), Y(3.4));
    ctx.lineTo(X(b * widthAt(3.4) / 2), Y(3.4));
    ctx.lineTo(X(b * widthAt(shaftH) / 2), Y(shaftH));
    ctx.lineTo(X(a * widthAt(shaftH) / 2), Y(shaftH));
    ctx.closePath();
    ctx.fill();
  }
  // Stone courses and edge lines.
  ctx.strokeStyle = 'rgba(110,90,55,0.14)';
  ctx.lineWidth = Math.max(1, 0.05 * ppm);
  for (let hgt = 5; hgt < shaftH; hgt += 2.6) {
    ctx.beginPath();
    ctx.moveTo(X(-widthAt(hgt) / 2), Y(hgt));
    ctx.lineTo(X(widthAt(hgt) / 2), Y(hgt));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(90,70,40,0.28)';
  ctx.lineWidth = Math.max(1, 0.08 * ppm);
  for (const e of [-0.34, 0.34]) {
    ctx.beginPath();
    ctx.moveTo(X(e * widthAt(3.4) / 2), Y(3.4));
    ctx.lineTo(X(e * widthAt(shaftH) / 2), Y(shaftH));
    ctx.stroke();
  }
  // Pointed windows on the middle face, in a ladder.
  for (let hgt = 8; hgt < shaftH * 0.6; hgt += 9.5) {
    const w = widthAt(hgt) * 0.17;
    ctx.fillStyle = '#6a5a3d';
    ctx.beginPath();
    ctx.moveTo(X(-w), Y(hgt));
    ctx.lineTo(X(-w), Y(hgt + 3.4));
    ctx.quadraticCurveTo(X(0), Y(hgt + 6.2), X(w), Y(hgt + 3.4));
    ctx.lineTo(X(w), Y(hgt));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2e2515';
    ctx.beginPath();
    ctx.moveTo(X(-w * 0.62), Y(hgt + 0.3));
    ctx.lineTo(X(-w * 0.62), Y(hgt + 3.2));
    ctx.quadraticCurveTo(X(0), Y(hgt + 5.5), X(w * 0.62), Y(hgt + 3.2));
    ctx.lineTo(X(w * 0.62), Y(hgt + 0.3));
    ctx.closePath();
    ctx.fill();
  }
  // Ambient darkening at the foot.
  const foot = ctx.createLinearGradient(0, Y(0), 0, Y(14));
  foot.addColorStop(0, 'rgba(70,55,30,0.28)');
  foot.addColorStop(1, 'rgba(70,55,30,0)');
  ctx.fillStyle = foot;
  ctx.fillRect(X(-baseW / 2), Y(14), baseW * ppm, 11 * K * ppm);
  for (const t of [0.12, 0.38]) goldBar(ctx, X(-widthAt(h * t) / 2 - 0.2), Y(h * t + 1.2), (widthAt(h * t) + 0.4) * ppm, 1.2 * K * ppm);

  // Balconies: a bracketed underside, a stone floor, an arcaded railing and a gold rail.
  const balcony = (hgt: number, w: number): void => {
    ctx.fillStyle = '#b8aa88';
    for (let i = 0; i < 9; i++) {
      const bx = -w / 2 + 0.4 + (i * (w - 0.8)) / 8;
      ctx.beginPath();
      ctx.moveTo(X(bx - 0.4), Y(hgt));
      ctx.lineTo(X(bx + 0.4), Y(hgt));
      ctx.lineTo(X(bx), Y(hgt - 1.1));
      ctx.closePath();
      ctx.fill();
    }
    const slab = ctx.createLinearGradient(X(-w / 2), 0, X(w / 2), 0);
    slab.addColorStop(0, '#f4ecd6');
    slab.addColorStop(1, '#c9bc9a');
    ctx.fillStyle = slab;
    ctx.fillRect(X(-w / 2), Y(hgt + 0.9), w * ppm, 0.9 * K * ppm);
    ctx.fillStyle = 'rgba(70,55,30,0.55)';
    for (let i = 0; i < 11; i++) {
      const bx = -w / 2 + 0.35 + (i * (w - 0.7)) / 10;
      ctx.beginPath();
      ctx.moveTo(X(bx - 0.28), Y(hgt + 0.9));
      ctx.lineTo(X(bx - 0.28), Y(hgt + 1.9));
      ctx.quadraticCurveTo(X(bx), Y(hgt + 2.7), X(bx + 0.28), Y(hgt + 1.9));
      ctx.lineTo(X(bx + 0.28), Y(hgt + 0.9));
      ctx.closePath();
      ctx.fill();
    }
    goldBar(ctx, X(-w / 2 - 0.1), Y(hgt + 3.1), (w + 0.2) * ppm, 0.4 * K * ppm);
  };
  balcony(h * 0.6, 7.6);
  balcony(h * 0.82, 6.6);

  // Lantern with small pointed windows.
  const lanternBottom = h * 0.82 + 3.5;
  const lanternTop = h * 0.965;
  const lantern = ctx.createLinearGradient(X(-1.8), 0, X(1.8), 0);
  lantern.addColorStop(0, '#f6efdb');
  lantern.addColorStop(1, '#c3b692');
  ctx.fillStyle = lantern;
  ctx.fillRect(X(-1.8), Y(lanternTop), 3.6 * ppm, (lanternTop - lanternBottom) * K * ppm);
  ctx.fillStyle = '#3a2e1b';
  for (const cx of [-0.9, 0.9]) {
    ctx.beginPath();
    ctx.moveTo(X(cx - 0.42), Y(lanternBottom + 0.7));
    ctx.lineTo(X(cx - 0.42), Y(lanternBottom + 2.7));
    ctx.quadraticCurveTo(X(cx), Y(lanternBottom + 4), X(cx + 0.42), Y(lanternBottom + 2.7));
    ctx.lineTo(X(cx + 0.42), Y(lanternBottom + 0.7));
    ctx.closePath();
    ctx.fill();
  }
  goldBar(ctx, X(-2.4), Y(lanternTop + 0.5), 4.8 * ppm, 0.6 * K * ppm);

  // Cap: a pointed dome, two-tone, with gold ribs, a finial and a crescent.
  const capTop = h * 1.12;
  for (const side of [-1, 1]) {
    const g = ctx.createLinearGradient(X(0), 0, X(side * 2.7), 0);
    g.addColorStop(0, side < 0 ? '#c9d0cf' : '#a3abab');
    g.addColorStop(1, side < 0 ? '#8e9899' : '#6c7676');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(lanternTop + 0.5));
    ctx.lineTo(X(side * 2.7), Y(lanternTop + 0.5));
    ctx.quadraticCurveTo(X(side * 2.5), Y(lanternTop + (capTop - lanternTop) * 0.6), X(0), Y(capTop));
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(214,170,70,0.85)';
  ctx.lineWidth = Math.max(1, 0.12 * ppm);
  for (const side of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(X(side * 1.2), Y(lanternTop + 0.5));
    ctx.quadraticCurveTo(X(side * 1.1), Y(lanternTop + (capTop - lanternTop) * 0.62), X(0), Y(capTop));
    ctx.stroke();
  }
  goldBar(ctx, X(-0.09), Y(capTop + 2.8), 0.18 * ppm, 2.8 * K * ppm);
  ctx.strokeStyle = '#d9a93f';
  ctx.lineWidth = Math.max(1.2, 0.26 * ppm);
  ctx.beginPath();
  ctx.arc(X(0), Y(capTop + 3.8), 0.95 * ppm, Math.PI * 0.25, Math.PI * 1.75, false);
  ctx.stroke();

  return { canvas, originX: ox, originY: oy };
}

/* ------------------------------------------------------------------ mountains */

/**
 * A mountain range seen from far away: rock shaded by the slope toward the sun (upper right), faint rock layers,
 * a lighter crest, atmospheric haze, and a foot that fades out so it melts into the desert.
 * Anchor: the foot line at x = 0.
 */
export function paintMountain(layer: MountainLayer, ppm: number, hazeColor: number): Painted {
  const widthM = layer.width;
  const belowM = 70;
  const W = Math.ceil(widthM * ppm);
  const H = Math.ceil((layer.peak + 8 + belowM) * ppm);
  const baseRow = Math.ceil((layer.peak + 8) * ppm);
  const { canvas, ctx } = createCanvas(W, H);
  const image = ctx.createImageData(W, H);
  const data = image.data;

  const haze = layer.haze;
  const base = mix(layer.color, hazeColor, haze);
  const lit = mix(0xf0dcb4, hazeColor, haze * 0.8);
  const shade = mix(0x6b5a4c, hazeColor, haze * 0.85);

  /** Smooth 2D value noise, used for the rocky surface. */
  const noise = (x: number, y: number): number => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smoothstep(0, 1, x - ix);
    const fy = smoothstep(0, 1, y - iy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1);
    const d = hash(ix + 1, iy + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };

  for (let px = 0; px < W; px++) {
    const xm = px / ppm - widthM / 2;
    const crest = ridgeHeight(xm, layer.seed, layer.peak) + (noise(xm / 5, layer.seed) - 0.5) * layer.peak * 0.05;
    const slope = (ridgeHeight(xm + 6, layer.seed, layer.peak) - ridgeHeight(xm - 6, layer.seed, layer.peak)) / 12;
    const crestRow = baseRow - crest * ppm;
    for (let py = Math.max(0, Math.floor(crestRow)); py < H; py++) {
      const ym = py / ppm;
      const depthM = (py - crestRow) / ppm;
      // Gullies run diagonally down the slopes; their lit side faces the sun on the right.
      const u = xm + depthM * (slope >= 0 ? -0.9 : 0.9);
      const gully = noise(u / 16 + layer.seed, ym / 34);
      const gullyNext = noise((u + 2.5) / 16 + layer.seed, ym / 34);
      const relief = (gully - gullyNext) * 3.2;
      const rock = noise(xm / 4, ym / 2.5) - 0.5;
      // The broad slope matters near the ridge and fades into general ground lower down.
      const broad = -slope * 0.9 * Math.max(0, 1 - depthM / (layer.peak * 0.7));
      const crestLight = Math.max(0, 1 - depthM / 3) * 0.25;
      const light = Math.max(0, Math.min(1, 0.55 + broad + relief * 0.5 + rock * 0.22 + crestLight));
      const tone = light >= 0.55 ? mix(base, lit, (light - 0.55) / 0.45) : mix(base, shade, (0.55 - light) / 0.55);
      const fade = 1 - smoothstep(baseRow - layer.peak * 0.12 * ppm, H, py);
      const i = (py * W + px) * 4;
      data[i] = (tone >> 16) & 255;
      data[i + 1] = (tone >> 8) & 255;
      data[i + 2] = tone & 255;
      data[i + 3] = Math.round(255 * fade);
    }
  }
  ctx.putImageData(image, 0, 0);
  return { canvas, originX: W / 2, originY: baseRow };
}

/* --------------------------------------------------------------------- desert */

/** Soft sand with gentle dunes, fine grain, scattered stones and dry tufts. Anchor: the canvas center. */
export function paintDesert(widthM: number, heightM: number, ppm: number): Painted {
  const W = Math.ceil(widthM * ppm);
  const H = Math.ceil(heightM * ppm);
  const { canvas, ctx } = createCanvas(W, H);
  const image = ctx.createImageData(W, H);
  const data = image.data;
  const far = 0xd2c3a0;
  const mid = 0xe6dabb;
  const near = 0xe2d4b1;
  for (let py = 0; py < H; py++) {
    const t = py / H;
    const rowBase = t < 0.28 ? mix(far, mid, smoothstep(0, 0.28, t)) : mix(mid, near, smoothstep(0.28, 1, t));
    for (let px = 0; px < W; px++) {
      const xm = px / ppm;
      const ym = py / ppm;
      const dune = Math.sin(ym * 0.075 + Math.sin(xm * 0.017) * 3.1 + Math.sin(xm * 0.0043) * 6) * 0.5 + 0.5;
      const dune2 = Math.sin(ym * 0.031 - xm * 0.009 + 1.7) * 0.5 + 0.5;
      const grain = (hash(px, py) - 0.5) * 0.035;
      const light = 1 + (dune - 0.5) * 0.07 + (dune2 - 0.5) * 0.05 + grain;
      const r = Math.min(255, ((rowBase >> 16) & 255) * light);
      const g = Math.min(255, ((rowBase >> 8) & 255) * light);
      const b = Math.min(255, (rowBase & 255) * light * 0.99);
      const i = (py * W + px) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  const rng = mulberry32(2025);
  for (let i = 0; i < 160; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = (0.4 + rng() * 1.1) * ppm;
    ctx.fillStyle = 'rgba(90,72,48,0.28)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.35, y + r * 0.4, r * 1.1, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgb(${150 + Math.floor(rng() * 30)},${130 + Math.floor(rng() * 25)},${100 + Math.floor(rng() * 20)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,245,220,0.35)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.25, y - r * 0.2, r * 0.45, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const x = rng() * W;
    const y = rng() * H;
    ctx.strokeStyle = rng() < 0.5 ? 'rgba(120,112,70,0.55)' : 'rgba(150,130,80,0.5)';
    ctx.lineWidth = Math.max(1, 0.16 * ppm);
    for (let s = 0; s < 6; s++) {
      const a = -Math.PI / 2 + (s - 2.5) * 0.35;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 1.1 * ppm, y + Math.sin(a) * 1.1 * ppm);
      ctx.stroke();
    }
  }
  return { canvas, originX: W / 2, originY: H / 2 };
}

/* ---------------------------------------------------------------------- plaza */

/** The paved plaza around the mosque: warm marble with an eight-pointed-star tile pattern and a stone border. */
export function paintPlaza(outline: readonly Point[], ppm: number): Painted {
  const xs = outline.map((p) => p.x);
  const ys = outline.map((p) => p.y);
  const pad = 3;
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const W = Math.ceil((Math.max(...xs) + pad - minX) * ppm);
  const H = Math.ceil((Math.max(...ys) + pad - minY) * ppm);
  const { canvas, ctx } = createCanvas(W, H);

  const tileM = 7;
  const tile = createCanvas(Math.round(tileM * ppm), Math.round(tileM * ppm));
  const t = tile.ctx;
  const s = tileM * ppm;
  t.fillStyle = '#f4eddb';
  t.fillRect(0, 0, s, s);
  t.strokeStyle = 'rgba(190,168,118,0.28)';
  t.lineWidth = Math.max(1, 0.1 * ppm);
  t.strokeRect(0.5, 0.5, s - 1, s - 1);
  for (let rot = 0; rot < 2; rot++) {
    t.save();
    t.translate(s / 2, s / 2);
    t.rotate((rot * Math.PI) / 4);
    t.strokeRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6);
    t.restore();
  }
  t.fillStyle = 'rgba(214,190,130,0.18)';
  t.beginPath();
  t.arc(s / 2, s / 2, s * 0.09, 0, Math.PI * 2);
  t.fill();
  for (const [cx, cy] of [[0, 0], [s, 0], [0, s], [s, s]]) {
    t.fillStyle = 'rgba(214,190,130,0.16)';
    t.beginPath();
    t.moveTo(cx, cy - s * 0.12);
    t.lineTo(cx + s * 0.12, cy);
    t.lineTo(cx, cy + s * 0.12);
    t.lineTo(cx - s * 0.12, cy);
    t.closePath();
    t.fill();
  }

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
  path();
  ctx.save();
  ctx.clip();
  const pattern = ctx.createPattern(tile.canvas, 'repeat');
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, W, H);
  }
  // A slightly deeper tone at the outer edge, fading toward the mosque.
  path();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(190,165,110,0.38)';
  ctx.lineWidth = 7 * ppm;
  ctx.stroke();
  ctx.restore();
  path();
  ctx.strokeStyle = '#cdbb8e';
  ctx.lineWidth = 1.1 * ppm;
  ctx.stroke();
  path();
  ctx.strokeStyle = 'rgba(255,250,235,0.7)';
  ctx.lineWidth = 0.4 * ppm;
  ctx.stroke();
  return { canvas, originX: -minX * ppm, originY: -minY * ppm };
}

/* ------------------------------------------------------------------- sky, sun */

export type SkyKind = 'day' | 'night' | 'dusk';

/** A vertical sky gradient. Day: blue to haze. Night: deep blue to a faint glow. Dusk: transparent to warm orange. */
export function paintSkyGradient(kind: SkyKind, horizonColor: number): HTMLCanvasElement {
  const { canvas, ctx } = createCanvas(4, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  if (kind === 'day') {
    g.addColorStop(0, '#3f86cf');
    g.addColorStop(0.4, '#6aaee3');
    g.addColorStop(0.78, '#a9d0ec');
    g.addColorStop(1, css(horizonColor));
  } else if (kind === 'night') {
    g.addColorStop(0, '#2a4690');
    g.addColorStop(0.5, '#41609f');
    g.addColorStop(0.85, '#6f84b4');
    g.addColorStop(1, '#a1a6bd');
  } else {
    g.addColorStop(0, 'rgba(255,150,80,0)');
    g.addColorStop(0.55, 'rgba(255,150,90,0.25)');
    g.addColorStop(0.85, 'rgba(255,138,70,0.75)');
    g.addColorStop(1, 'rgba(255,196,120,0.95)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 512);
  return canvas;
}

/** A soft cloud made of overlapping puffs. */
export function paintCloud(seed: number): HTMLCanvasElement {
  const rng = mulberry32(seed);
  const { canvas, ctx } = createCanvas(256, 96);
  const puffs = 7;
  for (let i = 0; i < puffs; i++) {
    const x = 40 + (i / (puffs - 1)) * 176 + (rng() - 0.5) * 20;
    const y = 52 + (rng() - 0.5) * 16 - Math.sin((i / (puffs - 1)) * Math.PI) * 14;
    const r = 20 + rng() * 14;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.65, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-atop';
  const shadow = ctx.createLinearGradient(0, 30, 0, 96);
  shadow.addColorStop(0, 'rgba(180,200,225,0)');
  shadow.addColorStop(1, 'rgba(160,185,215,0.5)');
  ctx.fillStyle = shadow;
  ctx.fillRect(0, 0, 256, 96);
  return canvas;
}

/** A soft round glow (sun, moon halo, lamps). */
export function paintGlow(r: number, g: number, b: number, size = 256): HTMLCanvasElement {
  const { canvas, ctx } = createCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.95)`);
  grad.addColorStop(0.3, `rgba(${r},${g},${b},0.45)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/** The moon: a pale disc with soft craters and a lit edge. */
export function paintMoon(): HTMLCanvasElement {
  const { canvas, ctx } = createCanvas(128, 128);
  const g = ctx.createRadialGradient(54, 54, 4, 64, 64, 46);
  g.addColorStop(0, '#fffdf2');
  g.addColorStop(1, '#d9d6c6');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(64, 64, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(150,146,130,0.28)';
  for (const [x, y, r] of [[50, 54, 9], [78, 70, 12], [62, 84, 6], [74, 46, 5]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}
