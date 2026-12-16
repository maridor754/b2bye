/**
 * Scheduled discovery (see .github/workflows/discover.yml).
 *
 *   npx tsx scripts/discover.ts [--dry-run]
 *
 * Renders every adapter's discoveryUrls, extracts offers with the same adapters the extension
 * uses, runs the deterministic detectors (src/discovery) and writes new candidates to
 * lists/default.json plus a pull-request body to lists/discovery-report.md.
 */
import { readFile, writeFile } from 'node:fs/promises';
import type { CompanyList } from '../src/core/lists';
import {
  discoverCandidates,
  mergeIntoList,
  renderReport,
  type IgnoreList,
  type Observation,
} from '../src/discovery/discover';
import { SITES } from '../src/sites';
import { launchBrowser, renderOffers } from './lib/render-board';

const dryRun = process.argv.includes('--dry-run');
const today = new Date().toISOString().slice(0, 10);
const browser = await launchBrowser();
const observations: Observation[] = [];
const scanned: Record<string, number> = {};

for (const site of SITES.all()) {
  scanned[site.id] = 0;
  for (const url of site.discoveryUrls) {
    try {
      const { offers, status, pageTitle, blocked } = await renderOffers(browser, site, url);
      scanned[site.id] = (scanned[site.id] ?? 0) + offers.length;
      observations.push(...offers.map((o) => ({ site: site.id, company: o.company })));
      const note = blocked ? ` [blocked: HTTP ${status}, "${pageTitle}"]` : '';
      if (blocked) console.log(`::warning title=${site.id} blocked discovery::${url}`);
      console.log(`${site.id} ${url}: ${offers.length} offers${note}`);
    } catch (error) {
      console.warn(`${site.id} ${url}: skipped (${(error as Error).message.split('\n')[0]})`);
    }
  }
}
await browser.close();

const list = JSON.parse(await readFile('lists/default.json', 'utf8')) as CompanyList;
const ignored = JSON.parse(await readFile('lists/ignored.json', 'utf8')) as IgnoreList;
const candidates = discoverCandidates(observations, list, ignored, today);

console.log(`\n${candidates.length} new candidate(s):`);
for (const c of candidates) {
  console.log(
    `  + ${c.entry.name} [${c.entry.category}] <- "${c.seenAs}" (${c.site}, ${c.detector})`,
  );
}

if (Object.values(scanned).every((n) => n === 0)) {
  console.error('No offers scanned at all: every board blocked us or every adapter is broken.');
  process.exit(1);
}
if (!dryRun && candidates.length > 0) {
  await writeFile(
    'lists/default.json',
    `${JSON.stringify(mergeIntoList(list, candidates, today), null, 2)}\n`,
  );
  await writeFile('lists/discovery-report.md', renderReport(candidates, scanned));
}
