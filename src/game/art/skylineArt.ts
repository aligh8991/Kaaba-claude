import { WALL_VIEW_SCALE } from './kaabaArt';
import { createCanvas, mulberry32 } from './pixelUtils';
import type { Block, ClockTower, Minaret } from '../world/surroundings';

/**
 * Painted scenery for the view beyond the gallery. Each piece is drawn once onto a canvas (soft shading, windows,
 * details), then shown as a picture. Colors are baked for daytime.
 */

const K = WALL_VIEW_SCALE;

export interface Painted {
  canvas: HTMLCanvasElement;
  /** Pixel position of the object's ground point (front center) inside the canvas. */
  originX: number;
  originY: number;
}

const css = (hex: number, alpha = 1): string => {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
};

/** Mixes a color toward white (amount > 0) or black (amount < 0). */
function shade(hex: number, amount: number): number {
  const target = amount >= 0 ? 255 : 0;
  const t = Math.abs(amount);
  const ch = (s: number): number => Math.round(((hex >> s) & 255) * (1 - t) + target * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

function mix(a: number, b: number, t: number): number {
  const ch = (s: number): number => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

type Ctx = CanvasRenderingContext2D;

function verticalGradient(ctx: Ctx, y0: number, y1: number, top: string, bottom: string): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  return g;
}

/* ------------------------------------------------------------------ buildings */

/** A tower block with windows, a lit edge, a shaded edge, rooftop equipment and a cast shadow. */
export function paintBlock(b: Block, ppm: number, haze: number, hazeColor: number): Painted {
  const rng = mulberry32(Math.round(b.x * 31 + b.y * 17 + b.h * 7));
  const shadowLen = Math.min(b.h * 0.3, 16);
  const padL = shadowLen + 2;
  const padR = 2;
  const padTop = 12;
  const padBottom = 2;
  const W = Math.ceil((b.w + padL + padR) * ppm);
  const H = Math.ceil((b.h * K + b.d + padTop + padBottom) * ppm);
  const { canvas, ctx } = createCanvas(W, H);
  const ox = (padL + b.w / 2) * ppm;
  const oy = (b.h * K + b.d + padTop) * ppm;
  const X = (x: number): number => ox + x * ppm; // x relative to the block center
  const Y = (y: number, h: number): number => oy + y * ppm - h * K * ppm; // y relative to the front edge

  const tone = b.tone;
  const lit = mix(shade(tone, 0.1), hazeColor, 0);
  const dark = shade(tone, -0.13);
  const x0 = -b.w / 2;
  const x1 = b.w / 2;
  const yB = -b.d;

  // Cast shadow toward the lower left (the sun is up and to the right).
  ctx.fillStyle = 'rgba(70,52,28,0.17)';
  ctx.beginPath();
  ctx.moveTo(X(x0), Y(0, 0));
  ctx.lineTo(X(x1), Y(0, 0));
  ctx.lineTo(X(x1 - shadowLen), Y(shadowLen * 0.35, 0));
  ctx.lineTo(X(x0 - shadowLen), Y(shadowLen * 0.35, 0));
  ctx.closePath();
  ctx.fill();

  const stepped = b.h > 45 && rng() < 0.45;
  const lowerH = stepped ? b.h * 0.68 : b.h;
  const upperW = b.w * 0.76;

  const faceGradient = verticalGradient(ctx, Y(0, lowerH), Y(0, 0), css(lit), css(tone));
  const drawBody = (left: number, right: number, hFrom: number, hTo: number): void => {
    ctx.fillStyle = faceGradient;
    ctx.fillRect(X(left), Y(0, hTo), (right - left) * ppm, (hTo - hFrom) * K * ppm);
    ctx.fillStyle = css(shade(tone, 0.18), 0.5); // lit edge
    ctx.fillRect(X(left), Y(0, hTo), 0.7 * ppm, (hTo - hFrom) * K * ppm);
    ctx.fillStyle = css(dark, 0.55); // shaded edge
    ctx.fillRect(X(right) - (right - left) * 0.22 * ppm, Y(0, hTo), (right - left) * 0.22 * ppm, (hTo - hFrom) * K * ppm);
  };

  const drawWindows = (left: number, right: number, hFrom: number, hTo: number): void => {
    const cols = Math.max(2, Math.floor((right - left) / 2.6));
    const colW = (right - left - 2) / cols;
    const floors = Math.floor((hTo - hFrom - 3) / 3.7);
    for (let r = 0; r < floors; r++) {
      const hh = hFrom + 2.6 + r * 3.7;
      for (let c = 0; c < cols; c++) {
        const wx = left + 1 + c * colW + colW * 0.18;
        const glass = b.glass ? mix(0x6f8fa3, hazeColor, haze * 0.7) : mix(shade(tone, -0.42), hazeColor, haze * 0.7);
        const warm = rng() < 0.1 && !b.glass;
        ctx.fillStyle = css(warm ? mix(0xe8c56e, hazeColor, haze * 0.6) : glass, b.glass ? 0.9 : 0.85);
        ctx.fillRect(X(wx), Y(0, hh + 1.9), colW * 0.64 * ppm, 1.9 * K * ppm);
        if (b.glass) {
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(X(wx), Y(0, hh + 1.9), colW * 0.64 * ppm * 0.35, 1.9 * K * ppm);
        }
      }
    }
  };

  drawBody(x0, x1, 0, lowerH);
  drawWindows(x0, x1, 0, lowerH);
  ctx.fillStyle = css(shade(tone, -0.3), 0.55); // base band
  ctx.fillRect(X(x0), Y(0, 2.4), b.w * ppm, 2.4 * K * ppm);

  const drawRoof = (left: number, right: number, h: number, depth: number): void => {
    ctx.fillStyle = css(shade(tone, 0.22));
    ctx.beginPath();
    ctx.moveTo(X(left), Y(0, h));
    ctx.lineTo(X(right), Y(0, h));
    ctx.lineTo(X(right), Y(-depth, h));
    ctx.lineTo(X(left), Y(-depth, h));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = css(shade(tone, -0.2), 0.7);
    ctx.fillRect(X(left), Y(0, h) - 0.5 * ppm * K, (right - left) * ppm, 0.5 * ppm * K); // cornice
    const boxes = 1 + Math.floor(rng() * 3);
    for (let i = 0; i < boxes; i++) {
      const bw = 1.8 + rng() * 2.4;
      const bx = left + 1.2 + rng() * Math.max(0.1, right - left - bw - 2.4);
      const by = -depth * (0.2 + rng() * 0.6);
      const bh = 1.2 + rng();
      ctx.fillStyle = css(shade(tone, -0.1));
      ctx.fillRect(X(bx), Y(by, h + bh), bw * ppm, bh * K * ppm);
      ctx.fillStyle = css(shade(tone, 0.28));
      ctx.fillRect(X(bx), Y(by, h + bh) - 0.7 * ppm * K, bw * ppm, 0.7 * ppm * K);
    }
  };

  if (stepped) {
    drawRoof(x0, x1, lowerH, b.d);
    const ux0 = -upperW / 2;
    const ux1 = upperW / 2;
    drawBody(ux0, ux1, lowerH, b.h);
    drawWindows(ux0, ux1, lowerH, b.h);
    drawRoof(ux0, ux1, b.h, b.d * 0.8);
  } else {
    drawRoof(x0, x1, b.h, b.d);
  }
  void yB;

  if (b.h > 55) {
    ctx.strokeStyle = css(shade(tone, -0.35));
    ctx.lineWidth = Math.max(1, 0.18 * ppm);
    ctx.beginPath();
    ctx.moveTo(X(0), Y(-b.d * 0.4, b.h));
    ctx.lineTo(X(0), Y(-b.d * 0.4, b.h + 9));
    ctx.stroke();
    ctx.fillStyle = '#d6543f';
    ctx.beginPath();
    ctx.arc(X(0), Y(-b.d * 0.4, b.h + 9), 0.35 * ppm, 0, Math.PI * 2);
    ctx.fill();
  }

  return { canvas, originX: ox, originY: oy };
}

/* ------------------------------------------------------------------- minaret */

function gold(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#e8c56e');
  g.addColorStop(1, '#a8782c');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/** A tall minaret: two-tone shaft with courses and niches, gold bands, railed balconies, lantern and a gold-tipped cap. */
export function paintMinaret(m: Minaret, ppm: number): Painted {
  const h = m.height;
  const shaftH = h * 0.8;
  const baseW = 5.4;
  const topW = 3.7;
  const W = Math.ceil(16 * ppm);
  const H = Math.ceil((h * 1.12 * K + 9) * ppm);
  const { canvas, ctx } = createCanvas(W, H);
  const ox = (W / 2) * 1;
  const oy = (h * 1.12 * K + 5) * ppm;
  const X = (x: number): number => ox + x * ppm;
  const Y = (hgt: number): number => oy - hgt * K * ppm;
  const widthAt = (hgt: number): number => baseW + (topW - baseW) * (hgt / shaftH);

  // Ground shadow to the lower left.
  ctx.fillStyle = 'rgba(70,52,28,0.2)';
  ctx.beginPath();
  ctx.moveTo(X(-baseW / 2), oy);
  ctx.lineTo(X(baseW / 2), oy);
  ctx.lineTo(X(-baseW / 2 - 16), oy + 6 * ppm);
  ctx.lineTo(X(-baseW / 2 - 19), oy + 4 * ppm);
  ctx.closePath();
  ctx.fill();

  // Stone podium.
  ctx.fillStyle = css(0xe0d6bc);
  ctx.fillRect(X(-baseW / 2 - 1.2), Y(3), (baseW + 2.4) * ppm, 3 * K * ppm);
  ctx.fillStyle = css(0xcdc1a2);
  ctx.fillRect(X(-baseW / 2 - 1.2), Y(0.7), (baseW + 2.4) * ppm, 0.7 * K * ppm);

  // Shaft: lit left face and shaded right face.
  const face = (side: -1 | 1, color: string): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(3));
    ctx.lineTo(X(side * widthAt(3) / 2), Y(3));
    ctx.lineTo(X(side * widthAt(shaftH) / 2), Y(shaftH));
    ctx.lineTo(X(0), Y(shaftH));
    ctx.closePath();
    ctx.fill();
  };
  face(-1, css(0xf1e9d4));
  face(1, css(0xd1c6a9));
  ctx.strokeStyle = 'rgba(120,100,60,0.16)';
  ctx.lineWidth = Math.max(1, 0.06 * ppm);
  for (let hgt = 6; hgt < shaftH; hgt += 3.2) {
    ctx.beginPath();
    ctx.moveTo(X(-widthAt(hgt) / 2), Y(hgt));
    ctx.lineTo(X(widthAt(hgt) / 2), Y(hgt));
    ctx.stroke();
  }
  // Pointed niches in two columns, one per face.
  for (let hgt = 9; hgt < shaftH * 0.55; hgt += 11) {
    for (const cx of [-widthAt(hgt) / 4, widthAt(hgt) / 4]) {
      ctx.fillStyle = 'rgba(80,60,30,0.28)';
      ctx.beginPath();
      ctx.moveTo(X(cx - 0.55), Y(hgt));
      ctx.lineTo(X(cx - 0.55), Y(hgt + 3));
      ctx.quadraticCurveTo(X(cx), Y(hgt + 5.2), X(cx + 0.55), Y(hgt + 3));
      ctx.lineTo(X(cx + 0.55), Y(hgt));
      ctx.closePath();
      ctx.fill();
    }
  }
  for (const t of [0.12, 0.36]) gold(ctx, X(-widthAt(h * t) / 2 - 0.15), Y(h * t + 1.3), (widthAt(h * t) + 0.3) * ppm, 1.3 * K * ppm);

  // Balconies with railings.
  const balcony = (hgt: number, w: number): void => {
    ctx.fillStyle = css(0xcdc1a2);
    ctx.fillRect(X(-w / 2), Y(hgt), w * ppm, 1.1 * K * ppm);
    ctx.fillStyle = css(0xe9dfc3);
    ctx.fillRect(X(-w / 2), Y(hgt + 0.2), w * ppm, 0.25 * K * ppm);
    ctx.strokeStyle = css(0xb3894a);
    ctx.lineWidth = Math.max(1, 0.1 * ppm);
    for (let i = 0; i <= 12; i++) {
      const x = -w / 2 + 0.3 + (i * (w - 0.6)) / 12;
      ctx.beginPath();
      ctx.moveTo(X(x), Y(hgt + 1.1));
      ctx.lineTo(X(x), Y(hgt + 2.4));
      ctx.stroke();
    }
    gold(ctx, X(-w / 2), Y(hgt + 2.6), w * ppm, 0.4 * K * ppm);
  };
  balcony(h * 0.6, 7.4);
  balcony(h * 0.82, 6.6);

  // Lantern above the top balcony, then a pointed cap with a finial and crescent.
  const lanternBottom = h * 0.82 + 2.6;
  const lanternTop = h * 0.96;
  ctx.fillStyle = css(0xf1e9d4);
  ctx.fillRect(X(-1.7), Y(lanternTop), 1.7 * ppm, (lanternTop - lanternBottom) * K * ppm);
  ctx.fillStyle = css(0xd1c6a9);
  ctx.fillRect(X(0), Y(lanternTop), 1.7 * ppm, (lanternTop - lanternBottom) * K * ppm);
  ctx.fillStyle = 'rgba(60,45,25,0.5)';
  for (const cx of [-0.85, 0.85]) {
    ctx.beginPath();
    ctx.moveTo(X(cx - 0.4), Y(lanternBottom + 0.6));
    ctx.lineTo(X(cx - 0.4), Y(lanternBottom + 2.6));
    ctx.quadraticCurveTo(X(cx), Y(lanternBottom + 3.8), X(cx + 0.4), Y(lanternBottom + 2.6));
    ctx.lineTo(X(cx + 0.4), Y(lanternBottom + 0.6));
    ctx.closePath();
    ctx.fill();
  }
  gold(ctx, X(-2.2), Y(lanternTop + 0.4), 4.4 * ppm, 0.6 * K * ppm);
  const capTop = h * 1.12;
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? css(0xc9b388) : css(0xa8946b);
    ctx.beginPath();
    ctx.moveTo(X(0), Y(lanternTop + 0.4));
    ctx.lineTo(X(side * 2.5), Y(lanternTop + 0.4));
    ctx.quadraticCurveTo(X(side * 2.1), Y(lanternTop + (capTop - lanternTop) * 0.55), X(0), Y(capTop));
    ctx.closePath();
    ctx.fill();
  }
  gold(ctx, X(-0.08), Y(capTop + 2.6), 0.16 * ppm, 2.6 * K * ppm);
  ctx.strokeStyle = css(0xd9a93f);
  ctx.lineWidth = Math.max(1, 0.22 * ppm);
  ctx.beginPath();
  ctx.arc(X(0), Y(capTop + 3.6), 0.9 * ppm, Math.PI * 0.25, Math.PI * 1.75, false);
  ctx.stroke();

  return { canvas, originX: ox, originY: oy };
}

/* ---------------------------------------------------------------- clock tower */

/** A compressed Makkah Royal Clock Tower: arcaded podium, ribbed patterned shaft, clock band, gold crown and spire. */
export function paintClockTower(t: ClockTower, ppm: number): Painted {
  const podiumW = 64;
  const shaftBase = 34;
  const shaftTop = 30;
  const bandW = 50;
  const total = t.podiumHeight + t.shaftHeight + 28 + t.crownHeight + t.spireHeight + 6;
  const W = Math.ceil((podiumW + 30) * ppm);
  const H = Math.ceil((total * K + 12) * ppm);
  const { canvas, ctx } = createCanvas(W, H);
  const ox = W / 2;
  const oy = (total * K + 6) * ppm;
  const X = (x: number): number => ox + x * ppm;
  const Y = (hgt: number): number => oy - hgt * K * ppm;
  const stone = 0xd9c9a3;
  const stoneLit = 0xe6d9b8;
  const stoneDark = 0xb9a67c;

  ctx.fillStyle = 'rgba(70,52,28,0.2)';
  ctx.beginPath();
  ctx.moveTo(X(-podiumW / 2), oy);
  ctx.lineTo(X(podiumW / 2), oy);
  ctx.lineTo(X(podiumW / 2 - 40), oy + 10 * ppm);
  ctx.lineTo(X(-podiumW / 2 - 40), oy + 10 * ppm);
  ctx.closePath();
  ctx.fill();

  // Podium with an arcade.
  ctx.fillStyle = css(stone);
  ctx.fillRect(X(-podiumW / 2), Y(t.podiumHeight), podiumW * ppm, t.podiumHeight * K * ppm);
  ctx.fillStyle = css(stoneDark, 0.6);
  ctx.fillRect(X(podiumW * 0.22), Y(t.podiumHeight), podiumW * 0.28 * ppm, t.podiumHeight * K * ppm);
  const arches = 6;
  for (let i = 0; i < arches; i++) {
    const cx = -podiumW / 2 + ((i + 0.5) * podiumW) / arches;
    ctx.fillStyle = 'rgba(60,45,25,0.5)';
    ctx.beginPath();
    ctx.moveTo(X(cx - 2.8), Y(0));
    ctx.lineTo(X(cx - 2.8), Y(14));
    ctx.quadraticCurveTo(X(cx), Y(21), X(cx + 2.8), Y(14));
    ctx.lineTo(X(cx + 2.8), Y(0));
    ctx.closePath();
    ctx.fill();
  }
  gold(ctx, X(-podiumW / 2 - 1), Y(t.podiumHeight + 1.2), (podiumW + 2) * ppm, 1.2 * K * ppm);

  // Shaft with vertical ribs and diamond bands.
  const shaftBottomH = t.podiumHeight + 1.2;
  const shaftTopH = t.podiumHeight + t.shaftHeight;
  const widthAt = (hgt: number): number => shaftBase + (shaftTop - shaftBase) * ((hgt - shaftBottomH) / (shaftTopH - shaftBottomH));
  const g = ctx.createLinearGradient(X(-shaftBase / 2), 0, X(shaftBase / 2), 0);
  g.addColorStop(0, css(stoneLit));
  g.addColorStop(0.62, css(stone));
  g.addColorStop(1, css(stoneDark));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(X(-shaftBase / 2), Y(shaftBottomH));
  ctx.lineTo(X(shaftBase / 2), Y(shaftBottomH));
  ctx.lineTo(X(shaftTop / 2), Y(shaftTopH));
  ctx.lineTo(X(-shaftTop / 2), Y(shaftTopH));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(110,90,55,0.25)';
  ctx.lineWidth = Math.max(1, 0.12 * ppm);
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(X(i * (shaftBase / 7.5)), Y(shaftBottomH));
    ctx.lineTo(X(i * (shaftTop / 7.5)), Y(shaftTopH));
    ctx.stroke();
  }
  for (let hgt = shaftBottomH + 6; hgt < shaftTopH - 6; hgt += 14) {
    const w = widthAt(hgt) / 2 - 2;
    ctx.fillStyle = 'rgba(90,70,40,0.22)';
    for (let i = 0; i < 5; i++) {
      const cx = -w + (i + 0.5) * ((2 * w) / 5);
      ctx.beginPath();
      ctx.moveTo(X(cx), Y(hgt));
      ctx.lineTo(X(cx + (w / 5) * 0.85), Y(hgt + 3));
      ctx.lineTo(X(cx), Y(hgt + 6));
      ctx.lineTo(X(cx - (w / 5) * 0.85), Y(hgt + 3));
      ctx.closePath();
      ctx.fill();
    }
  }

  // Clock band and face.
  const bandBottom = shaftTopH;
  const bandTop = bandBottom + 28;
  gold(ctx, X(-bandW / 2 - 1), Y(bandBottom + 1.6), (bandW + 2) * ppm, 1.6 * K * ppm);
  ctx.fillStyle = css(stone);
  ctx.fillRect(X(-bandW / 2), Y(bandTop), bandW * ppm, (bandTop - bandBottom - 1.6) * K * ppm);
  ctx.fillStyle = css(stoneDark, 0.5);
  ctx.fillRect(X(bandW * 0.2), Y(bandTop), bandW * 0.3 * ppm, (bandTop - bandBottom - 1.6) * K * ppm);
  const cx = X(0);
  const cy = Y((bandBottom + bandTop) / 2 + 0.8);
  const r = 11.5 * ppm;
  ctx.fillStyle = css(0xb8892f);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(0x2f5a52);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(0xf6f3ea);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = css(0x2f5a52);
  ctx.lineWidth = Math.max(1, 0.3 * ppm);
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72);
    ctx.lineTo(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82);
    ctx.stroke();
  }
  ctx.strokeStyle = css(0x2a2016);
  ctx.lineWidth = Math.max(1.2, 0.55 * ppm);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy - r * 0.6);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + r * 0.42, cy + r * 0.14);
  ctx.stroke();

  // Gold crown, spire and crescent.
  const crownBottom = bandTop;
  const crownTop = crownBottom + t.crownHeight;
  const crownGradient = ctx.createLinearGradient(X(-18), 0, X(18), 0);
  crownGradient.addColorStop(0, '#e8c56e');
  crownGradient.addColorStop(0.6, '#c79a3b');
  crownGradient.addColorStop(1, '#8a6420');
  ctx.fillStyle = crownGradient;
  ctx.beginPath();
  ctx.moveTo(X(-18), Y(crownBottom));
  ctx.lineTo(X(18), Y(crownBottom));
  ctx.lineTo(X(12), Y(crownTop));
  ctx.lineTo(X(-12), Y(crownTop));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,55,15,0.35)';
  ctx.lineWidth = Math.max(1, 0.15 * ppm);
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(X(i * 5), Y(crownBottom));
    ctx.lineTo(X(i * 3.4), Y(crownTop));
    ctx.stroke();
  }
  const spireTop = crownTop + t.spireHeight;
  ctx.fillStyle = crownGradient;
  ctx.beginPath();
  ctx.moveTo(X(-8), Y(crownTop));
  ctx.quadraticCurveTo(X(-3), Y(crownTop + t.spireHeight * 0.55), X(0), Y(spireTop));
  ctx.quadraticCurveTo(X(3), Y(crownTop + t.spireHeight * 0.55), X(8), Y(crownTop));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(0xd9a93f);
  ctx.lineWidth = Math.max(1.5, 0.9 * ppm);
  ctx.beginPath();
  ctx.arc(X(0), Y(spireTop + 4.4), 3.6 * ppm, Math.PI * 0.2, Math.PI * 1.8, false);
  ctx.stroke();

  return { canvas, originX: ox, originY: oy };
}

/* ---------------------------------------------------------------- hills & sky */

/** A hill silhouette with a light crest, a soft gradient and faint rock layers. Origin: the baseline at x = 0. */
export function paintHills(ridge: ReadonlyArray<readonly [number, number]>, color: number, ppm: number, depthBelow: number): Painted {
  const minX = ridge[0][0];
  const maxX = ridge[ridge.length - 1][0];
  const maxH = Math.max(...ridge.map((p) => p[1]));
  const W = Math.ceil((maxX - minX) * ppm);
  const H = Math.ceil((maxH + depthBelow) * ppm);
  const { canvas, ctx } = createCanvas(W, H);
  const baseY = maxH * ppm;
  const X = (x: number): number => (x - minX) * ppm;
  ctx.fillStyle = verticalGradient(ctx, 0, H, css(shade(color, 0.12)), css(shade(color, -0.04)));
  ctx.beginPath();
  ctx.moveTo(X(minX), H);
  ridge.forEach(([x, h], i) => {
    const px = X(x);
    const py = baseY - h * ppm;
    if (i === 0) ctx.lineTo(px, py);
    else {
      const [px0, ph0] = ridge[i - 1];
      ctx.quadraticCurveTo(X((px0 + x) / 2), baseY - Math.max(h, ph0) * ppm - 2 * ppm, px, py);
    }
  });
  ctx.lineTo(X(maxX), H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(shade(color, 0.3), 0.7);
  ctx.lineWidth = Math.max(1, 0.4 * ppm);
  ctx.stroke();
  ctx.strokeStyle = css(shade(color, -0.1), 0.35);
  ctx.lineWidth = Math.max(1, 0.25 * ppm);
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(0, baseY + i * 7 * ppm * 0.4);
    ctx.lineTo(W, baseY + i * 7 * ppm * 0.4);
    ctx.stroke();
  }
  return { canvas, originX: -minX * ppm, originY: baseY };
}

/** Sky gradient: deep blue overhead, soft haze at the horizon (it matches the ground color there). */
export function paintSkyGradient(horizonColor: number): HTMLCanvasElement {
  const { canvas, ctx } = createCanvas(4, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#3f86cf');
  g.addColorStop(0.4, '#6aaee3');
  g.addColorStop(0.78, '#a9d0ec');
  g.addColorStop(1, css(horizonColor));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 512);
  return canvas;
}

/** A soft cloud made of overlapping puffs. */
export function paintCloud(seed: number): HTMLCanvasElement {
  const rng = mulberry32(seed);
  const { canvas, ctx } = createCanvas(256, 96);
  const puffs = 7;
  for (let i = 0; i < puffs; i++) {
    const x = 40 + (i / (puffs - 1)) * 176 + (rng() - 0.5) * 20;
    const y = 52 + (rng() - 0.5) * 16 - Math.sin((i / (puffs - 1)) * Math.PI) * 14;
    const r = 20 + rng() * 14;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.65, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-atop';
  const shadow = ctx.createLinearGradient(0, 30, 0, 96);
  shadow.addColorStop(0, 'rgba(180,200,225,0)');
  shadow.addColorStop(1, 'rgba(160,185,215,0.5)');
  ctx.fillStyle = shadow;
  ctx.fillRect(0, 0, 256, 96);
  return canvas;
}
