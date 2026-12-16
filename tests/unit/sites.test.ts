import { hostMatches, matchPatterns } from '../../src/core/site-adapter';
import { SITES, siteForHost } from '../../src/sites';
import { loadFixture } from './helpers';

interface Expectation {
  cards: number;
  offers: { company: string; title: string; urlIncludes: string }[];
}

const EXPECTED: Record<string, Expectation> = {
  justjoinit: {
    cards: 3, // includes one loading skeleton
    offers: [
      {
        company: 'ACME STAFFING',
        title: 'Senior Java Developer',
        urlIncludes: '/job-offer/acme-staffing',
      },
      { company: 'Product Co', title: 'Rust Engineer', urlIncludes: '/job-offer/product-co' },
    ],
  },
  nofluffjobs: {
    cards: 2,
    offers: [
      {
        company: 'ACME STAFFING (Agencja Pracy, nr KRAZ: 1234)',
        title: 'Integration Engineer',
        urlIncludes: '/pl/job/integration-engineer',
      },
      {
        company: 'Product Co',
        title: 'Frontend Developer',
        urlIncludes: '/pl/job/frontend-developer',
      },
    ],
  },
  theprotocol: {
    cards: 2,
    offers: [
      {
        company: 'Body Lease Sp. z o.o.',
        title: 'DevOps Engineer',
        urlIncludes: '/szczegoly/praca/devops',
      },
      { company: 'Product Co', title: 'QA Engineer', urlIncludes: '/szczegoly/praca/qa' },
    ],
  },
  bulldogjob: {
    cards: 2, // the city filter link must not count as an offer
    offers: [
      {
        company: 'Acme Staffing',
        title: 'Senior DevOps/SRE',
        urlIncludes: '/companies/jobs/272998',
      },
      { company: 'Product Co', title: 'Java Developer', urlIncludes: '/companies/jobs/272997' },
    ],
  },
  czyjesteldorado: {
    cards: 2,
    offers: [
      { company: 'Acme Staffing', title: 'Webcon Developer', urlIncludes: '/praca/1001' },
      { company: 'Product Co', title: 'Go Engineer', urlIncludes: '/praca/1002' },
    ],
  },
};

describe.each(SITES.all().map((site) => [site.id, site] as const))('%s adapter', (id, site) => {
  const expected = EXPECTED[id];

  it('has a fixture and expectations', () => {
    expect(expected).toBeDefined();
  });

  it('finds cards and extracts offers', () => {
    loadFixture(id);
    const cards = site.findCards(document);
    expect(cards).toHaveLength(expected!.cards);
    const offers = cards.map((c) => site.extract(c)).filter((o) => o !== null);
    expect(offers).toHaveLength(expected!.offers.length);
    offers.forEach((offer, i) => {
      const want = expected!.offers[i]!;
      expect(offer).toMatchObject({ site: id, company: want.company, title: want.title });
      expect(offer.url).toContain(want.urlIncludes);
    });
  });

  it('resolves itself from its hostnames', () => {
    for (const host of site.hosts) {
      expect(siteForHost(host)?.id).toBe(id);
      expect(siteForHost(`www.${host}`)?.id).toBe(id);
    }
  });
});

describe('site registry', () => {
  it('ignores look-alike hosts', () => {
    expect(hostMatches('notjustjoin.it', ['justjoin.it'])).toBe(false);
    expect(siteForHost('example.com')).toBeUndefined();
  });

  it('builds https-only manifest match patterns', () => {
    const patterns = matchPatterns(SITES.all());
    expect(patterns).toContain('https://justjoin.it/*');
    expect(patterns).toContain('https://*.nofluffjobs.com/*');
    expect(patterns.every((p) => p.startsWith('https://'))).toBe(true);
  });

  it('hides the per-card wrapper on justjoin.it, but never a shared list', () => {
    loadFixture('justjoinit');
    const jj = SITES.get('justjoinit')!;
    const [card, , skeleton] = jj.findCards(document);
    expect(jj.hideTarget(card!).classList.contains('MuiStack-root')).toBe(true);
    expect(jj.hideTarget(skeleton!)).toBe(skeleton);
  });
});
