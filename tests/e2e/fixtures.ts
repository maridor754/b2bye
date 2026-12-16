import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium, test as base, type BrowserContext, type Page } from '@playwright/test';

const EXTENSION_PATH = resolve('.output/chrome-mv3');

/** Real boards render offer cards as blocks; plain fixtures need the same to get a layout. */
const BOARD_CSS = 'a { display: block; margin: 8px; padding: 16px; border: 1px solid #ccc; }';

/** Wraps a markup fixture in a full page and serves it for every request to the board. */
export async function serveFixture(
  context: BrowserContext,
  origin: string,
  fixture: string,
): Promise<void> {
  const body = readFileSync(resolve('tests/fixtures', `${fixture}.html`), 'utf8');
  await context.route(`${origin}/**`, (route) =>
    route.request().resourceType() === 'document'
      ? route.fulfill({
          contentType: 'text/html; charset=utf-8',
          body: `<!doctype html><html><head><style>${BOARD_CSS}</style></head><body>${body}</body></html>`,
        })
      : route.fulfill({ status: 204, body: '' }),
  );
}

export const test = base.extend<{
  context: BrowserContext;
  extensionId: string;
  openExtensionPage: (path: string) => Promise<Page>;
}>({
  // eslint-disable-next-line no-empty-pattern
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: [`--disable-extensions-except=${EXTENSION_PATH}`, `--load-extension=${EXTENSION_PATH}`],
    });
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    await use(new URL(worker.url()).host);
  },
  openExtensionPage: async ({ context, extensionId }, use) => {
    await use(async (path) => {
      const page = await context.newPage();
      await page.goto(`chrome-extension://${extensionId}/${path}`);
      return page;
    });
  },
});

export const expect = test.expect;
