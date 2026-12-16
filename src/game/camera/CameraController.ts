import Phaser from 'phaser';
import { eventBus, type CameraMode } from '../../core/eventBus';

const TRANSITION_MS = 700;
const EASE = 'Sine.easeInOut';
/** Pixels per meter in the close view (a phone then shows roughly 22 m across). */
const EXPLORATION_ZOOM = 16;

/**
 * Two camera views: "navigation" shows the whole courtyard, "exploration" follows the player up close.
 * Switching between them is animated.
 */
export class CameraController {
  private current: CameraMode = 'navigation';

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly followTarget: Phaser.GameObjects.Container,
    private readonly getFitZoom: () => number,
  ) {}

  get mode(): CameraMode {
    return this.current;
  }

  /** Applies the starting view instantly. */
  start(): void {
    const cam = this.scene.cameras.main;
    cam.stopFollow();
    cam.setZoom(this.getFitZoom());
    cam.centerOn(0, 0);
    eventBus.emit('camera:mode', this.current);
  }

  toggle(): void {
    this.setMode(this.current === 'navigation' ? 'exploration' : 'navigation');
  }

  setMode(mode: CameraMode): void {
    const cam = this.scene.cameras.main;
    this.current = mode;
    cam.stopFollow();
    if (mode === 'exploration') {
      cam.pan(this.followTarget.x, this.followTarget.y, TRANSITION_MS, EASE, true);
      cam.zoomTo(EXPLORATION_ZOOM, TRANSITION_MS, EASE, true, (_camera, progress) => {
        if (progress === 1 && this.current === 'exploration') cam.startFollow(this.followTarget, true, 0.12, 0.12);
      });
    } else {
      cam.pan(0, 0, TRANSITION_MS, EASE, true);
      cam.zoomTo(this.getFitZoom(), TRANSITION_MS, EASE, true);
    }
    eventBus.emit('camera:mode', mode);
  }

  /** Keeps the whole-courtyard view fitted when the screen size changes. */
  handleResize(): void {
    if (this.current !== 'navigation') return;
    const cam = this.scene.cameras.main;
    cam.setZoom(this.getFitZoom());
    cam.centerOn(0, 0);
  }
}
