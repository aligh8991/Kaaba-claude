import Phaser from 'phaser';
import { PIXEL_RATIO } from './render/pixelRatio';
import { InteriorScene } from './interiors/InteriorScene';
import { WorldScene } from './scenes/WorldScene';

/**
 * Creates the Phaser game inside `parent`. The canvas is rendered at the screen's real pixel density and
 * scaled down by CSS, which keeps everything sharp on high-density phone screens.
 */
export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#EADFC4',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: Math.max(1, Math.round((parent.clientWidth || 360) * PIXEL_RATIO)),
      height: Math.max(1, Math.round((parent.clientHeight || 640) * PIXEL_RATIO)),
    },
    render: { pixelArt: false, antialias: true },
    scene: [WorldScene, InteriorScene],
  });
}
