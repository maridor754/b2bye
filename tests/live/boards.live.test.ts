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

// Boards without discovery URLs (LinkedIn) are never visited by automation.
const VISITED = SITES.all().filter((s) => s.discoveryUrls.length > 0);

describe.each(VISITED.map((s) => [s.id, s] as const))('%s (live)', (_id, site) => {
  it('finds offers with company names on the first listing page', async (ctx) => {
    const { offers, status, pageTitle, blocked } = await renderOffers(
      browser,
      site,
      site.discoveryUrls[0]!,
    );
    console.log(`${site.id}: HTTP ${status}, "${pageTitle}", ${offers.length} offers`);
    if (blocked) {
      // Bot protection (e.g. Cloudflare) refuses datacenter IPs. That says nothing about our
      // selectors, and getting around it is not our business: skip loudly instead of failing.
      console.log(`::warning title=${site.id} blocked the canary::HTTP ${status}, "${pageTitle}"`);
      ctx.skip(`blocked by the board: HTTP ${status}`);
    }
    expect(offers.length).toBeGreaterThan(5);
    expect(offers.every((o) => o.company.length > 0)).toBe(true);
    expect(offers.filter((o) => o.title).length / offers.length).toBeGreaterThan(0.8);
  });
});
