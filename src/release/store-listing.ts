/**
 * Store listing texts (store/listing.json): validation, the addons.mozilla.org API payloads, and
 * the paste-ready reminder for Chrome and Edge, whose APIs cannot edit listings.
 *
 * Not part of the extension bundle: used by scripts/store-listing.ts, which runs on plain Node
 * (type stripping), so this module must stay free of imports and non-erasable syntax.
 */

export const LOCALES = ['en', 'pl'] as const;
export type Locale = (typeof LOCALES)[number];

export interface LocaleListing {
  /** AMO summary (Chrome and Edge show the manifest description instead). */
  readonly summary: string;
  /** Long description, plain text: identical in all three stores. */
  readonly description: string;
  /** Screenshot captions in screenshot order (AMO only). */
  readonly captions: readonly string[];
  readonly edgeSearchTerms: readonly string[];
}

export interface Listing {
  readonly locales: Readonly<Record<Locale, LocaleListing>>;
}

/** AMO locale codes. */
export const AMO_LOCALE: Readonly<Record<Locale, string>> = { en: 'en-US', pl: 'pl' };

export const LIMITS = {
  summary: 250, // AMO
  description: 10_000, // Edge; AMO and Chrome allow more
  edgeTerms: 7,
  websites: 0, // Chrome: a list of supported sites counts as keyword spam
  edgeTermLength: 30,
  edgeWords: 21,
} as const;

/** Every rule the stores enforce, so a bad edit fails in CI instead of in a store. */
/** Domain names in a text, except the project's own GitHub link. */
const websites = (text: string): string[] =>
  [...text.matchAll(/\b[a-z0-9-]+\.(?:pl|it|com|io|eu|net|org|dev)\b/gi)]
    .map(([domain]) => domain)
    .filter((domain) => domain.toLowerCase() !== 'github.com');

export function listingProblems(listing: Listing): string[] {
  const problems: string[] = [];
  const captionCounts = new Set<number>();
  for (const locale of LOCALES) {
    const l = listing.locales[locale];
    const at = (field: string) => `${locale}.${field}`;
    if (!l.summary.trim()) problems.push(`${at('summary')} is empty`);
    if (l.summary.length > LIMITS.summary) {
      problems.push(`${at('summary')} has ${l.summary.length} characters (max ${LIMITS.summary})`);
    }
    if (!l.description.trim()) problems.push(`${at('description')} is empty`);
    const sites = websites(l.description);
    if (sites.length > LIMITS.websites) {
      problems.push(
        `${at('description')} names websites (${sites.join(', ')}): Chrome rejects lists of sites as keyword spam`,
      );
    }
    if (l.description.length > LIMITS.description) {
      problems.push(`${at('description')} is longer than ${LIMITS.description} characters`);
    }
    captionCounts.add(l.captions.length);
    if (l.edgeSearchTerms.length > LIMITS.edgeTerms) {
      problems.push(`${at('edgeSearchTerms')} has more than ${LIMITS.edgeTerms} terms`);
    }
    for (const term of l.edgeSearchTerms) {
      if (term.length > LIMITS.edgeTermLength) {
        problems.push(
          `${at('edgeSearchTerms')}: "${term}" is longer than ${LIMITS.edgeTermLength}`,
        );
      }
    }
    const words = l.edgeSearchTerms.join(' ').split(/\s+/).filter(Boolean).length;
    if (words > LIMITS.edgeWords) {
      problems.push(`${at('edgeSearchTerms')} has ${words} words (max ${LIMITS.edgeWords})`);
    }
  }
  if (captionCounts.size > 1) problems.push('every locale needs the same number of captions');
  return problems;
}

type Translated = Record<string, string>;

const translated = (listing: Listing, pick: (l: LocaleListing) => string): Translated =>
  Object.fromEntries(LOCALES.map((loc) => [AMO_LOCALE[loc], pick(listing.locales[loc])]));

/** Body of `PATCH /api/v5/addons/addon/<guid>/`. */
export function amoAddonPatch(listing: Listing): { summary: Translated; description: Translated } {
  return {
    summary: translated(listing, (l) => l.summary),
    description: translated(listing, (l) => l.description),
  };
}

/** One translated caption per screenshot, in order. */
export function amoCaptions(listing: Listing): Translated[] {
  return listing.locales.en.captions.map((_, i) => translated(listing, (l) => l.captions[i] ?? ''));
}

const fence = (text: string) => `\`\`\`text\n${text}\n\`\`\``;
const LOCALE_NAME: Readonly<Record<Locale, string>> = { en: 'English', pl: 'Polski' };

/**
 * Markdown for the "update Chrome and Edge" issue: only what changed since `before` (everything
 * when `before` is null). Empty when there is nothing to paste.
 */
export function manualStoresIssue(
  before: Listing | null,
  after: Listing,
  imagesChanged: boolean,
): string {
  const sections: string[] = [];
  for (const locale of LOCALES) {
    const was = before?.locales[locale];
    const now = after.locales[locale];
    const parts: string[] = [];
    if (was?.description !== now.description) {
      parts.push(`**Description** (Chrome and Edge)\n\n${fence(now.description)}`);
    }
    if (was?.edgeSearchTerms.join('\n') !== now.edgeSearchTerms.join('\n')) {
      parts.push(
        `**Search terms** (Edge, one per field)\n\n${now.edgeSearchTerms.map(fence).join('\n')}`,
      );
    }
    if (parts.length) sections.push(`## ${LOCALE_NAME[locale]}\n\n${parts.join('\n\n')}`);
  }
  if (imagesChanged) {
    sections.push(
      '## Images\n\nScreenshots or promo images changed: upload `store/<locale>/*.png` and `store/logo-300.png` again.',
    );
  }
  if (!sections.length) return '';
  return [
    'The store texts changed on `main`. Firefox was updated automatically. Chrome and Edge have no API for listings, so paste these in their dashboards, then close this issue.',
    [
      '- Chrome: Developer Dashboard → B2Bye → _Store listing_ (switch the language there) → _Save draft_ → _Submit for review_.',
      '- Edge: Partner Center → B2Bye → _Store listings_ → language → _Save_ → _Publish_.',
      '- Both stores accept one submission at a time: wait for a version still in review.',
    ].join('\n'),
    ...sections,
  ].join('\n\n');
}
