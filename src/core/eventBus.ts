import type { TimeMode } from '../game/world/timeOfDay';
import type { MessageKey } from '../i18n/locales/en';

/** What the "interact" button should offer right now. */
export interface InteractionPrompt {
  id: string;
  labelKey: MessageKey;
  /** Optional name inserted into the label where it says {name}. */
  nameKey?: MessageKey;
}

/** A request to show content in a full panel. */
export interface ContentRequest {
  titleKey: MessageKey;
  bodyKey: MessageKey;
}

/** Tiny typed event bus: the channel between the React UI and the Phaser world. */
interface EventMap {
  /** World -> UI: the camera zoom (screen pixels per meter) changed. */
  'camera:zoom': number;
  /** World -> UI: the view was dragged away from the character (true) or is back on them (false). */
  'camera:detached': boolean;
  /** UI -> World: bring the view back to the character. */
  'camera:recenter': null;
  /** World -> UI: something can be used right now (or nothing, when null). */
  'interaction:available': InteractionPrompt | null;
  /** UI -> World: the player tapped the interact button. */
  'interaction:activate': null;
  /** UI -> World: the player chose automatic, day or night lighting. */
  'time:mode': TimeMode;
  /** World -> UI: open a content panel. */
  'content:open': ContentRequest;
}

type Handler<K extends keyof EventMap> = (payload: EventMap[K]) => void;

class EventBus {
  private readonly handlers = new Map<keyof EventMap, Set<Handler<keyof EventMap>>>();

  /** Subscribes to an event and returns a function that unsubscribes. */
  on<K extends keyof EventMap>(event: K, handler: Handler<K>): () => void {
    const set = this.handlers.get(event) ?? new Set();
    set.add(handler as Handler<keyof EventMap>);
    this.handlers.set(event, set);
    return () => set.delete(handler as Handler<keyof EventMap>);
  }

  emit<K extends keyof EventMap>(event: K, payload: EventMap[K]): void {
    this.handlers.get(event)?.forEach((h) => (h as Handler<K>)(payload));
  }
}

export const eventBus = new EventBus();
