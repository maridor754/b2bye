import { removeStrategy } from '../core/actions/hide-strategy';
import { buildRuleSet } from '../core/context';
import { Engine } from '../core/engine';
import { isMessage, type PageState } from '../core/messages';
import type { SiteAdapter } from '../core/site-adapter';
import type { ListSource } from '../core/sources/list-source';
import type { StateStore } from '../core/state';
import { ByeButtonDecorator } from '../core/ui/bye-button';
import { showToast } from '../core/ui/toast';
import { createTranslator, resolveLocale, type Translator } from '../i18n';

type Listener = (message: unknown) => Promise<PageState> | undefined;

/** The slice of `browser.runtime` the content script needs; injectable for tests. */
export interface ContentRuntime {
  sendMessage(message: unknown): Promise<unknown>;
  onMessage: { addListener(listener: Listener): void; removeListener(listener: Listener): void };
}

export interface ContentAppDeps {
  readonly adapter: SiteAdapter;
  readonly store: StateStore;
  readonly runtime: ContentRuntime;
  readonly languages: readonly string[];
  /** Defaults to the bundled list. */
  readonly listSource?: ListSource;
}

/**
 * Wires adapter, rules, engine and UI together on a job board page.
 * Returns a dispose function that stops observing and unregisters listeners.
 */
export async function startContentApp({
  adapter,
  store,
  runtime,
  languages,
  listSource,
}: ContentAppDeps) {
  let translator: Translator = createTranslator('en');
  let enabled = false;

  const decorator = new ByeButtonDecorator({
    t: (key, params) => translator.t(key, params),
    hostFor: (card) => adapter.buttonHost(card),
    position: adapter.buttonPosition,
    onBye: async (offer) => {
      await store.block(offer.company, adapter.id);
      showToast(translator.t('toast.blocked', { company: offer.company }), {
        label: translator.t('common.undo'),
        run: () => void store.forget(offer.company),
      });
    },
  });

  const engine = new Engine({
    adapter,
    strategy: removeStrategy,
    decorator,
    onChange: (hidden, newlyHidden) => {
      runtime
        .sendMessage({ type: 'b2bye:page-hidden', count: hidden.length })
        .catch(() => undefined);
      void store.addHidden(newlyHidden);
    },
  });

  const refresh = async () => {
    const settings = await store.getSettings();
    translator = createTranslator(resolveLocale(settings.language, languages));
    const rules = await buildRuleSet(store, adapter.id, listSource && { listSource });
    enabled = rules !== null;
    decorator.enabled = enabled && settings.showByeButton;
    if (!decorator.enabled) decorator.clear(document);
    engine.setRules(rules);
  };

  await refresh();
  engine.start();
  const unsubscribe = store.onChange(() => void refresh());

  const onMessage: Listener = (message) =>
    isMessage(message) && message.type === 'b2bye:get-page-state'
      ? Promise.resolve({
          siteId: adapter.id,
          siteName: adapter.name,
          enabled,
          hidden: [...engine.hidden],
        })
      : undefined;
  runtime.onMessage.addListener(onMessage);

  return () => {
    unsubscribe();
    runtime.onMessage.removeListener(onMessage);
    engine.stop();
  };
}
