import { startContentApp, type ContentRuntime } from '../../../src/app/content-app';
import { HIDDEN_ATTR } from '../../../src/core/actions/hide-strategy';
import type { PageState } from '../../../src/core/messages';
import { StateStore } from '../../../src/core/state';
import { MemoryStore } from '../../../src/core/storage/key-value-store';
import { BYE_HOST_TAG } from '../../../src/core/ui/bye-button';
import { SITES } from '../../../src/sites';
import { flush, loadFixture, testList } from '../helpers';

const listSource = { id: 'test', load: async () => testList };

type Listener = Parameters<ContentRuntime['onMessage']['addListener']>[0];

function fakeRuntime(failSend = false) {
  const listeners = new Set<Listener>();
  const runtime: ContentRuntime = {
    sendMessage: vi.fn(() =>
      failSend ? Promise.reject(new Error('no receiver')) : Promise.resolve(),
    ),
    onMessage: { addListener: (l) => listeners.add(l), removeListener: (l) => listeners.delete(l) },
  };
  const ask = (message: unknown) => [...listeners][0]?.(message) as Promise<PageState> | undefined;
  return { runtime, listeners, ask };
}

const visible = () =>
  [...document.querySelectorAll('a[data-test="list-item-offer"]')]
    .filter((el) => !el.hasAttribute(HIDDEN_ATTR))
    .map((el) => el.querySelector('[data-test="text-employerName"]')!.textContent);

describe('startContentApp', () => {
  const adapter = SITES.get('theprotocol')!;
  let store: StateStore;
  const disposers: (() => void)[] = [];
  const start = async (
    deps: Omit<Parameters<typeof startContentApp>[0], 'adapter' | 'store' | 'listSource'>,
  ) => {
    const dispose = await startContentApp({ adapter, store, listSource, ...deps });
    disposers.push(dispose);
    return dispose;
  };
  beforeEach(() => {
    loadFixture('theprotocol');
    store = new StateStore(new MemoryStore());
  });
  afterEach(() => disposers.splice(0).forEach((dispose) => dispose()));

  it('hides listed offers, reports to the badge and answers the popup', async () => {
    const { runtime, ask } = fakeRuntime();
    await start({ runtime, languages: ['en'] });
    expect(visible()).toEqual(['Product Co']);
    expect(runtime.sendMessage).toHaveBeenCalledWith({ type: 'b2bye:page-hidden', count: 1 });
    expect(await store.getStats()).toEqual({ totalHidden: 1 });

    const state = await ask({ type: 'b2bye:get-page-state' });
    expect(state).toMatchObject({
      siteId: 'theprotocol',
      enabled: true,
      hidden: [{ company: 'Body Lease Sp. z o.o.' }],
    });
    expect(ask({ type: 'b2bye:page-hidden', count: 1 })).toBeUndefined();
    expect(ask('hello')).toBeUndefined();
  });

  it('waves bye from the inline button and undoes from the toast', async () => {
    const { runtime } = fakeRuntime(true); // badge errors are ignored
    await start({ runtime, languages: ['pl-PL'] });
    await store.updateSettings({ language: 'auto' });
    await flush();

    const button = document.querySelector<HTMLElement>(
      `a[data-test="list-item-offer"]:not([${HIDDEN_ATTR}]) ${BYE_HOST_TAG}`,
    )!;
    expect(button.shadowRoot!.textContent).toContain('bye');
    button.click();
    await flush();
    expect(visible()).toEqual([]);
    expect((await store.getLists()).blocked).toMatchObject([
      { name: 'Product Co', site: 'theprotocol' },
    ]);

    const toast = document.querySelector('b2bye-toast')!.shadowRoot!;
    expect(toast.textContent).toContain('Pożegnano: Product Co');
    toast.querySelector('button')!.click();
    await flush();
    expect(visible()).toEqual(['Product Co']);
  });

  it('follows the on/off switches and the button setting', async () => {
    const { runtime, ask } = fakeRuntime();
    await start({ runtime, languages: ['en'] });

    await store.updateSettings({ showByeButton: false });
    await flush();
    expect(document.querySelector(BYE_HOST_TAG)).toBeNull();

    await store.updateSettings({ enabled: false });
    await flush();
    expect(visible()).toHaveLength(2);
    expect(await ask({ type: 'b2bye:get-page-state' })).toMatchObject({
      enabled: false,
      hidden: [],
    });
  });

  it('cleans up when disposed', async () => {
    const { runtime, listeners } = fakeRuntime();
    const dispose = await start({ runtime, languages: ['en'] });
    dispose();
    expect(listeners.size).toBe(0);
    await store.block('Product Co');
    await flush();
    expect(visible()).toEqual(['Product Co']);
  });
});
