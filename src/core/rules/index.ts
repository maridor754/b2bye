import { agencyMarkerRule } from './agency-marker-rule';
import { defaultListRule } from './default-list-rule';
import type { RuleProvider } from './rule';
import { userAllowRule } from './user-allow-rule';
import { userBlockRule } from './user-block-rule';

/**
 * All rule providers. To add a rule (keywords, salary, contract type...), implement
 * RuleProvider in a new file and add it here; see docs/ARCHITECTURE.md.
 */
export const RULE_PROVIDERS: readonly RuleProvider[] = [
  userAllowRule,
  userBlockRule,
  defaultListRule,
  agencyMarkerRule,
];

export { RuleSet, type Rule, type RuleContext, type RuleProvider } from './rule';
