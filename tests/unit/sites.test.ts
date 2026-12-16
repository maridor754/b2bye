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
  linkedin: {
    cards: 10, // includes a "Show all" link and one emptied (off-screen) list item
    offers: [
      {
        company: 'Acme Staffing',
        title: 'Integration Engineer',
        urlIncludes: '/jobs/view/2000000001/',
      },
      { company: 'Product Co', title: 'Kotlin Developer', urlIncludes: '/jobs/view/2000000002/' },
      { company: 'Body Lease', title: 'Platform Engineer', urlIncludes: 'currentJobId=2000000003' },
      {
        company: 'Acme Staffing',
        title: 'Senior Java Developer',
        urlIncludes: '/jobs/view/1000000001',
      },
      { company: 'Product Co', title: 'Rust Engineer', urlIncludes: '/jobs/view/1000000003' },
      { company: 'Body Lease', title: 'QA Engineer', urlIncludes: '/jobs/view/1000000004' },
      { company: 'Product Co', title: 'Data Engineer', urlIncludes: '/jobs/view/1000000006' },
      { company: 'Product Co', title: 'Go Engineer', urlIncludes: '/jobs/view/go-engineer' },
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

describe('linkedin adapter', () => {
  const li = SITES.get('linkedin')!;

  it('hides the wrappers that hold only one card, never a shared list', () => {
    loadFixture('linkedin');
    const [result, , home, , search, , , bare, , guest] = li.findCards(document);
    // Current UI: the item wrapper two levels up, which holds this card only.
    const resultTarget = li.hideTarget(result!);
    expect(resultTarget.contains(result!)).toBe(true);
    expect(resultTarget.textContent?.trim()).toBe(result!.textContent?.trim());
    expect(li.hideTarget(home!).matches('[data-display-contents="true"]')).toBe(true);
    // Older UI.
    expect(li.hideTarget(search!)).toBe(search);
    expect(li.hideTarget(bare!).matches('li.discovery-templates-entity-item')).toBe(true);
    expect(li.hideTarget(guest!).contains(guest!)).toBe(true);
  });

  it('does not climb past the page body', () => {
    const parsed = new DOMParser().parseFromString(
      '<a componentkey="k" href="/jobs/search-results/?currentJobId=1"><div data-display-contents="true"><p><span aria-hidden="true">T</span></p></div><div><p>Acme</p></div></a>',
      'text/html',
    );
    document.body.replaceChildren(...parsed.body.childNodes);
    const [card] = li.findCards(document);
    expect(li.hideTarget(card!)).toBe(card);
  });

  it('never hides a list that holds several cards', () => {
    const html = `<ul><li>
      <div class="job-card-container" data-job-id="1"><div class="artdeco-entity-lockup__subtitle">A</div></div>
      <div class="job-card-container" data-job-id="2"><div class="artdeco-entity-lockup__subtitle">B</div></div>
    </li></ul>`;
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    document.body.replaceChildren(...parsed.body.childNodes);
    const cards = li.findCards(document);
    expect(cards).toHaveLength(2);
    expect(li.hideTarget(cards[0]!)).toBe(cards[0]);
  });

  it('runs on every LinkedIn subdomain, with no automated discovery', () => {
    expect(siteForHost('pl.linkedin.com')?.id).toBe('linkedin');
    expect(li.discoveryUrls).toEqual([]);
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
