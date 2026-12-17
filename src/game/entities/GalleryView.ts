import Phaser from 'phaser';
import { WALL_VIEW_SCALE } from '../art/kaabaArt';
import { GALLERY, type GalleryEdge } from '../world/gallery';
import type { Point } from '../world/worldData';

/**
 * Draws the arcade ring with sharp vector shapes (no image files), so it stays crisp at any zoom.
 * Far sides show their arches, columns and domes. Near sides show their roof and outer wall and fade out
 * while the player walks underneath or behind them.
 */

const WALL_H = 8; // height of the arcade wall and roof level, in meters
const DRUM_H = 0.9;
const DOME_RX = 1.55;
const DOME_RY = 1.7;
const SPRING_V = 3.4; // height where the arches start to curve
const K = WALL_VIEW_SCALE;
const FADE_ALPHA = 0.22;
const FADE_MS = 100;

const C = {
  stone: 0xd9b96f,
  stoneLight: 0xecd9a6,
  stoneDark: 0xb8923f,
  marble: 0xf0eadb,
  marbleShade: 0xd2c9b2,
  dark: 0x2a2016,
  floorGlimpse: 0x5a4a33,
  roof: 0xe6dfcd,
  wallInner: 0xcfc3a3,
  wallOuter: 0xd9d1bc,
  window: 0x3a3024,
  dome: 0xece8dc,
  domeShade: 0xc9c3b3,
  gold: 0xc79a3b,
  ringFloor: 0xe7dcc0,
  ringLine: 0xbfae86,
} as const;

type V = Phaser.Math.Vector2;
type Frame = (u: number, v: number) => V;

const vec = (p: Point): V => new Phaser.Math.Vector2(p.x, p.y);
const lift = (p: Point, h: number): V => new Phaser.Math.Vector2(p.x, p.y - K * h);

/** Maps (u along the edge, v up) to world meters, standing at `origin` and looking along `dir`. */
const frame =
  (origin: Point, dir: Point): Frame =>
  (u, v) =>
    new Phaser.Math.Vector2(origin.x + dir.x * u, origin.y + dir.y * u - K * v);

function fill(g: Phaser.GameObjects.Graphics, color: number, pts: V[]): void {
  g.fillStyle(color, 1);
  g.fillPoints(pts, true);
}

function rect(at: Frame, u0: number, v0: number, u1: number, v1: number): V[] {
  return [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
}

/** Pointed arch between uL and uR whose curve starts at height vSpring. */
function archPolygon(at: Frame, uL: number, uR: number, vSpring: number): V[] {
  const s = uR - uL;
  const pts: V[] = [at(uL, 0), at(uL, vSpring)];
  const steps = 10;
  for (let i = 1; i <= steps; i++) {
    const t = Math.PI - (Math.PI / 3) * (i / steps);
    pts.push(at(uR + s * Math.cos(t), vSpring + s * Math.sin(t)));
  }
  for (let i = 1; i <= steps; i++) {
    const t = Math.PI / 3 - (Math.PI / 3) * (i / steps);
    pts.push(at(uL + s * Math.cos(t), vSpring + s * Math.sin(t)));
  }
  pts.push(at(uR, vSpring), at(uR, 0));
  return pts;
}

function column(g: Phaser.GameObjects.Graphics, at: Frame, u: number): void {
  fill(g, C.stoneLight, rect(at, u - 0.4, 0, u + 0.4, 0.3)); // base
  fill(g, C.marble, rect(at, u - 0.28, 0.3, u + 0.28, SPRING_V));
  fill(g, C.marbleShade, rect(at, u, 0.3, u + 0.28, SPRING_V));
  fill(g, C.stoneLight, rect(at, u - 0.42, SPRING_V, u + 0.42, SPRING_V + 0.5)); // capital
}

/** A small dome on a drum, drawn straight in screen space around (cx, cy). */
function dome(g: Phaser.GameObjects.Graphics, cx: number, cy: number): void {
  const drum = [
    new Phaser.Math.Vector2(cx - DOME_RX * 0.85, cy),
    new Phaser.Math.Vector2(cx + DOME_RX * 0.85, cy),
    new Phaser.Math.Vector2(cx + DOME_RX * 0.85, cy - DRUM_H),
    new Phaser.Math.Vector2(cx - DOME_RX * 0.85, cy - DRUM_H),
  ];
  fill(g, C.stoneLight, drum);
  const top = cy - DRUM_H;
  const whole: V[] = [];
  const shade: V[] = [new Phaser.Math.Vector2(cx, top)];
  for (let i = 0; i <= 16; i++) {
    const t = Math.PI - (Math.PI * i) / 16;
    const p = new Phaser.Math.Vector2(cx + DOME_RX * Math.cos(t), top - DOME_RY * Math.sin(t));
    whole.push(p);
    if (t <= Math.PI / 2) shade.push(p);
  }
  fill(g, C.dome, whole);
  fill(g, C.domeShade, shade);
  fill(g, C.gold, [
    new Phaser.Math.Vector2(cx - 0.07, top - DOME_RY),
    new Phaser.Math.Vector2(cx + 0.07, top - DOME_RY),
    new Phaser.Math.Vector2(cx + 0.07, top - DOME_RY - 0.55),
    new Phaser.Math.Vector2(cx - 0.07, top - DOME_RY - 0.55),
  ]);
}

function pointInPolygon(p: Point, poly: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

interface Segment {
  objects: Phaser.GameObjects.Graphics[];
  /** Ground and screen areas that hide the player; the segment fades while the player is inside one. */
  cover: Point[][];
  alpha: number;
}

export class GalleryView {
  private readonly segments: Segment[] = [];

  constructor(private readonly scene: Phaser.Scene) {
    this.drawRingFloor();
    for (const edge of GALLERY.edges) {
      this.segments.push(edge.kind === 'far' ? this.buildFar(edge) : this.buildNear(edge));
    }
  }

  update(deltaMs: number, player: Point): void {
    const k = 1 - Math.exp(-deltaMs / FADE_MS);
    for (const seg of this.segments) {
      const covered = seg.cover.some((poly) => pointInPolygon(player, poly));
      seg.alpha += ((covered ? FADE_ALPHA : 1) - seg.alpha) * k;
      for (const g of seg.objects) g.setAlpha(seg.alpha);
    }
  }

  private graphics(depth: number): Phaser.GameObjects.Graphics {
    return this.scene.add.graphics().setDepth(depth);
  }

  /** The walkable stone floor inside the arcade, with a faint line at every bay. */
  private drawRingFloor(): void {
    const g = this.graphics(-990);
    for (const e of GALLERY.edges) fill(g, C.ringFloor, [vec(e.a), vec(e.b), vec(e.ob), vec(e.oa)]);
    g.lineStyle(0.05, C.ringLine, 0.5);
    for (const e of GALLERY.edges) {
      for (let j = 0; j <= e.bays; j++) {
        const t = j / e.bays;
        g.lineBetween(e.a.x + (e.b.x - e.a.x) * t, e.a.y + (e.b.y - e.a.y) * t, e.oa.x + (e.ob.x - e.oa.x) * t, e.oa.y + (e.ob.y - e.oa.y) * t);
      }
    }
  }

  /** A side whose arcade face looks toward the camera: back wall, roof band behind, then arches and columns. */
  private buildFar(e: GalleryEdge): Segment {
    const minY = Math.min(e.a.y, e.b.y);
    const objects: Phaser.GameObjects.Graphics[] = [];

    const wall = this.graphics(minY - 0.6);
    fill(wall, C.wallInner, [vec(e.oa), vec(e.ob), lift(e.ob, WALL_H), lift(e.oa, WALL_H)]);
    objects.push(wall);

    const roof = this.graphics(minY - 0.5);
    fill(roof, C.roof, [lift(e.a, WALL_H), lift(e.b, WALL_H), lift(e.ob, WALL_H), lift(e.oa, WALL_H)]);
    objects.push(roof);

    const step = e.length / e.bays;
    for (let j = 0; j < e.bays; j++) {
      const origin = { x: e.a.x + e.dir.x * step * j, y: e.a.y + e.dir.y * step * j };
      const g = this.graphics(origin.y + e.dir.y * step * 0.5);
      const at = frame(origin, e.dir);
      fill(g, C.stone, rect(at, 0, 0, step, WALL_H));
      fill(g, C.stoneDark, rect(at, 0.7, 6.6, step - 0.7, 7.3)); // recessed panel above the arch
      fill(g, C.stoneLight, archPolygon(at, 0.33, step - 0.33, SPRING_V)); // arch frame
      fill(g, C.dark, archPolygon(at, 0.55, step - 0.55, SPRING_V)); // opening into the arcade
      fill(g, C.floorGlimpse, rect(at, 0.55, 0, step - 0.55, 0.8));
      column(g, at, 0);
      fill(g, C.stoneDark, rect(at, -0.1, 7.5, step + 0.1, 8.0)); // cornice
      fill(g, C.stoneLight, rect(at, -0.1, 8.0, step + 0.1, 8.12));
      const top = at(step / 2, WALL_H);
      dome(g, top.x, top.y);
      objects.push(g);
    }

    const ringQuad: Point[] = [e.a, e.b, e.ob, e.oa];
    return { objects, cover: [ringQuad], alpha: 1 };
  }

  /** A side between the camera and the courtyard: its outer wall and roof hide what is behind it. */
  private buildNear(e: GalleryEdge): Segment {
    const depth = Math.max(e.oa.y, e.ob.y);
    const wallQuad: V[] = [vec(e.oa), vec(e.ob), lift(e.ob, WALL_H), lift(e.oa, WALL_H)];
    const roofQuad: V[] = [lift(e.a, WALL_H), lift(e.b, WALL_H), lift(e.ob, WALL_H), lift(e.oa, WALL_H)];

    const g = this.graphics(depth);
    fill(g, C.wallOuter, wallQuad);
    const outerLen = Math.hypot(e.ob.x - e.oa.x, e.ob.y - e.oa.y);
    const step = outerLen / e.bays;
    const at = frame(e.oa, e.dir);
    for (let j = 0; j < e.bays; j++) {
      const u = step * j;
      fill(g, C.stoneLight, archPolygon(at, u + step * 0.3, u + step * 0.7, 3.4));
      fill(g, C.window, archPolygon(at, u + step * 0.33, u + step * 0.67, 3.4));
    }
    fill(g, C.stoneDark, rect(at, 0, WALL_H - 0.5, outerLen, WALL_H));
    fill(g, C.roof, roofQuad);

    const bayStep = e.length / e.bays;
    for (let j = 0; j < e.bays; j++) {
      const t = (j + 0.5) / e.bays;
      const inner = { x: e.a.x + (e.b.x - e.a.x) * t, y: e.a.y + (e.b.y - e.a.y) * t };
      const outer = { x: e.oa.x + (e.ob.x - e.oa.x) * t, y: e.oa.y + (e.ob.y - e.oa.y) * t };
      const mid = { x: (inner.x + outer.x) / 2, y: (inner.y + outer.y) / 2 };
      const base = lift(mid, WALL_H);
      if (bayStep > 0) dome(g, base.x, base.y);
    }

    const ringQuad: Point[] = [e.a, e.b, e.ob, e.oa];
    const cover: Point[][] = [ringQuad, wallQuad, roofQuad];
    return { objects: [g], cover, alpha: 1 };
  }
}
