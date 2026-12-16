import { isMessage } from '../core/messages';

/** The slice of the extension API the background needs; injectable for tests. */
export interface BadgeApi {
  action: {
    setBadgeBackgroundColor(details: { color: string }): Promise<void>;
    setBadgeTextColor?(details: { color: string }): Promise<void>;
    setBadgeText(details: { tabId: number; text: string }): Promise<void>;
  };
  runtime: {
    onMessage: {
      addListener(listener: (message: unknown, sender: { tab?: { id?: number } }) => void): void;
    };
  };
}

/** Shows the number of hidden offers on the toolbar icon, per tab. */
export function registerBadge(api: BadgeApi): void {
  void api.action.setBadgeBackgroundColor({ color: '#b3261e' });
  void api.action.setBadgeTextColor?.({ color: '#fffaf0' });
  api.runtime.onMessage.addListener((message, sender) => {
    const tabId = sender.tab?.id;
    if (!isMessage(message) || message.type !== 'b2bye:page-hidden' || tabId === undefined) return;
    void api.action.setBadgeText({
      tabId,
      text: message.count > 0 ? String(Math.min(message.count, 999)) : '',
    });
  });
}
