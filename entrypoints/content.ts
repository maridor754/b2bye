import { browser } from 'wxt/browser';
import { defineContentScript } from 'wxt/utils/define-content-script';
import { startContentApp, type ContentRuntime } from '../src/app/content-app';
import { matchPatterns } from '../src/core/site-adapter';
import { StateStore } from '../src/core/state';
import { BrowserStore } from '../src/core/storage/browser-store';
import { SITES, siteForHost } from '../src/sites';

export default defineContentScript({
  matches: matchPatterns(SITES.all()),
  runAt: 'document_idle',
  async main(ctx) {
    const adapter = siteForHost(location.hostname);
    if (!adapter) return;
    const dispose = await startContentApp({
      adapter,
      store: new StateStore(new BrowserStore()),
      runtime: browser.runtime as unknown as ContentRuntime,
      languages: navigator.languages,
    });
    ctx.onInvalidated(dispose);
  },
});
