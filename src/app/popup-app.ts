import type { PageState } from '../core/messages';
import type { StateStore } from '../core/state';
import { h } from '../core/ui/dom';
import type { HiddenOffer } from '../core/types';
import type { MessageKey, Translator } from '../i18n';
import { checkbox, languageButtons, localize } from './shared';

export interface PopupDeps {
  readonly root: Document;
  readonly store: StateStore;
  readonly languages: readonly string[];
  readonly getPageState: () => Promise<PageState | null>;
  readonly openOptions: () => void;
  /** Delay before re-reading the page after a settings change (content scripts re-scan first). */
  readonly refreshDelayMs?: number;
}

/** Hidden offers grouped by company, most hidden first. */
export function groupByCompany(
  hidden: readonly HiddenOffer[],
): [string, { count: number; offer: HiddenOffer }][] {
  const groups = new Map<string, { count: number; offer: HiddenOffer }>();
  for (const offer of hidden) {
    const group = groups.get(offer.company);
    if (group) group.count++;
    else groups.set(offer.company, { count: 1, offer });
  }
  return [...groups.entries()].sort((a, b) => b[1].count - a[1].count);
}

const line = (label: string, value: string | number) =>
  h(
    'div',
    { class: 'line' },
    h('span', {}, label),
    h('span', { class: 'dots' }),
    h('span', { class: 'value' }, value),
  );

export async function mountPopup(deps: PopupDeps): Promise<void> {
  const { root, store } = deps;
  const $ = <T extends HTMLElement>(id: string) => root.getElementById(id) as T;
  let translator: Translator;

  const companyRow = ([company, { count, offer }]: ReturnType<typeof groupByCompany>[number]) =>
    h(
      'li',
      { class: 'company' },
      h('span', { class: 'name', title: company }, company),
      h(
        'span',
        { class: 'meta' },
        h('span', { class: 'count' }, `×${count}`),
        h('span', { class: 'chip' }, translator.t(`reason.${offer.verdict.ruleId}` as MessageKey)),
      ),
      h(
        'button',
        {
          class: 'btn ghost',
          type: 'button',
          onclick: () =>
            offer.verdict.ruleId === 'user-block' ? store.forget(company) : store.allow(company),
        },
        translator.t('popup.showCompany'),
      ),
    );

  const renderPage = async () => {
    const { t } = translator;
    const [state, settings] = await Promise.all([deps.getPageState(), store.getSettings()]);
    if (!state) {
      $('page').replaceChildren(
        h('p', { class: 'empty muted' }, t('popup.unsupported')),
        h('p', { class: 'empty muted' }, t('popup.reloadHint')),
      );
      return;
    }
    const siteOn = !settings.disabledSites.includes(state.siteId);
    const groups = groupByCompany(state.hidden);
    const body: Node[] = [
      h(
        'div',
        { class: 'page-head' },
        h(
          'div',
          {},
          h('div', { class: 'eyebrow' }, t('popup.thisPage')),
          h('div', { class: 'site' }, state.siteName),
        ),
        h(
          'label',
          { class: 'switch' },
          checkbox(
            siteOn,
            (on) => store.setSiteEnabled(state.siteId, on),
            t('popup.siteToggleLabel'),
          ),
        ),
      ),
    ];
    if (!siteOn || !settings.enabled) {
      body.push(h('p', { class: 'empty muted' }, t('popup.siteOff')));
    } else {
      body.push(
        h(
          'div',
          { class: 'lines' },
          line(t('popup.hiddenOffers'), state.hidden.length),
          line(t('popup.companies'), groups.length),
        ),
        groups.length === 0
          ? h('p', { class: 'empty muted' }, t('popup.nothingHidden'))
          : h('ul', { class: 'companies' }, ...groups.map(companyRow)),
      );
    }
    $('page').replaceChildren(...body);
  };

  const renderLifetime = async () => {
    const { totalHidden } = await store.getStats();
    $('lifetime').textContent = new Intl.NumberFormat(translator.locale).format(totalHidden);
  };

  const renderAll = async () => {
    translator = await localize(root, store, deps.languages);
    $<HTMLInputElement>('global-toggle').checked = (await store.getSettings()).enabled;
    $('langs').replaceChildren(...languageButtons(store, translator.locale));
    await Promise.all([renderPage(), renderLifetime()]);
  };

  $('global-toggle').addEventListener('change', (event) => {
    void store.updateSettings({ enabled: (event.target as HTMLInputElement).checked });
  });
  $('add-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = $<HTMLInputElement>('add-input');
    await store.block(input.value);
    input.value = '';
  });
  $('open-options').addEventListener('click', () => deps.openOptions());

  store.onChange(() => setTimeout(() => void renderAll(), deps.refreshDelayMs ?? 150));
  store.onStatsChange(() => void renderLifetime());
  await renderAll();
}
