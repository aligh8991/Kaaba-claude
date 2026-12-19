import Phaser from 'phaser';
import { fill, up, vec, type V } from '../art/vectorShapes';
import { BLOCKS, CLOCK_TOWER, MINARETS, hillRidge, type Block, type ClockTower, type Minaret } from '../world/surroundings';

/**
 * Draws the scenery beyond the gallery with sharp vector shapes. It is always behind the play area
 * and cannot be reached.
 */

const BACKGROUND_DEPTH = -600;

const C = {
  hillFar: 0xdacdae,
  hillNear: 0xcdbe9a,
  stone: 0xece4cf,
  stoneShade: 0xcfc5ab,
  gold: 0xc79a3b,
  goldLight: 0xe8c56e,
  cap: 0xb9a37a,
  clockStone: 0xd9c9a3,
  clockShade: 0xbfae86,
  clockFace: 0xf6f3ea,
  clockRing: 0x2f5a52,
  ink: 0x2a2016,
} as const;

function darken(color: number, amount: number): number {
  const r = Math.round(((color >> 16) & 255) * (1 - amount));
  const g = Math.round(((color >> 8) & 255) * (1 - amount));
  const b = Math.round((color & 255) * (1 - amount));
  return (r << 16) | (g << 8) | b;
}

const depthFor = (y: number): number => BACKGROUND_DEPTH + y * 0.001;

export class SurroundingsView {
  constructor(private readonly scene: Phaser.Scene) {
    this.drawHills();
    for (const block of BLOCKS) this.drawBlock(block);
    this.drawClockTower(CLOCK_TOWER);
    for (const minaret of MINARETS) this.drawMinaret(minaret);
  }

  private drawHills(): void {
    const layers = [
      { baseY: -330, color: C.hillFar, seed: 11, lift: 1.0 },
      { baseY: -300, color: C.hillNear, seed: 23, lift: 0.75 },
      { baseY: 330, color: C.hillFar, seed: 31, lift: 0.9 },
    ];
    layers.forEach((layer, i) => {
      const g = this.scene.add.graphics().setDepth(-900 + i);
      const ridge = hillRidge(layer.seed, -480, 480);
      const top: V[] = ridge.map(([x, h]) => vec(x, layer.baseY - h * layer.lift * (layer.baseY < 0 ? 1 : -1)));
      const baseline = layer.baseY < 0 ? layer.baseY + 120 : layer.baseY - 120;
      fill(g, layer.color, [...top, vec(480, baseline), vec(-480, baseline)]);
    });
  }

  private drawBlock(b: Block): void {
    const g = this.scene.add.graphics().setDepth(depthFor(b.y));
    const x0 = b.x - b.w / 2;
    const x1 = b.x + b.w / 2;
    const yF = b.y;
    const yB = b.y - b.d;
    fill(g, b.tone, [vec(x0, yF), vec(x1, yF), up(x1, yF, b.h), up(x0, yF, b.h)]);
    fill(g, darken(b.tone, 0.1), [vec(x0 + b.w * 0.78, yF), vec(x1, yF), up(x1, yF, b.h), up(x0 + b.w * 0.78, yF, b.h)]);
    fill(g, darken(b.tone, -0.0), [up(x0, yB, b.h), up(x1, yB, b.h), up(x1, yF, b.h), up(x0, yF, b.h)]);
    const band = b.glass ? 0xffffff : darken(b.tone, 0.3);
    for (let h = 4; h < b.h - 2; h += 4) {
      fill(g, band, [up(x0 + 1, yF, h), up(x1 - 1, yF, h), up(x1 - 1, yF, h + 1.3), up(x0 + 1, yF, h + 1.3)], b.glass ? 0.35 : 0.3);
    }
  }

  private drawMinaret(m: Minaret): void {
    const g = this.scene.add.graphics().setDepth(depthFor(m.y));
    const h = m.height;
    const baseW = 5.2;
    const topW = 3.6;
    const x = m.x;
    const y = m.y;
    // Shaft: slightly tapered, lit on the left and shaded on the right.
    fill(g, C.stone, [vec(x - baseW / 2, y), vec(x + baseW / 2, y), up(x + topW / 2, y, h * 0.8), up(x - topW / 2, y, h * 0.8)]);
    fill(g, C.stoneShade, [vec(x + baseW * 0.1, y), vec(x + baseW / 2, y), up(x + topW / 2, y, h * 0.8), up(x + topW * 0.1, y, h * 0.8)]);
    // Gold bands and two balconies.
    for (const t of [0.12, 0.35]) {
      fill(g, C.gold, [up(x - baseW / 2, y, h * t), up(x + baseW / 2, y, h * t), up(x + baseW / 2, y, h * t + 1.2), up(x - baseW / 2, y, h * t + 1.2)]);
    }
    for (const t of [0.6, 0.8]) {
      const w = 7;
      fill(g, C.cap, [up(x - w / 2, y, h * t - 1.4), up(x + w / 2, y, h * t - 1.4), up(x + w / 2, y, h * t), up(x - w / 2, y, h * t)]);
      fill(g, C.gold, [up(x - w / 2, y, h * t), up(x + w / 2, y, h * t), up(x + w / 2, y, h * t + 0.5), up(x - w / 2, y, h * t + 0.5)]);
    }
    // Lantern and pointed cap with a finial.
    fill(g, C.stone, [up(x - 1.9, y, h * 0.8), up(x + 1.9, y, h * 0.8), up(x + 1.9, y, h * 0.94), up(x - 1.9, y, h * 0.94)]);
    fill(g, C.cap, [up(x - 2.4, y, h * 0.94), up(x + 2.4, y, h * 0.94), up(x, y, h * 1.12)]);
    fill(g, C.gold, [up(x - 0.1, y, h * 1.12), up(x + 0.1, y, h * 1.12), up(x + 0.08, y, h * 1.12 + 3.2), up(x - 0.08, y, h * 1.12 + 3.2)]);
    // Shadow on the ground.
    this.scene.add.ellipse(x + 3, y + 1, 9, 3, 0x000000, 0.12).setDepth(depthFor(y) - 0.0005);
  }

  /** A compressed version of the Makkah Royal Clock Tower with two lower neighbors. */
  private drawClockTower(t: ClockTower): void {
    const flanks: Block[] = [
      { x: t.x - 48, y: t.y - 8, w: 28, d: 20, h: 70, tone: 0xd2c6a6, glass: false },
      { x: t.x + 50, y: t.y - 8, w: 28, d: 20, h: 58, tone: 0xcbbf9f, glass: false },
    ];
    for (const f of flanks) this.drawBlock(f);

    const g = this.scene.add.graphics().setDepth(depthFor(t.y) + 0.05);
    const x = t.x;
    const y = t.y;
    const podiumW = 64;
    const shaftBase = 34;
    const shaftTop = 30;
    const shaftTopH = t.podiumHeight + t.shaftHeight;
    fill(g, C.clockStone, [vec(x - podiumW / 2, y), vec(x + podiumW / 2, y), up(x + podiumW / 2, y, t.podiumHeight), up(x - podiumW / 2, y, t.podiumHeight)]);
    fill(g, C.clockShade, [vec(x + podiumW * 0.2, y), vec(x + podiumW / 2, y), up(x + podiumW / 2, y, t.podiumHeight), up(x + podiumW * 0.2, y, t.podiumHeight)]);
    fill(g, C.clockStone, [up(x - shaftBase / 2, y, t.podiumHeight), up(x + shaftBase / 2, y, t.podiumHeight), up(x + shaftTop / 2, y, shaftTopH), up(x - shaftTop / 2, y, shaftTopH)]);
    fill(g, C.clockShade, [up(x + shaftBase * 0.18, y, t.podiumHeight), up(x + shaftBase / 2, y, t.podiumHeight), up(x + shaftTop / 2, y, shaftTopH), up(x + shaftTop * 0.18, y, shaftTopH)]);
    for (let h = t.podiumHeight + 8; h < shaftTopH - 4; h += 9) {
      fill(g, C.clockShade, [up(x - shaftBase / 2 + 3, y, h), up(x + shaftBase / 2 - 3, y, h), up(x + shaftBase / 2 - 3, y, h + 2.2), up(x - shaftBase / 2 + 3, y, h + 2.2)], 0.55);
    }

    // Clock band with a round clock face.
    const bandBottom = shaftTopH;
    const bandTop = bandBottom + 28;
    fill(g, C.gold, [up(x - 25, y, bandBottom), up(x + 25, y, bandBottom), up(x + 25, y, bandBottom + 2), up(x - 25, y, bandBottom + 2)]);
    fill(g, C.clockStone, [up(x - 24, y, bandBottom + 2), up(x + 24, y, bandBottom + 2), up(x + 24, y, bandTop), up(x - 24, y, bandTop)]);
    const centre = up(x, y, (bandBottom + bandTop) / 2);
    this.scene.add.circle(centre.x, centre.y, 10.5, C.clockRing).setDepth(depthFor(y) + 0.0502);
    this.scene.add.circle(centre.x, centre.y, 9, C.clockFace).setDepth(depthFor(y) + 0.0503);
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      this.scene.add.circle(centre.x + Math.cos(a) * 7.4, centre.y + Math.sin(a) * 7.4, 0.55, C.gold).setDepth(depthFor(y) + 0.0504);
    }
    const hands = this.scene.add.graphics().setDepth(depthFor(y) + 0.0505);
    hands.lineStyle(0.9, C.ink, 1);
    hands.lineBetween(centre.x, centre.y, centre.x, centre.y - 6.2);
    hands.lineBetween(centre.x, centre.y, centre.x + 4.2, centre.y + 1.4);

    // Gold crown, spire and crescent.
    const crownTop = bandTop + t.crownHeight;
    fill(g, C.gold, [up(x - 17, y, bandTop), up(x + 17, y, bandTop), up(x + 12, y, crownTop), up(x - 12, y, crownTop)]);
    fill(g, C.goldLight, [up(x - 17, y, bandTop), up(x - 6, y, bandTop), up(x - 4, y, crownTop), up(x - 12, y, crownTop)], 0.8);
    const spireTop = crownTop + t.spireHeight;
    fill(g, C.gold, [up(x - 8, y, crownTop), up(x + 8, y, crownTop), up(x, y, spireTop)]);
    const moon = up(x, y, spireTop + 4);
    const crescent = this.scene.add.graphics().setDepth(depthFor(y) + 0.0506);
    crescent.lineStyle(1.2, C.gold, 1);
    crescent.beginPath();
    crescent.arc(moon.x, moon.y, 3.4, Math.PI * 0.2, Math.PI * 1.8, false);
    crescent.strokePath();
  }
}
