import { useEffect, useRef } from 'react';
import type Phaser from 'phaser';
import { createGame } from './createGame';
import { PIXEL_RATIO } from './render/pixelRatio';

/** React host for the Phaser canvas. Creates the game on mount, keeps its size in sync, and destroys it on unmount. */
export function PhaserGame() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const game: Phaser.Game = createGame(host);
    const observer = new ResizeObserver(() => {
      const w = Math.round(host.clientWidth * PIXEL_RATIO);
      const h = Math.round(host.clientHeight * PIXEL_RATIO);
      if (w > 0 && h > 0) game.scale.resize(w, h);
    });
    observer.observe(host);
    return () => {
      observer.disconnect();
      game.destroy(true);
    };
  }, []);

  return <div ref={hostRef} className="game-host" />;
}
