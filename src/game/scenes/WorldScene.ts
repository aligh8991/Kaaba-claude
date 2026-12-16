import Phaser from 'phaser';
import { eventBus } from '../../core/eventBus';
import { CameraController } from '../camera/CameraController';
import { Player } from '../entities/Player';
import { NavGrid } from '../world/NavGrid';
import { findPath } from '../world/pathfinding';
import {
  COURTYARD_OUTLINE,
  KAABA,
  NAV_CELL_M,
  OBSTACLES,
  PLAYER_RADIUS_M,
  SPAWN,
  type Point,
} from '../world/worldData';

const COLORS = {
  background: 0xeadfc4,
  floor: 0xf6f0e0,
  edge: 0xb8892f,
  kaaba: 0x17130f,
  kaabaBand: 0xb8892f,
  marker: 0x1f4b4a,
} as const;

const MAX_TAP_MOVE_PX = 12;
const MAX_TAP_MS = 600;
const MARKER_MIN_SCREEN_RADIUS_PX = 8;
const MARKER_RADIUS_M = 0.8;

/**
 * The courtyard world. Draws the (provisional) map from world data in meters, lets the player
 * tap to walk with pathfinding and collisions, and owns the two camera views.
 * NOTE: no text is drawn in the canvas; all text is HTML so Arabic shapes correctly.
 */
export class WorldScene extends Phaser.Scene {
  private grid!: NavGrid;
  private player!: Player;
  private cameraController!: CameraController;
  private marker!: Phaser.GameObjects.Arc;

  constructor() {
    super('WorldScene');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.grid = new NavGrid({
      cellSize: NAV_CELL_M,
      polygon: COURTYARD_OUTLINE,
      obstacles: OBSTACLES,
      clearance: PLAYER_RADIUS_M,
    });

    this.drawCourtyard();
    this.drawKaaba();
    if (new URLSearchParams(window.location.search).get('debug') === 'nav') this.drawNavDebug();

    this.marker = this.add.circle(0, 0, MARKER_RADIUS_M).setStrokeStyle(MARKER_RADIUS_M * 0.35, COLORS.marker).setVisible(false);
    this.marker.setFillStyle(COLORS.marker, 0.18).setDepth(5);

    this.player = new Player(this, SPAWN);
    this.player.onArrive = () => this.marker.setVisible(false);

    this.cameraController = new CameraController(this, this.player.container, () => this.fitZoom());
    this.cameraController.start();

    this.input.on(Phaser.Input.Events.POINTER_UP, this.handlePointerUp, this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    const offToggle = eventBus.on('camera:toggle', () => this.cameraController.toggle());

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offToggle();
      this.input.off(Phaser.Input.Events.POINTER_UP, this.handlePointerUp, this);
      this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    });
  }

  update(_time: number, delta: number): void {
    const zoom = this.cameras.main.zoom;
    this.player.update(delta, zoom);
    this.marker.setScale(Math.max(1, MARKER_MIN_SCREEN_RADIUS_PX / (zoom * MARKER_RADIUS_M)));
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    // Ignore drags and long presses; only quick taps move the player.
    if (pointer.getDistance() > MAX_TAP_MOVE_PX || pointer.getDuration() > MAX_TAP_MS) return;
    const target: Point = { x: pointer.worldX, y: pointer.worldY };
    const path = findPath(this.grid, this.player.position, target);
    if (!path) return;
    this.player.setPath(path);
    const end = path[path.length - 1];
    this.marker.setPosition(end.x, end.y).setVisible(true);
  }

  private handleResize(): void {
    this.cameraController.handleResize();
  }

  /** Zoom (pixels per meter) that shows the whole courtyard on screen. */
  private fitZoom(): number {
    const xs = COURTYARD_OUTLINE.map((p) => p.x);
    const ys = COURTYARD_OUTLINE.map((p) => p.y);
    const widthM = Math.max(...xs) - Math.min(...xs);
    const heightM = Math.max(...ys) - Math.min(...ys);
    const margin = 1.15;
    const { width, height } = this.scale;
    return Math.min(width / (widthM * margin), height / (heightM * margin));
  }

  private drawCourtyard(): void {
    const g = this.add.graphics();
    const points = COURTYARD_OUTLINE.map((p) => new Phaser.Math.Vector2(p.x, p.y));
    g.fillStyle(COLORS.floor, 1);
    g.fillPoints(points, true);
    g.lineStyle(1.2, COLORS.edge, 1);
    g.strokePoints(points, true);
  }

  private drawKaaba(): void {
    const g = this.add.graphics();
    g.setRotation(Phaser.Math.DegToRad(KAABA.rotationDeg));
    g.fillStyle(COLORS.kaaba, 1);
    g.fillRect(-KAABA.width / 2, -KAABA.depth / 2, KAABA.width, KAABA.depth);
    g.lineStyle(0.5, COLORS.kaabaBand, 1);
    g.strokeRect(-KAABA.width / 2 + 1.2, -KAABA.depth / 2 + 1.2, KAABA.width - 2.4, KAABA.depth - 2.4);
  }

  /** Developer aid: open the site with ?debug=nav to see which ground is blocked. */
  private drawNavDebug(): void {
    const g = this.add.graphics().setDepth(20);
    g.fillStyle(0xc0392b, 0.28);
    const { cols, rows, cellSize, minX, minY } = this.grid;
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        if (!this.grid.isWalkableCell(cx, cy)) g.fillRect(minX + cx * cellSize, minY + cy * cellSize, cellSize, cellSize);
      }
    }
  }
}
