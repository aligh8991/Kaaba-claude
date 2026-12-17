import type { MessageKey } from '../../i18n/locales/en';
import { GALLERY, assignDoors } from '../world/gallery';

/**
 * Educational stations: buildings the player enters through a door in the gallery's back wall.
 * Each has its own interior room. This file is DATA: add a station here and it gets a door and a room.
 * Room coordinates are meters with the origin at the room's center, x to the right, y down (the back wall is at the top).
 */

export type FurnitureKind = 'shelf' | 'table' | 'stand' | 'board' | 'rug';

export interface FurnitureInteraction {
  /** Text on the interact button. */
  labelKey: MessageKey;
  /** What opens in the content panel. */
  titleKey: MessageKey;
  bodyKey: MessageKey;
}

export interface Furniture {
  kind: FurnitureKind;
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  interaction?: FurnitureInteraction;
}

export interface RoomDef {
  width: number;
  depth: number;
  furniture: Furniture[];
}

export interface Station {
  id: string;
  nameKey: MessageKey;
  room: RoomDef;
}

const browseBooks: FurnitureInteraction = {
  labelKey: 'interaction.browse',
  titleKey: 'content.sample.book.title',
  bodyKey: 'content.placeholder.body',
};
const readQuran: FurnitureInteraction = {
  labelKey: 'interaction.read',
  titleKey: 'content.sample.quran.title',
  bodyKey: 'content.placeholder.body',
};
const viewBoard: FurnitureInteraction = {
  labelKey: 'interaction.view',
  titleKey: 'content.sample.prayer.title',
  bodyKey: 'content.placeholder.body',
};

export const STATIONS: readonly Station[] = [
  {
    id: 'library',
    nameKey: 'station.library.name',
    room: {
      width: 18,
      depth: 24,
      furniture: [
        { kind: 'shelf', x: -6.3, y: -11.45, w: 3.6, d: 1.0, h: 3.4, interaction: browseBooks },
        { kind: 'shelf', x: -2.1, y: -11.45, w: 3.6, d: 1.0, h: 3.4, interaction: browseBooks },
        { kind: 'shelf', x: 2.1, y: -11.45, w: 3.6, d: 1.0, h: 3.4, interaction: browseBooks },
        { kind: 'shelf', x: 6.3, y: -11.45, w: 3.6, d: 1.0, h: 3.4, interaction: browseBooks },
        { kind: 'shelf', x: -4.5, y: -3, w: 6, d: 1.2, h: 2.4, interaction: browseBooks },
        { kind: 'shelf', x: 4.5, y: -3, w: 6, d: 1.2, h: 2.4, interaction: browseBooks },
        { kind: 'rug', x: 0, y: 6.5, w: 12, d: 7, h: 0 },
        { kind: 'table', x: -3.5, y: 6.5, w: 4, d: 2, h: 1.0 },
        { kind: 'table', x: 3.5, y: 6.5, w: 4, d: 2, h: 1.0 },
      ],
    },
  },
  {
    id: 'quran',
    nameKey: 'station.quran.name',
    room: {
      width: 18,
      depth: 22,
      furniture: [
        { kind: 'shelf', x: -4.2, y: -10.45, w: 4.2, d: 1.0, h: 3.4, interaction: browseBooks },
        { kind: 'shelf', x: 4.2, y: -10.45, w: 4.2, d: 1.0, h: 3.4, interaction: browseBooks },
        { kind: 'rug', x: 0, y: 0, w: 14, d: 9, h: 0 },
        { kind: 'stand', x: -5, y: -3, w: 1.0, d: 1.0, h: 1.2, interaction: readQuran },
        { kind: 'stand', x: 0, y: -3, w: 1.0, d: 1.0, h: 1.2, interaction: readQuran },
        { kind: 'stand', x: 5, y: -3, w: 1.0, d: 1.0, h: 1.2, interaction: readQuran },
        { kind: 'stand', x: -5, y: 3, w: 1.0, d: 1.0, h: 1.2, interaction: readQuran },
        { kind: 'stand', x: 0, y: 3, w: 1.0, d: 1.0, h: 1.2, interaction: readQuran },
        { kind: 'stand', x: 5, y: 3, w: 1.0, d: 1.0, h: 1.2, interaction: readQuran },
      ],
    },
  },
  {
    id: 'prayer',
    nameKey: 'station.prayer.name',
    room: {
      width: 18,
      depth: 22,
      furniture: [
        { kind: 'shelf', x: 0, y: -10.45, w: 6, d: 1.0, h: 3.4, interaction: browseBooks },
        { kind: 'rug', x: 0, y: 3.5, w: 12, d: 8, h: 0 },
        { kind: 'board', x: -5.5, y: -5.5, w: 3.2, d: 0.4, h: 2.8, interaction: viewBoard },
        { kind: 'board', x: 0, y: -5.5, w: 3.2, d: 0.4, h: 2.8, interaction: viewBoard },
        { kind: 'board', x: 5.5, y: -5.5, w: 3.2, d: 0.4, h: 2.8, interaction: viewBoard },
      ],
    },
  },
];

/** Where each station's door is in the gallery back wall. */
export const STATION_DOORS = assignDoors(
  GALLERY.edges,
  STATIONS.map((s) => s.id),
);

export function stationById(id: string): Station | undefined {
  return STATIONS.find((s) => s.id === id);
}
