import type { Cell, NavGrid } from './NavGrid';
import type { Point } from './worldData';

const DIAGONAL = Math.SQRT2;
const DIRECTIONS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, DIAGONAL],
  [1, -1, DIAGONAL],
  [-1, 1, DIAGONAL],
  [-1, -1, DIAGONAL],
];

/** How far (in meters) a tap on a blocked spot may be moved to the nearest walkable spot. */
const SNAP_RADIUS_M = 10;

interface HeapItem {
  index: number;
  priority: number;
}

class MinHeap {
  private readonly items: HeapItem[] = [];
  get size(): number {
    return this.items.length;
  }
  push(item: HeapItem): void {
    const a = this.items;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (a[parent].priority <= a[i].priority) break;
      [a[parent], a[i]] = [a[i], a[parent]];
      i = parent;
    }
  }
  pop(): HeapItem {
    const a = this.items;
    const top = a[0];
    const last = a.pop() as HeapItem;
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let smallest = i;
        if (l < a.length && a[l].priority < a[smallest].priority) smallest = l;
        if (r < a.length && a[r].priority < a[smallest].priority) smallest = r;
        if (smallest === i) break;
        [a[smallest], a[i]] = [a[i], a[smallest]];
        i = smallest;
      }
    }
    return top;
  }
}

function octile(a: Cell, b: Cell): number {
  const dx = Math.abs(a.cx - b.cx);
  const dy = Math.abs(a.cy - b.cy);
  return Math.max(dx, dy) + (DIAGONAL - 1) * Math.min(dx, dy);
}

/** Removes waypoints that are not needed because the straight line between their neighbours is clear. */
function smooth(grid: NavGrid, points: Point[]): Point[] {
  if (points.length <= 2) return points;
  const result: Point[] = [points[0]];
  let i = 0;
  while (i < points.length - 1) {
    let j = points.length - 1;
    while (j > i + 1 && !grid.lineOfSight(points[i], points[j])) j--;
    result.push(points[j]);
    i = j;
  }
  return result;
}

/**
 * Finds a walkable route from `from` to `to`. A blocked target is moved to the nearest walkable spot.
 * Returns the waypoints to walk through (not including `from`), or null if there is no route.
 */
export function findPath(grid: NavGrid, from: Point, to: Point): Point[] | null {
  const snapCells = Math.ceil(SNAP_RADIUS_M / grid.cellSize);
  const startCell = grid.nearestWalkableCell(grid.cellOf(from), snapCells);
  const endCell = grid.nearestWalkableCell(grid.cellOf(to), snapCells);
  if (!startCell || !endCell) return null;

  const target = grid.isWalkablePoint(to) ? to : grid.cellCenter(endCell);
  if (grid.lineOfSight(from, target)) return [target];

  const { cols } = grid;
  const total = cols * grid.rows;
  const g = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const startIndex = startCell.cy * cols + startCell.cx;
  const endIndex = endCell.cy * cols + endCell.cx;

  const open = new MinHeap();
  g[startIndex] = 0;
  open.push({ index: startIndex, priority: octile(startCell, endCell) });

  let found = false;
  while (open.size > 0) {
    const { index } = open.pop();
    if (closed[index]) continue;
    closed[index] = 1;
    if (index === endIndex) {
      found = true;
      break;
    }
    const cx = index % cols;
    const cy = (index - cx) / cols;
    for (const [dx, dy, cost] of DIRECTIONS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!grid.isWalkableCell(nx, ny)) continue;
      // No cutting corners: a diagonal step needs both side cells free.
      if (dx !== 0 && dy !== 0 && !(grid.isWalkableCell(cx + dx, cy) && grid.isWalkableCell(cx, cy + dy))) continue;
      const nIndex = ny * cols + nx;
      if (closed[nIndex]) continue;
      const tentative = g[index] + cost;
      if (tentative < g[nIndex]) {
        g[nIndex] = tentative;
        cameFrom[nIndex] = index;
        open.push({ index: nIndex, priority: tentative + octile({ cx: nx, cy: ny }, endCell) });
      }
    }
  }
  if (!found) return null;

  const cells: Point[] = [];
  for (let i = endIndex; i !== -1; i = cameFrom[i]) {
    const cx = i % cols;
    cells.push(grid.cellCenter({ cx, cy: (i - cx) / cols }));
  }
  cells.reverse();

  const route = smooth(grid, [from, ...cells.slice(1, -1), target]);
  return route.slice(1);
}
