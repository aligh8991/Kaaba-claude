import type Phaser from 'phaser';
import { LodImage, type LodLevel } from '../art/LodImage';
import { kaabaGeometry, renderKaabaTexture } from '../art/kaabaArt';

// A coarse texture when zoomed out (sharper, no shimmer) and a fine one when zoomed in.
const LEVELS: readonly LodLevel[] = [
  { ppm: 10, belowZoom: 9 },
  { ppm: 40, belowZoom: Infinity },
];

/** The Kaaba, depth-sorted against the player by the y of its lowest ground corner. */
export class KaabaView extends LodImage {
  constructor(scene: Phaser.Scene) {
    super(scene, 'kaaba', LEVELS, renderKaabaTexture, kaabaGeometry().sortY);
  }
}
