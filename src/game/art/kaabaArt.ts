import { KAABA, type Point } from '../world/worldData';
import { addGrain, createCanvas, hardenAlpha, mulberry32 } from './pixelUtils';

/**
 * Procedural art for the Kaaba, drawn with the 2D canvas at high pixel density ("micropixels").
 * Layout follows the reference photo: black kiswah, a gold band (hizam) of an upper script strip over a row of
 * panels and medallions, and the gold-embroidered door curtain. Scripts are abstract decorative strokes,
 * NOT real text: no Arabic or Quranic wording is ever generated.
 *
 * Local frame: the DOOR face is the "front". Its left corner is the Black Stone corner; the face on the left is
 * the Black Stone-to-Yemeni-corner face; the Hijr Ismail and the rain spout (mizab) are on the right face.
 */

/** Real Kaaba height is about 13 m (sources range 13 to 15 m). */
export const KAABA_HEIGHT_M = 13;
/** How tall walls look on screen compared with their real height (3/4 view). */
export const WALL_VIEW_SCALE = 0.7;
/** Which way the sun-shadow falls on the marble (meters, screen directions). Light comes from the upper right. */
const SHADOW_OFFSET: Point = { x: -2.8, y: 2.0 };
/** Unit vector pointing toward the light. */
const LIGHT: Point = { x: 0.552, y: -0.834 };

const C = {
  kiswahDark: '#0d0b09',
  kiswahLight: '#211c17',
  gold: '#c79a3b',
  goldLight: '#e8c56e',
  goldDark: '#7d5a1c',
  marble: '#ece4d0',
  marbleShade: '#b9ae95',
  roof: '#33302a',
  roofRim: '#544c41',
  silver: '#cfd2d7',
  stone: '#1b1512',
} as const;

function rotate(p: Point, deg: number): Point {
  const a = (deg * Math.PI) / 180;
  return { x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) };
}

export type FaceId = 'door' | 'hijrSide' | 'back' | 'stoneSide';

export interface FaceGeometry {
  id: FaceId;
  /** Start and end of the face's bottom edge, left to right as seen from outside. */
  from: Point;
  to: Point;
  /** Outward unit normal on screen. */
  normal: Point;
  /** True when the face turns toward the viewer (down the screen). */
  visible: boolean;
}

export interface KaabaGeometry {
  /** Footprint corners on the ground, in meters: front-left, front-right, back-right, back-left. */
  base: [Point, Point, Point, Point];
  /** The same corners at roof height as they appear on screen. */
  roof: [Point, Point, Point, Point];
  faces: FaceGeometry[];
  lift: number;
  /** Ground y of the lowest footprint corner: the y used for depth sorting against the player. */
  sortY: number;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

let cachedGeometry: KaabaGeometry | null = null;

export function kaabaGeometry(): KaabaGeometry {
  if (cachedGeometry) return cachedGeometry;
  const hw = KAABA.width / 2;
  const hd = KAABA.depth / 2;
  const base = [
    rotate({ x: -hw, y: hd }, KAABA.rotationDeg),
    rotate({ x: hw, y: hd }, KAABA.rotationDeg),
    rotate({ x: hw, y: -hd }, KAABA.rotationDeg),
    rotate({ x: -hw, y: -hd }, KAABA.rotationDeg),
  ] as KaabaGeometry['base'];
  const lift = KAABA_HEIGHT_M * WALL_VIEW_SCALE;
  const roof = base.map((p) => ({ x: p.x, y: p.y - lift })) as KaabaGeometry['roof'];

  const [fl, fr, br, bl] = base;
  const face = (id: FaceId, from: Point, to: Point, localNormal: Point): FaceGeometry => {
    const normal = rotate(localNormal, KAABA.rotationDeg);
    return { id, from, to, normal, visible: normal.y > 0.02 };
  };
  const faces = [
    face('door', fl, fr, { x: 0, y: 1 }),
    face('hijrSide', fr, br, { x: 1, y: 0 }),
    face('back', br, bl, { x: 0, y: -1 }),
    face('stoneSide', bl, fl, { x: -1, y: 0 }),
  ];

  const spout = mizabPoints(roof);
  const pts = [
    ...base,
    ...roof,
    ...base.map((p) => ({ x: p.x + SHADOW_OFFSET.x, y: p.y + SHADOW_OFFSET.y })),
    spout.tip,
  ];
  const margin = 0.8;
  cachedGeometry = {
    base,
    roof,
    faces,
    lift,
    sortY: Math.max(...base.map((p) => p.y)),
    bounds: {
      minX: Math.min(...pts.map((p) => p.x)) - margin,
      minY: Math.min(...pts.map((p) => p.y)) - margin,
      maxX: Math.max(...pts.map((p) => p.x)) + margin,
      maxY: Math.max(...pts.map((p) => p.y)) + margin,
    },
  };
  return cachedGeometry;
}

/**
 * Depth for the Kaaba picture at world x: the y of its lowest ground point there. A person whose feet are
 * below that line (closer to the camera) is drawn in front; otherwise behind.
 */
export function kaabaFrontDepth(x: number): number {
  const base = kaabaGeometry().base;
  const xs = base.map((p) => p.x);
  const cx = Math.min(Math.max(x, Math.min(...xs)), Math.max(...xs));
  let best = -Infinity;
  for (let i = 0; i < base.length; i++) {
    const a = base[i];
    const b = base[(i + 1) % base.length];
    const lo = Math.min(a.x, b.x);
    const hi = Math.max(a.x, b.x);
    if (cx < lo - 1e-9 || cx > hi + 1e-9) continue;
    const t = hi === lo ? 0 : (cx - a.x) / (b.x - a.x);
    best = Math.max(best, hi === lo ? Math.max(a.y, b.y) : a.y + (b.y - a.y) * t);
  }
  return best;
}

function mizabPoints(roof: readonly Point[]): { root: Point; tip: Point; normal: Point } {
  // Right face of the footprint = edge between front-right (1) and back-right (2).
  const root = { x: (roof[1].x + roof[2].x) / 2, y: (roof[1].y + roof[2].y) / 2 };
  const normal = rotate({ x: 1, y: 0 }, KAABA.rotationDeg);
  return { root, tip: { x: root.x + normal.x * 1.5, y: root.y + normal.y * 1.5 + 0.35 }, normal };
}

type Ctx = CanvasRenderingContext2D;

/* ---------- decorative pieces (drawn in face-local meters: u across, v up) ---------- */

function goldGradient(ctx: Ctx, v0: number, v1: number): CanvasGradient {
  const g = ctx.createLinearGradient(0, v0, 0, v1);
  g.addColorStop(0, C.goldDark);
  g.addColorStop(0.35, C.gold);
  g.addColorStop(0.7, C.goldLight);
  g.addColorStop(1, C.gold);
  return g;
}

/** A gold panel filled with abstract script-like strokes (decorative only). */
function scriptPanel(ctx: Ctx, u0: number, u1: number, v0: number, v1: number, rng: () => number): void {
  const h = v1 - v0;
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; // soft drop shadow so the gold looks raised
  ctx.fillRect(u0 + 0.035, v0 - 0.035, u1 - u0, h);
  ctx.fillStyle = goldGradient(ctx, v0, v1);
  ctx.fillRect(u0, v0, u1 - u0, h);

  ctx.fillStyle = C.goldDark;
  ctx.strokeStyle = C.goldDark;
  ctx.lineWidth = 0.035;
  const baseV = v0 + h * 0.3;
  let u = u0 + 0.12;
  while (u < u1 - 0.2) {
    const kind = rng();
    if (kind < 0.4) {
      const w = 0.045 + rng() * 0.03;
      ctx.fillRect(u, baseV, w, h * (0.4 + rng() * 0.4));
      u += w + 0.06 + rng() * 0.09;
    } else if (kind < 0.75) {
      const r = 0.07 + rng() * 0.06;
      ctx.beginPath();
      ctx.arc(u + r, baseV + r * 0.5, r, 0, Math.PI * 2);
      ctx.stroke();
      u += r * 2 + 0.09;
    } else {
      ctx.fillRect(u, baseV + h * (0.55 + rng() * 0.2), 0.05, 0.05);
      u += 0.1 + rng() * 0.1;
    }
  }
  ctx.fillRect(u0 + 0.06, baseV - 0.025, u1 - u0 - 0.12, 0.05); // connecting baseline

  ctx.strokeStyle = C.goldDark;
  ctx.lineWidth = 0.05;
  ctx.strokeRect(u0 + 0.025, v0 + 0.025, u1 - u0 - 0.05, h - 0.05);
}

function medallion(ctx: Ctx, cu: number, cv: number, rx: number, ry: number): void {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.ellipse(cu + 0.03, cv - 0.03, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = goldGradient(ctx, cv - ry, cv + ry);
  ctx.beginPath();
  ctx.ellipse(cu, cv, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = C.goldDark;
  ctx.lineWidth = 0.04;
  ctx.beginPath();
  ctx.ellipse(cu, cv, rx * 0.7, ry * 0.7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = C.goldDark;
  ctx.beginPath();
  ctx.ellipse(cu, cv, rx * 0.22, ry * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** The gold band: an upper script strip above a row of panels and medallions. */
function drawHizam(ctx: Ctx, length: number, rng: () => number): void {
  scriptPanel(ctx, 0, length, 9.15, 10.0, rng);
  let u = 0.3;
  while (u + 0.7 < length) {
    const panelWidth = Math.min(1.9, length - u - 0.3);
    if (panelWidth > 1.0) {
      scriptPanel(ctx, u, u + panelWidth, 8.1, 8.95, rng);
      u += panelWidth + 0.3;
    }
    if (u + 0.6 < length) {
      medallion(ctx, u + 0.28, 8.525, 0.28, 0.4);
      u += 0.86;
    }
  }
}

/** The gold-embroidered door curtain with the arched door below. Placed after the reference photo. */
function drawDoorCurtain(ctx: Ctx, rng: () => number): void {
  const u0 = 1.5;
  const u1 = 4.9;
  const v0 = 1.2;
  const v1 = 8.4;
  const mid = (u0 + u1) / 2;

  ctx.fillStyle = goldGradient(ctx, v0, v1);
  ctx.fillRect(u0, v0, u1 - u0, v1 - v0); // gold frame
  ctx.fillStyle = C.kiswahDark;
  ctx.fillRect(u0 + 0.2, v0 + 0.2, u1 - u0 - 0.4, v1 - v0 - 0.4); // black field

  scriptPanel(ctx, u0 + 0.35, u1 - 0.35, 7.25, 8.05, rng);
  scriptPanel(ctx, u0 + 0.35, mid - 0.1, 6.2, 6.95, rng);
  scriptPanel(ctx, mid + 0.1, u1 - 0.35, 6.2, 6.95, rng);

  // Central oval cartouche
  ctx.fillStyle = goldGradient(ctx, 4.5, 5.9);
  ctx.beginPath();
  ctx.ellipse(mid, 5.2, 1.2, 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.kiswahDark;
  ctx.beginPath();
  ctx.ellipse(mid, 5.2, 1.0, 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  scriptPanel(ctx, mid - 0.8, mid + 0.8, 4.95, 5.45, rng);

  // Arched door opening
  const doorHalf = 0.75;
  const doorBase = v0 + 0.3;
  const springLine = doorBase + 2.3;
  ctx.beginPath();
  ctx.moveTo(mid - doorHalf, doorBase);
  ctx.lineTo(mid - doorHalf, springLine);
  for (let a = Math.PI; a >= 0; a -= Math.PI / 24) {
    ctx.lineTo(mid + Math.cos(a) * doorHalf, springLine + Math.sin(a) * doorHalf);
  }
  ctx.lineTo(mid + doorHalf, doorBase);
  ctx.closePath();
  ctx.fillStyle = goldGradient(ctx, doorBase, springLine + doorHalf);
  ctx.fill();
  ctx.strokeStyle = C.goldDark;
  ctx.lineWidth = 0.06;
  ctx.stroke();
  ctx.fillStyle = C.goldDark;
  ctx.fillRect(mid - 0.02, doorBase, 0.04, springLine - doorBase + doorHalf);

  // Small decorative rows beside the door
  scriptPanel(ctx, u0 + 0.35, mid - doorHalf - 0.15, 2.0, 3.0, rng);
  scriptPanel(ctx, mid + doorHalf + 0.15, u1 - 0.35, 2.0, 3.0, rng);
}

/** Silver frame of the Black Stone, set at the corner (partly visible on the front face). */
function drawBlackStone(ctx: Ctx, u: number): void {
  ctx.fillStyle = C.silver;
  ctx.beginPath();
  ctx.ellipse(u, 1.5, 0.3, 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.stone;
  ctx.beginPath();
  ctx.ellipse(u, 1.5, 0.19, 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Soft vertical folds in the cloth. */
function drawFolds(ctx: Ctx, length: number, rng: () => number): void {
  for (let u = 0.3; u < length; u += 0.9 + rng() * 0.8) {
    const w = 0.35 + rng() * 0.4;
    const g = ctx.createLinearGradient(u - w, 0, u + w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, `rgba(255,255,255,${0.035 + rng() * 0.03})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(u - w, 0, w * 2, KAABA_HEIGHT_M);
  }
}

/** Darkening where the wall meets the ground, and a faint sheen at the top. */
function drawAmbientOcclusion(ctx: Ctx, length: number): void {
  const low = ctx.createLinearGradient(0, 0.4, 0, 2.4);
  low.addColorStop(0, 'rgba(0,0,0,0.45)');
  low.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = low;
  ctx.fillRect(0, 0.4, length, 2.0);
  const high = ctx.createLinearGradient(0, KAABA_HEIGHT_M - 1.2, 0, KAABA_HEIGHT_M);
  high.addColorStop(0, 'rgba(255,255,255,0)');
  high.addColorStop(1, 'rgba(255,255,255,0.07)');
  ctx.fillStyle = high;
  ctx.fillRect(0, KAABA_HEIGHT_M - 1.2, length, 1.2);
}

function drawPlinth(ctx: Ctx, length: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, 0.4);
  g.addColorStop(0, C.marbleShade);
  g.addColorStop(1, C.marble);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, length, 0.4);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(0, 0.4, length, 0.05);
}

function drawKiswahBase(ctx: Ctx, length: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, KAABA_HEIGHT_M);
  g.addColorStop(0, C.kiswahDark);
  g.addColorStop(1, C.kiswahLight);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, length, KAABA_HEIGHT_M);
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let u = 0; u < length; u += 0.1) ctx.fillRect(u, 0, 0.035, KAABA_HEIGHT_M); // woven threads
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  for (let v = 1.6; v < KAABA_HEIGHT_M; v += 1.6) ctx.fillRect(0, v, length, 0.025); // panel seams
}

/* ---------- compositing ---------- */

interface FaceSetup {
  from: Point;
  to: Point;
  ppm: number;
  originX: number;
  originY: number;
}

/** Sets the canvas transform so drawing in (u across, v up) meters lands on the face. Returns the face length. */
function enterFace(ctx: Ctx, f: FaceSetup): number {
  const length = Math.hypot(f.to.x - f.from.x, f.to.y - f.from.y);
  const ex = (f.to.x - f.from.x) / length;
  const ey = (f.to.y - f.from.y) / length;
  ctx.setTransform(ex * f.ppm, ey * f.ppm, 0, -WALL_VIEW_SCALE * f.ppm, f.originX + f.from.x * f.ppm, f.originY + f.from.y * f.ppm);
  return length;
}

export interface KaabaTexture {
  canvas: HTMLCanvasElement;
  /** Pixel position inside the canvas of the world point (0, 0). */
  originX: number;
  originY: number;
}

/** Renders the Kaaba at `ppm` pixels per meter. Higher values give finer detail. */
export function renderKaabaTexture(ppm: number): KaabaTexture {
  const geo = kaabaGeometry();
  const { minX, minY, maxX, maxY } = geo.bounds;
  const width = Math.ceil((maxX - minX) * ppm);
  const height = Math.ceil((maxY - minY) * ppm);
  const originX = -minX * ppm;
  const originY = -minY * ppm;
  const { canvas, ctx } = createCanvas(width, height);
  const seeds: Record<FaceId, number> = { door: 23, stoneSide: 11, hijrSide: 31, back: 47 };

  for (const face of geo.faces) {
    if (!face.visible) continue;
    ctx.save();
    const length = enterFace(ctx, { from: face.from, to: face.to, ppm, originX, originY });
    ctx.beginPath();
    ctx.rect(0, 0, length, KAABA_HEIGHT_M);
    ctx.clip();
    const rng = mulberry32(seeds[face.id]);
    drawKiswahBase(ctx, length);
    drawFolds(ctx, length, rng);
    drawHizam(ctx, length, rng);
    if (face.id === 'door') {
      drawDoorCurtain(ctx, rng);
      drawBlackStone(ctx, 0.12); // Black Stone corner is the door face's left end
    } else if (face.id === 'stoneSide') {
      for (let v = 2.4; v < 7.6; v += 1.1) medallion(ctx, length - 0.3, v, 0.2, 0.3); // column of small medallions
      drawBlackStone(ctx, length - 0.12);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(0, KAABA_HEIGHT_M - 0.08, length, 0.08); // lit top edge
    drawPlinth(ctx, length);
    drawAmbientOcclusion(ctx, length);
    const lit = (face.normal.x * LIGHT.x + face.normal.y * LIGHT.y + 1) / 2;
    ctx.fillStyle = `rgba(0,0,0,${(0.04 + 0.3 * (1 - lit)).toFixed(3)})`;
    ctx.fillRect(0, 0, length, KAABA_HEIGHT_M);
    ctx.restore();
  }

  // Roof (ground-style coordinates: meters, y down) and the gold rain spout.
  ctx.setTransform(ppm, 0, 0, ppm, originX, originY);
  ctx.beginPath();
  geo.roof.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = C.roof;
  ctx.fill();
  // Gentle lighter center so the roof does not look flat.
  const cx = geo.roof.reduce((t, p) => t + p.x, 0) / 4;
  const cy = geo.roof.reduce((t, p) => t + p.y, 0) / 4;
  ctx.beginPath();
  geo.roof.forEach((p, i) => {
    const x = cx + (p.x - cx) * 0.82;
    const y = cy + (p.y - cy) * 0.82;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  ctx.fill();
  ctx.beginPath();
  geo.roof.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = C.roofRim;
  ctx.lineWidth = 0.22;
  ctx.stroke();

  const spout = mizabPoints(geo.roof);
  const perp = { x: -spout.normal.y, y: spout.normal.x };
  ctx.beginPath();
  ctx.moveTo(spout.root.x + perp.x * 0.35, spout.root.y + perp.y * 0.35);
  ctx.lineTo(spout.tip.x + perp.x * 0.12, spout.tip.y + perp.y * 0.12);
  ctx.lineTo(spout.tip.x - perp.x * 0.12, spout.tip.y - perp.y * 0.12);
  ctx.lineTo(spout.root.x - perp.x * 0.35, spout.root.y - perp.y * 0.35);
  ctx.closePath();
  ctx.fillStyle = C.gold;
  ctx.fill();
  ctx.strokeStyle = C.goldDark;
  ctx.lineWidth = 0.08;
  ctx.stroke();

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  hardenAlpha(ctx, width, height);
  addGrain(ctx, width, height, 7, 99);

  // Soft ground shadow, drawn UNDER the building.
  const shadow = createCanvas(width, height);
  shadow.ctx.setTransform(ppm, 0, 0, ppm, originX, originY);
  shadow.ctx.fillStyle = '#000';
  for (let t = 0; t <= 1.0001; t += 0.02) {
    shadow.ctx.beginPath();
    geo.base.forEach((p, i) => {
      const x = p.x + SHADOW_OFFSET.x * t;
      const y = p.y + SHADOW_OFFSET.y * t;
      if (i === 0) shadow.ctx.moveTo(x, y);
      else shadow.ctx.lineTo(x, y);
    });
    shadow.ctx.closePath();
    shadow.ctx.fill();
  }
  ctx.globalCompositeOperation = 'destination-over';
  ctx.globalAlpha = 0.2;
  ctx.drawImage(shadow.canvas, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  return { canvas, originX, originY };
}
