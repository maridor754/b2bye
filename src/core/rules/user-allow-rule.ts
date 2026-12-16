import { CompanyIndex } from '../lists';
import type { RuleProvider } from './rule';

/** "Never hide" list. Highest priority: it overrides every hiding rule. */
export const userAllowRule: RuleProvider = {
  id: 'user-allow',
  priority: 0,
  create({ userLists }) {
    if (userLists.allowed.length === 0) return null;
    const index = new CompanyIndex(userLists.allowed);
    return {
      id: 'user-allow',
      evaluate(offer) {
        const hit = index.find(offer.company);
        return hit ? { action: 'keep', ruleId: 'user-allow', detail: hit.name } : undefined;
      },
    };
  },
};
