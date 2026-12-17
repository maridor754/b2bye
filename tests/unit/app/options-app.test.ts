import { downloadFile, mountOptions } from '../../../src/app/options-app';
import { StateStore } from '../../../src/core/state';
import { MemoryStore } from '../../../src/core/storage/key-value-store';
import { byId, change, click, flush, loadPage, submit, testList } from '../helpers';

describe('options page', () => {
  let store: StateStore;
  let download: ReturnType<typeof vi.fn<(filename: string, contents: string) => void>>;
  beforeEach(async () => {
    loadPage('entrypoints/options/index.html');
    store = new StateStore(new MemoryStore());
    download = vi.fn<(filename: string, contents: string) => void>();
    const list = {
      ...testList,
      entries: [
        ...testList.entries,
        {
          ...testList.entries[0]!,
          id: 'alias',
          name: 'Zeta',
          aliases: ['Omega Staffing'],
          basisPl: 'Wpis testowy.',
        },
      ],
    };
    await mountOptions({
      root: document,
      store,
      languages: ['en'],
      defaultList: list,
      version: '9.9.9',
      download,
    });
  });

  const panel = (id: string) => byId(id);
  const entryNames = () => [...document.querySelectorAll('.entry .name')].map((e) => e.textContent);

  it('renders version and empty lists', () => {
    expect(byId('version').textContent).toBe('Version 9.9.9');
    expect(panel('blocked-panel').textContent).toContain('Your list is empty');
    expect(panel('allowed-panel').textContent).toContain('No exceptions yet');
  });

  it('adds, sorts and removes companies in both lists', async () => {
    for (const name of ['Zulu', 'Alpha']) {
      change(panel('blocked-panel').querySelector('input')!, name);
      submit(panel('blocked-panel').querySelector('form')!);
      await flush();
    }
    expect(
      [...panel('blocked-panel').querySelectorAll('li span')].map((e) => e.textContent),
    ).toEqual(['Alpha', 'Zulu']);

    change(panel('allowed-panel').querySelector('input')!, 'Friendly');
    submit(panel('allowed-panel').querySelector('form')!);
    await flush();
    expect(panel('allowed-panel').textContent).toContain('Friendly');

    click(panel('blocked-panel').querySelector('li button'));
    await flush();
    expect((await store.getLists()).blocked.map((c) => c.name)).toEqual(['Zulu']);
  });

  it('toggles categories and shows counts', async () => {
    expect(byId('categories').textContent).toContain('2 companies');
    const toggles = byId('categories').querySelectorAll<HTMLInputElement>('input');
    expect([...toggles].map((t) => t.checked)).toEqual([true, true, false]);
    change(toggles[2]!, true);
    await flush();
    expect((await store.getSettings()).categories).toEqual({ 'it-services-vendor': true });
  });

  it('searches names and aliases, and manages "never hide"', async () => {
    expect(entryNames()).toEqual(['Acme Staffing', 'Big Vendor', 'Body Lease', 'Zeta']);
    change(byId('default-search'), 'omega', 'input');
    await flush();
    expect(entryNames()).toEqual(['Zeta']);
    change(byId('default-search'), '', 'input');
    await flush();

    click(document.querySelector('.entry button'));
    await flush();
    expect(document.querySelector('.entry')!.classList.contains('allowed')).toBe(true);
    click(document.querySelector('.entry button'));
    await flush();
    expect((await store.getLists()).allowed).toEqual([]);
  });

  it('saves settings', async () => {
    change(byId('language'), 'pl');
    change(byId('bye-button'), false);
    change(byId('agency-markers'), false);
    const sites = byId('sites').querySelectorAll<HTMLInputElement>('input');
    change(sites[0]!, false);
    await flush();
    expect(await store.getSettings()).toMatchObject({
      language: 'pl',
      showByeButton: false,
      detectAgencyMarkers: false,
      disabledSites: ['justjoinit'],
    });
    expect(byId('version').textContent).toBe('Wersja 9.9.9');
    expect(byId<HTMLSelectElement>('language').value).toBe('pl');
  });

  it('shows the basis in the interface language, falling back to English', async () => {
    const basisOf = (name: string) =>
      [...document.querySelectorAll('.entry')]
        .find((e) => e.querySelector('.name')?.textContent === name)
        ?.querySelector('.basis')?.textContent;
    expect(basisOf('Zeta')).toBe('Basis: Test fixture entry.');
    change(byId('language'), 'pl');
    await flush();
    expect(basisOf('Zeta')).toBe('Podstawa: Wpis testowy.');
    expect(basisOf('Body Lease')).toBe('Podstawa: Test fixture entry.');
  });

  it('exports and imports backups', async () => {
    await store.block('Acme');
    click(byId('export'));
    await flush();
    const [filename, contents] = download.mock.calls[0]!;
    expect(filename).toMatch(/^b2bye-backup-\d{4}-\d{2}-\d{2}\.json$/);

    const input = byId<HTMLInputElement>('import-file');
    const load = async (files: File[]) => {
      Object.defineProperty(input, 'files', { value: files, configurable: true });
      input.dispatchEvent(new Event('change'));
      await flush();
    };
    await store.forget('Acme');
    await load([new File([contents as string], 'b.json')]);
    expect((await store.getLists()).blocked.map((c) => c.name)).toEqual(['Acme']);
    expect(byId('backup-status').textContent).toBe('Backup restored.');

    await load([new File(['{"nope":1}'], 'bad.json')]);
    expect(byId('backup-status').textContent).toBe('That file is not a B2Bye backup.');

    byId('backup-status').textContent = '';
    await load([]);
    expect(byId('backup-status').textContent).toBe('');
  });
});

describe('downloadFile', () => {
  it('downloads through a temporary object URL', () => {
    vi.useFakeTimers();
    const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    downloadFile('a.json', '{}');
    expect(create).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(revoke).toHaveBeenCalledWith('blob:x');
    vi.useRealTimers();
  });
});
