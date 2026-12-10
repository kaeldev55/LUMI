export type LumiEventHandler<T = unknown> = (
  payload: T
) => void;

interface EventListener {
  id: number;
  handler: LumiEventHandler;
}

export class LumiEventBus {
  private readonly listeners = new Map<
    string,
    EventListener[]
  >();

  private nextListenerId = 1;

  subscribe<T>(
    eventName: string,
    handler: LumiEventHandler<T>
  ): () => void {
    const name = eventName.trim();

    if (!name || name.length > 64) {
      throw new Error("Invalid event name.");
    }

    const listener: EventListener = {
      id: this.nextListenerId++,
      handler: handler as LumiEventHandler
    };

    const current = this.listeners.get(name) ?? [];

    current.push(listener);
    this.listeners.set(name, current);

    return () => {
      this.unsubscribe(name, listener.id);
    };
  }

  emit<T>(eventName: string, payload: T): void {
    const current = this.listeners.get(eventName);

    if (!current) {
      return;
    }

    for (const listener of [...current]) {
      try {
        listener.handler(payload);
      } catch (error) {
        console.error(
          `[LUMI] Event listener failed: ${eventName}`,
          error
        );
      }
    }
  }

  unsubscribe(
    eventName: string,
    listenerId: number
  ): void {
    const current = this.listeners.get(eventName);

    if (!current) {
      return;
    }

    const updated = current.filter(
      listener => listener.id !== listenerId
    );

    if (updated.length === 0) {
      this.listeners.delete(eventName);
      return;
    }

    this.listeners.set(eventName, updated);
  }

  clear(eventName?: string): void {
    if (eventName) {
      this.listeners.delete(eventName);
      return;
    }

    this.listeners.clear();
  }

  getListenerCount(eventName?: string): number {
    if (eventName) {
      return this.listeners.get(eventName)?.length ?? 0;
    }

    let total = 0;

    for (const listeners of this.listeners.values()) {
      total += listeners.length;
    }

    return total;
  }
}
