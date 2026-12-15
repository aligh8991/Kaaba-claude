import { useEffect, useRef } from 'react';
import type Phaser from 'phaser';
import { createGame } from './createGame';

/** React host for the Phaser canvas. Creates the game on mount and destroys it on unmount. */
export function PhaserGame() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const game: Phaser.Game = createGame(host);
    return () => game.destroy(true);
  }, []);

  return <div ref={hostRef} className="game-host" />;
}
