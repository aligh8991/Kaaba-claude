/** Tiny typed event bus: the only channel between the React UI and the Phaser world. */
export type CameraMode = 'navigation' | 'exploration';

interface EventMap {
  /** World -> UI: the camera mode changed. */
  'camera:mode': CameraMode;
  /** UI -> World: switch between the whole-courtyard view and the close view. */
  'camera:toggle': null;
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
