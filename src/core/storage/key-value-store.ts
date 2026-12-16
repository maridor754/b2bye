/** Persistence abstraction, so the core never talks to browser.storage directly. */
export interface KeyValueStore {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T): Promise<void>;
  /** Calls `listener` with the changed keys; returns an unsubscribe function. */
  onChange(listener: (keys: string[]) => void): () => void;
}

/** In-memory store for tests and for pages where extension storage is unavailable. */
export class MemoryStore implements KeyValueStore {
  readonly #data = new Map<string, unknown>();
  readonly #listeners = new Set<(keys: string[]) => void>();

  async get<T>(key: string): Promise<T | undefined> {
    const value = this.#data.get(key);
    return value === undefined ? undefined : (structuredClone(value) as T);
  }

  async set<T>(key: string, value: T): Promise<void> {
    this.#data.set(key, structuredClone(value));
    this.#listeners.forEach((listener) => listener([key]));
  }

  onChange(listener: (keys: string[]) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }
}
