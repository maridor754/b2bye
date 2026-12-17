/**
 * Property-based tests (fast-check): instead of a few hand-picked examples, each property runs
 * against hundreds of generated inputs, and a failure is shrunk to the smallest one. Company names
 * and PR titles come from outside (job boards, contributors), so these check the rules that must
 * hold for any input, not just the spellings we have seen.
 */
import fc from 'fast-check';
import { normalizeCompany } from '../../src/core/normalize';
import { CompanyIndex } from '../../src/core/lists';
import { tableCell } from '../../src/discovery/discover';
import {
  bumpFor,
  latestVersion,
  nextVersion,
  parseTitle,
  planRelease,
  TYPES,
} from '../../src/release/version';

/** Letters job boards really use, plus punctuation that shows up in company names. */
const NAME_CHARS = [
  ...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  ...'ąćęłńóśźżĄĆĘŁŃÓŚŹŻäöüéèÄÖÜÉ',
  ...' .,-&()/|_\'"!+:',
];
const anyName = fc.string({ unit: fc.constantFrom(...NAME_CHARS), maxLength: 40 });
const brand = fc.stringMatching(/^[A-Za-z][A-Za-z0-9]{2,12}(?: [A-Za-z0-9]{3,12}){0,2}$/);
const SUFFIXES = [
  'Sp. z o.o.',
  'sp. z o.o.',
  'SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ',
  'S.A.',
  'Sp. k.',
  'Polska',
  'Poland Sp. z o.o.',
  'GmbH',
  'Ltd',
  '(Agencja Pracy, nr KRAZ: 8448)',
];

describe('normalizeCompany, for any input', () => {
  it('never throws and gives lowercase words split by single spaces', () => {
    fc.assert(
      fc.property(fc.string(), (raw) => {
        expect(normalizeCompany(raw)).toMatch(/^(?:[a-z0-9]+(?: [a-z0-9]+)*)?$/);
      }),
    );
  });

  it('is idempotent: a key normalises to itself', () => {
    fc.assert(
      fc.property(anyName, (raw) => {
        const key = normalizeCompany(raw);
        expect(normalizeCompany(key)).toBe(key);
      }),
    );
  });

  it('ignores case and Polish diacritics', () => {
    fc.assert(
      fc.property(anyName, (raw) => {
        const plain = raw
          .replace(/[łŁ]/g, 'l')
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '');
        expect(normalizeCompany(raw.toUpperCase())).toBe(normalizeCompany(raw));
        expect(normalizeCompany(plain)).toBe(normalizeCompany(raw));
      }),
    );
  });

  it('ignores legal forms, country words and remarks after the brand', () => {
    fc.assert(
      fc.property(brand, fc.constantFrom(...SUFFIXES), (name, suffix) => {
        expect(normalizeCompany(`${name} ${suffix}`)).toBe(normalizeCompany(name));
      }),
    );
  });
});

describe('CompanyIndex, for any list entry', () => {
  it('finds the entry by its name and aliases, however the board spells them', () => {
    fc.assert(
      fc.property(
        brand,
        fc.array(brand, { maxLength: 2 }),
        fc.constantFrom(...SUFFIXES),
        (name, aliases, suffix) => {
          fc.pre(normalizeCompany(name) !== '');
          const entry = { name, aliases };
          const index = new CompanyIndex([entry]);
          for (const spelling of [name, ...aliases]) {
            expect(index.find(spelling.toUpperCase())).toBe(entry);
            expect(index.find(`${spelling} ${suffix}`)).toBe(entry);
          }
        },
      ),
    );
  });
});

describe('tableCell, for any scraped text', () => {
  it('leaves nothing that can break a markdown table row', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary' }), (text) => {
        const cell = tableCell(text);
        // Drop every escape pair; what is left must hold no special character or line break.
        expect(cell.replace(/\\[\s\S]/g, '')).not.toMatch(/[\\|`*_[\]<>\n\r]/);
      }),
    );
  });
});

const type = fc.constantFrom(...Object.keys(TYPES));
const scope = fc.option(fc.stringMatching(/^[\w./-]{1,15}$/), { nil: undefined });
const description = fc.stringMatching(/^\S(?:[^\n\r]{0,40}\S)?$/);

describe('release planning, for any PR title', () => {
  it('parseTitle never throws and accepts only known types', () => {
    fc.assert(
      fc.property(fc.string(), (title) => {
        const parsed = parseTitle(title);
        if (parsed) expect(Object.keys(TYPES)).toContain(parsed.type);
      }),
    );
  });

  it('rejects words outside the type list, including object property names', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.stringMatching(/^[a-z0-9]{1,15}$/),
          fc.constantFrom(...Object.getOwnPropertyNames(Object.prototype)),
        ),
        description,
        (word, text) => {
          fc.pre(!Object.keys(TYPES).includes(word));
          expect(parseTitle(`${word}: ${text}`)).toBeNull();
        },
      ),
    );
  });

  it('reads back every part of a well-formed title', () => {
    fc.assert(
      fc.property(type, scope, fc.boolean(), description, (t, s, breaking, text) => {
        const title = `${t}${s === undefined ? '' : `(${s})`}${breaking ? '!' : ''}: ${text}`;
        expect(parseTitle(title)).toEqual({
          type: t,
          ...(s === undefined ? {} : { scope: s }),
          breaking,
          description: text,
        });
      }),
    );
  });

  it('releases the merged PR exactly as its title says, always to a higher version', () => {
    const tag = fc.tuple(fc.nat(30), fc.nat(30), fc.nat(30)).map(([a, b, c]) => `v${a}.${b}.${c}`);
    fc.assert(
      fc.property(
        type,
        fc.boolean(),
        description,
        fc.nat(9999),
        fc.array(tag),
        (t, breaking, text, pr, tags) => {
          const title = `${t}${breaking ? '!' : ''}: ${text}`;
          const plan = planRelease(`${title} (#${pr})`, tags);
          const bump = bumpFor({ type: t, breaking, description: text });
          expect(plan.release).toBe(bump !== null);
          if (!plan.release) return;
          expect(plan.bump).toBe(bump);
          const current = latestVersion(tags);
          expect(plan.version).toBe(nextVersion(current, plan.bump));
          expect(compare(plan.version, current)).toBeGreaterThan(0);
          for (const t of tags) expect(compare(current, t.slice(1))).toBeGreaterThanOrEqual(0);
        },
      ),
    );
  });
});

function compare(a: string, b: string): number {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) if (x![i] !== y![i]) return x![i]! - y![i]!;
  return 0;
}
