import { groupByCompany, mountPopup } from '../../../src/app/popup-app';
import type { PageState } from '../../../src/core/messages';
import { StateStore } from '../../../src/core/state';
import { MemoryStore } from '../../../src/core/storage/key-value-store';
import type { HiddenOffer } from '../../../src/core/types';
import { byId, change, click, flush, loadPage, submit } from '../helpers';

const hidden = (company: string, ruleId: string): HiddenOffer => ({
  company,
  verdict: { action: 'hide', ruleId, detail: company },
});

const pageState = (offers: HiddenOffer[]): PageState => ({
  siteId: 'justjoinit',
  siteName: 'Just Join IT',
  enabled: true,
  hidden: offers,
});

describe('popup', () => {
  let store: StateStore;
  beforeEach(() => {
    loadPage('entrypoints/popup/index.html');
    store = new StateStore(new MemoryStore());
  });

  const mount = (state: PageState | null, openOptions = vi.fn()) =>
    mountPopup({
      root: document,
      store,
      languages: ['en'],
      getPageState: async () => state,
      openOptions,
      refreshDelayMs: 0,
    });

  const companies = () =>
    [...document.querySelectorAll('.company .name')].map((el) => el.textContent);

  it('explains unsupported pages', async () => {
    await mount(null);
    expect(byId('page').textContent).toContain('supported job boards only');
  });

  it('lists hidden companies with counts and reasons', async () => {
    await store.addHidden(1234);
    await mount(
      pageState([
        hidden('Acme', 'default-list'),
        hidden('Mine', 'user-block'),
        hidden('Acme', 'default-list'),
      ]),
    );
    expect(companies()).toEqual(['Acme', 'Mine']);
    expect(byId('page').textContent).toContain('×2');
    expect(byId('page').textContent).toContain('default list');
    expect(byId('lifetime').textContent).toBe('1,234');
  });

  it('shows a company again by forgetting or allow-listing it', async () => {
    await store.block('Mine');
    await mount(pageState([hidden('Acme', 'default-list'), hidden('Mine', 'user-block')]));
    const buttons = document.querySelectorAll<HTMLButtonElement>('.company button');
    click(buttons[0]);
    click(buttons[1]);
    await flush();
    expect(await store.getLists()).toMatchObject({ blocked: [], allowed: [{ name: 'Acme' }] });
  });

  it('celebrates a clean board', async () => {
    await mount(pageState([]));
    expect(byId('page').textContent).toContain('Clean board');
  });

  it('switches the current site and the whole extension', async () => {
    await mount(pageState([hidden('Acme', 'default-list')]));
    change(document.querySelector<HTMLInputElement>('.page-head input')!, false);
    await flush();
    expect((await store.getSettings()).disabledSites).toEqual(['justjoinit']);
    expect(byId('page').textContent).toContain('Switched off');

    change(document.querySelector<HTMLInputElement>('.page-head input')!, true);
    change(byId('global-toggle'), false);
    await flush();
    expect(await store.getSettings()).toMatchObject({ disabledSites: [], enabled: false });
    expect(byId('page').textContent).toContain('Switched off');
  });

  it('adds companies, opens settings and switches language', async () => {
    const openOptions = vi.fn();
    await mount(pageState([]), openOptions);

    change(byId('add-input'), 'New Agency');
    submit(byId('add-form'));
    await flush();
    expect((await store.getLists()).blocked).toMatchObject([{ name: 'New Agency' }]);
    expect(byId<HTMLInputElement>('add-input').value).toBe('');

    click(byId('open-options'));
    expect(openOptions).toHaveBeenCalled();

    click([...byId('langs').querySelectorAll('button')].find((b) => b.textContent === 'PL'));
    await flush();
    expect(document.documentElement.lang).toBe('pl');
    expect(byId('page').textContent).toContain('Czysto');
  });

  it('re-reads the page shortly after a settings change by default', async () => {
    await mountPopup({
      root: document,
      store,
      languages: ['en'],
      getPageState: async () => pageState([]),
      openOptions: vi.fn(),
    });
    await store.updateSettings({ enabled: false });
    await new Promise((r) => setTimeout(r, 200));
    expect(byId('page').textContent).toContain('Switched off');
  });

  it('updates the lifetime counter live', async () => {
    await mount(pageState([]));
    await store.addHidden(5);
    await flush();
    expect(byId('lifetime').textContent).toBe('5');
  });
});

describe('groupByCompany', () => {
  it('sorts by count', () => {
    const groups = groupByCompany([hidden('A', 'x'), hidden('B', 'x'), hidden('B', 'x')]);
    expect(groups.map(([name, g]) => [name, g.count])).toEqual([
      ['B', 2],
      ['A', 1],
    ]);
  });
});
