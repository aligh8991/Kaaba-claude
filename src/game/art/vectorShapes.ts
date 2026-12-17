import Phaser from 'phaser';
import type { Point } from '../world/worldData';
import { WALL_VIEW_SCALE } from './kaabaArt';

/** Shared helpers for drawing sharp vector shapes (buildings, rooms, furniture) in the 3/4 view. */

export type V = Phaser.Math.Vector2;
export type Frame = (u: number, v: number) => V;

export const vec = (x: number, y: number): V => new Phaser.Math.Vector2(x, y);

/** A ground point (x, y) raised by `h` meters as it appears on screen. */
export const up = (x: number, y: number, h: number): V => new Phaser.Math.Vector2(x, y - WALL_VIEW_SCALE * h);

/** Maps (u along an edge, v up) to world meters, standing at `origin` and looking along `dir`. */
export const frame =
  (origin: Point, dir: Point): Frame =>
  (u, v) =>
    new Phaser.Math.Vector2(origin.x + dir.x * u, origin.y + dir.y * u - WALL_VIEW_SCALE * v);

export function fill(g: Phaser.GameObjects.Graphics, color: number, pts: V[], alpha = 1): void {
  g.fillStyle(color, alpha);
  g.fillPoints(pts, true);
}

export function rect(at: Frame, u0: number, v0: number, u1: number, v1: number): V[] {
  return [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
}

/** Pointed arch between uL and uR whose curve starts at height vSpring. */
export function archPolygon(at: Frame, uL: number, uR: number, vSpring: number): V[] {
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

/** Eight-pointed star in the frame, centered at (cu, cv). */
export function starPolygon(at: Frame, cu: number, cv: number, radius: number): V[] {
  const pts: V[] = [];
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.58;
    const a = (Math.PI * 2 * i) / 16 - Math.PI / 2;
    pts.push(at(cu + Math.cos(a) * r, cv + Math.sin(a) * r));
  }
  return pts;
}
