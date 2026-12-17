import type { Obstacle, Point } from './worldData';

export interface NavGridOptions {
  cellSize: number;
  /** Walkable area outline. */
  polygon: readonly Point[];
  obstacles: readonly Obstacle[];
  /** Keep this far from walls and obstacles (the player's radius). */
  clearance: number;
}

export interface Cell {
  cx: number;
  cy: number;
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

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

interface PreparedObstacle {
  cx: number;
  cy: number;
  cos: number;
  sin: number;
  halfW: number;
  halfD: number;
  /** Anything farther than this from the center cannot touch the obstacle. */
  reach: number;
}

function prepareObstacle(o: Obstacle, clearance: number): PreparedObstacle {
  const angle = (-o.rotationDeg * Math.PI) / 180;
  const halfW = o.width / 2 + clearance;
  const halfD = o.depth / 2 + clearance;
  return { cx: o.cx, cy: o.cy, cos: Math.cos(angle), sin: Math.sin(angle), halfW, halfD, reach: Math.hypot(halfW, halfD) };
}

function insideObstacle(p: Point, o: PreparedObstacle): boolean {
  const dx = p.x - o.cx;
  const dy = p.y - o.cy;
  if (Math.abs(dx) > o.reach || Math.abs(dy) > o.reach) return false;
  const lx = dx * o.cos - dy * o.sin;
  const ly = dx * o.sin + dy * o.cos;
  return Math.abs(lx) <= o.halfW && Math.abs(ly) <= o.halfD;
}

/** A grid of walkable / blocked cells built from the world data. Units are meters. */
export class NavGrid {
  readonly cellSize: number;
  readonly cols: number;
  readonly rows: number;
  readonly minX: number;
  readonly minY: number;
  private readonly walkable: Uint8Array;

  constructor(options: NavGridOptions) {
    const { cellSize, polygon, obstacles, clearance } = options;
    const xs = polygon.map((p) => p.x);
    const ys = polygon.map((p) => p.y);
    this.cellSize = cellSize;
    this.minX = Math.floor(Math.min(...xs) / cellSize) * cellSize;
    this.minY = Math.floor(Math.min(...ys) / cellSize) * cellSize;
    this.cols = Math.ceil((Math.max(...xs) - this.minX) / cellSize);
    this.rows = Math.ceil((Math.max(...ys) - this.minY) / cellSize);
    this.walkable = new Uint8Array(this.cols * this.rows);
    const prepared = obstacles.map((o) => prepareObstacle(o, clearance));

    for (let cy = 0; cy < this.rows; cy++) {
      for (let cx = 0; cx < this.cols; cx++) {
        const c = this.cellCenter({ cx, cy });
        let free = pointInPolygon(c, polygon);
        if (free) {
          for (let i = 0; i < polygon.length && free; i++) {
            if (distanceToSegment(c, polygon[i], polygon[(i + 1) % polygon.length]) < clearance) free = false;
          }
        }
        if (free && prepared.some((o) => insideObstacle(c, o))) free = false;
        this.walkable[cy * this.cols + cx] = free ? 1 : 0;
      }
    }
  }

  inBounds(cx: number, cy: number): boolean {
    return cx >= 0 && cy >= 0 && cx < this.cols && cy < this.rows;
  }

  isWalkableCell(cx: number, cy: number): boolean {
    return this.inBounds(cx, cy) && this.walkable[cy * this.cols + cx] === 1;
  }

  cellOf(p: Point): Cell {
    return { cx: Math.floor((p.x - this.minX) / this.cellSize), cy: Math.floor((p.y - this.minY) / this.cellSize) };
  }

  cellCenter(c: Cell): Point {
    return { x: this.minX + (c.cx + 0.5) * this.cellSize, y: this.minY + (c.cy + 0.5) * this.cellSize };
  }

  isWalkablePoint(p: Point): boolean {
    const c = this.cellOf(p);
    return this.isWalkableCell(c.cx, c.cy);
  }

  /** Closest walkable cell to `from`, searching outward up to `maxRadius` cells. */
  nearestWalkableCell(from: Cell, maxRadius: number): Cell | null {
    let best: Cell | null = null;
    let bestDist = Infinity;
    for (let r = 0; r <= maxRadius; r++) {
      if (best && r > bestDist + 1) break;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; // ring only
          const cx = from.cx + dx;
          const cy = from.cy + dy;
          if (!this.isWalkableCell(cx, cy)) continue;
          const d = Math.hypot(dx, dy);
          if (d < bestDist) {
            bestDist = d;
            best = { cx, cy };
          }
        }
      }
    }
    return best;
  }

  /** True when the straight segment a-b stays on walkable cells. */
  lineOfSight(a: Point, b: Point): boolean {
    const distance = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(distance / (this.cellSize / 2)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      if (!this.isWalkablePoint({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })) return false;
    }
    return true;
  }
}
