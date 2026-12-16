import { browser } from 'wxt/browser';
import { queryActiveTabState, type TabsApi } from '../../src/app/page-state';
import { mountPopup } from '../../src/app/popup-app';
import { StateStore } from '../../src/core/state';
import { BrowserStore } from '../../src/core/storage/browser-store';

void mountPopup({
  root: document,
  store: new StateStore(new BrowserStore()),
  languages: navigator.languages,
  getPageState: () => queryActiveTabState(browser.tabs as unknown as TabsApi),
  openOptions: () => void browser.runtime.openOptionsPage(),
});
