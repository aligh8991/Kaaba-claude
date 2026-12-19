import { GALLERY } from './gallery';
import { FEATURE_OBSTACLES } from './features';
import { NavGrid } from './NavGrid';
import { NAV_CELL_M, OBSTACLES, PLAYER_RADIUS_M } from './worldData';

/** Everything in the courtyard and arcade that blocks walking. */
export const ALL_OBSTACLES = [...OBSTACLES, ...FEATURE_OBSTACLES, ...GALLERY.columns];

/** The walking grid for the courtyard and its arcades (shared by the scene, the crowd and the tests). */
export function createCourtyardGrid(): NavGrid {
  return new NavGrid({
    cellSize: NAV_CELL_M,
    polygon: GALLERY.outer,
    obstacles: ALL_OBSTACLES,
    clearance: PLAYER_RADIUS_M,
  });
}
