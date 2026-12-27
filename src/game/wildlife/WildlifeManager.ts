import Phaser from 'phaser';
import { mulberry32 } from '../art/pixelUtils';
import { WALL_VIEW_SCALE } from '../art/kaabaArt';
import type { NavGrid } from '../world/NavGrid';
import { COURTYARD_OUTLINE, type Point } from '../world/worldData';

/**
 * Pigeons on the ground (they scatter when you come close) and butterflies drifting over the floor. All are scenery: they never block anything.
 */

const K = WALL_VIEW_SCALE;
const PIGEON_COUNT = 18;
const BUTTERFLY_COUNT = 12;
const SCARE_DISTANCE_M = 5;
const BUTTERFLY_COLORS = [0xf2c14e, 0xf4f1e6, 0xe58a3c, 0x9fc5e8, 0xd96a6a] as const;
/** Depth that keeps flying things above the buildings. */
const SKY_DEPTH = 5000;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

interface Creature {
  update(deltaMs: number, zoom: number, player: Point): void;
}

function pigeonBody(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(0xd0883a, 1);
  g.fillTriangle(0.2, -0.22, 0.28, -0.2, 0.2, -0.185); // beak
  g.lineStyle(0.02, 0xc77e83, 1);
  g.lineBetween(-0.02, -0.06, -0.02, 0);
  g.lineBetween(0.05, -0.06, 0.05, 0);
  g.fillStyle(0x8f949c, 1);
  g.fillTriangle(-0.14, -0.13, -0.3, -0.18, -0.28, -0.08); // tail
  g.fillEllipse(0, -0.13, 0.34, 0.2); // body
  g.fillStyle(0x6f747c, 1);
  g.fillEllipse(-0.03, -0.14, 0.2, 0.11); // wing
  g.fillStyle(0xa5aab2, 1);
  g.fillCircle(0.15, -0.23, 0.062); // head
  g.fillStyle(0x7aa08e, 1);
  g.fillEllipse(0.1, -0.18, 0.1, 0.07); // neck sheen
  g.fillStyle(0x2a2016, 1);
  g.fillCircle(0.17, -0.245, 0.012); // eye
  return g;
}

function wingShape(scene: Phaser.Scene, color: number, points: number[]): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(color, 1);
  g.fillPoints(points.reduce<Phaser.Math.Vector2[]>((acc, v, i) => (i % 2 === 0 ? [...acc, new Phaser.Math.Vector2(v, points[i + 1])] : acc), []), true);
  return g;
}

class Pigeon implements Creature {
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly root: Phaser.GameObjects.Container;
  private readonly wing: Phaser.GameObjects.Graphics;
  private state: 'ground' | 'flying' | 'away' = 'ground';
  private x: number;
  private y: number;
  private height = 0;
  private vx = 0;
  private vy = 0;
  private timer = 0;
  private hop: Point | null = null;
  private phase = Math.random() * 6;

  constructor(
    scene: Phaser.Scene,
    start: Point,
    private readonly grid: NavGrid,
    private readonly rng: () => number,
    private readonly pickSpot: () => Point,
  ) {
    this.x = start.x;
    this.y = start.y;
    this.shadow = scene.add.ellipse(start.x, start.y, 0.4, 0.15, 0x000000, 0.16);
    this.wing = wingShape(scene, 0x9aa0a8, [-0.05, -0.16, 0.12, -0.16, 0.0, -0.5, -0.22, -0.42]).setVisible(false);
    this.root = scene.add.container(start.x, start.y, [pigeonBody(scene), this.wing]);
  }

  update(deltaMs: number, _zoom: number, player: Point): void {
    const dt = deltaMs / 1000;
    const s = 1;
    this.phase += dt * 9;

    if (this.state === 'ground') {
      const near = Math.hypot(player.x - this.x, player.y - this.y) < SCARE_DISTANCE_M;
      if (near) {
        const dx = this.x - player.x;
        const dy = this.y - player.y;
        const len = Math.hypot(dx, dy) || 1;
        this.vx = (dx / len) * 7 + (this.rng() - 0.5) * 3;
        this.vy = (dy / len) * 7 + (this.rng() - 0.5) * 3;
        this.state = 'flying';
        this.timer = 0;
      } else {
        this.timer -= dt;
        if (this.hop) {
          const dx = this.hop.x - this.x;
          const dy = this.hop.y - this.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.05) this.hop = null;
          else {
            const step = Math.min(dist, 0.7 * dt);
            this.x += (dx / dist) * step;
            this.y += (dy / dist) * step;
            this.root.scaleX = (dx >= 0 ? 1 : -1) * Math.abs(this.root.scaleX);
          }
        } else if (this.timer <= 0) {
          this.timer = 1 + this.rng() * 4;
          const target = { x: this.x + (this.rng() - 0.5) * 1.4, y: this.y + (this.rng() - 0.5) * 1.4 };
          if (this.grid.isWalkablePoint(target)) this.hop = target;
        }
      }
      this.root.setScale(s * (this.root.scaleX < 0 ? -1 : 1), s);
      this.root.setPosition(this.x, this.y - Math.abs(Math.sin(this.phase * 0.5)) * 0.01);
      this.root.setDepth(this.y);
      this.shadow.setPosition(this.x, this.y).setScale(s).setVisible(true);
      this.wing.setVisible(false);
      return;
    }

    if (this.state === 'flying') {
      this.timer += dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.height += 6 * dt + this.timer * 5 * dt;
      this.wing.setVisible(true).setScale(1, Math.sin(this.phase * 2.4));
      this.root.setScale(s * (this.vx >= 0 ? 1 : -1), s);
      this.root.setPosition(this.x, this.y - this.height * K);
      this.root.setDepth(SKY_DEPTH + this.y);
      this.shadow.setPosition(this.x, this.y).setScale(s * Math.max(0.3, 1 - this.height / 30));
      if (this.timer > 2.6) {
        this.state = 'away';
        this.timer = 8 + this.rng() * 16;
        this.root.setVisible(false);
        this.shadow.setVisible(false);
      }
      return;
    }

    // away: wait, then land somewhere else, out of the player's sight range.
    this.timer -= dt;
    if (this.timer <= 0) {
      const spot = this.pickSpot();
      if (Math.hypot(spot.x - player.x, spot.y - player.y) > SCARE_DISTANCE_M * 3) {
        this.x = spot.x;
        this.y = spot.y;
        this.height = 0;
        this.state = 'ground';
        this.hop = null;
        this.timer = 1;
        this.root.setVisible(true).setScale(s, s);
      }
    }
  }
}

class Butterfly implements Creature {
  private readonly root: Phaser.GameObjects.Container;
  private readonly wings: Phaser.GameObjects.Container;
  private x: number;
  private y: number;
  private heading: number;
  private height: number;
  private phase = Math.random() * 6;

  constructor(
    scene: Phaser.Scene,
    start: Point,
    private readonly grid: NavGrid,
    private readonly rng: () => number,
    color: number,
  ) {
    this.x = start.x;
    this.y = start.y;
    this.heading = rng() * Math.PI * 2;
    this.height = 0.7 + rng() * 1.4;
    const left = scene.add.graphics();
    left.fillStyle(color, 1);
    left.fillEllipse(-0.1, -0.05, 0.2, 0.15);
    left.fillEllipse(-0.08, 0.05, 0.14, 0.1);
    const right = scene.add.graphics();
    right.fillStyle(color, 1);
    right.fillEllipse(0.1, -0.05, 0.2, 0.15);
    right.fillEllipse(0.08, 0.05, 0.14, 0.1);
    const body = scene.add.graphics();
    body.fillStyle(0x2a2016, 1);
    body.fillEllipse(0, 0, 0.03, 0.2);
    this.wings = scene.add.container(0, 0, [left, right]);
    this.root = scene.add.container(start.x, start.y, [this.wings, body]);
  }

  update(deltaMs: number, _zoom: number): void {
    const dt = deltaMs / 1000;
    this.phase += dt * 16;
    this.heading += (this.rng() - 0.5) * 4 * dt;
    const speed = 0.9;
    const nx = this.x + Math.cos(this.heading) * speed * dt;
    const ny = this.y + Math.sin(this.heading) * speed * dt;
    if (this.grid.isWalkablePoint({ x: nx, y: ny })) {
      this.x = nx;
      this.y = ny;
    } else {
      this.heading += Math.PI * (0.6 + this.rng() * 0.8);
    }
    this.height = lerp(this.height, 0.7 + (Math.sin(this.phase * 0.2) + 1) * 0.7, 0.02);
    const s = 1;
    this.wings.setScale(Math.max(0.15, Math.abs(Math.sin(this.phase))), 1);
    this.root.setScale(s);
    this.root.setPosition(this.x, this.y - this.height * K);
    this.root.setDepth(SKY_DEPTH * 0.5 + this.y);
  }
}

export class WildlifeManager {
  private readonly creatures: Creature[] = [];

  constructor(scene: Phaser.Scene, grid: NavGrid) {
    const rng = mulberry32(31337);
    const xs = COURTYARD_OUTLINE.map((p) => p.x);
    const ys = COURTYARD_OUTLINE.map((p) => p.y);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const pickSpot = (): Point => {
      for (let tries = 0; tries < 80; tries++) {
        const p = { x: minX + rng() * (maxX - minX), y: minY + rng() * (maxY - minY) };
        if (grid.isWalkablePoint(p) && Math.hypot(p.x, p.y) > 16) return p;
      }
      return { x: 0, y: 30 };
    };

    // Pigeons gather in small groups.
    for (let group = 0; group < Math.ceil(PIGEON_COUNT / 3); group++) {
      const centre = pickSpot();
      for (let i = 0; i < 3 && this.creatures.length < PIGEON_COUNT; i++) {
        const p = { x: centre.x + (rng() - 0.5) * 3, y: centre.y + (rng() - 0.5) * 3 };
        this.creatures.push(new Pigeon(scene, grid.isWalkablePoint(p) ? p : centre, grid, rng, pickSpot));
      }
    }
    for (let i = 0; i < BUTTERFLY_COUNT; i++) {
      this.creatures.push(new Butterfly(scene, pickSpot(), grid, rng, BUTTERFLY_COLORS[i % BUTTERFLY_COLORS.length]));
    }
  }

  update(deltaMs: number, zoom: number, player: Point): void {
    for (const creature of this.creatures) creature.update(deltaMs, zoom, player);
  }
}
