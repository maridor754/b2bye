import { fakeBrowser } from 'wxt/testing/fake-browser';
import { flush } from './helpers';

vi.mock('../../src/app/badge', () => ({ registerBadge: vi.fn() }));
vi.mock('../../src/app/content-app', () => ({
  startContentApp: vi.fn(async () => () => undefined),
}));
vi.mock('../../src/app/popup-app', () => ({ mountPopup: vi.fn(async () => undefined) }));
vi.mock('../../src/app/options-app', () => ({
  mountOptions: vi.fn(async () => undefined),
  downloadFile: vi.fn(),
}));

const setURL = (url: string) =>
  (window as unknown as { happyDOM: { setURL(u: string): void } }).happyDOM.setURL(url);

const { registerBadge } = await import('../../src/app/badge');
const { startContentApp } = await import('../../src/app/content-app');
const { mountPopup } = await import('../../src/app/popup-app');
const { mountOptions } = await import('../../src/app/options-app');

describe('entrypoints wire the app modules to the browser', () => {
  beforeEach(() => fakeBrowser.reset());

  it('background registers the badge', async () => {
    const background = (await import('../../entrypoints/background')).default;
    background.main();
    expect(registerBadge).toHaveBeenCalledWith(fakeBrowser);
  });

  it('content script starts only on supported boards', async () => {
    const script = (await import('../../entrypoints/content')).default;
    expect(script.matches).toContain('https://justjoin.it/*');
    const ctx = { onInvalidated: vi.fn() };

    await script.main(ctx as never);
    expect(startContentApp).not.toHaveBeenCalled();

    setURL('https://justjoin.it/job-offers');
    await script.main(ctx as never);
    expect(startContentApp).toHaveBeenCalledWith(
      expect.objectContaining({ adapter: expect.objectContaining({ id: 'justjoinit' }) }),
    );
    expect(ctx.onInvalidated).toHaveBeenCalledWith(expect.any(Function));
    setURL('http://localhost:3000/');
  });

  it('popup mounts with the active tab and the options page opener', async () => {
    const openOptionsPage = vi.spyOn(fakeBrowser.runtime, 'openOptionsPage').mockResolvedValue();
    vi.spyOn(fakeBrowser.tabs, 'query').mockResolvedValue([] as never);
    await import('../../entrypoints/popup/main');
    const deps = vi.mocked(mountPopup).mock.calls[0]![0];
    expect(await deps.getPageState()).toBeNull();
    deps.openOptions();
    expect(openOptionsPage).toHaveBeenCalled();
  });

  it('options page mounts with the bundled list and manifest version', async () => {
    vi.spyOn(fakeBrowser.runtime, 'getManifest').mockReturnValue({ version: '1.2.3' } as never);
    await import('../../entrypoints/options/main');
    await flush();
    expect(mountOptions).toHaveBeenCalledWith(
      expect.objectContaining({
        version: '1.2.3',
        defaultList: expect.objectContaining({ id: 'b2bye-default' }),
      }),
    );
  });
});
