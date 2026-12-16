import type { Browser } from 'playwright';
import { launchBrowser, renderOffers } from '../../scripts/lib/render-board';
import { SITES } from '../../src/sites';

/**
 * Live canary (npm run test:live, scheduled in CI). Network-dependent on purpose: it tells us
 * when a job board changed its markup and an adapter needs new selectors.
 */
let browser: Browser;
beforeAll(async () => {
  browser = await launchBrowser();
});
afterAll(() => browser.close());

describe.each(SITES.all().map((s) => [s.id, s] as const))('%s (live)', (_id, site) => {
  it('finds offers with company names on the first listing page', async () => {
    const { offers, status, pageTitle, blocked } = await renderOffers(
      browser,
      site,
      site.discoveryUrls[0]!,
    );
    console.log(`${site.id}: HTTP ${status}, "${pageTitle}", ${offers.length} offers`);
    expect(blocked, `blocked by the board (HTTP ${status}, "${pageTitle}")`).toBe(false);
    expect(offers.length).toBeGreaterThan(5);
    expect(offers.every((o) => o.company.length > 0)).toBe(true);
    expect(offers.filter((o) => o.title).length / offers.length).toBeGreaterThan(0.8);
  });
});
