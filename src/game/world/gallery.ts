import { COURTYARD_OUTLINE, type Obstacle, type Point } from './worldData';

/**
 * The arcade ring (gallery) around the courtyard. Pure geometry: where it is, which sides we look at from
 * inside, and where the columns stand. Provisional: depth and bay size come from rough satellite measurements.
 */

/** Depth of the arcade walkway from the courtyard edge to its back wall, in meters. */
export const GALLERY_DEPTH_M = 9;
/** Distance between columns along the courtyard edge. */
export const BAY_M = 4.2;
/** Width of a column footprint. */
export const COLUMN_SIZE_M = 0.9;
/** An edge whose outward normal points down the screen by more than this is on the camera's near side. */
const NEAR_THRESHOLD = 0.2;

/**
 * "far": its arcade face looks toward the camera, so we see the arches and columns.
 * "near": it sits between the camera and the courtyard, so we see its roof and outer wall (it fades when you walk under it).
 */
export type EdgeKind = 'far' | 'near';

export interface GalleryEdge {
  index: number;
  /** Courtyard-side corners (a to b, clockwise on screen) and the matching back-wall corners. */
  a: Point;
  b: Point;
  oa: Point;
  ob: Point;
  /** Unit vector from a to b, and the unit normal pointing out of the courtyard. */
  dir: Point;
  normal: Point;
  length: number;
  kind: EdgeKind;
  /** Number of bays (spaces between columns) along this edge. */
  bays: number;
}

export interface Gallery {
  /** Back-wall outline: the outer limit of everything walkable. */
  outer: Point[];
  edges: GalleryEdge[];
  /** One collision obstacle per column. */
  columns: Obstacle[];
}

function signedArea(poly: readonly Point[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    sum += p.x * q.y - q.x * p.y;
  }
  return sum / 2;
}

export function buildGallery(outline: readonly Point[], depth: number = GALLERY_DEPTH_M): Gallery {
  // Make the outline run clockwise on screen (positive area with y pointing down).
  const pts = signedArea(outline) >= 0 ? [...outline] : [...outline].reverse();
  const n = pts.length;

  const dirs: Point[] = [];
  const normals: Point[] = [];
  const lengths: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    const d = { x: (q.x - p.x) / len, y: (q.y - p.y) / len };
    dirs.push(d);
    normals.push({ x: d.y, y: -d.x }); // outward for a clockwise outline
    lengths.push(len);
  }

  // Back-wall corners: push each corner out along the bisector (a mitered offset).
  const outer = pts.map((p, i) => {
    const n1 = normals[(i + n - 1) % n];
    const n2 = normals[i];
    const k = depth / (1 + n1.x * n2.x + n1.y * n2.y);
    return { x: p.x + (n1.x + n2.x) * k, y: p.y + (n1.y + n2.y) * k };
  });

  const edges: GalleryEdge[] = [];
  const columns: Obstacle[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const bays = Math.max(1, Math.round(lengths[i] / BAY_M));
    edges.push({
      index: i,
      a: pts[i],
      b: pts[j],
      oa: outer[i],
      ob: outer[j],
      dir: dirs[i],
      normal: normals[i],
      length: lengths[i],
      kind: normals[i].y > NEAR_THRESHOLD ? 'near' : 'far',
      bays,
    });
    const step = lengths[i] / bays;
    const angle = (Math.atan2(dirs[i].y, dirs[i].x) * 180) / Math.PI;
    for (let b = 0; b < bays; b++) {
      columns.push({
        id: `column-${i}-${b}`,
        cx: pts[i].x + dirs[i].x * step * b,
        cy: pts[i].y + dirs[i].y * step * b,
        width: COLUMN_SIZE_M,
        depth: COLUMN_SIZE_M,
        rotationDeg: angle,
      });
    }
  }
  return { outer, edges, columns };
}

export const GALLERY: Gallery = buildGallery(COURTYARD_OUTLINE);

/** An entrance in the gallery's back wall that leads into a station interior. */
export interface StationDoor {
  stationId: string;
  edgeIndex: number;
  /** Which bay of the edge the door sits behind. */
  bay: number;
  /** The doorway on the back wall. */
  wall: Point;
  /** Where the player stands to use the door. */
  stand: Point;
}

/**
 * Puts the doors behind bays of the sides that face the camera most directly, so players meet them naturally as
 * they walk the courtyard. If there are more stations than sides, doors share a side in different bays.
 */
export function assignDoors(edges: readonly GalleryEdge[], stationIds: readonly string[]): StationDoor[] {
  // Prefer sides that face the camera head-on, so the arch and its sign are easy to see.
  const score = (e: GalleryEdge): number => e.length * -e.normal.y;
  const far = edges.filter((e) => e.kind === 'far' && e.normal.y < -0.6).sort((p, q) => score(q) - score(p));
  const pool = far.length > 0 ? far : [...edges].sort((p, q) => q.length - p.length);
  return stationIds.map((stationId, i) => {
    const edge = pool[i % pool.length];
    const round = Math.floor(i / pool.length);
    const bay = Math.min(edge.bays - 1, Math.floor(edge.bays / 2) + (round % 2 === 0 ? round : -round) * 2);
    const t = (bay + 0.5) / edge.bays;
    const wall = { x: edge.oa.x + (edge.ob.x - edge.oa.x) * t, y: edge.oa.y + (edge.ob.y - edge.oa.y) * t };
    const stand = { x: wall.x - edge.normal.x * 1.4, y: wall.y - edge.normal.y * 1.4 };
    return { stationId, edgeIndex: edge.index, bay, wall, stand };
  });
}

/** Pushes a clockwise outline outward by `distance` meters (mitered corners). Used for the plaza around the mosque. */
export function offsetOutline(outline: readonly Point[], distance: number): Point[] {
  return buildGallery(outline, distance).outer;
}
