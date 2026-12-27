import Phaser from 'phaser';
import { eventBus } from '../../core/eventBus';
import { audioEngine } from '../../audio/AudioEngine';
import { Player } from '../entities/Player';
import { InteractionTracker, type Interactable } from '../interaction/InteractionTracker';
import { loadAppearance } from '../../settings/storage';
import { PIXEL_RATIO } from '../render/pixelRatio';
import { stationById, type Station } from '../stations/stations';
import { NavGrid } from '../world/NavGrid';
import { findPath } from '../world/pathfinding';
import { NAV_CELL_M, PLAYER_RADIUS_M, type Obstacle, type Point } from '../world/worldData';
import type { Npc } from '../crowd/Npc';
import { createRoomPeople } from './RoomPeople';
import { DOORWAY_M, drawFurniture, drawRoomShell } from './roomArt';

const FADE_MS = 220;
const FADE_COLOR = [234, 223, 196] as const;
const MAX_TAP_MOVE_PX = 12 * PIXEL_RATIO;
const MAX_TAP_MS = 600;
const EXIT_RADIUS_M = 2.0;

/**
 * The inside of a station. Built entirely from the station's data: room size and furniture.
 * The courtyard scene sleeps while this runs, so the player returns exactly where they left.
 */
export class InteriorScene extends Phaser.Scene {
  private station!: Station;
  private grid!: NavGrid;
  private player!: Player;
  private tracker!: InteractionTracker;
  private people: Npc[] = [];
  private leaving = false;

  constructor() {
    super('InteriorScene');
  }

  init(data: { stationId: string }): void {
    const station = stationById(data.stationId);
    if (!station) throw new Error(`Unknown station: ${data.stationId}`);
    this.station = station;
    this.leaving = false;
  }

  create(): void {
    const room = this.station.room;
    this.cameras.main.setBackgroundColor(0x2a2016);

    const obstacles: Obstacle[] = room.furniture
      .filter((f) => f.kind !== 'rug')
      .map((f, i) => ({ id: `furniture-${i}`, cx: f.x, cy: f.y, width: f.w, depth: f.d, rotationDeg: 0 }));
    const w = room.width / 2;
    const d = room.depth / 2;
    this.grid = new NavGrid({
      cellSize: NAV_CELL_M,
      polygon: [
        { x: -w, y: -d },
        { x: w, y: -d },
        { x: w, y: d + 0.8 },
        { x: -w, y: d + 0.8 },
      ],
      obstacles,
      clearance: PLAYER_RADIUS_M,
    });

    drawRoomShell(this, room);
    drawFurniture(this, room.furniture);

    this.people = createRoomPeople(this, room, this.grid);
    this.player = new Player(this, { x: 0, y: d - 3.6 }, loadAppearance());
    this.player.onStep = () => audioEngine.footstep('wood');
    audioEngine.setPlace('interior');
    this.tracker = new InteractionTracker(this.buildInteractables());

    this.fitCamera();
    this.cameras.main.fadeIn(FADE_MS, ...FADE_COLOR);

    this.input.on(Phaser.Input.Events.POINTER_UP, this.handlePointerUp, this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.fitCamera, this);
    const offActivate = eventBus.on('interaction:activate', () => {
      if (this.scene.isActive()) this.tracker.activate();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offActivate();
      this.input.off(Phaser.Input.Events.POINTER_UP, this.handlePointerUp, this);
      this.scale.off(Phaser.Scale.Events.RESIZE, this.fitCamera, this);
      this.tracker.reset();
    });
  }

  update(_time: number, delta: number): void {
    const zoom = this.cameras.main.zoom;
    for (const person of this.people) person.update(delta, zoom);
    this.player.update(delta, zoom);
    this.tracker.update(this.player.position);
  }

  /** Shows the whole room, with a little margin, centered on screen. */
  private fitCamera(): void {
    const room = this.station.room;
    const { width, height } = this.scale;
    const wallRise = 6 * 0.7;
    const zoom = Math.min(width / (room.width + 3), height / (room.depth + wallRise + 5));
    const cam = this.cameras.main;
    cam.setZoom(zoom);
    cam.centerOn(0, -wallRise / 2 + 0.4);
  }

  private buildInteractables(): Interactable[] {
    const room = this.station.room;
    const items: Interactable[] = [];
    room.furniture.forEach((f, i) => {
      if (!f.interaction) return;
      const { labelKey, titleKey, bodyKey } = f.interaction;
      items.push({
        id: `furniture-${i}`,
        labelKey,
        x: f.x,
        y: f.y + f.d / 2,
        radius: Math.max(2.6, f.w / 2 + 1.4),
        onActivate: () => eventBus.emit('content:open', { titleKey, bodyKey }),
      });
    });
    items.push({
      id: 'exit',
      labelKey: 'interaction.leave',
      x: 0,
      y: room.depth / 2,
      radius: Math.max(EXIT_RADIUS_M, DOORWAY_M / 2 + 0.4),
      onActivate: () => this.leave(),
    });
    return items;
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.tracker.reset();
    this.player.stop();
    this.cameras.main.fadeOut(FADE_MS, ...FADE_COLOR);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.wake('WorldScene');
      this.scene.stop();
    });
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (this.leaving || pointer.getDistance() > MAX_TAP_MOVE_PX || pointer.getDuration() > MAX_TAP_MS) return;
    const target: Point = { x: pointer.worldX, y: pointer.worldY };
    const path = findPath(this.grid, this.player.position, target);
    if (path) this.player.setPath(path);
  }
}
