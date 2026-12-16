/**
 * Renders store listing images from the real built extension:
 *
 *   npm run build && npx tsx scripts/store-assets.ts
 *
 * Output (store/): logo-300.png, promo-small.png (440x280), promo-large.png (1400x560) and
 * <locale>/screenshot-<n>.png (1280x800) for every UI language. All companies are fictional
 * (store/demo-board.html); no real company or job board appears in the images.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, type BrowserContext, type Page } from 'playwright';
import type { browser } from 'wxt/browser';

/** Code passed to page.evaluate() runs inside extension pages, where `chrome` is the WebExtension API. */
declare const chrome: typeof browser;

const EXTENSION = resolve('.output/chrome-mv3');
const BOARD = 'https://theprotocol.it/demo';
const SIZE = { width: 1280, height: 800 };
/** Captured smaller than the canvas so the board stays readable next to the caption. */
const BOARD_SIZE = { width: 940, height: 760 };
const NOW = Date.UTC(2026, 11, 1);

type Locale = 'en' | 'pl';
const CAPTIONS: Record<Locale, [string, string][]> = {
  en: [
    [
      'Wave bye to middlemen',
      'Hover an offer and press “bye”: every offer from that company disappears, on every board.',
    ],
    [
      'A receipt of what was hidden',
      'See which companies were removed from this page, and how many offers you skipped so far.',
    ],
    [
      'Your lists, your rules',
      'Add companies on the fly. Keep the ones you like visible, whatever the lists say.',
    ],
    [
      'A transparent default list',
      'Curated by public criteria, in categories you can switch off one by one.',
    ],
  ],
  pl: [
    [
      'Pomachaj pośrednikom',
      'Najedź na ofertę i kliknij „bye”: znikną wszystkie oferty tej firmy, na każdym portalu.',
    ],
    [
      'Paragon z tego, co ukryte',
      'Zobacz, które firmy zniknęły z tej strony i ile ofert już pominąłeś.',
    ],
    [
      'Twoje listy, Twoje zasady',
      'Dodawaj firmy na bieżąco. Te, które lubisz, zostaw zawsze widoczne.',
    ],
    [
      'Przejrzysta lista domyślna',
      'Tworzona według jawnych kryteriów, w kategoriach, które wyłączysz jednym kliknięciem.',
    ],
  ],
};
const TAGLINE: Record<Locale, string> = {
  en: 'Wave bye to body leasing on Polish IT job boards',
  pl: 'Pomachaj body leasingowi na polskich portalach IT',
};

const company = (name: string, days: number) => ({
  name,
  addedAt: NOW - days * 864e5,
  site: 'theprotocol',
});

const png = async (path: string) =>
  `data:image/png;base64,${(await readFile(path)).toString('base64')}`;

async function seed(context: BrowserContext, extensionId: string, language: Locale) {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/options.html`);
  await page.evaluate(
    (state) => chrome.storage.local.clear().then(() => chrome.storage.local.set(state)),
    {
      settings: { language },
      userLists: {
        blocked: [company('Northwind Staffing', 3), company('Contoso Body Lease', 9)],
        allowed: [company('Kestrel Games', 1)],
      },
      stats: { totalHidden: 1337 },
    },
  );
  await page.close();
}

/** Puts a screenshot on the receipt-paper canvas with a caption on the left. */
async function compose(page: Page, shot: string, [title, text]: [string, string], out: string) {
  await page.setViewportSize(SIZE);
  await page.setContent(`<!doctype html><style>
    body{margin:0;width:1280px;height:800px;display:grid;grid-template-columns:400px 1fr;background:#fbf7ee;
      font-family:'Ubuntu Sans',Ubuntu,'DejaVu Sans',sans-serif;color:#1b1b1b;overflow:hidden}
    .cap{padding:72px 40px 0 56px;display:flex;flex-direction:column;gap:22px}
    .eyebrow{font:600 14px 'Ubuntu Mono','DejaVu Sans Mono',monospace;letter-spacing:.18em;color:#b3261e;text-transform:uppercase}
    h1{font-size:44px;line-height:1.08;margin:0;letter-spacing:-.01em}
    p{font-size:21px;line-height:1.45;margin:0;color:#5b564d}
    .cut{border:0;border-top:2px dashed #cfc5b0;width:100%;margin:8px 0}
    .shot{align-self:center;justify-self:start;margin-right:48px;border-radius:12px;overflow:hidden;
      box-shadow:0 24px 60px rgba(60,40,10,.22),0 0 0 1px rgba(60,40,10,.08);max-width:820px;max-height:704px}
    .shot img{display:block;max-width:820px;max-height:704px}
  </style><div class="cap"><div class="eyebrow">B2Bye</div><h1>${title}</h1><hr class="cut"><p>${text}</p></div>
  <div class="shot"><img src="${shot}"></div>`);
  await page.screenshot({ path: out });
}

async function brand(
  page: Page,
  size: { width: number; height: number },
  locale: Locale,
  out: string,
) {
  const icon = await readFile('assets/icon.svg', 'utf8');
  const big = size.width > 1000;
  await page.setViewportSize(size);
  await page.setContent(`<!doctype html><style>
    body{margin:0;width:${size.width}px;height:${size.height}px;display:flex;align-items:center;justify-content:center;
      gap:${big ? 56 : 22}px;background:#fbf7ee;font-family:'Ubuntu Sans',Ubuntu,sans-serif;color:#1b1b1b;overflow:hidden;
      border-top:${big ? 14 : 8}px solid #b3261e;box-sizing:border-box}
    svg{width:${big ? 300 : 120}px;height:${big ? 300 : 120}px;flex:none}
    h1{font-size:${big ? 120 : 52}px;margin:0;letter-spacing:-.02em}
    p{font-size:${big ? 36 : 17}px;margin:${big ? 8 : 4}px 0 0;color:#5b564d;max-width:${big ? 820 : 230}px;line-height:1.3}
  </style>${icon}<div><h1>B2Bye</h1><p>${TAGLINE[locale]}</p></div>`);
  await page.screenshot({ path: out });
}

const context = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  viewport: SIZE,
  deviceScaleFactor: 1,
  args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
});
const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
const extensionId = new URL(worker.url()).host;
const demo = await readFile('store/demo-board.html', 'utf8');
await context.route('https://theprotocol.it/**', (route) =>
  route.request().resourceType() === 'document'
    ? route.fulfill({ contentType: 'text/html; charset=utf-8', body: demo })
    : route.fulfill({ status: 204, body: '' }),
);
const tmp = resolve('.output/store-tmp');
await mkdir(tmp, { recursive: true });
const canvas = await context.newPage();

for (const locale of ['en', 'pl'] as const) {
  const dir = `store/${locale}`;
  await mkdir(dir, { recursive: true });
  await seed(context, extensionId, locale);

  // 1. The "bye" stamp, right after waving bye to one company.
  const board = await context.newPage();
  await board.setViewportSize(BOARD_SIZE);
  await board.goto(BOARD);
  await board
    .locator('a[data-test="list-item-offer"]')
    .filter({ hasText: 'Contoso' })
    .waitFor({ state: 'hidden' });
  // Undo the seeded Northwind block so the shot can show the click that hides it.
  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options.html`);
  await options.evaluate(() =>
    chrome.storage.local.get('userLists').then((stored) => {
      const lists = stored.userLists as { blocked: { name: string }[]; allowed: unknown[] };
      return chrome.storage.local.set({
        userLists: {
          ...lists,
          blocked: lists.blocked.filter((c) => c.name !== 'Northwind Staffing'),
        },
      });
    }),
  );
  await options.close();
  const northwind = board
    .locator('a[data-test="list-item-offer"]')
    .filter({ hasText: 'Northwind' })
    .first();
  await northwind.waitFor();
  await northwind.hover();
  await northwind.locator('b2bye-action').click();
  await board.locator('b2bye-toast').waitFor();
  await board.locator('a[data-test="list-item-offer"]').filter({ hasText: 'Orbit Health' }).hover();
  await board.waitForTimeout(400);
  await board.screenshot({ path: `${tmp}/board.png` });
  await compose(
    canvas,
    await png(`${tmp}/board.png`),
    CAPTIONS[locale][0]!,
    `${dir}/screenshot-1.png`,
  );

  // 2. The popup "receipt" for the demo board.
  const popup = await context.newPage();
  await popup.setViewportSize({ width: 360, height: 600 });
  await board.bringToFront();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  // The popup asks the active tab (here: itself) for its state. Point it at the demo board tab,
  // then nudge storage so the popup re-renders.
  await popup.evaluate(async () => {
    // Without the `tabs` permission URLs are hidden; the board is the tab opened just before this one.
    const query = chrome.tabs.query.bind(chrome.tabs);
    const self = (await chrome.tabs.getCurrent())!.id!;
    const board = (await query({}))
      .filter((tab) => tab.id! < self)
      .sort((a, b) => b.id! - a.id!)[0]!;
    chrome.tabs.query = (async () => [board]) as unknown as typeof chrome.tabs.query;
    const { settings } = await chrome.storage.local.get('settings');
    await chrome.storage.local.set({
      settings: { ...(settings as object), screenshotRun: Date.now() },
    });
  });
  await popup.waitForTimeout(800);
  await popup.locator('body').screenshot({ path: `${tmp}/popup.png` });
  await popup.close();
  await board.mouse.move(5, 790);
  await board
    .locator('b2bye-toast')
    .waitFor({ state: 'detached', timeout: 10_000 })
    .catch(() => {});
  await board.waitForTimeout(500);
  await board.screenshot({ path: `${tmp}/board-plain.png` });
  await canvas.setViewportSize(BOARD_SIZE);
  await canvas.setContent(`<style>body{margin:0;position:relative;width:${BOARD_SIZE.width}px;height:${BOARD_SIZE.height}px}
    .bg{position:absolute;inset:0;filter:saturate(.85)}
    .pop{position:absolute;top:14px;right:24px;box-shadow:0 18px 50px rgba(0,0,0,.28);border-radius:10px;overflow:hidden;border:1px solid #cfc5b0}
    .pop img{display:block}</style>
    <img class="bg" src="${await png(`${tmp}/board-plain.png`)}"><div class="pop"><img src="${await png(`${tmp}/popup.png`)}"></div>`);
  await canvas.screenshot({ path: `${tmp}/popup-on-board.png` });
  await compose(
    canvas,
    await png(`${tmp}/popup-on-board.png`),
    CAPTIONS[locale][1]!,
    `${dir}/screenshot-2.png`,
  );
  await board.close();

  // 3. and 4. The options page: user lists, then the default list.
  const settings = await context.newPage();
  await settings.setViewportSize({ width: 1000, height: 860 });
  await settings.goto(`chrome-extension://${extensionId}/options.html#lists`);
  await settings.waitForTimeout(500);
  // Real companies from the default list stay out of marketing images: crop above the entries.
  const listsBox = (await settings.locator('#lists').boundingBox())!;
  await settings.screenshot({
    path: `${tmp}/lists.png`,
    clip: { x: 0, y: 0, width: 1000, height: listsBox.y + listsBox.height + 24 },
  });
  await compose(
    canvas,
    await png(`${tmp}/lists.png`),
    CAPTIONS[locale][2]!,
    `${dir}/screenshot-3.png`,
  );
  await settings.locator('#defaults').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await settings.waitForTimeout(300);
  const searchBox = (await settings.locator('#default-search').boundingBox())!;
  await settings.screenshot({
    path: `${tmp}/defaults.png`,
    clip: { x: 0, y: 0, width: 1000, height: searchBox.y + searchBox.height + 6 },
  });
  await compose(
    canvas,
    await png(`${tmp}/defaults.png`),
    CAPTIONS[locale][3]!,
    `${dir}/screenshot-4.png`,
  );
  await settings.close();

  await brand(canvas, { width: 440, height: 280 }, locale, `${dir}/promo-small.png`);
  await brand(canvas, { width: 1400, height: 560 }, locale, `${dir}/promo-large.png`);
  console.log(`${dir}: done`);
}

const icon = await readFile('assets/icon.svg', 'utf8');
await canvas.setViewportSize({ width: 300, height: 300 });
await canvas.setContent(
  `<style>html,body{margin:0;background:transparent}svg{width:300px;height:300px;display:block}</style>${icon}`,
);
await canvas.screenshot({ path: 'store/logo-300.png', omitBackground: true });
await writeFile(`${tmp}/.done`, '');
await context.close();
