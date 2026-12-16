import { CompanyIndex } from '../lists';
import { isCategoryEnabled } from '../state';
import type { RuleProvider } from './rule';

/** The curated default list, filtered by the categories the user has switched on. */
export const defaultListRule: RuleProvider = {
  id: 'default-list',
  priority: 20,
  create({ defaultList, settings }) {
    const entries = defaultList.entries.filter((e) => isCategoryEnabled(settings, e.category));
    if (entries.length === 0) return null;
    const index = new CompanyIndex(entries);
    return {
      id: 'default-list',
      evaluate(offer) {
        const hit = index.find(offer.company);
        return hit
          ? { action: 'hide', ruleId: 'default-list', detail: hit.name, category: hit.category }
          : undefined;
      },
    };
  },
};
