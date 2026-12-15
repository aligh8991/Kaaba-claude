import Phaser from 'phaser';
import { WorldScene } from './scenes/WorldScene';

/** Creates the Phaser game inside `parent`. Keeps all engine configuration in one place. */
export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#EADFC4',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: parent.clientWidth || 360,
      height: parent.clientHeight || 640,
    },
    render: { pixelArt: false, antialias: true },
    scene: [WorldScene],
  });
}
