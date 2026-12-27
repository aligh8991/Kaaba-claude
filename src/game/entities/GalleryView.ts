import Phaser from 'phaser';
import { WALL_VIEW_SCALE } from '../art/kaabaArt';
import { archPolygon, fill, frame, rect, starPolygon, type Frame, type V } from '../art/vectorShapes';
import { GALLERY, type GalleryEdge, type StationDoor } from '../world/gallery';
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
  door: 0x5b3d22,
  ringFloor: 0xe7dcc0,
  ringLine: 0xbfae86,
} as const;

const vec = (p: Point): V => new Phaser.Math.Vector2(p.x, p.y);
const lift = (p: Point, h: number): V => new Phaser.Math.Vector2(p.x, p.y - K * h);

/**
 * A very small sign above a station's arch, so people can tell there is a room behind it.
 * It uses a simple picture (no text, so it reads the same in every language).
 */
function stationSign(g: Phaser.GameObjects.Graphics, at: Frame, stationId: string, cu: number, cv: number): void {
  fill(g, C.door, rect(at, cu - 0.52, cv - 0.4, cu + 0.52, cv + 0.4)); // frame
  fill(g, C.gold, rect(at, cu - 0.46, cv - 0.34, cu + 0.46, cv + 0.34)); // board
  const ink = C.dark;
  const local: Frame = (u, v) => at(cu + u, cv + v);
  if (stationId === 'library') {
    fill(g, ink, rect(local, -0.3, -0.26, -0.18, 0.2)); // three upright books
    fill(g, ink, rect(local, -0.14, -0.26, -0.02, 0.26));
    fill(g, ink, rect(local, 0.02, -0.26, 0.14, 0.16));
    fill(g, ink, [local(0.2, -0.26), local(0.3, -0.26), local(0.36, 0.14), local(0.26, 0.17)]); // one leaning
  } else if (stationId === 'quran') {
    fill(g, ink, [local(-0.34, -0.06), local(0, -0.14), local(0, 0.2), local(-0.34, 0.26)]); // open book
    fill(g, ink, [local(0.34, -0.06), local(0, -0.14), local(0, 0.2), local(0.34, 0.26)]);
    fill(g, ink, [local(-0.1, -0.16), local(0.1, -0.16), local(0.22, -0.28), local(-0.22, -0.28)]); // stand
  } else if (stationId === 'prayer') {
    fill(g, ink, archPolygon(local, -0.22, 0.22, 0.12).map((p) => new Phaser.Math.Vector2(p.x, p.y - K * -0.27))); // niche
  } else {
    fill(g, ink, starPolygon(local, 0, 0, 0.26));
  }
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
  /** Warm lamp light inside the openings; shown at night. */
  glows: Phaser.GameObjects.Graphics[];
  /** Ground and screen areas that hide the player; the segment fades while the player is inside one. */
  cover: Point[][];
  alpha: number;
}

export class GalleryView {
  private readonly segments: Segment[] = [];
  private night = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly doors: readonly StationDoor[],
  ) {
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
      for (const glow of seg.glows) glow.setAlpha(this.night * 0.85 * seg.alpha);
    }
  }

  /** 0 = day, 1 = night: the arches and windows glow with lamp light. */
  setNight(n: number): void {
    this.night = n;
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
    const doorsHere = this.doors.filter((d) => d.edgeIndex === e.index);
    const outerLen = Math.hypot(e.ob.x - e.oa.x, e.ob.y - e.oa.y);
    const atWall = frame(e.oa, e.dir);
    for (const d of doorsHere) {
      const uc = (outerLen * (d.bay + 0.5)) / e.bays;
      fill(wall, C.gold, archPolygon(atWall, uc - 1.55, uc + 1.55, 3.0));
      fill(wall, C.door, archPolygon(atWall, uc - 1.3, uc + 1.3, 3.0));
      fill(wall, C.gold, rect(atWall, uc - 0.03, 0, uc + 0.03, 3.4));
    }
    objects.push(wall);

    const roof = this.graphics(minY - 0.5);
    fill(roof, C.roof, [lift(e.a, WALL_H), lift(e.b, WALL_H), lift(e.ob, WALL_H), lift(e.oa, WALL_H)]);
    objects.push(roof);

    const step = e.length / e.bays;
    const glows: Phaser.GameObjects.Graphics[] = [];
    for (let j = 0; j < e.bays; j++) {
      const origin = { x: e.a.x + e.dir.x * step * j, y: e.a.y + e.dir.y * step * j };
      const g = this.graphics(origin.y + e.dir.y * step * 0.5);
      const at = frame(origin, e.dir);
      fill(g, C.stone, rect(at, 0, 0, step, WALL_H));
      fill(g, C.stoneDark, rect(at, 0.7, 6.6, step - 0.7, 7.3)); // recessed panel above the arch
      const isDoorBay = doorsHere.some((d) => d.bay === j);
      fill(g, isDoorBay ? C.gold : C.stoneLight, archPolygon(at, 0.33, step - 0.33, SPRING_V)); // arch frame (gold marks a station entrance)
      fill(g, C.dark, archPolygon(at, 0.55, step - 0.55, SPRING_V)); // opening into the arcade
      fill(g, C.floorGlimpse, rect(at, 0.55, 0, step - 0.55, 0.8));
      const glow = this.graphics((g.depth as number) + 0.001).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      fill(glow, 0xffb85c, archPolygon(at, 0.7, step - 0.7, SPRING_V - 0.1), 0.9);
      glows.push(glow);
      const door = doorsHere.find((d) => d.bay === j);
      if (door) stationSign(g, at, door.stationId, step / 2, 6.95);
      column(g, at, 0);
      fill(g, C.stoneDark, rect(at, -0.1, 7.5, step + 0.1, 8.0)); // cornice
      fill(g, C.stoneLight, rect(at, -0.1, 8.0, step + 0.1, 8.12));
      const top = at(step / 2, WALL_H);
      dome(g, top.x, top.y);
      objects.push(g);
    }

    const ringQuad: Point[] = [e.a, e.b, e.ob, e.oa];
    return { objects, glows, cover: [ringQuad], alpha: 1 };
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
    const windowGlow = this.graphics(depth + 0.001).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    for (let j = 0; j < e.bays; j++) {
      const u = step * j;
      fill(windowGlow, 0xffb85c, archPolygon(at, u + step * 0.34, u + step * 0.66, 3.4), 0.85);
    }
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
    return { objects: [g], glows: [windowGlow], cover, alpha: 1 };
  }
}
