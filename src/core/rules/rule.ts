import type { CompanyList } from '../lists';
import type { Settings, UserLists } from '../state';
import type { OfferData, Verdict } from '../types';

/** Everything a rule may depend on. Rebuilt whenever settings or lists change. */
export interface RuleContext {
  readonly settings: Settings;
  readonly userLists: UserLists;
  readonly defaultList: CompanyList;
}

/**
 * A rule looks at one offer and returns a verdict, or `undefined` when it has no opinion.
 * Rules are pure: no DOM, no storage, no async.
 */
export interface Rule {
  readonly id: string;
  evaluate(offer: OfferData): Verdict | undefined;
}

/**
 * Creates a rule from the current context. Lower `priority` is consulted first and the
 * first verdict wins, so an allow-list (priority 0) overrides every hiding rule.
 * Return `null` when the rule is switched off.
 */
export interface RuleProvider {
  readonly id: string;
  readonly priority: number;
  create(context: RuleContext): Rule | null;
}

/** An ordered set of rules built from providers. */
export class RuleSet {
  readonly #rules: Rule[];

  constructor(providers: readonly RuleProvider[], context: RuleContext) {
    this.#rules = [...providers]
      .sort((a, b) => a.priority - b.priority)
      .map((p) => p.create(context))
      .filter((r): r is Rule => r !== null);
  }

  evaluate(offer: OfferData): Verdict | undefined {
    for (const rule of this.#rules) {
      const verdict = rule.evaluate(offer);
      if (verdict) return verdict;
    }
    return undefined;
  }
}
