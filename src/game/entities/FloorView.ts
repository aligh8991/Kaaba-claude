import type Phaser from 'phaser';
import { LodImage, type LodLevel } from '../art/LodImage';
import { renderFloorTexture } from '../art/floorArt';

const LEVELS: readonly LodLevel[] = [
  { ppm: 6, belowZoom: 8 },
  { ppm: 14, belowZoom: Infinity },
];

/** The marble courtyard floor. Always drawn behind everything else. */
export class FloorView extends LodImage {
  constructor(scene: Phaser.Scene) {
    super(scene, 'floor', LEVELS, renderFloorTexture, -1000);
  }
}
