import { CompanyIndex } from '../lists';
import type { RuleProvider } from './rule';

/** Companies the user added themselves. */
export const userBlockRule: RuleProvider = {
  id: 'user-block',
  priority: 10,
  create({ userLists }) {
    if (userLists.blocked.length === 0) return null;
    const index = new CompanyIndex(userLists.blocked);
    return {
      id: 'user-block',
      evaluate(offer) {
        const hit = index.find(offer.company);
        return hit ? { action: 'hide', ruleId: 'user-block', detail: hit.name } : undefined;
      },
    };
  },
};
