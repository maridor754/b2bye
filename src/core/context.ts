import { RULE_PROVIDERS, RuleSet, type RuleProvider } from './rules';
import { bundledDefaultList } from './sources/bundled-source';
import type { ListSource } from './sources/list-source';
import type { StateStore } from './state';

/** Builds the active rule set from storage. `null` means B2Bye is switched off for this site. */
export async function buildRuleSet(
  store: StateStore,
  siteId: string,
  {
    providers = RULE_PROVIDERS,
    listSource = bundledDefaultList,
  }: { providers?: readonly RuleProvider[]; listSource?: ListSource } = {},
): Promise<RuleSet | null> {
  const [settings, userLists, defaultList] = await Promise.all([
    store.getSettings(),
    store.getLists(),
    listSource.load(),
  ]);
  if (!settings.enabled || settings.disabledSites.includes(siteId)) return null;
  return new RuleSet(providers, { settings, userLists, defaultList });
}
