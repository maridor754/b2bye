import { registerBadge, type BadgeApi } from '../../../src/app/badge';
import { queryActiveTabState, type TabsApi } from '../../../src/app/page-state';

function fakeApi(withTextColor = true) {
  let listener: Parameters<BadgeApi['runtime']['onMessage']['addListener']>[0] = () => undefined;
  const api: BadgeApi = {
    action: {
      setBadgeBackgroundColor: vi.fn(async () => undefined),
      setBadgeText: vi.fn(async () => undefined),
      ...(withTextColor ? { setBadgeTextColor: vi.fn(async () => undefined) } : {}),
    },
    runtime: { onMessage: { addListener: (l) => (listener = l) } },
  };
  return {
    api,
    send: (message: unknown, tabId?: number) =>
      listener(message, tabId === undefined ? {} : { tab: { id: tabId } }),
  };
}

describe('registerBadge', () => {
  it('shows the hidden count per tab', () => {
    const { api, send } = fakeApi();
    registerBadge(api);
    expect(api.action.setBadgeTextColor).toHaveBeenCalled();
    send({ type: 'b2bye:page-hidden', count: 7 }, 3);
    send({ type: 'b2bye:page-hidden', count: 0 }, 3);
    send({ type: 'b2bye:page-hidden', count: 5000 }, 4);
    expect(vi.mocked(api.action.setBadgeText).mock.calls).toEqual([
      [{ tabId: 3, text: '7' }],
      [{ tabId: 3, text: '' }],
      [{ tabId: 4, text: '999' }],
    ]);
  });

  it('ignores other messages, messages without a tab and old browsers', () => {
    const { api, send } = fakeApi(false);
    registerBadge(api);
    send({ type: 'b2bye:get-page-state' }, 1);
    send({ type: 'b2bye:page-hidden', count: 1 });
    send('nope', 1);
    expect(api.action.setBadgeText).not.toHaveBeenCalled();
  });
});

describe('queryActiveTabState', () => {
  const tabs = (tab: { id?: number } | undefined, reply: () => Promise<unknown>): TabsApi => ({
    query: async () => (tab ? [tab] : []),
    sendMessage: vi.fn(reply),
  });

  it('returns the content script answer', async () => {
    const state = { siteId: 'x', siteName: 'X', enabled: true, hidden: [] };
    expect(await queryActiveTabState(tabs({ id: 1 }, async () => state))).toBe(state);
  });

  it('returns null without a tab, without an answer or without a content script', async () => {
    expect(await queryActiveTabState(tabs(undefined, async () => ({})))).toBeNull();
    expect(await queryActiveTabState(tabs({}, async () => ({})))).toBeNull();
    expect(await queryActiveTabState(tabs({ id: 1 }, async () => undefined))).toBeNull();
    expect(
      await queryActiveTabState(tabs({ id: 1 }, () => Promise.reject(new Error('x')))),
    ).toBeNull();
  });
});
