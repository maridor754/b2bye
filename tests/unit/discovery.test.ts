import {
  contractingNameDetector,
  krazDetector,
  staffingNameDetector,
} from '../../src/discovery/detectors';
import {
  discoverCandidates,
  displayName,
  mergeIntoList,
  renderReport,
  slug,
  tableCell,
} from '../../src/discovery/discover';
import { testList } from './helpers';

const none = { entries: [] };

describe('detectors', () => {
  it.each([
    [krazDetector, 'ACME (Agencja Pracy, nr KRAZ: 1)', 'Agencja Pracy'],
    [krazDetector, 'ACME (nr KRAZ: 1)', 'KRAZ'],
    [staffingNameDetector, 'iHunt RECRUITMENT', 'RECRUITMENT'],
    [staffingNameDetector, 'Warsaw HeadHunters', 'HeadHunters'],
    [staffingNameDetector, 'Agencja Rekrutacyjna Plus', 'Rekrutacyjna'],
    [contractingNameDetector, 'Nordic IT Outsourcing Sp. z o.o.', 'Outsourcing'],
    [contractingNameDetector, 'Body Leasing Partners', 'Body Leasing'],
  ])('%#: %s', (detector, name, evidence) => {
    expect(detector.detect(name)).toBe(evidence);
  });

  it.each(['Talent Garden', 'Codetalent', 'Product Co', 'Recruitee Software House'])(
    'ignores "%s"',
    (name) => {
      for (const d of [krazDetector, staffingNameDetector, contractingNameDetector])
        expect(d.detect(name)).toBeNull();
    },
  );
});

describe('displayName / slug', () => {
  it.each([
    ['AVENGA (Agencja Pracy, nr KRAZ: 8448)', 'AVENGA'],
    ['Acme Recruitment Sp. z o.o.', 'Acme Recruitment'],
    ['Acme Staffing SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ', 'Acme Staffing'],
    ['Saturn S.A.', 'Saturn'],
    ['Salsa Recruitment', 'Salsa Recruitment'],
  ])('%s -> %s', (raw, name) => expect(displayName(raw)).toBe(name));

  it('slugs from the normalised name', () =>
    expect(slug('Acme Recruitment Sp. z o.o.')).toBe('acme-recruitment'));
});

describe('discoverCandidates', () => {
  const observations = [
    { site: 'theprotocol', company: 'Zeta Staffing Sp. z o.o.' },
    { site: 'nofluffjobs', company: 'Zeta Staffing' },
    { site: 'nofluffjobs', company: 'Alpha IT Outsourcing' },
    { site: 'nofluffjobs', company: 'Product Co' },
    { site: 'nofluffjobs', company: '...' },
    { site: 'justjoinit', company: 'Acme Staffing (Agencja Pracy, nr KRAZ: 9)' },
    { site: 'justjoinit', company: 'Ignored Recruitment' },
    { site: 'justjoinit', company: 'Big Vendor Recruitment' },
  ];
  const list = {
    ...testList,
    entries: [
      ...testList.entries,
      {
        id: 'big-vendor-recruitment',
        name: 'Other',
        category: 'it-contracting' as const,
        basis: 'x'.repeat(10),
      },
    ],
  };
  const ignored = {
    entries: [{ name: 'Ignored Recruitment', reason: 'Software product, not an agency.' }],
  };

  it('proposes each new self-declared company once, deterministically', () => {
    const run = () => discoverCandidates(observations, list, ignored, '2026-12-16');
    const candidates = run();
    expect(candidates.map((c) => [c.entry.id, c.entry.name, c.entry.category, c.site])).toEqual([
      ['alpha-it-outsourcing', 'Alpha IT Outsourcing', 'it-contracting', 'nofluffjobs'],
      [
        'big-vendor-recruitment-staffing-agency',
        'Big Vendor Recruitment',
        'staffing-agency',
        'justjoinit',
      ],
      ['zeta-staffing', 'Zeta Staffing', 'staffing-agency', 'nofluffjobs'],
    ]);
    expect(candidates[2]!.entry.basis).toBe(
      'Self-declared in the company name shown on nofluffjobs ("Zeta Staffing"); matched "Staffing". Auto-discovered 2026-12-16.',
    );
    expect(candidates[2]!.entry.basisPl).toBe(
      'Wynika z nazwy firmy podanej na nofluffjobs („Zeta Staffing”); dopasowano „Staffing”. Wykryto automatycznie 2026-12-16.',
    );
    expect(run()).toEqual(candidates);
    expect(discoverCandidates([], list, none, '2026-12-16')).toEqual([]);
  });

  it('merges sorted and stamps the version; reports as markdown', () => {
    const candidates = discoverCandidates(observations, list, ignored, '2027-01-05');
    const merged = mergeIntoList(testList, candidates, '2027-01-05');
    expect(merged.version).toBe('2027.1.5');
    const names = merged.entries.map((e) => e.name.toLowerCase());
    expect(names).toEqual([...names].sort());

    const report = renderReport([{ ...candidates[0]!, seenAs: 'A | B' }], {
      nofluffjobs: 28,
      justjoinit: 50,
    });
    expect(report).toContain(
      '| Alpha IT Outsourcing | `it-contracting` | A \\| B | nofluffjobs | contracting-name: Outsourcing |',
    );
    expect(tableCell('a\\|b `c` *d*_e_ [f] <g>\nh')).toBe(
      'a\\\\\\|b \\`c\\` \\*d\\*\\_e\\_ \\[f\\] \\<g\\> h',
    );
    expect(report).toContain('- justjoinit: 50');
  });
});
