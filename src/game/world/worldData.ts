/**
 * World data in real-world METERS. Origin (0, 0) is the center of the Kaaba.
 * +x points right on screen, +y points down on screen.
 *
 * The courtyard outline was measured from north-up satellite screenshots, using the Kaaba (about 12 m x 10.5 m)
 * as the ruler. Expect roughly +/-10-15% error until verified against better references.
 *
 * WORLD_ROTATION_DEG turns the whole real-world (north-up) layout on the screen. At 92.5 the Kaaba's door face
 * and the Black Stone side face the player, which shows the most recognizable view. Set it to 0 for true north-up
 * (then the door faces away from the camera). Nothing else needs to change.
 */
export const WORLD_IS_PROVISIONAL = true;
export const WORLD_ROTATION_DEG = 92.5;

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

function rotate(p: Point, deg: number): Point {
  const a = (deg * Math.PI) / 180;
  return { x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) };
}

const round1 = (n: number): number => Math.round(n * 10) / 10;

/**
 * Outline of the open inner courtyard in TRUE north-up layout (x east, y south), meters from the Kaaba.
 * About 158 m east-west by 210 m north-south. The Kaaba sits east of the middle.
 */
const REAL_OUTLINE: readonly Point[] = [
  { x: -7.4, y: -103.3 },
  { x: 51.1, y: -104.6 },
  { x: 58.0, y: -87.0 },
  { x: 58.0, y: 56.5 },
  { x: 49.6, y: 75.0 },
  { x: 6.3, y: 105.6 },
  { x: -39.4, y: 101.9 },
  { x: -100.0, y: 25.9 },
  { x: -94.8, y: -47.2 },
];

/**
 * Angle of the Kaaba in the true north-up layout: its door face (the 12 m north-east wall) points up-right.
 * Measured from the roof edges in a satellite screenshot (about 57.5 degrees clockwise from north).
 */
const REAL_KAABA_ROTATION_DEG = -122.5;

/** Outline of the open courtyard in game orientation. */
export const COURTYARD_OUTLINE: readonly Point[] = REAL_OUTLINE.map((p) => {
  const r = rotate(p, WORLD_ROTATION_DEG);
  return { x: round1(r.x), y: round1(r.y) };
});

/**
 * Kaaba footprint (published sources vary; roughly 12 m x 10.5 m). The width runs along the DOOR face.
 * In the Kaaba's own frame: the door face is "front", its left corner is the Black Stone corner.
 */
export const KAABA = {
  width: 12,
  depth: 10.5,
  rotationDeg: REAL_KAABA_ROTATION_DEG + WORLD_ROTATION_DEG,
};

/** Converts a point in the Kaaba's own frame (x along the door face, y out from the door) to world meters. */
export function kaabaPoint(localX: number, localY: number): Point {
  const p = rotate({ x: localX, y: localY }, KAABA.rotationDeg);
  return { x: p.x + 0, y: p.y + 0 };
}

/**
 * Everything that blocks walking. The Hijr Ismail wall and the Maqam Ibrahim enclosure are added later,
 * once their measured positions are verified.
 */
export const OBSTACLES: readonly Obstacle[] = [
  { id: 'kaaba', cx: 0, cy: 0, width: KAABA.width, depth: KAABA.depth, rotationDeg: KAABA.rotationDeg },
];

/** Where the player starts: in front of the door, off to one side so the Maqam Ibrahim is not in the way. */
export const SPAWN: Point = kaabaPoint(7, 24);

/** Gameplay constants. */
export const PLAYER_RADIUS_M = 0.45;
/** Game walking speed. Faster than real walking so crossing the courtyard stays pleasant. */
export const PLAYER_SPEED_MPS = 7;
/** Size of one navigation cell. Smaller is more precise but slower to search. */
export const NAV_CELL_M = 0.5;
