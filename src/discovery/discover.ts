import { CompanyIndex, type CompanyList, type ListEntry } from '../core/lists';
import { normalizeCompany } from '../core/normalize';
import { DETECTORS, type Detector } from './detectors';

/** One company name as seen on one board. */
export interface Observation {
  readonly site: string;
  readonly company: string;
}

/** Companies maintainers reviewed and decided not to list; discovery never proposes them again. */
export interface IgnoreList {
  readonly entries: readonly { readonly name: string; readonly reason: string }[];
}

export interface Candidate {
  readonly entry: ListEntry;
  readonly detector: string;
  readonly evidence: string;
  readonly seenAs: string;
  readonly site: string;
}

/** "AVENGA (Agencja Pracy, nr KRAZ: 8448)" -> "AVENGA"; "Acme Sp. z o.o." -> "Acme". */
export function displayName(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, ' ')
    .replace(
      /[\s,]+(?:sp\.?\s*z\s*o\.?\s*o\.?|sp[oó][lł]ka\s+z\s+ograniczon[aą]\s+odpowiedzialno[sś]ci[aą]|s\.?\s*a\.?|sp\.?\s*k\.?|sp\.?\s*j\.?)(?=[\s,]|$)/giu,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim();
}

export const slug = (name: string): string => normalizeCompany(name).replace(/ /g, '-');

/**
 * Turns raw observations into new list entries. Pure and deterministic: the same observations,
 * list and ignore list always give the same candidates, in the same order.
 */
export function discoverCandidates(
  observations: readonly Observation[],
  list: CompanyList,
  ignored: IgnoreList,
  today: string,
  detectors: readonly Detector[] = DETECTORS,
): Candidate[] {
  const known = new CompanyIndex([...list.entries, ...ignored.entries]);
  const takenIds = new Set(list.entries.map((e) => e.id));
  const found = new Map<string, Candidate>();

  const sorted = [...observations].sort(
    (a, b) => a.site.localeCompare(b.site) || a.company.localeCompare(b.company),
  );
  for (const { site, company } of sorted) {
    const key = normalizeCompany(company);
    if (!key || found.has(key) || known.find(company)) continue;
    for (const detector of detectors) {
      const evidence = detector.detect(company);
      if (!evidence) continue;
      const name = displayName(company);
      const id = takenIds.has(slug(name)) ? `${slug(name)}-${detector.category}` : slug(name);
      takenIds.add(id);
      found.set(key, {
        entry: {
          id,
          name,
          category: detector.category,
          basis: `Self-declared in the company name shown on ${site} ("${company}"); matched "${evidence}". Auto-discovered ${today}.`,
          basisPl: `Wynika z nazwy firmy podanej na ${site} („${company}”); dopasowano „${evidence}”. Wykryto automatycznie ${today}.`,
        },
        detector: detector.id,
        evidence,
        seenAs: company,
        site,
      });
      break;
    }
  }
  return [...found.values()].sort((a, b) =>
    a.entry.name.toLowerCase().localeCompare(b.entry.name.toLowerCase()),
  );
}

/** Adds candidates to the list, keeps entries sorted by name and stamps the version with `today`. */
export function mergeIntoList(
  list: CompanyList,
  candidates: readonly Candidate[],
  today: string,
): CompanyList {
  const entries = [...list.entries, ...candidates.map((c) => c.entry)].sort((a, b) =>
    a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1,
  );
  return { ...list, version: today.replace(/-0?/g, '.'), entries };
}

/** Markdown body for the pull request that proposes the candidates. */
/** Makes scraped text safe inside a markdown table cell: no breaking pipes, escapes or newlines. */
export const tableCell = (text: string): string =>
  text.replace(/[\\|`*_[\]<>]/g, '\\$&').replace(/\s+/g, ' ');

export function renderReport(
  candidates: readonly Candidate[],
  scanned: Record<string, number>,
): string {
  const lines = [
    '## Discovered companies',
    '',
    'Found by the scheduled discovery job from **what the companies publish about themselves** (a KRAZ',
    'registration or a staffing / outsourcing keyword in their own name). Please review every row:',
    'merge what is right, and move false positives to `lists/ignored.json` so they are never proposed again.',
    '',
    '| Company | Category | Seen as | Board | Signal |',
    '| --- | --- | --- | --- | --- |',
    ...candidates.map(
      (c) =>
        `| ${tableCell(c.entry.name)} | \`${c.entry.category}\` | ${tableCell(c.seenAs)} | ${c.site} | ${c.detector}: ${tableCell(c.evidence)} |`,
    ),
    '',
    '### Offers scanned',
    '',
    ...Object.entries(scanned).map(([site, count]) => `- ${site}: ${count}`),
  ];
  return `${lines.join('\n')}\n`;
}
