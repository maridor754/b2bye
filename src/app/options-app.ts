import { CATEGORY_IDS, CompanyIndex, type CompanyList, type ListEntry } from '../core/lists';
import { isCategoryEnabled, type StateStore, type UserCompany } from '../core/state';
import { h } from '../core/ui/dom';
import { LOCALES, type LanguagePreference, type MessageKey, type Translator } from '../i18n';
import { SITES } from '../sites';
import { checkbox, localize } from './shared';

export interface OptionsDeps {
  readonly root: Document;
  readonly store: StateStore;
  readonly languages: readonly string[];
  readonly defaultList: CompanyList;
  readonly version: string;
  /** Saves a file for the user (backup export). */
  readonly download: (filename: string, contents: string) => void;
}

/** Browser download via a temporary object URL. */
export function downloadFile(filename: string, contents: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  h('a', { href: url, download: filename }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function mountOptions(deps: OptionsDeps): Promise<void> {
  const { root, store, defaultList } = deps;
  const $ = <T extends HTMLElement>(id: string) => root.getElementById(id) as T;
  let translator: Translator;

  const userListPanel = (
    keys: { title: MessageKey; desc: MessageKey; empty: MessageKey },
    items: readonly UserCompany[],
    add: (name: string) => Promise<void>,
  ) => {
    const { t } = translator;
    const input = h('input', {
      class: 'input',
      autocomplete: 'off',
      placeholder: t('popup.addPlaceholder'),
    });
    const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name, translator.locale));
    return h(
      'div',
      {},
      h('h2', {}, t(keys.title)),
      h('p', { class: 'muted' }, t(keys.desc)),
      h(
        'form',
        {
          class: 'add-row',
          onsubmit: (event: Event) => {
            event.preventDefault();
            void add(input.value);
          },
        },
        input,
        h('button', { class: 'btn primary', type: 'submit' }, t('common.add')),
      ),
      sorted.length === 0
        ? h('p', { class: 'muted' }, t(keys.empty))
        : h(
            'ul',
            { class: 'list' },
            ...sorted.map((item) =>
              h(
                'li',
                {},
                h('span', {}, item.name),
                h(
                  'button',
                  { class: 'btn ghost', type: 'button', onclick: () => store.forget(item.name) },
                  t('common.remove'),
                ),
              ),
            ),
          ),
    );
  };

  const renderLists = async () => {
    const lists = await store.getLists();
    $('blocked-panel').replaceChildren(
      userListPanel(
        {
          title: 'options.blocked.title',
          desc: 'options.blocked.desc',
          empty: 'options.blocked.empty',
        },
        lists.blocked,
        (name) => store.block(name),
      ),
    );
    $('allowed-panel').replaceChildren(
      userListPanel(
        {
          title: 'options.allowed.title',
          desc: 'options.allowed.desc',
          empty: 'options.allowed.empty',
        },
        lists.allowed,
        (name) => store.allow(name),
      ),
    );
  };

  const entryRow = (entry: ListEntry, isAllowed: boolean) => {
    const { t } = translator;
    return h(
      'div',
      { class: isAllowed ? 'entry allowed' : 'entry' },
      h(
        'span',
        {},
        h('span', { class: 'name' }, entry.name),
        ' ',
        h('span', { class: 'chip' }, t(`category.${entry.category}` as MessageKey)),
      ),
      h(
        'span',
        { class: 'basis muted' },
        `${t('options.defaults.basis')}: ${(translator.locale === 'pl' && entry.basisPl) || entry.basis}`,
      ),
      h(
        'button',
        {
          class: 'btn ghost',
          type: 'button',
          'aria-pressed': String(isAllowed),
          onclick: () => (isAllowed ? store.forget(entry.name) : store.allow(entry.name)),
        },
        isAllowed ? t('common.undo') : t('options.defaults.neverHide'),
      ),
    );
  };

  const renderDefaults = async () => {
    const { t } = translator;
    const [settings, lists] = await Promise.all([store.getSettings(), store.getLists()]);
    const allowed = new CompanyIndex(lists.allowed);

    $('categories').replaceChildren(
      ...CATEGORY_IDS.map((id) =>
        h(
          'label',
          { class: 'category' },
          h(
            'span',
            { class: 'switch' },
            checkbox(isCategoryEnabled(settings, id), (on) => store.setCategory(id, on)),
          ),
          h(
            'strong',
            {},
            `${t(`category.${id}` as MessageKey)} · `,
            h(
              'span',
              { class: 'muted' },
              t('options.defaults.entries', {
                count: defaultList.entries.filter((e) => e.category === id).length,
              }),
            ),
          ),
          h('span', { class: 'desc muted' }, t(`category.${id}.desc` as MessageKey)),
        ),
      ),
    );

    const query = $<HTMLInputElement>('default-search').value.trim().toLowerCase();
    $('default-entries').replaceChildren(
      ...defaultList.entries
        .filter((e) => [e.name, ...(e.aliases ?? [])].some((n) => n.toLowerCase().includes(query)))
        .sort((a, b) => a.name.localeCompare(b.name, translator.locale))
        .map((entry) => entryRow(entry, Boolean(allowed.find(entry.name)))),
    );
  };

  const renderSettings = async () => {
    const { t } = translator;
    const settings = await store.getSettings();
    const choices: [LanguagePreference, string][] = [
      ['auto', t('options.settings.language.auto')],
      ...Object.entries(LOCALES).map(([code, l]): [LanguagePreference, string] => [
        code as LanguagePreference,
        l.label,
      ]),
    ];
    const language = $<HTMLSelectElement>('language');
    language.replaceChildren(...choices.map(([value, label]) => h('option', { value }, label)));
    language.value = settings.language;
    $<HTMLInputElement>('bye-button').checked = settings.showByeButton;
    $<HTMLInputElement>('agency-markers').checked = settings.detectAgencyMarkers;
    $('sites').replaceChildren(
      ...SITES.all().map((site) =>
        h(
          'label',
          { class: 'switch row' },
          checkbox(!settings.disabledSites.includes(site.id), (on) =>
            store.setSiteEnabled(site.id, on),
          ),
          h('span', {}, site.name, h('span', { class: 'muted' }, ` · ${site.hosts[0]}`)),
        ),
      ),
    );
  };

  const renderAll = async () => {
    translator = await localize(root, store, deps.languages);
    $('version').textContent = translator.t('options.about.version', { version: deps.version });
    await Promise.all([renderLists(), renderDefaults(), renderSettings()]);
  };

  const onChecked = (id: string, apply: (checked: boolean) => unknown) =>
    $(id).addEventListener(
      'change',
      (event) => void apply((event.target as HTMLInputElement).checked),
    );

  $('language').addEventListener('change', (event) => {
    void store.updateSettings({
      language: (event.target as HTMLSelectElement).value as LanguagePreference,
    });
  });
  onChecked('bye-button', (showByeButton) => store.updateSettings({ showByeButton }));
  onChecked('agency-markers', (detectAgencyMarkers) =>
    store.updateSettings({ detectAgencyMarkers }),
  );
  $('default-search').addEventListener('input', () => void renderDefaults());

  $('export').addEventListener('click', async () => {
    const backup = await store.exportBackup();
    deps.download(
      `b2bye-backup-${backup.exportedAt.slice(0, 10)}.json`,
      JSON.stringify(backup, null, 2),
    );
  });

  $<HTMLInputElement>('import-file').addEventListener('change', async (event) => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const status = $('backup-status');
    try {
      await store.importBackup(JSON.parse(await file.text()));
      status.textContent = translator.t('options.backup.imported');
    } catch {
      status.textContent = translator.t('options.backup.invalid');
    }
    input.value = '';
  });

  store.onChange(() => void renderAll());
  await renderAll();
}
