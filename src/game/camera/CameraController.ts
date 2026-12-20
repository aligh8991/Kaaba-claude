import type Phaser from 'phaser';
import { eventBus } from '../../core/eventBus';
import { PIXEL_RATIO } from '../render/pixelRatio';

/** Closest zoom, in device pixels per meter. */
const MAX_ZOOM = 22 * PIXEL_RATIO;
/** From this zoom upward the camera fully follows the player. */
const FOLLOW_ZOOM = 14 * PIXEL_RATIO;
/** How quickly the zoom and camera center catch up with their targets (smaller = snappier). */
const SMOOTH_MS = 90;
/** You can zoom out a little past the fit view, to see the surroundings. */
const MIN_ZOOM_FACTOR = 0.8;
/** Panned further than this (meters) from the character counts as "looking around". */
const DETACH_DISTANCE_M = 2;

const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

export interface CameraBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Pinch zoom and free panning. Fully zoomed out shows the whole courtyard; zooming in gradually shifts the view
 * toward the player until the camera follows them. Dragging pans the view away from the character so you can
 * explore while they walk; `recenter` brings the view back.
 */
export class CameraController {
  private target = 1;
  private current = 1;
  private center = { x: 0, y: 0 };
  private offset = { x: 0, y: 0 };
  private lastFit = 1;
  private pinchBase = 1;
  private recentering = false;
  private detached = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly followTarget: Phaser.GameObjects.Container,
    private readonly getFitZoom: () => number,
    private readonly bounds: CameraBounds,
    /** Where the view rests when fully zoomed out. */
    private readonly home: { x: number; y: number } = { x: 0, y: 0 },
  ) {}

  /** Applies the starting view instantly: the whole courtyard. */
  start(): void {
    this.lastFit = this.getFitZoom();
    this.target = this.current = this.lastFit;
    this.center = { ...this.home };
    this.apply();
  }

  /** Multiplies the target zoom (mouse wheel and similar). */
  zoomBy(factor: number): void {
    this.setTarget(this.target * factor);
  }

  beginPinch(): void {
    this.pinchBase = this.target;
  }

  /** `ratio` is the current finger distance divided by the distance when the pinch began. */
  updatePinch(ratio: number): void {
    this.setTarget(this.pinchBase * ratio);
  }

  /** Drags the view by a finger movement of (dx, dy) device pixels. */
  panByScreen(dx: number, dy: number): void {
    this.recentering = false;
    this.offset.x -= dx / this.current;
    this.offset.y -= dy / this.current;
  }

  /** Developer aid: jumps the view to a world point at a zoom given in CSS pixels per meter. */
  lookAt(x: number, y: number, cssZoom: number, playerX: number, playerY: number): void {
    this.target = this.current = clamp(cssZoom * PIXEL_RATIO, this.lastFit, MAX_ZOOM);
    this.offset = { x: x - playerX, y: y - playerY };
  }

  /** Smoothly returns the view to the character. */
  recenter(): void {
    this.recentering = true;
  }

  update(deltaMs: number): void {
    const k = 1 - Math.exp(-deltaMs / SMOOTH_MS);
    this.current += (this.target - this.current) * k;

    const fit = this.lastFit;
    const follow = smoothstep(clamp((this.current - fit) / (FOLLOW_ZOOM - fit), 0, 1));
    const baseX = this.home.x * (1 - follow) + this.followTarget.x * follow;
    const baseY = this.home.y * (1 - follow) + this.followTarget.y * follow;

    if (this.recentering) {
      const rk = 1 - Math.exp(-deltaMs / 120);
      this.offset.x -= this.offset.x * rk;
      this.offset.y -= this.offset.y * rk;
      if (Math.hypot(this.offset.x, this.offset.y) < 0.05) {
        this.offset = { x: 0, y: 0 };
        this.recentering = false;
      }
    }

    // Keep the view inside the world, and keep the offset consistent with that limit.
    const wantX = clamp(baseX + this.offset.x, this.bounds.minX, this.bounds.maxX);
    const wantY = clamp(baseY + this.offset.y, this.bounds.minY, this.bounds.maxY);
    this.offset.x = wantX - baseX;
    this.offset.y = wantY - baseY;

    const ck = follow > 0.99 && !this.detached ? 1 - Math.exp(-deltaMs / 60) : k;
    this.center.x += (wantX - this.center.x) * ck;
    this.center.y += (wantY - this.center.y) * ck;

    const detachedNow = Math.hypot(this.offset.x, this.offset.y) > DETACH_DISTANCE_M;
    if (detachedNow !== this.detached) {
      this.detached = detachedNow;
      eventBus.emit('camera:detached', detachedNow);
    }
    this.apply();
  }

  /** Keeps the zoom limits right when the screen size changes. */
  handleResize(): void {
    const fit = this.getFitZoom();
    const wasZoomedOut = this.target <= this.lastFit * 1.01;
    this.lastFit = fit;
    this.target = wasZoomedOut ? fit : clamp(this.target, fit * MIN_ZOOM_FACTOR, MAX_ZOOM);
    this.current = clamp(this.current, fit * MIN_ZOOM_FACTOR, MAX_ZOOM);
    if (wasZoomedOut) this.current = fit;
    this.apply();
  }

  private setTarget(zoom: number): void {
    this.target = clamp(zoom, this.lastFit * MIN_ZOOM_FACTOR, MAX_ZOOM);
  }

  private apply(): void {
    const cam = this.scene.cameras.main;
    cam.setZoom(this.current);
    cam.centerOn(this.center.x, this.center.y);
    eventBus.emit('camera:zoom', this.current);
  }
}
