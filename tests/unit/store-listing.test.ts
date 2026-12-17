import { readFileSync } from 'node:fs';
import {
  amoAddonPatch,
  amoCaptions,
  listingProblems,
  manualStoresIssue,
  type Listing,
  type LocaleListing,
} from '../../src/release/store-listing';

const real = JSON.parse(readFileSync('store/listing.json', 'utf8')) as Listing;

const locale = (over: Partial<LocaleListing> = {}): LocaleListing => ({
  summary: 'Hide middlemen.',
  description: 'Long text.',
  captions: ['One', 'Two'],
  edgeSearchTerms: ['jobs', 'body leasing'],
  ...over,
});
const listing = (en: Partial<LocaleListing> = {}, pl: Partial<LocaleListing> = {}): Listing => ({
  locales: { en: locale(en), pl: locale({ summary: 'Ukryj.', description: 'Opis.', ...pl }) },
});

describe('store listing', () => {
  it('store/listing.json meets every store limit', () => {
    expect(listingProblems(real)).toEqual([]);
  });

  it('rejects lists of websites in descriptions, except the GitHub link', () => {
    const problems = listingProblems(
      listing({
        description:
          'Works on justjoin.it and nofluffjobs.com. Code: https://github.com/maridor754/b2bye',
      }),
    );
    expect(problems).toEqual([
      'en.description names websites (justjoin.it, nofluffjobs.com): Chrome rejects lists of sites as keyword spam',
    ]);
  });

  it('reports every broken limit', () => {
    const problems = listingProblems(
      listing(
        {
          summary: 'x'.repeat(251),
          description: 'y'.repeat(10_001),
          edgeSearchTerms: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
        },
        {
          summary: ' ',
          description: '',
          captions: ['Jeden'],
          edgeSearchTerms: [
            'x'.repeat(31),
            'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twentyone twentytwo',
          ],
        },
      ),
    );
    expect(problems).toEqual([
      'en.summary has 251 characters (max 250)',
      'en.description is longer than 10000 characters',
      'en.edgeSearchTerms has more than 7 terms',
      'pl.summary is empty',
      'pl.description is empty',
      `pl.edgeSearchTerms: "${'x'.repeat(31)}" is longer than 30`,
      expect.stringContaining('pl.edgeSearchTerms: "one two'),
      'pl.edgeSearchTerms has 23 words (max 21)',
      'every locale needs the same number of captions',
    ]);
  });

  it('builds the AMO payloads with AMO locale codes', () => {
    expect(amoAddonPatch(listing())).toEqual({
      summary: { 'en-US': 'Hide middlemen.', pl: 'Ukryj.' },
      description: { 'en-US': 'Long text.', pl: 'Opis.' },
    });
    expect(amoCaptions(listing({}, { captions: ['Jeden'] }))).toEqual([
      { 'en-US': 'One', pl: 'Jeden' },
      { 'en-US': 'Two', pl: '' },
    ]);
  });

  it('lists only what changed for Chrome and Edge', () => {
    const before = listing();
    expect(manualStoresIssue(before, listing(), false)).toBe('');

    const changed = manualStoresIssue(
      before,
      listing({ description: 'New text.' }, { edgeSearchTerms: ['praca'] }),
      false,
    );
    expect(changed).toContain(
      '## English\n\n**Description** (Chrome and Edge)\n\n```text\nNew text.\n```',
    );
    expect(changed).not.toContain('Long text.');
    expect(changed).toContain(
      '## Polski\n\n**Search terms** (Edge, one per field)\n\n```text\npraca\n```',
    );
    expect(changed).not.toContain('## Images');
  });

  it('lists everything without a previous version, and flags new images', () => {
    const all = manualStoresIssue(null, listing(), true);
    expect(all).toContain('Long text.');
    expect(all).toContain('Opis.');
    expect(all).toContain('```text\nbody leasing\n```');
    expect(all).toContain('## Images');
    expect(manualStoresIssue(listing(), listing(), true)).toContain('## Images');
  });
});
