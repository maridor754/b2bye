import { defineSelectorAdapter, type SiteAdapter } from '../core/site-adapter';

/**
 * LinkedIn ships two UIs at once, so every card shape is listed, outermost first.
 *
 * Current UI (generated class names; only `componentkey`, `role` and links are stable):
 * - search results: `div[role=button][componentkey="job-card-component-ref-<job id>"]`;
 * - jobs home modules: `a[componentkey][href*="currentJobId="]`.
 *
 * Older UI, still served to some accounts:
 * - search and collections: virtualised `li[data-occludable-job-id]`, emptied while off screen
 *   (extract() returns null until it fills again);
 * - jobs home: a bare `.job-card-container`;
 * - signed out (guest) search: `ul.jobs-search__results-list > li`.
 */
const CARD = [
  '[role="button"][componentkey^="job-card-component-ref-"]',
  'a[componentkey][href*="currentJobId="]',
  'li[data-occludable-job-id]',
  '.job-card-container[data-job-id]',
  'ul.jobs-search__results-list > li',
].join(', ');

/** Current UI: the title block is the first `display: contents` wrapper; the company is the
 *  first paragraph right after it ("Acme" or "Acme • Warsaw"). */
const titleBlock = (card: HTMLElement) => card.querySelector('[data-display-contents="true"]');

/** Some layouts put the location after the company: "Acme · Warsaw (Hybrid)". */
const companyOnly = (text: string | null | undefined) => text?.split(/ [·•] /)[0];

const base = defineSelectorAdapter({
  id: 'linkedin',
  name: 'LinkedIn',
  hosts: ['linkedin.com'],
  card: CARD,
  company: [
    (card) => titleBlock(card)?.nextElementSibling?.querySelector('p')?.textContent,
    (card) =>
      companyOnly(
        card.querySelector(
          '.artdeco-entity-lockup__subtitle, .job-card-container__primary-description, .job-card-container__company-name',
        )?.textContent,
      ),
    '.base-search-card__subtitle',
  ],
  // Titles repeat their text for screen readers (with "(Verified job)" added); read the
  // visible copy only.
  title: [
    '[data-display-contents="true"] p > span[aria-hidden="true"]',
    '.job-card-list__title--link strong',
    '.artdeco-entity-lockup__title [aria-hidden="true"]',
    { selector: 'a.job-card-container__link', attr: 'aria-label' },
    '.base-search-card__title',
  ],
  link: 'a[href*="currentJobId="], a.job-card-container__link, a.base-card__full-link, a[href*="/jobs/view/"]',
  // Hide the wrappers that hold only this card, so the list keeps no gap; never a shared list.
  hideTarget: (card) => {
    let target = card;
    for (let depth = 0; depth < 2; depth++) {
      const parent = target.parentElement;
      if (!parent || parent === card.ownerDocument.body) break;
      if (parent.querySelectorAll(CARD).length !== 1) break;
      target = parent;
    }
    return target;
  },
  // Top-right holds LinkedIn's own "more options" and "dismiss job" controls.
  buttonPosition: { bottom: '10px', right: '12px' },
  // No discovery or canary runs here: LinkedIn's terms forbid automated access.
});

const JOB_REF = 'job-card-component-ref-';

/** LinkedIn job lists (current and older UI, signed in and guest). */
export const linkedIn: SiteAdapter = {
  ...base,
  // A card wrapper and a card inside it can both match CARD: keep the outermost.
  findCards: (root) => base.findCards(root).filter((card) => !card.parentElement?.closest(CARD)),
  extract(card) {
    const offer = base.extract(card);
    // Search-result cards are click targets without a link; their key carries the job id.
    const key = card.getAttribute('componentkey');
    if (offer && !offer.url && key?.startsWith(JOB_REF)) {
      return { ...offer, url: `https://www.linkedin.com/jobs/view/${key.slice(JOB_REF.length)}/` };
    }
    return offer;
  },
};
