import { fakeBrowser } from 'wxt/testing/fake-browser';
import { removeStrategy } from '../../src/core/actions/hide-strategy';
import { buildRuleSet } from '../../src/core/context';
import { Engine } from '../../src/core/engine';
import { CompanyIndex } from '../../src/core/lists';
import { isMessage } from '../../src/core/messages';
import { normalizeCompany } from '../../src/core/normalize';
import { Registry } from '../../src/core/registry';
import { defineSelectorAdapter, readField } from '../../src/core/site-adapter';
import { bundledDefaultList } from '../../src/core/sources/bundled-source';
import { StateStore } from '../../src/core/state';
import { BrowserStore } from '../../src/core/storage/browser-store';
import { MemoryStore } from '../../src/core/storage/key-value-store';
import { createTranslator, pluralForm, resolveLocale } from '../../src/i18n';
import { SITES } from '../../src/sites';
import { flush, loadFixture, rules, testList } from './helpers';

describe('small building blocks', () => {
  it('registry rejects duplicate ids', () => {
    expect(() => new Registry([{ id: 'a' }, { id: 'a' }])).toThrow('Duplicate registry id: a');
    expect(new Registry([{ id: 'a' }]).get('a')).toEqual({ id: 'a' });
  });

  it('index skips names that normalise to nothing', () => {
    const index = new CompanyIndex([{ name: 'S.A.' }, { name: 'Acme', aliases: ['---'] }]);
    expect(index.find('Acme')).toBeDefined();
    expect(index.find('')).toBeUndefined();
  });

  it('normalises lower-case ł too', () => {
    expect(normalizeCompany('Małe Łąki')).toBe('male laki');
  });

  it('recognises extension messages', () => {
    expect(isMessage({ type: 'b2bye:get-page-state' })).toBe(true);
    for (const value of [null, 'b2bye:x', {}, { type: 1 }, { type: 'other:x' }])
      expect(isMessage(value)).toBe(false);
  });

  it('reveal is a no-op on visible elements', () => {
    const el = document.createElement('div');
    el.style.display = 'flex';
    removeStrategy.reveal(el);
    expect(el.style.display).toBe('flex');
  });

  it('default-list rule switches itself off when every category is off', () => {
    const off = rules({
      categories: { 'staffing-agency': false, 'it-contracting': false },
      detectAgencyMarkers: false,
    });
    expect(off.evaluate({ site: 't', company: 'Acme Staffing' })).toBeUndefined();
  });

  it('loads the bundled list', async () => {
    expect((await bundledDefaultList.load()).id).toBe('b2bye-default');
  });
});

describe('i18n edges', () => {
  it('falls back to English for unknown or empty languages', () => {
    expect(resolveLocale('auto', ['', 'xx'])).toBe('en');
  });

  it('picks "other" when a plural category is missing', () => {
    expect(pluralForm({ other: 'many things' }, 'few')).toBe('many things');
    expect(createTranslator('en').t('options.defaults.entries')).toBe('{count} companies');
    expect(createTranslator('en').t('toast.blocked', {})).toBe('Waved bye to {company}');
  });
});

describe('selector adapters', () => {
  const bare = defineSelectorAdapter({
    id: 'bare',
    name: 'Bare',
    hosts: ['bare.test'],
    card: '.card',
    company: ['.co'],
  });

  it('work without title, link or custom hooks', () => {
    document.body.replaceChildren();
    const card = document.createElement('div');
    card.className = 'card';
    card.append(
      Object.assign(document.createElement('span'), { className: 'co', textContent: ' Acme ' }),
    );
    document.body.append(card);
    expect(bare.extract(card)).toEqual({ site: 'bare', company: 'Acme' });
    expect(bare.hideTarget(card)).toBe(card);
    expect(bare.buttonHost(card)).toBe(card);
    expect(bare.buttonPosition).toEqual({ top: '8px', right: '8px' });
  });

  it('skip links without href and fall back through field sources', () => {
    const withLink = defineSelectorAdapter({
      id: 'l',
      name: 'L',
      hosts: ['l.test'],
      card: 'div',
      company: ['.co'],
      link: 'a',
    });
    const card = document.createElement('div');
    card.append(
      document.createElement('a'),
      Object.assign(document.createElement('b'), { className: 'co', textContent: 'X' }),
    );
    expect(withLink.extract(card)).toEqual({ site: 'l', company: 'X' });
    expect(readField(card, [() => null, { selector: 'a', attr: 'href' }, 'b'])).toBe('X');
  });

  it('justjoin.it mounts the button inside the card body', () => {
    loadFixture('justjoinit');
    const jj = SITES.get('justjoinit')!;
    const [card, , skeleton] = jj.findCards(document);
    expect(jj.buttonHost(card!)!.classList.contains('oc-card')).toBe(true);
    const lone = document.createElement('div');
    lone.className = 'oc-container';
    expect(jj.buttonHost(lone)).toBe(lone);
    expect(jj.hideTarget(lone)).toBe(lone);
    expect(skeleton).toBeDefined();
  });
});

describe('engine edges', () => {
  const adapter = defineSelectorAdapter({
    id: 'e',
    name: 'E',
    hosts: ['e.test'],
    card: '.card',
    company: ['.co'],
    title: ['.title'],
  });
  const card = (company: string, title?: string) => {
    const el = document.createElement('div');
    el.className = 'card';
    el.append(
      Object.assign(document.createElement('span'), { className: 'co', textContent: company }),
    );
    if (title)
      el.append(
        Object.assign(document.createElement('span'), { className: 'title', textContent: title }),
      );
    return el;
  };

  it('works on a sub-tree, without url or title, and forgets removed cards', async () => {
    const root = document.createElement('section');
    document.body.replaceChildren(root);
    const a = card('Acme Staffing', 'Dev');
    const b = card('Acme Staffing');
    root.append(a, b);
    const onChange = vi.fn();
    const engine = new Engine({ adapter, strategy: removeStrategy, root, onChange });
    engine.setRules(rules());
    engine.start();
    expect(engine.hidden).toHaveLength(2);

    a.remove();
    root.append(card('Other'));
    await flush();
    expect(engine.hidden).toHaveLength(1);

    // Two mutation batches before the next frame are scanned once.
    root.append(card(''));
    await Promise.resolve();
    root.append(card('Even more'));
    await Promise.resolve();
    await flush();
    expect(onChange).toHaveBeenCalledTimes(2);
    engine.stop();
    engine.stop();
  });
});

describe('state edges', () => {
  it('allow-listing twice keeps one entry; import repairs odd values', async () => {
    const store = new StateStore(new MemoryStore());
    await store.allow('Acme');
    await store.allow('ACME');
    await store.allow('   ');
    expect((await store.getLists()).allowed).toHaveLength(1);

    await store.importBackup({
      format: 'b2bye-backup',
      version: 1,
      settings: { categories: null },
      lists: { blocked: [{ name: 'A', addedAt: 'soon', site: 'justjoinit' }] },
    });
    expect((await store.getLists()).blocked[0]).toMatchObject({ name: 'A', site: 'justjoinit' });
    expect((await store.getLists()).blocked[0]!.addedAt).toBeGreaterThan(0);
    expect((await store.getSettings()).categories).toEqual({});
    await expect(store.importBackup(null)).rejects.toThrow();
  });

  it('keeps working after a failed mutation and ignores unrelated keys', async () => {
    const kv = new MemoryStore();
    const store = new StateStore(kv);
    const settingsListener = vi.fn();
    const statsListener = vi.fn();
    store.onChange(settingsListener);
    store.onStatsChange(statsListener);
    await kv.set('unrelated', 1);
    expect(settingsListener).not.toHaveBeenCalled();
    expect(statsListener).not.toHaveBeenCalled();
    await expect(store.importBackup({})).rejects.toThrow();
    await store.block('Acme');
    expect((await store.getLists()).blocked).toHaveLength(1);
  });

  it('memory store unsubscribes', async () => {
    const kv = new MemoryStore();
    const listener = vi.fn();
    kv.onChange(listener)();
    await kv.set('a', 1);
    expect(listener).not.toHaveBeenCalled();
    expect(await kv.get('missing')).toBeUndefined();
  });
});

describe('BrowserStore', () => {
  beforeEach(() => fakeBrowser.reset());

  it('reads, writes and reports local changes only', async () => {
    const store = new BrowserStore();
    const listener = vi.fn();
    const unsubscribe = store.onChange(listener);
    await store.set('k', { v: 1 });
    expect(await store.get('k')).toEqual({ v: 1 });
    await fakeBrowser.storage.sync.set({ other: 1 });
    await flush();
    expect(listener.mock.calls).toEqual([[['k']]]);
    unsubscribe();
    await store.set('k', 2);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('buildRuleSet', () => {
  it('returns null when switched off globally or for the site', async () => {
    const store = new StateStore(new MemoryStore());
    const listSource = { id: 't', load: async () => testList };
    expect(await buildRuleSet(store, 'x', { listSource })).not.toBeNull();
    await store.setSiteEnabled('x', false);
    expect(await buildRuleSet(store, 'x', { listSource })).toBeNull();
    await store.updateSettings({ disabledSites: [], enabled: false });
    expect(await buildRuleSet(store, 'x')).toBeNull();
  });
});
