import { Window } from 'happy-dom';
import { chromium, type Browser } from 'playwright';
import type { SiteAdapter } from '../../src/core/site-adapter';
import type { OfferData } from '../../src/core/types';

const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';

export const launchBrowser = (): Promise<Browser> => chromium.launch();

/**
 * Renders a live board page in Chromium (scrolling to trigger lazy lists), then runs the
 * extension's own adapter over the markup, parsed inertly: no scripts, no sub-resources.
 */
export async function renderOffers(
  browser: Browser,
  site: SiteAdapter,
  url: string,
): Promise<OfferData[]> {
  const context = await browser.newContext({
    locale: 'pl-PL',
    userAgent: USER_AGENT,
    viewport: { width: 1400, height: 1000 },
  });
  const page = await context.newPage();
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.waitForTimeout(6000);
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, 2500);
      await page.waitForTimeout(1200);
    }
    const window = new Window({
      url,
      settings: {
        disableJavaScriptEvaluation: true,
        disableJavaScriptFileLoading: true,
        disableCSSFileLoading: true,
        disableIframePageLoading: true,
      },
    });
    const parsed = new window.DOMParser().parseFromString(await page.content(), 'text/html');
    const offers = site
      .findCards(parsed as unknown as Document)
      .map((card) => site.extract(card))
      .filter((offer) => offer !== null);
    await window.happyDOM.close();
    return offers;
  } finally {
    await context.close();
  }
}
