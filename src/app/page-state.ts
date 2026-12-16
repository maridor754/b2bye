import type { PageState } from '../core/messages';

export interface TabsApi {
  query(query: { active: true; currentWindow: true }): Promise<{ id?: number }[]>;
  sendMessage(tabId: number, message: unknown): Promise<unknown>;
}

/** Asks the active tab's content script what it hid. `null` on unsupported pages. */
export async function queryActiveTabState(tabs: TabsApi): Promise<PageState | null> {
  const [tab] = await tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return null;
  try {
    return (
      ((await tabs.sendMessage(tab.id, { type: 'b2bye:get-page-state' })) as PageState) ?? null
    );
  } catch {
    return null; // No content script: not a supported board, or the tab predates the install.
  }
}
