import { browser } from 'wxt/browser';
import { downloadFile, mountOptions } from '../../src/app/options-app';
import { bundledDefaultList } from '../../src/core/sources/bundled-source';
import { StateStore } from '../../src/core/state';
import { BrowserStore } from '../../src/core/storage/browser-store';

void mountOptions({
  root: document,
  store: new StateStore(new BrowserStore()),
  languages: navigator.languages,
  defaultList: await bundledDefaultList.load(),
  version: browser.runtime.getManifest().version,
  download: downloadFile,
});
