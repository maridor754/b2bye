import { browser } from 'wxt/browser';
import type { KeyValueStore } from './key-value-store';

/** browser.storage.local-backed store. Data never leaves the device. */
export class BrowserStore implements KeyValueStore {
  async get<T>(key: string): Promise<T | undefined> {
    const result = await browser.storage.local.get(key);
    return result[key] as T | undefined;
  }

  async set<T>(key: string, value: T): Promise<void> {
    await browser.storage.local.set({ [key]: value });
  }

  onChange(listener: (keys: string[]) => void): () => void {
    const handler = (changes: Record<string, unknown>, area: string) => {
      if (area === 'local') listener(Object.keys(changes));
    };
    browser.storage.onChanged.addListener(handler);
    return () => browser.storage.onChanged.removeListener(handler);
  }
}
