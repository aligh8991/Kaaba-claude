import { eventBus, type InteractionPrompt } from '../../core/eventBus';
import type { Point } from '../world/worldData';

export interface Interactable extends InteractionPrompt {
  x: number;
  y: number;
  /** How close (meters) the player must be for the button to appear. */
  radius: number;
  onActivate: () => void;
}

/**
 * Finds what the player can use right now and tells the UI. Nothing happens automatically:
 * the player must tap the interact button.
 */
export class InteractionTracker {
  private current: Interactable | null = null;

  constructor(private readonly items: readonly Interactable[]) {}

  update(player: Point): void {
    let best: Interactable | null = null;
    let bestDistance = Infinity;
    for (const item of this.items) {
      const d = Math.hypot(item.x - player.x, item.y - player.y);
      if (d <= item.radius && d < bestDistance) {
        best = item;
        bestDistance = d;
      }
    }
    if (best?.id === this.current?.id) return;
    this.current = best;
    eventBus.emit('interaction:available', best ? { id: best.id, labelKey: best.labelKey, nameKey: best.nameKey } : null);
  }

  activate(): void {
    this.current?.onActivate();
  }

  /** Clears the offer (for example while changing scenes). */
  reset(): void {
    this.current = null;
    eventBus.emit('interaction:available', null);
  }
}
