import type Phaser from 'phaser';
import { mulberry32 } from '../art/pixelUtils';
import { randomAppearance } from '../character/appearance';
import type { NavGrid } from '../world/NavGrid';
import { COURTYARD_OUTLINE, type Point } from '../world/worldData';
import {
  TAWAF_COUNT,
  TAWAF_RADII,
  TAWAF_SPEED_RANGE,
  WANDERER_COUNT,
  WANDER_SPEED_RANGE,
} from './crowd';
import { TawafWalker, Wanderer, type Npc } from './Npc';

const lerp = (range: readonly [number, number], t: number): number => range[0] + (range[1] - range[0]) * t;

/** Fills the courtyard with pilgrims. They are scenery: nothing can talk to them or be blocked by them. */
export class CrowdManager {
  private readonly npcs: Npc[] = [];

  constructor(scene: Phaser.Scene, grid: NavGrid) {
    const rng = mulberry32(4242);

    // Pilgrims on the tawaf rings. The first rings are busier.
    const weights = TAWAF_RADII.map((_, i) => (i < 2 ? 1.6 : 1));
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    TAWAF_RADII.forEach((radius, ring) => {
      const count = Math.max(2, Math.round((TAWAF_COUNT * weights[ring]) / totalWeight));
      for (let i = 0; i < count; i++) {
        const angle = ((i + rng() * 0.6) / count) * Math.PI * 2;
        const speed = lerp(TAWAF_SPEED_RANGE, rng());
        this.npcs.push(new TawafWalker(scene, randomAppearance(rng), radius, angle, speed));
      }
    });

    // Wanderers: pick spots inside the courtyard that are free to stand on.
    const xs = COURTYARD_OUTLINE.map((p) => p.x);
    const ys = COURTYARD_OUTLINE.map((p) => p.y);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const pickSpot = (): Point => {
      for (let tries = 0; tries < 60; tries++) {
        const p = { x: minX + rng() * (maxX - minX), y: minY + rng() * (maxY - minY) };
        if (grid.isWalkablePoint(p) && Math.hypot(p.x, p.y) > 12) return p;
      }
      return { x: 0, y: 30 };
    };
    for (let i = 0; i < WANDERER_COUNT; i++) {
      this.npcs.push(new Wanderer(scene, pickSpot(), randomAppearance(rng), lerp(WANDER_SPEED_RANGE, rng()), grid, pickSpot, rng));
    }
  }

  update(deltaMs: number, cameraZoom: number): void {
    for (const npc of this.npcs) npc.update(deltaMs, cameraZoom);
  }
}
