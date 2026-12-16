import { CATEGORIES, CATEGORY_IDS, type CategoryId } from './lists';
import { normalizeCompany } from './normalize';
import type { KeyValueStore } from './storage/key-value-store';
import type { LanguagePreference } from '../i18n';

export interface Settings {
  /** Global on/off switch. */
  enabled: boolean;
  language: LanguagePreference;
  /** Adapter ids the user switched off. */
  disabledSites: string[];
  /** User overrides of category defaults. */
  categories: Partial<Record<CategoryId, boolean>>;
  /** Hide offers whose company name declares a KRAZ number / "agencja pracy". */
  detectAgencyMarkers: boolean;
  /** Show the inline "bye" button on offer cards. */
  showByeButton: boolean;
}

export interface UserCompany {
  name: string;
  addedAt: number;
  /** Site where the company was added from, if any. */
  site?: string;
}

export interface UserLists {
  /** Companies the user added themselves. */
  blocked: UserCompany[];
  /** Companies that must never be hidden, even if a list or marker matches. */
  allowed: UserCompany[];
}

export interface Stats {
  /** Lifetime number of hidden offers. */
  totalHidden: number;
}

export const DEFAULT_SETTINGS: Settings = {
  enabled: true,
  language: 'en',
  disabledSites: [],
  categories: {},
  detectAgencyMarkers: true,
  showByeButton: true,
};

const KEYS = { settings: 'settings', lists: 'userLists', stats: 'stats' } as const;

export interface Backup {
  format: 'b2bye-backup';
  version: 1;
  exportedAt: string;
  settings: Settings;
  lists: UserLists;
}

export function isCategoryEnabled(settings: Settings, category: CategoryId): boolean {
  return settings.categories[category] ?? CATEGORIES[category].defaultEnabled;
}

const sameCompany = (a: string) => {
  const key = normalizeCompany(a);
  return (entry: UserCompany) => normalizeCompany(entry.name) === key;
};

/** Typed facade over a {@link KeyValueStore}. All extension contexts share it. */
export class StateStore {
  /** Mutations run one after another, so quick successive clicks never overwrite each other. */
  #queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly kv: KeyValueStore) {}

  #mutate<T>(task: () => Promise<T>): Promise<T> {
    const run = this.#queue.then(task);
    this.#queue = run.catch(() => undefined);
    return run;
  }

  async getSettings(): Promise<Settings> {
    const stored = await this.kv.get<Partial<Settings>>(KEYS.settings);
    return { ...DEFAULT_SETTINGS, ...stored };
  }

  updateSettings(patch: Partial<Settings>): Promise<Settings> {
    return this.#mutate(() => this.#patchSettings(() => patch));
  }

  setCategory(category: CategoryId, enabled: boolean): Promise<Settings> {
    return this.#mutate(() =>
      this.#patchSettings((s) => ({ categories: { ...s.categories, [category]: enabled } })),
    );
  }

  /** Enables or disables B2Bye on one site. */
  setSiteEnabled(siteId: string, on: boolean): Promise<Settings> {
    return this.#mutate(() =>
      this.#patchSettings(({ disabledSites }) => ({
        disabledSites: on
          ? disabledSites.filter((id) => id !== siteId)
          : [...new Set([...disabledSites, siteId])],
      })),
    );
  }

  async #patchSettings(patch: (current: Settings) => Partial<Settings>): Promise<Settings> {
    const current = await this.getSettings();
    const next = { ...current, ...patch(current) };
    await this.kv.set(KEYS.settings, next);
    return next;
  }

  async getLists(): Promise<UserLists> {
    const stored = await this.kv.get<Partial<UserLists>>(KEYS.lists);
    return { blocked: stored?.blocked ?? [], allowed: stored?.allowed ?? [] };
  }

  /** Adds a company to the user's block list (and removes it from "never hide"). */
  block(name: string, site?: string): Promise<void> {
    return this.#mutate(async () => {
      const trimmed = name.trim();
      if (!normalizeCompany(trimmed)) return;
      const lists = await this.getLists();
      const allowed = lists.allowed.filter((e) => !sameCompany(trimmed)(e));
      const blocked = lists.blocked.some(sameCompany(trimmed))
        ? lists.blocked
        : [...lists.blocked, { name: trimmed, addedAt: Date.now(), ...(site ? { site } : {}) }];
      await this.kv.set(KEYS.lists, { blocked, allowed });
    });
  }

  /** Adds a company to "never hide" (and removes it from the user's block list). */
  allow(name: string): Promise<void> {
    return this.#mutate(async () => {
      const trimmed = name.trim();
      if (!normalizeCompany(trimmed)) return;
      const lists = await this.getLists();
      const blocked = lists.blocked.filter((e) => !sameCompany(trimmed)(e));
      const allowed = lists.allowed.some(sameCompany(trimmed))
        ? lists.allowed
        : [...lists.allowed, { name: trimmed, addedAt: Date.now() }];
      await this.kv.set(KEYS.lists, { blocked, allowed });
    });
  }

  /** Removes a company from both user lists, returning it to default behaviour. */
  forget(name: string): Promise<void> {
    return this.#mutate(async () => {
      const lists = await this.getLists();
      const keep = (e: UserCompany) => !sameCompany(name)(e);
      await this.kv.set(KEYS.lists, {
        blocked: lists.blocked.filter(keep),
        allowed: lists.allowed.filter(keep),
      });
    });
  }

  async getStats(): Promise<Stats> {
    return (await this.kv.get<Stats>(KEYS.stats)) ?? { totalHidden: 0 };
  }

  addHidden(count: number): Promise<void> {
    return this.#mutate(async () => {
      if (count <= 0) return;
      const stats = await this.getStats();
      await this.kv.set(KEYS.stats, { totalHidden: stats.totalHidden + count });
    });
  }

  async exportBackup(): Promise<Backup> {
    return {
      format: 'b2bye-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: await this.getSettings(),
      lists: await this.getLists(),
    };
  }

  /** Validates and restores a backup produced by {@link exportBackup}. Throws on bad input. */
  importBackup(raw: unknown): Promise<void> {
    return this.#mutate(async () => {
      const backup = raw as Partial<Backup>;
      if (backup?.format !== 'b2bye-backup' || backup.version !== 1) {
        throw new Error('Not a B2Bye backup file');
      }
      const clean = (items: unknown): UserCompany[] =>
        Array.isArray(items)
          ? items
              .filter((i): i is UserCompany => typeof i?.name === 'string' && i.name.trim() !== '')
              .map((i) => ({
                name: i.name.trim(),
                addedAt: Number(i.addedAt) || Date.now(),
                ...(i.site ? { site: String(i.site) } : {}),
              }))
          : [];
      const settings = { ...DEFAULT_SETTINGS, ...backup.settings };
      settings.categories = Object.fromEntries(
        Object.entries(settings.categories ?? {}).filter(([id]) =>
          (CATEGORY_IDS as readonly string[]).includes(id),
        ),
      );
      await this.kv.set(KEYS.settings, settings);
      await this.kv.set(KEYS.lists, {
        blocked: clean(backup.lists?.blocked),
        allowed: clean(backup.lists?.allowed),
      });
    });
  }

  onChange(listener: () => void): () => void {
    const watched = new Set<string>([KEYS.settings, KEYS.lists]);
    return this.kv.onChange((keys) => {
      if (keys.some((k) => watched.has(k))) listener();
    });
  }

  onStatsChange(listener: () => void): () => void {
    return this.kv.onChange((keys) => {
      if (keys.includes(KEYS.stats)) listener();
    });
  }
}
