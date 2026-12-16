/**
 * World data in real-world METERS. Origin (0, 0) is the center of the Kaaba.
 * +x points right on screen, +y points down on screen.
 *
 * PROVISIONAL: these values were estimated from one satellite screenshot using the
 * Kaaba as a ruler (about +/-20% error). Replace them with verified measurements;
 * no drawing or movement code needs to change.
 */
export const WORLD_IS_PROVISIONAL = true;

export interface Point {
  x: number;
  y: number;
}

/** A rotated rectangle that blocks walking. */
export interface Obstacle {
  id: string;
  cx: number;
  cy: number;
  width: number;
  depth: number;
  rotationDeg: number;
}

/** Outline of the open inner courtyard (irregular octagon, about 115 m x 145 m). */
export const COURTYARD_OUTLINE: readonly Point[] = [
  { x: -32, y: -72.5 },
  { x: 32, y: -72.5 },
  { x: 57.5, y: -47.5 },
  { x: 57.5, y: 47.5 },
  { x: 32, y: 72.5 },
  { x: -32, y: 72.5 },
  { x: -57.5, y: 47.5 },
  { x: -57.5, y: -47.5 },
];

/**
 * Kaaba footprint (published sources vary; roughly 12 m x 10.5 m). The width runs along the DOOR face.
 * rotationDeg turns the building on the map so two faces show in the 3/4 view; -30 is PROVISIONAL
 * and must be replaced by the verified angle from a north-up satellite image.
 */
export const KAABA = { width: 12, depth: 10.5, rotationDeg: -30 } as const;

/**
 * Everything that blocks walking. The Hijr Ismail wall and the Maqam Ibrahim enclosure
 * are added once the courtyard orientation is verified (sources disagree on the Hijr side).
 */
export const OBSTACLES: readonly Obstacle[] = [
  { id: 'kaaba', cx: 0, cy: 0, width: KAABA.width, depth: KAABA.depth, rotationDeg: KAABA.rotationDeg },
];

/** Where the player starts (provisional). */
export const SPAWN: Point = { x: 0, y: 40 };

/** Gameplay constants. */
export const PLAYER_RADIUS_M = 0.45;
/** Game walking speed. Faster than real walking so crossing the courtyard stays pleasant. */
export const PLAYER_SPEED_MPS = 7;
/** Size of one navigation cell. Smaller is more precise but slower to search. */
export const NAV_CELL_M = 0.5;
