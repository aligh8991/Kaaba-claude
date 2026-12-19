import type Phaser from 'phaser';
import { LodImage, type LodLevel } from '../art/LodImage';
import { kaabaFrontDepth, kaabaGeometry, renderKaabaTexture } from '../art/kaabaArt';
import { PIXEL_RATIO } from '../render/pixelRatio';

// Coarse when zoomed out (no shimmer), fine when zoomed in.
const LEVELS: readonly LodLevel[] = [
  { ppm: 10, belowZoom: 9 * PIXEL_RATIO },
  { ppm: 40, belowZoom: 20 * PIXEL_RATIO },
  { ppm: 80, belowZoom: Infinity },
];

/** The Kaaba, sliced so people are sorted correctly against its slanted walls. */
export class KaabaView extends LodImage {
  constructor(scene: Phaser.Scene) {
    super(scene, 'kaaba', LEVELS, renderKaabaTexture, kaabaGeometry().sortY, { count: 28, depthAtWorldX: kaabaFrontDepth });
  }
}
