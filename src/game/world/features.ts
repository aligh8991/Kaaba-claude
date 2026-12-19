import { KAABA, kaabaPoint, type Obstacle, type Point } from './worldData';

/**
 * Landmarks inside the courtyard besides the Kaaba itself. All coordinates are in the Kaaba's own frame
 * (x along the door face, y out from the door) and converted with kaabaPoint.
 *
 * PROVISIONAL sizes and positions: published sources vary. The Maqam Ibrahim distance in particular
 * ranges from about 11 m to about 21 m from the Kaaba in different sources.
 */

/**
 * The Hijr Ismail: a low white marble wall in the shape of a half circle, built against the Kaaba's north-west wall
 * (the right side in the Kaaba's own frame). It is open at both ends.
 */
export const HIJR = {
  /** Half circle centered on the middle of the wall it touches. */
  centerLocal: { x: KAABA.width / 2, y: 0 },
  innerRadius: 4.0,
  thickness: 1.2,
  height: 1.25,
  /** The wall spans this angle either side of straight out from the Kaaba; the rest are the open ends. */
  halfSpanDeg: 70,
} as const;

/** The Maqam Ibrahim: a small gold and glass enclosure in front of the Kaaba's door. */
export const MAQAM = {
  /** Center in the Kaaba's frame: out from the door by about 11 m plus half its size. */
  centerLocal: { x: 0, y: KAABA.depth / 2 + 11 + 1.2 },
  size: 2.4,
  baseHeight: 0.3,
  cabinetHeight: 2.2,
  roofHeight: 0.9,
} as const;

const HIJR_SEGMENTS = 12;

/** Local-frame point on the Hijr's mid-line at angle `phiDeg` (0 = straight out from the Kaaba). */
export function hijrLocalPoint(phiDeg: number, radius: number): Point {
  const a = (phiDeg * Math.PI) / 180;
  return { x: HIJR.centerLocal.x + radius * Math.cos(a), y: HIJR.centerLocal.y + radius * Math.sin(a) };
}

/** Collision shapes: the Hijr as a chain of short wall pieces, and the Maqam as one block. */
export const FEATURE_OBSTACLES: readonly Obstacle[] = (() => {
  const result: Obstacle[] = [];
  const mid = HIJR.innerRadius + HIJR.thickness / 2;
  const span = HIJR.halfSpanDeg * 2;
  for (let i = 0; i < HIJR_SEGMENTS; i++) {
    const phi = -HIJR.halfSpanDeg + (i + 0.5) * (span / HIJR_SEGMENTS);
    const c = kaabaPoint(hijrLocalPoint(phi, mid).x, hijrLocalPoint(phi, mid).y);
    const pieceLength = ((mid * span * Math.PI) / 180 / HIJR_SEGMENTS) * 1.25;
    result.push({
      id: `hijr-${i}`,
      cx: c.x,
      cy: c.y,
      width: pieceLength,
      depth: HIJR.thickness,
      rotationDeg: KAABA.rotationDeg + phi + 90,
    });
  }
  const m = kaabaPoint(MAQAM.centerLocal.x, MAQAM.centerLocal.y);
  result.push({ id: 'maqam', cx: m.x, cy: m.y, width: MAQAM.size, depth: MAQAM.size, rotationDeg: KAABA.rotationDeg });
  return result;
})();
