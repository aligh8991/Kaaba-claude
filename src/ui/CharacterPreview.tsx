import { useEffect, useRef } from 'react';
import { renderCharacter } from '../game/art/characterArt';
import type { Appearance } from '../game/character/appearance';

const PREVIEW_PPM = 150;

/** Draws the chosen character large, using the same art the game uses. */
export function CharacterPreview({ appearance }: { appearance: Appearance }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const art = renderCharacter(appearance, PREVIEW_PPM);
    canvas.width = art.canvas.width;
    canvas.height = art.canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(art.canvas, 0, 0);
  }, [appearance]);

  return <canvas ref={ref} className="char-preview" aria-hidden="true" />;
}
