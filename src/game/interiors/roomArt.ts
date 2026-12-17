import Phaser from 'phaser';
import { WALL_VIEW_SCALE } from '../art/kaabaArt';
import { mulberry32 } from '../art/pixelUtils';
import { archPolygon, fill, frame, rect, starPolygon, up, vec } from '../art/vectorShapes';
import type { Furniture, RoomDef } from '../stations/stations';

/** Vector art for station interiors: the room shell and its furniture, in the same 3/4 view as the courtyard. */

const K = WALL_VIEW_SCALE;
export const WALL_HEIGHT_M = 6;
const WALL_THICKNESS_M = 0.6;
/** How wide the doorway in the front (south) wall is. */
export const DOORWAY_M = 3.2;

const P = {
  floor: 0xf0e6cc,
  floorBorder: 0xcdb98a,
  floorLine: 0xc9b98f,
  wall: 0xe9dfc6,
  wallLow: 0xd6c8a4,
  wallSide: 0xcbbd98,
  trim: 0xb8892f,
  window: 0x35506a,
  windowFrame: 0xecd9a6,
  wood: 0x7a5632,
  woodDark: 0x5b3f23,
  woodLight: 0x9a7446,
  shelfBack: 0x3c2a18,
  paper: 0xf3ecd8,
  gold: 0xc79a3b,
  rug: 0x1f4b4a,
  rugBorder: 0xb8892f,
  books: [0x8c2f39, 0x2f5d62, 0xb8892f, 0x3d4f7a, 0x6b4a2a, 0x4b6b3a, 0xa65e2e, 0x5d3a6b],
} as const;

/** The floor, the back wall with windows, the side walls, and the low front wall with its doorway. */
export function drawRoomShell(scene: Phaser.Scene, room: RoomDef): void {
  const w = room.width / 2;
  const d = room.depth / 2;
  const t = WALL_THICKNESS_M;
  const wallRise = WALL_HEIGHT_M * K;

  // Floor with a border band and faint board lines.
  const floor = scene.add.graphics().setDepth(-1000);
  fill(floor, P.floorBorder, [vec(-w - t, -d), vec(w + t, -d), vec(w + t, d + t), vec(-w - t, d + t)]);
  fill(floor, P.floor, [vec(-w + 0.7, -d + 0.1), vec(w - 0.7, -d + 0.1), vec(w - 0.7, d - 0.7), vec(-w + 0.7, d - 0.7)]);
  floor.lineStyle(0.04, P.floorLine, 0.35);
  for (let x = -w + 0.7 + 1.2; x < w - 0.7; x += 1.2) floor.lineBetween(x, -d + 0.1, x, d - 0.7);

  // Back wall.
  const back = scene.add.graphics().setDepth(-999);
  fill(back, P.wall, [vec(-w - t, -d - wallRise), vec(w + t, -d - wallRise), vec(w + t, -d), vec(-w - t, -d)]);
  const at = frame({ x: -w, y: -d }, { x: 1, y: 0 });
  fill(back, P.wallLow, rect(at, -t, 0, room.width + t, 1.6)); // lower panel
  fill(back, P.trim, rect(at, -t, 1.6, room.width + t, 1.72));
  const windowCount = Math.max(2, Math.round(room.width / 6));
  for (let i = 0; i < windowCount; i++) {
    const uc = ((i + 0.5) * room.width) / windowCount;
    fill(back, P.windowFrame, archPolygon(at, uc - 1.0, uc + 1.0, 3.4).map((p) => p));
  }
  // Windows sit high on the wall so shelves in front do not hide them.
  const winAt = frame({ x: -w, y: -d }, { x: 1, y: 0 });
  for (let i = 0; i < windowCount; i++) {
    const uc = ((i + 0.5) * room.width) / windowCount;
    const pts = archPolygon(winAt, uc - 0.8, uc + 0.8, 3.2).map((p) => new Phaser.Math.Vector2(p.x, p.y - K * 0.4));
    fill(back, P.window, pts);
  }

  // Side walls: seen edge-on, so they appear as tall strips along the room.
  const sides = scene.add.graphics().setDepth(-998);
  fill(sides, P.wallSide, [vec(-w - t, -d - wallRise), vec(-w, -d - wallRise), vec(-w, d + t), vec(-w - t, d + t)]);
  fill(sides, P.wallSide, [vec(w, -d - wallRise), vec(w + t, -d - wallRise), vec(w + t, d + t), vec(w, d + t)]);
  fill(sides, P.trim, [vec(-w - t, -d - wallRise), vec(-w, -d - wallRise), vec(-w, -d - wallRise + 0.25), vec(-w - t, -d - wallRise + 0.25)]);
  fill(sides, P.trim, [vec(w, -d - wallRise), vec(w + t, -d - wallRise), vec(w + t, -d - wallRise + 0.25), vec(w, -d - wallRise + 0.25)]);

  // Front wall: low, with a doorway in the middle (the room is cut away so you can see inside).
  const front = scene.add.graphics().setDepth(d + 5);
  const lowRise = 0.9 * K;
  const half = DOORWAY_M / 2;
  fill(front, P.wallLow, [vec(-w - t, d - lowRise), vec(-half, d - lowRise), vec(-half, d + t), vec(-w - t, d + t)]);
  fill(front, P.wallLow, [vec(half, d - lowRise), vec(w + t, d - lowRise), vec(w + t, d + t), vec(half, d + t)]);
  fill(front, P.trim, [vec(-w - t, d - lowRise), vec(-half, d - lowRise), vec(-half, d - lowRise + 0.12), vec(-w - t, d - lowRise + 0.12)]);
  fill(front, P.trim, [vec(half, d - lowRise), vec(w + t, d - lowRise), vec(w + t, d - lowRise + 0.12), vec(half, d - lowRise + 0.12)]);
  // Doormat.
  const mat = scene.add.graphics().setDepth(-900);
  fill(mat, P.rugBorder, [vec(-half + 0.3, d - 0.9), vec(half - 0.3, d - 0.9), vec(half - 0.3, d + 0.2), vec(-half + 0.3, d + 0.2)]);
  fill(mat, P.rug, [vec(-half + 0.5, d - 0.75), vec(half - 0.5, d - 0.75), vec(half - 0.5, d + 0.05), vec(-half + 0.5, d + 0.05)]);
}

function drawShelf(scene: Phaser.Scene, f: Furniture, seed: number): void {
  const g = scene.add.graphics().setDepth(f.y + f.d / 2);
  const x0 = f.x - f.w / 2;
  const x1 = f.x + f.w / 2;
  const yF = f.y + f.d / 2;
  const yB = f.y - f.d / 2;
  const rng = mulberry32(seed);

  fill(g, P.wood, [vec(x0, yF), vec(x1, yF), up(x1, yF, f.h), up(x0, yF, f.h)]); // front frame
  fill(g, P.woodLight, [up(x0, yB, f.h), up(x1, yB, f.h), up(x1, yF, f.h), up(x0, yF, f.h)]); // top

  const at = frame({ x: x0, y: yF }, { x: 1, y: 0 });
  const rows = Math.max(2, Math.floor(f.h / 0.6));
  const rowH = (f.h - 0.3) / rows;
  for (let r = 0; r < rows; r++) {
    const v0 = 0.2 + r * rowH;
    fill(g, P.shelfBack, rect(at, 0.12, v0, f.w - 0.12, v0 + rowH - 0.08));
    let u = 0.2;
    while (u < f.w - 0.3) {
      const bw = 0.1 + rng() * 0.14;
      const bh = (rowH - 0.12) * (0.62 + rng() * 0.34);
      const color = P.books[Math.floor(rng() * P.books.length)];
      fill(g, color, rect(at, u, v0, Math.min(u + bw, f.w - 0.18), v0 + bh));
      u += bw + 0.01;
    }
  }
}

function drawTable(scene: Phaser.Scene, f: Furniture, seed: number): void {
  const g = scene.add.graphics().setDepth(f.y + f.d / 2);
  const x0 = f.x - f.w / 2;
  const x1 = f.x + f.w / 2;
  const yF = f.y + f.d / 2;
  const yB = f.y - f.d / 2;
  fill(g, P.woodDark, [vec(x0 + 0.1, yF), vec(x0 + 0.3, yF), up(x0 + 0.3, yF, f.h - 0.3), up(x0 + 0.1, yF, f.h - 0.3)]); // legs
  fill(g, P.woodDark, [vec(x1 - 0.3, yF), vec(x1 - 0.1, yF), up(x1 - 0.1, yF, f.h - 0.3), up(x1 - 0.3, yF, f.h - 0.3)]);
  fill(g, P.wood, [up(x0, yF, f.h), up(x1, yF, f.h), up(x1, yF, f.h - 0.3), up(x0, yF, f.h - 0.3)]); // apron
  fill(g, P.woodLight, [up(x0, yB, f.h), up(x1, yB, f.h), up(x1, yF, f.h), up(x0, yF, f.h)]); // top
  const rng = mulberry32(seed);
  for (let i = 0; i < 3; i++) {
    const bx = x0 + 0.5 + rng() * (f.w - 1.4);
    const by = yB + 0.3 + rng() * (f.d - 0.9);
    fill(g, P.books[Math.floor(rng() * P.books.length)], [up(bx, by, f.h), up(bx + 0.5, by, f.h), up(bx + 0.5, by + 0.35, f.h), up(bx, by + 0.35, f.h)]);
  }
}

function drawStand(scene: Phaser.Scene, f: Furniture): void {
  const g = scene.add.graphics().setDepth(f.y + f.d / 2);
  const x0 = f.x - f.w / 2;
  const x1 = f.x + f.w / 2;
  const yF = f.y + f.d / 2;
  const yB = f.y - f.d / 2;
  fill(g, P.woodDark, [vec(x0 + 0.15, yF), vec(x1 - 0.15, yF), up(x1 - 0.15, yF, f.h * 0.8), up(x0 + 0.15, yF, f.h * 0.8)]); // pedestal
  fill(g, P.wood, [up(x0, yF, f.h), up(x1, yF, f.h), up(x1, yF, f.h * 0.8), up(x0, yF, f.h * 0.8)]); // desk edge
  fill(g, P.woodLight, [up(x0, yB, f.h), up(x1, yB, f.h), up(x1, yF, f.h), up(x0, yF, f.h)]); // top
  const mid = f.x;
  fill(g, P.gold, [up(x0 + 0.1, yB + 0.1, f.h), up(x1 - 0.1, yB + 0.1, f.h), up(x1 - 0.1, yF - 0.1, f.h), up(x0 + 0.1, yF - 0.1, f.h)]);
  fill(g, P.paper, [up(x0 + 0.14, yB + 0.14, f.h), up(mid - 0.02, yB + 0.14, f.h), up(mid - 0.02, yF - 0.14, f.h), up(x0 + 0.14, yF - 0.14, f.h)]);
  fill(g, P.paper, [up(mid + 0.02, yB + 0.14, f.h), up(x1 - 0.14, yB + 0.14, f.h), up(x1 - 0.14, yF - 0.14, f.h), up(mid + 0.02, yF - 0.14, f.h)]);
}

function drawBoard(scene: Phaser.Scene, f: Furniture): void {
  const g = scene.add.graphics().setDepth(f.y + f.d / 2);
  const x0 = f.x - f.w / 2;
  const yF = f.y + f.d / 2;
  const at = frame({ x: x0, y: yF }, { x: 1, y: 0 });
  fill(g, P.woodDark, rect(at, 0.2, 0, 0.45, 1.0)); // feet
  fill(g, P.woodDark, rect(at, f.w - 0.45, 0, f.w - 0.2, 1.0));
  fill(g, P.wood, rect(at, 0, 0.8, f.w, f.h)); // frame
  fill(g, P.paper, rect(at, 0.18, 0.98, f.w - 0.18, f.h - 0.18)); // panel
  fill(g, P.gold, starPolygon(at, f.w / 2, (0.98 + f.h - 0.18) / 2, 0.62)); // neutral geometric motif
}

function drawRug(scene: Phaser.Scene, f: Furniture): void {
  const g = scene.add.graphics().setDepth(-950);
  const x0 = f.x - f.w / 2;
  const x1 = f.x + f.w / 2;
  const y0 = f.y - f.d / 2;
  const y1 = f.y + f.d / 2;
  fill(g, P.rugBorder, [vec(x0, y0), vec(x1, y0), vec(x1, y1), vec(x0, y1)]);
  fill(g, P.rug, [vec(x0 + 0.35, y0 + 0.35), vec(x1 - 0.35, y0 + 0.35), vec(x1 - 0.35, y1 - 0.35), vec(x0 + 0.35, y1 - 0.35)]);
  const at = frame({ x: f.x, y: f.y }, { x: 1, y: 0 });
  const star = starPolygon(at, 0, 0, Math.min(f.w, f.d) * 0.28).map((p) => new Phaser.Math.Vector2(p.x, p.y + K * 0)); // ground-level motif
  fill(g, P.rugBorder, star);
}

export function drawFurniture(scene: Phaser.Scene, furniture: readonly Furniture[]): void {
  furniture.forEach((f, i) => {
    if (f.kind === 'shelf') drawShelf(scene, f, 100 + i);
    else if (f.kind === 'table') drawTable(scene, f, 200 + i);
    else if (f.kind === 'stand') drawStand(scene, f);
    else if (f.kind === 'board') drawBoard(scene, f);
    else drawRug(scene, f);
  });
}
