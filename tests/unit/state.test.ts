import { DEFAULT_SETTINGS, StateStore } from '../../src/core/state';
import { MemoryStore } from '../../src/core/storage/key-value-store';

describe('StateStore', () => {
  let store: StateStore;
  beforeEach(() => {
    store = new StateStore(new MemoryStore());
  });

  it('returns defaults on a fresh install', async () => {
    expect(await store.getSettings()).toEqual(DEFAULT_SETTINGS);
    expect(await store.getLists()).toEqual({ blocked: [], allowed: [] });
  });

  it('blocks a company once, regardless of spelling', async () => {
    await store.block('Acme Sp. z o.o.', 'justjoinit');
    await store.block('ACME');
    const { blocked } = await store.getLists();
    expect(blocked).toHaveLength(1);
    expect(blocked[0]).toMatchObject({ name: 'Acme Sp. z o.o.', site: 'justjoinit' });
  });

  it('moves a company between block and allow lists', async () => {
    await store.block('Acme');
    await store.allow('acme');
    expect(await store.getLists()).toMatchObject({ blocked: [], allowed: [{ name: 'acme' }] });
    await store.block('Acme');
    expect(await store.getLists()).toMatchObject({ blocked: [{ name: 'Acme' }], allowed: [] });
    await store.forget('ACME');
    expect(await store.getLists()).toEqual({ blocked: [], allowed: [] });
  });

  it('ignores empty names', async () => {
    await store.block('  ');
    expect((await store.getLists()).blocked).toHaveLength(0);
  });

  it('round-trips a backup', async () => {
    await store.block('Acme');
    await store.updateSettings({ language: 'pl' });
    const backup = await store.exportBackup();

    const other = new StateStore(new MemoryStore());
    await other.importBackup(JSON.parse(JSON.stringify(backup)));
    expect(await other.getLists()).toEqual(await store.getLists());
    expect((await other.getSettings()).language).toBe('pl');
  });

  it('rejects foreign files and cleans malformed entries', async () => {
    await expect(store.importBackup({ hello: 'world' })).rejects.toThrow();
    await store.importBackup({
      format: 'b2bye-backup',
      version: 1,
      settings: { categories: { bogus: true, 'it-contracting': false } },
      lists: { blocked: [{ name: 'Ok' }, { name: '' }, 42], allowed: 'nope' },
    });
    expect((await store.getLists()).blocked.map((c) => c.name)).toEqual(['Ok']);
    expect((await store.getSettings()).categories).toEqual({ 'it-contracting': false });
  });

  it('counts hidden offers', async () => {
    await store.addHidden(3);
    await store.addHidden(0);
    await store.addHidden(2);
    expect(await store.getStats()).toEqual({ totalHidden: 5 });
  });
});
