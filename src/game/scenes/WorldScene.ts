import Phaser from 'phaser';
import { eventBus } from '../../core/eventBus';
import { audioEngine } from '../../audio/AudioEngine';
import { CameraController } from '../camera/CameraController';
import { CrowdManager } from '../crowd/CrowdManager';
import { FeatureView } from '../entities/FeatureView';
import { LightingView } from '../entities/LightingView';
import { SurroundingsView } from '../entities/SurroundingsView';
import { FloorView } from '../entities/FloorView';
import { GalleryView } from '../entities/GalleryView';
import { KaabaView } from '../entities/KaabaView';
import { Player } from '../entities/Player';
import { InteractionTracker } from '../interaction/InteractionTracker';
import { PIXEL_RATIO } from '../render/pixelRatio';
import { WildlifeManager } from '../wildlife/WildlifeManager';
import { STATIONS, STATION_DOORS, stationById } from '../stations/stations';
import { GALLERY } from '../world/gallery';
import type { NavGrid } from '../world/NavGrid';
import { createCourtyardGrid } from '../world/obstacles';
import { findPath } from '../world/pathfinding';
import { SPAWN, type Point } from '../world/worldData';
import { loadAppearance, loadSettings, saveSettings } from '../../settings/storage';
import { parseTimeMode, resolveLighting, type TimeMode } from '../world/timeOfDay';

const COLORS = {
  background: 0xeadfc4,
  marker: 0x1f4b4a,
} as const;

/** A finger that moves further than this is a drag (it pans the view) and not a tap (it walks). */
const MAX_TAP_MOVE_PX = 12 * PIXEL_RATIO;
const MAX_TAP_MS = 600;
const MARKER_MIN_SCREEN_RADIUS_PX = 8 * PIXEL_RATIO;
const MARKER_RADIUS_M = 0.8;
/** How far past the edge of the walkable area the view may be dragged, in meters. */
const PAN_MARGIN_M = 40;

/**
 * The courtyard world. Draws the (provisional) map from world data in meters, lets the player
 * tap to walk with pathfinding and collisions, and owns the camera (pinch zoom and drag to pan).
 * NOTE: no text is drawn in the canvas; all text is HTML so Arabic shapes correctly.
 */
export class WorldScene extends Phaser.Scene {
  private grid!: NavGrid;
  private player!: Player;
  private crowd!: CrowdManager;
  private wildlife!: WildlifeManager;
  private surroundings!: SurroundingsView;
  private lightingView!: LightingView;
  private timeMode: TimeMode = 'auto';
  private lightingClock = 0;
  private cameraController!: CameraController;
  private marker!: Phaser.GameObjects.Arc;
  private floorView!: FloorView;
  private kaabaView!: KaabaView;
  private galleryView!: GalleryView;
  private tracker!: InteractionTracker;
  private entering = false;
  private pinchStartDistance: number | null = null;
  private gestureHadPinch = false;

  constructor() {
    super('WorldScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.grid = createCourtyardGrid();

    this.surroundings = new SurroundingsView(this);
    this.floorView = new FloorView(this);
    this.kaabaView = new KaabaView(this);
    new FeatureView(this);
    this.galleryView = new GalleryView(this, STATION_DOORS);
    const params = new URLSearchParams(window.location.search);
    if (params.get('debug') === 'nav') this.drawNavDebug();
    const jump = params.get('interior');
    const look = params.get('look');
    this.timeMode = parseTimeMode(params.get('time') ?? loadSettings().timeMode);
    this.lightingView = new LightingView(this, this.surroundings, this.galleryView);
    this.applyLighting();

    this.marker = this.add.circle(0, 0, MARKER_RADIUS_M).setStrokeStyle(MARKER_RADIUS_M * 0.35, COLORS.marker).setVisible(false);
    this.marker.setFillStyle(COLORS.marker, 0.18);

    this.player = new Player(this, SPAWN, loadAppearance());
    this.player.onArrive = () => this.marker.setVisible(false);
    this.player.onStep = () => audioEngine.footstep('marble');
    audioEngine.setPlace('courtyard');
    this.crowd = new CrowdManager(this, this.grid);
    this.wildlife = new WildlifeManager(this, this.grid);

    this.tracker = new InteractionTracker(
      STATION_DOORS.map((door) => ({
        id: `door:${door.stationId}`,
        labelKey: 'interaction.enter',
        nameKey: stationById(door.stationId)?.nameKey ?? 'station.library.name',
        x: door.wall.x,
        y: door.wall.y,
        radius: 3.8,
        onActivate: () => this.enterStation(door.stationId),
      })),
    );

    const xs = GALLERY.outer.map((p) => p.x);
    const ys = GALLERY.outer.map((p) => p.y);
    this.cameraController = new CameraController(
      this,
      this.player.container,
      () => this.fitZoom(),
      {
        minX: Math.min(...xs) - PAN_MARGIN_M,
        maxX: Math.max(...xs) + PAN_MARGIN_M,
        minY: Math.min(...ys) - PAN_MARGIN_M,
        maxY: Math.max(...ys) + PAN_MARGIN_M,
      },
      { x: 0, y: -95 },
    );
    this.cameraController.start();
    const lookDoor = STATION_DOORS.find((d) => d.stationId === look);
    if (lookDoor) this.cameraController.lookAt(lookDoor.stand.x, lookDoor.stand.y - 3, 22, this.player.position.x, this.player.position.y);

    this.input.addPointer(1); // second finger for pinch zoom
    const offActivate = eventBus.on('interaction:activate', () => {
      if (this.scene.isActive()) this.tracker.activate();
    });
    const offRecenter = eventBus.on('camera:recenter', () => this.cameraController.recenter());
    const offTime = eventBus.on('time:mode', (mode) => {
      this.timeMode = mode;
      saveSettings({ ...loadSettings(), timeMode: mode });
      this.applyLighting();
    });
    this.events.on(Phaser.Scenes.Events.WAKE, this.handleWake, this);
    this.input.on(Phaser.Input.Events.POINTER_UP, this.handlePointerUp, this);
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this);
    this.input.on(Phaser.Input.Events.POINTER_WHEEL, this.handleWheel, this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);

    if (jump && STATIONS.some((st) => st.id === jump)) this.time.delayedCall(200, () => this.enterStation(jump));

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offActivate();
      offRecenter();
      offTime();
      this.events.off(Phaser.Scenes.Events.WAKE, this.handleWake, this);
      this.input.off(Phaser.Input.Events.POINTER_UP, this.handlePointerUp, this);
      this.input.off(Phaser.Input.Events.POINTER_MOVE, this.handlePointerMove, this);
      this.input.off(Phaser.Input.Events.POINTER_WHEEL, this.handleWheel, this);
      this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    });
  }

  update(_time: number, delta: number): void {
    this.updatePinch();
    this.surroundings.update(delta);
    this.lightingClock += delta;
    if (this.lightingClock > 1000) {
      this.lightingClock = 0;
      this.applyLighting();
    }
    this.cameraController.update(delta);
    const zoom = this.cameras.main.zoom;
    this.player.update(delta, zoom);
    this.crowd.update(delta, zoom);
    this.wildlife.update(delta, zoom, this.player.position);
    this.floorView.update(zoom);
    this.kaabaView.update(zoom);
    this.galleryView.update(delta, this.player.position);
    if (!this.entering) this.tracker.update(this.player.position);
    this.marker.setScale(Math.max(1, MARKER_MIN_SCREEN_RADIUS_PX / (zoom * MARKER_RADIUS_M)));
    audioEngine.setZoom(zoom / PIXEL_RATIO);
  }

  /** Sets the lighting for the current time of day (real Makkah time, or forced day or night). */
  private applyLighting(): void {
    const lighting = resolveLighting(this.timeMode, new Date());
    this.lightingView.apply(lighting);
    audioEngine.setNight(lighting.night);
  }

  /** Fades out, then opens the station's interior. This scene sleeps so everything stays exactly as it was. */
  private enterStation(stationId: string): void {
    if (this.entering) return;
    this.entering = true;
    this.tracker.reset();
    this.player.stop();
    this.marker.setVisible(false);
    this.cameras.main.fadeOut(220, 234, 223, 196);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.launch('InteriorScene', { stationId });
      this.scene.sleep();
    });
  }

  private handleWake(): void {
    this.entering = false;
    this.tracker.reset();
    audioEngine.setPlace('courtyard');
    this.cameras.main.fadeIn(220, 234, 223, 196);
  }

  /** Two fingers down = pinch zoom. */
  private updatePinch(): void {
    const { pointer1, pointer2 } = this.input;
    if (pointer1.isDown && pointer2.isDown) {
      const distance = Phaser.Math.Distance.Between(pointer1.x, pointer1.y, pointer2.x, pointer2.y);
      if (this.pinchStartDistance === null) {
        this.pinchStartDistance = Math.max(distance, 1);
        this.gestureHadPinch = true;
        this.cameraController.beginPinch();
      } else {
        this.cameraController.updatePinch(distance / this.pinchStartDistance);
      }
    } else {
      this.pinchStartDistance = null;
    }
  }

  /** One finger dragging = pan the view, so you can look around while the character walks. */
  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!pointer.isDown || this.entering || this.gestureHadPinch || this.pinchStartDistance !== null) return;
    if (pointer.getDistance() <= MAX_TAP_MOVE_PX) return;
    this.cameraController.panByScreen(pointer.x - pointer.prevPosition.x, pointer.y - pointer.prevPosition.y);
  }

  private handleWheel(_pointer: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number): void {
    this.cameraController.zoomBy(dy < 0 ? 1.15 : 1 / 1.15);
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    // A pinch is not a tap: ignore the finger lifts that end it.
    if (this.gestureHadPinch) {
      if (!this.input.pointer1.isDown && !this.input.pointer2.isDown) this.gestureHadPinch = false;
      return;
    }
    // Ignore drags and long presses; only quick taps move the player.
    if (this.entering || pointer.getDistance() > MAX_TAP_MOVE_PX || pointer.getDuration() > MAX_TAP_MS) return;
    const target: Point = { x: pointer.worldX, y: pointer.worldY };
    const path = findPath(this.grid, this.player.position, target);
    if (!path) return;
    this.player.setPath(path);
    const end = path[path.length - 1];
    this.marker.setPosition(end.x, end.y).setDepth(end.y).setVisible(true);
  }

  private handleResize(): void {
    this.cameraController.handleResize();
  }

  /** Zoom (pixels per meter) that shows the whole walkable area on screen. */
  private fitZoom(): number {
    const xs = GALLERY.outer.map((p) => p.x);
    const ys = GALLERY.outer.map((p) => p.y);
    const widthM = Math.max(...xs) - Math.min(...xs);
    const heightM = Math.max(...ys) - Math.min(...ys);
    const margin = 1.3;
    const { width, height } = this.scale;
    return Math.min(width / (widthM * margin), height / (heightM * margin));
  }

  /** Developer aid: open the site with ?debug=nav to see which ground is blocked. */
  private drawNavDebug(): void {
    const g = this.add.graphics().setDepth(1e6);
    g.fillStyle(0xc0392b, 0.28);
    const { cols, rows, cellSize, minX, minY } = this.grid;
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        if (!this.grid.isWalkableCell(cx, cy)) g.fillRect(minX + cx * cellSize, minY + cy * cellSize, cellSize, cellSize);
      }
    }
  }
}
