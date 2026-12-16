/**
 * The game renders at the screen's real pixel density (capped at 3x) so lines and art stay sharp on phones.
 * All zoom values and on-screen pixel sizes inside the game are in these device pixels.
 */
export const PIXEL_RATIO = Math.min(Math.max(window.devicePixelRatio || 1, 1), 3);
