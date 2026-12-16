import type Phaser from 'phaser';
import { eventBus } from '../../core/eventBus';
import { PIXEL_RATIO } from '../render/pixelRatio';

/** Closest zoom, in device pixels per meter. */
const MAX_ZOOM = 22 * PIXEL_RATIO;
/** From this zoom upward the camera fully follows the player. */
const FOLLOW_ZOOM = 14 * PIXEL_RATIO;
/** How quickly the zoom and camera center catch up with their targets (smaller = snappier). */
const SMOOTH_MS = 90;

const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/**
 * Continuous pinch zoom. Fully zoomed out shows the whole courtyard (navigation view);
 * zooming in gradually shifts the view toward the player until the camera follows them (exploration view).
 */
export class CameraController {
  private target = 1;
  private current = 1;
  private center = { x: 0, y: 0 };
  private lastFit = 1;
  private pinchBase = 1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly followTarget: Phaser.GameObjects.Container,
    private readonly getFitZoom: () => number,
  ) {}

  /** Applies the starting view instantly: the whole courtyard. */
  start(): void {
    this.lastFit = this.getFitZoom();
    this.target = this.current = this.lastFit;
    this.center = { x: 0, y: 0 };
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

  update(deltaMs: number): void {
    const k = 1 - Math.exp(-deltaMs / SMOOTH_MS);
    this.current += (this.target - this.current) * k;

    const fit = this.lastFit;
    const follow = smoothstep(clamp((this.current - fit) / (FOLLOW_ZOOM - fit), 0, 1));
    const desiredX = this.followTarget.x * follow;
    const desiredY = this.followTarget.y * follow;
    // Follow the player closely once zoomed in; glide when switching.
    const ck = follow > 0.99 ? 1 - Math.exp(-deltaMs / 60) : k;
    this.center.x += (desiredX - this.center.x) * ck;
    this.center.y += (desiredY - this.center.y) * ck;
    this.apply();
  }

  /** Keeps the zoom limits right when the screen size changes. */
  handleResize(): void {
    const fit = this.getFitZoom();
    const wasZoomedOut = this.target <= this.lastFit * 1.01;
    this.lastFit = fit;
    this.target = wasZoomedOut ? fit : clamp(this.target, fit, MAX_ZOOM);
    this.current = clamp(this.current, fit, MAX_ZOOM);
    if (wasZoomedOut) this.current = fit;
    this.apply();
  }

  private setTarget(zoom: number): void {
    this.target = clamp(zoom, this.lastFit, MAX_ZOOM);
  }

  private apply(): void {
    const cam = this.scene.cameras.main;
    cam.setZoom(this.current);
    cam.centerOn(this.center.x, this.center.y);
    eventBus.emit('camera:zoom', this.current);
  }
}
