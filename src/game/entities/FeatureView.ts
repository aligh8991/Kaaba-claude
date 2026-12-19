import Phaser from 'phaser';
import { fill, up, vec, type V } from '../art/vectorShapes';
import { HIJR, MAQAM, hijrLocalPoint } from '../world/features';
import { KAABA, kaabaPoint, type Point } from '../world/worldData';

/**
 * Landmarks inside the courtyard, drawn with sharp vector shapes: the Hijr Ismail (a low white marble half-circle wall
 * against the Kaaba) and the Maqam Ibrahim (a gold and glass enclosure in front of the door). Provisional sizes.
 */

const LIGHT = { x: 0.552, y: -0.834 };
const C = {
  marble: 0xeee8d8,
  marbleTop: 0xf8f4e8,
  glass: 0xa9cdd6,
  glassInner: 0x4f6168,
  stone: 0x2b2118,
  gold: 0xc79a3b,
  goldLight: 0xe8c56e,
  goldDark: 0x7d5a1c,
} as const;

/** Mixes a color toward black. */
function darken(color: number, amount: number): number {
  const r = Math.round(((color >> 16) & 255) * (1 - amount));
  const g = Math.round(((color >> 8) & 255) * (1 - amount));
  const b = Math.round((color & 255) * (1 - amount));
  return (r << 16) | (g << 8) | b;
}

const rotateNormal = (nx: number, ny: number): Point => {
  const a = (KAABA.rotationDeg * Math.PI) / 180;
  return { x: nx * Math.cos(a) - ny * Math.sin(a), y: nx * Math.sin(a) + ny * Math.cos(a) };
};

const shadeFor = (n: Point): number => 0.04 + 0.3 * (1 - (n.x * LIGHT.x + n.y * LIGHT.y + 1) / 2);

interface BoxFace {
  from: Point;
  to: Point;
  normal: Point;
  visible: boolean;
}

/** The four vertical faces of a box aligned with the Kaaba's frame, centered at (cx, cy) in that frame. */
function boxFaces(cx: number, cy: number, size: number): { corners: Point[]; faces: BoxFace[] } {
  const h = size / 2;
  const corners = [kaabaPoint(cx - h, cy + h), kaabaPoint(cx + h, cy + h), kaabaPoint(cx + h, cy - h), kaabaPoint(cx - h, cy - h)];
  const normals = [rotateNormal(0, 1), rotateNormal(1, 0), rotateNormal(0, -1), rotateNormal(-1, 0)];
  const faces = corners.map((from, i) => ({
    from,
    to: corners[(i + 1) % 4],
    normal: normals[i],
    visible: normals[i].y > 0.02,
  }));
  return { corners, faces };
}

function wallQuad(face: BoxFace, h0: number, h1: number): V[] {
  return [up(face.from.x, face.from.y, h0), up(face.to.x, face.to.y, h0), up(face.to.x, face.to.y, h1), up(face.from.x, face.from.y, h1)];
}

function topQuad(corners: Point[], h: number): V[] {
  return corners.map((c) => up(c.x, c.y, h));
}

export class FeatureView {
  constructor(private readonly scene: Phaser.Scene) {
    this.drawHijr();
    this.drawMaqam();
  }

  private drawHijr(): void {
    const steps = 28;
    const rin = HIJR.innerRadius;
    const rout = HIJR.innerRadius + HIJR.thickness;
    const inner: Point[] = [];
    const outer: Point[] = [];
    const phis: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const phi = -HIJR.halfSpanDeg + (i * HIJR.halfSpanDeg * 2) / steps;
      phis.push(phi);
      const pi = hijrLocalPoint(phi, rin);
      const po = hijrLocalPoint(phi, rout);
      inner.push(kaabaPoint(pi.x, pi.y));
      outer.push(kaabaPoint(po.x, po.y));
    }
    const mid = kaabaPoint(hijrLocalPoint(0, rout).x, hijrLocalPoint(0, rout).y);
    const g = this.scene.add.graphics().setDepth(mid.y);
    const hgt = HIJR.height;

    const segmentNormal = (i: number, inward: boolean): Point => {
      const phiMid = ((phis[i] + phis[i + 1]) / 2) * (Math.PI / 180);
      const n = rotateNormal(Math.cos(phiMid), Math.sin(phiMid));
      return inward ? { x: -n.x, y: -n.y } : n;
    };
    const faceColor = (n: Point): number => darken(C.marble, shadeFor(n));

    // Inner faces on the far side first, then the top, then the outer faces on the near side.
    for (let i = 0; i < steps; i++) {
      const n = segmentNormal(i, true);
      if (n.y > 0.02) fill(g, faceColor(n), [vec(inner[i].x, inner[i].y), vec(inner[i + 1].x, inner[i + 1].y), up(inner[i + 1].x, inner[i + 1].y, hgt), up(inner[i].x, inner[i].y, hgt)]);
    }
    for (let i = 0; i < steps; i++) {
      fill(g, C.marbleTop, [up(inner[i].x, inner[i].y, hgt), up(inner[i + 1].x, inner[i + 1].y, hgt), up(outer[i + 1].x, outer[i + 1].y, hgt), up(outer[i].x, outer[i].y, hgt)]);
    }
    for (let i = 0; i < steps; i++) {
      const n = segmentNormal(i, false);
      if (n.y > 0.02) fill(g, faceColor(n), [vec(outer[i].x, outer[i].y), vec(outer[i + 1].x, outer[i + 1].y), up(outer[i + 1].x, outer[i + 1].y, hgt), up(outer[i].x, outer[i].y, hgt)]);
    }
    // The two open ends of the wall.
    for (const [a, b, sign] of [[0, 0, -1], [steps, steps, 1]] as const) {
      const phi = (phis[a] + 90 * sign) * (Math.PI / 180);
      const n = rotateNormal(Math.cos(phi), Math.sin(phi));
      if (n.y > 0.02) fill(g, faceColor(n), [vec(inner[b].x, inner[b].y), vec(outer[b].x, outer[b].y), up(outer[b].x, outer[b].y, hgt), up(inner[b].x, inner[b].y, hgt)]);
    }
  }

  private drawMaqam(): void {
    const c = kaabaPoint(MAQAM.centerLocal.x, MAQAM.centerLocal.y);
    const g = this.scene.add.graphics().setDepth(c.y + MAQAM.size * 0.5);
    const base = boxFaces(MAQAM.centerLocal.x, MAQAM.centerLocal.y, MAQAM.size + 0.5);
    const cab = boxFaces(MAQAM.centerLocal.x, MAQAM.centerLocal.y, MAQAM.size);
    const h0 = MAQAM.baseHeight;
    const h1 = h0 + MAQAM.cabinetHeight;
    const apexH = h1 + MAQAM.roofHeight;

    // Marble platform.
    for (const f of base.faces) if (f.visible) fill(g, darken(C.marble, shadeFor(f.normal)), wallQuad(f, 0, h0));
    fill(g, C.marbleTop, topQuad(base.corners, h0));

    // Glass cabinet: dark interior, then glass over it on the visible faces, gold frame on top.
    fill(g, C.glassInner, topQuad(cab.corners, h0).map((p, i) => new Phaser.Math.Vector2(p.x, p.y - 0.7 * MAQAM.cabinetHeight * (i < 2 ? 0 : 0))));
    for (const f of cab.faces) {
      if (!f.visible) continue;
      fill(g, C.glassInner, wallQuad(f, h0, h1));
      fill(g, darken(C.glass, shadeFor(f.normal)), wallQuad(f, h0, h1), 0.42);
    }
    const post = (p: Point): void => {
      const w = 0.07;
      fill(g, C.gold, [up(p.x - w, p.y, h0), up(p.x + w, p.y, h0), up(p.x + w, p.y, h1), up(p.x - w, p.y, h1)]);
    };
    cab.corners.forEach(post);
    for (const f of cab.faces) {
      if (!f.visible) continue;
      fill(g, C.gold, [up(f.from.x, f.from.y, h1 - 0.15), up(f.to.x, f.to.y, h1 - 0.15), up(f.to.x, f.to.y, h1), up(f.from.x, f.from.y, h1)]);
      fill(g, C.goldDark, [up(f.from.x, f.from.y, h0), up(f.to.x, f.to.y, h0), up(f.to.x, f.to.y, h0 + 0.12), up(f.from.x, f.from.y, h0 + 0.12)]);
    }

    // Pyramid roof: far triangles first.
    const apex = up(c.x, c.y, apexH);
    const sorted = [...cab.faces].sort((a, b) => a.normal.y - b.normal.y);
    for (const f of sorted) {
      const color = darken(C.gold, shadeFor(f.normal) * 0.9);
      fill(g, color, [up(f.from.x, f.from.y, h1), up(f.to.x, f.to.y, h1), apex]);
    }
    fill(g, C.goldLight, [vec(apex.x - 0.06, apex.y), vec(apex.x + 0.06, apex.y), vec(apex.x + 0.04, apex.y - 0.42), vec(apex.x - 0.04, apex.y - 0.42)]);
  }
}
