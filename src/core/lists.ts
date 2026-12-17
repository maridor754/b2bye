import { normalizeCompany } from './normalize';

/**
 * Categories describe a business model, never a judgement.
 * Every category can be switched on or off by the user.
 */
export const CATEGORY_IDS = ['staffing-agency', 'it-contracting', 'it-services-vendor'] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export interface CategoryInfo {
  readonly id: CategoryId;
  /** Whether the category hides offers on a fresh install. */
  readonly defaultEnabled: boolean;
}

export const CATEGORIES: Record<CategoryId, CategoryInfo> = {
  /** Recruitment, staffing and temporary-work agencies (incl. entities registered in KRAZ). */
  'staffing-agency': { id: 'staffing-agency', defaultEnabled: true },
  /** Body leasing, staff augmentation and IT contractor brokerage. */
  'it-contracting': { id: 'it-contracting', defaultEnabled: true },
  /** Large IT services / outsourcing vendors that hire mainly to place people at clients. Off by default. */
  'it-services-vendor': { id: 'it-services-vendor', defaultEnabled: false },
};

export interface ListEntry {
  /** Stable slug, unique within a list. */
  readonly id: string;
  /** Display name. */
  readonly name: string;
  /** Other spellings seen on job boards. Normalised before matching. */
  readonly aliases?: readonly string[];
  readonly category: CategoryId;
  /** Public, verifiable basis for the categorisation (neutral wording). */
  readonly basis: string;
  /** The same basis in Polish, shown in the Polish interface. */
  readonly basisPl?: string;
  /** Where the basis can be checked (a URL). */
  readonly source?: string;
}

export interface CompanyList {
  readonly id: string;
  readonly version: string;
  readonly entries: readonly ListEntry[];
}

/** Lookup table: normalised company key -> list entry. */
export class CompanyIndex<E extends { name: string; aliases?: readonly string[] }> {
  readonly #byKey = new Map<string, E>();

  constructor(entries: Iterable<E>) {
    for (const entry of entries) {
      for (const name of [entry.name, ...(entry.aliases ?? [])]) {
        const key = normalizeCompany(name);
        if (key) this.#byKey.set(key, entry);
      }
    }
  }

  find(company: string): E | undefined {
    return this.#byKey.get(normalizeCompany(company));
  }
}
