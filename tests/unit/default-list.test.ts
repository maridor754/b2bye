import defaultList from '../../lists/default.json';
import schema from '../../lists/schema.json';
import { CATEGORY_IDS, type CompanyList } from '../../src/core/lists';
import { normalizeCompany } from '../../src/core/normalize';

const list = defaultList as CompanyList;

/**
 * The default list is published to every user, so it is held to a few hard rules.
 * See lists/README.md for the inclusion policy.
 */
describe('lists/default.json', () => {
  it('has the top-level shape required by the schema', () => {
    for (const key of schema.required) expect(defaultList).toHaveProperty(key);
    expect(list.version).toMatch(/^\d{4}\.\d{1,2}\.\d{1,2}$/);
  });

  it('has valid, unique ids and known categories', () => {
    const ids = list.entries.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const entry of list.entries) {
      expect(entry.id).toMatch(/^[a-z0-9-]+$/);
      expect(CATEGORY_IDS).toContain(entry.category);
      expect(entry.name.trim()).toBe(entry.name);
      expect(entry.basis.length).toBeGreaterThanOrEqual(10);
      // The Polish interface shows basisPl: every curated entry needs one.
      expect(entry.basisPl?.length ?? 0, `${entry.id} has no basisPl`).toBeGreaterThanOrEqual(10);
      if (entry.source !== undefined) expect(entry.source).toMatch(/^https:\/\/\S+$/);
      expect(
        Object.keys(entry).every((k) =>
          ['id', 'name', 'aliases', 'category', 'basis', 'basisPl', 'source'].includes(k),
        ),
      ).toBe(true);
    }
  });

  it('never maps one company name to two entries, and has no redundant aliases', () => {
    const seen = new Map<string, string>();
    for (const entry of list.entries) {
      const keys = [entry.name, ...(entry.aliases ?? [])].map(normalizeCompany);
      expect(new Set(keys).size, `redundant alias in ${entry.id}`).toBe(keys.length);
      for (const key of keys) {
        expect(key, `empty key in ${entry.id}`).not.toBe('');
        expect(seen.get(key), `"${key}" in ${entry.id} and ${seen.get(key)}`).toBeUndefined();
        seen.set(key, entry.id);
      }
    }
  });

  it('is sorted by name, so diffs stay readable', () => {
    const names = list.entries.map((e) => e.name.toLowerCase());
    expect(names).toEqual([...names].sort());
  });

  it('uses neutral language only', () => {
    // Word starts only: "poszukujemy" contains "oszu", which is fine.
    const banned =
      /\b(?:scam|fraud|oszu|janusz|jebal|kurw|chuj|pijawk|leech|parasit|pasożyt|shady|crap|syf|złodzie|thie(?:f|ves))/i;
    for (const entry of list.entries) {
      expect(`${entry.name} ${entry.basis} ${entry.basisPl}`, entry.id).not.toMatch(banned);
    }
  });
});
