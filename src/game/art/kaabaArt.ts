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
/** Which way the sun-shadow falls on the marble (meters, screen directions). */
const SHADOW_OFFSET: Point = { x: 2.8, y: 2.0 };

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

export interface KaabaGeometry {
  /** Footprint corners on the ground, in meters: front-left, front-right, back-right, back-left. */
  base: [Point, Point, Point, Point];
  /** The same corners at roof height as they appear on screen. */
  roof: [Point, Point, Point, Point];
  lift: number;
  /** Ground y of the lowest footprint corner: the y used for depth sorting against the player. */
  sortY: number;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

export function kaabaGeometry(): KaabaGeometry {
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
  const spout = mizabPoints(roof);
  const pts = [
    ...base,
    ...roof,
    ...base.map((p) => ({ x: p.x + SHADOW_OFFSET.x, y: p.y + SHADOW_OFFSET.y })),
    spout.tip,
  ];
  const margin = 0.8;
  return {
    base,
    roof,
    lift,
    sortY: Math.max(...base.map((p) => p.y)),
    bounds: {
      minX: Math.min(...pts.map((p) => p.x)) - margin,
      minY: Math.min(...pts.map((p) => p.y)) - margin,
      maxX: Math.max(...pts.map((p) => p.x)) + margin,
      maxY: Math.max(...pts.map((p) => p.y)) + margin,
    },
  };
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
function drawBlackStone(ctx: Ctx): void {
  ctx.fillStyle = C.silver;
  ctx.beginPath();
  ctx.ellipse(0.12, 1.5, 0.3, 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.stone;
  ctx.beginPath();
  ctx.ellipse(0.12, 1.5, 0.19, 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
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
  const [fl, fr, , bl] = geo.base;

  const faces: Array<{ setup: FaceSetup; shade: number; seed: number; front: boolean }> = [
    { setup: { from: bl, to: fl, ppm, originX, originY }, shade: 0.34, seed: 11, front: false }, // left face
    { setup: { from: fl, to: fr, ppm, originX, originY }, shade: 0.0, seed: 23, front: true }, // door face
  ];

  for (const face of faces) {
    ctx.save();
    const length = enterFace(ctx, face.setup);
    ctx.beginPath();
    ctx.rect(0, 0, length, KAABA_HEIGHT_M);
    ctx.clip();
    const rng = mulberry32(face.seed);
    drawKiswahBase(ctx, length);
    drawHizam(ctx, length, rng);
    if (face.front) {
      drawDoorCurtain(ctx, rng);
      drawBlackStone(ctx);
    } else {
      for (let v = 2.4; v < 7.6; v += 1.1) medallion(ctx, length - 0.3, v, 0.2, 0.3); // column of small medallions
    }
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(0, KAABA_HEIGHT_M - 0.08, length, 0.08); // lit top edge
    drawPlinth(ctx, length);
    if (face.shade > 0) {
      ctx.fillStyle = `rgba(0,0,0,${face.shade})`;
      ctx.fillRect(0, 0, length, KAABA_HEIGHT_M);
    }
    ctx.restore();
  }

  // Roof (ground-style coordinates: meters, y down) and the gold rain spout.
  ctx.setTransform(ppm, 0, 0, ppm, originX, originY);
  ctx.beginPath();
  geo.roof.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = C.roof;
  ctx.fill();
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
  ctx.globalAlpha = 0.18;
  ctx.drawImage(shadow.canvas, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  return { canvas, originX, originY };
}
