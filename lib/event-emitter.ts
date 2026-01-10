import Pusher from "pusher";

// Simple event emitter for server-sent events
type EventCallback = (data: any) => void;

export class GameEventEmitter {
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private static instance: GameEventEmitter;

  private constructor() { }

  static getInstance(): GameEventEmitter {
    if (!GameEventEmitter.instance) {
      GameEventEmitter.instance = new GameEventEmitter();
    }
    return GameEventEmitter.instance;
  }

  subscribe(gameId: string, callback: EventCallback) {
    if (!this.listeners.has(gameId)) {
      this.listeners.set(gameId, new Set());
    }
    this.listeners.get(gameId)!.add(callback);
    console.log("Subscribed to game:", gameId);
    console.log("Listeners:", this.listeners);

    return () => {
      const callbacks = this.listeners.get(gameId);
      console.log("Unsubscribing from game:", gameId);
      console.log("Listeners:", this.listeners);
      if (callbacks) {
        callbacks.delete(callback);
        if (callbacks.size === 0) {
          this.listeners.delete(gameId);
        }
      }
    };
  }

  emit(gameId: string, event: string, data: any) {
    const callbacks = this.listeners.get(gameId);
    console.log("Emitting event:", event, "for game:", gameId);
    console.log("Listeners:", this.listeners);
    console.log("Callbacks:", callbacks);
    if (callbacks) {
      callbacks.forEach((callback) => {
        console.log("Calling callback");
        callback({ event, data });
      });
    }
    console.log("Event emitted");
  }
}

// This is for the SERVER (Next.js API Routes / Server Actions)
export const pusherServer = new Pusher({
  appId: process.env.PUSHER_APP_ID!,
  key: process.env.NEXT_PUBLIC_PUSHER_KEY!,
  secret: process.env.PUSHER_SECRET!,
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
  useTLS: true,
});
