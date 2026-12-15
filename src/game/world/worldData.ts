/**
 * World data in real-world METERS. Origin (0, 0) is the center of the Kaaba.
 * +x points right on screen, +y points down on screen.
 *
 * PROVISIONAL: these values were estimated from one satellite screenshot using the
 * Kaaba as a ruler (about +/-20% error). Replace them with verified measurements
 * from docs/map-research; no drawing code needs to change.
 */
export const WORLD_IS_PROVISIONAL = true;

export interface Point {
  x: number;
  y: number;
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

/** Kaaba footprint (published sources vary; roughly 12 m x 10.5 m). */
export const KAABA = { width: 12, depth: 10.5, rotationDeg: 0 } as const;
