import { defineSelectorAdapter, type SiteAdapter } from '../core/site-adapter';

/**
 * Every shape a LinkedIn job card comes in, outermost first:
 * - signed in, search and collections: a virtualised `li[data-occludable-job-id]` that LinkedIn
 *   empties while it is off screen (extract() returns null until it fills again);
 * - signed in, jobs home and other modules: a bare `.job-card-container`;
 * - signed out (guest) search: `ul.jobs-search__results-list > li`.
 */
const CARD = [
  'li[data-occludable-job-id]',
  '.job-card-container[data-job-id]',
  'ul.jobs-search__results-list > li',
].join(', ');

/** Some layouts put the location after the company: "Acme · Warsaw (Hybrid)". */
const companyOnly = (text: string | null | undefined) => text?.split(' · ')[0];

const base = defineSelectorAdapter({
  id: 'linkedin',
  name: 'LinkedIn',
  hosts: ['linkedin.com'],
  card: CARD,
  company: [
    (card) =>
      companyOnly(
        card.querySelector(
          '.artdeco-entity-lockup__subtitle, .job-card-container__primary-description, .job-card-container__company-name',
        )?.textContent,
      ),
    '.base-search-card__subtitle',
  ],
  // The title link repeats its text in a visually hidden span; read the visible copy only.
  title: [
    '.job-card-list__title--link strong',
    '.artdeco-entity-lockup__title [aria-hidden="true"]',
    { selector: 'a.job-card-container__link', attr: 'aria-label' },
    '.base-search-card__title',
  ],
  link: 'a.job-card-container__link, a.base-card__full-link, a[href*="/jobs/view/"]',
  // A bare card sits in its own list item; hide that so the list keeps no gap.
  hideTarget: (card) => {
    if (card.matches('li')) return card;
    const item = card.parentElement?.closest('li');
    return item?.querySelectorAll(CARD).length === 1 ? item : card;
  },
  // Top-right holds LinkedIn's own "dismiss job" control.
  buttonPosition: { bottom: '10px', right: '12px' },
  // No discovery or canary runs here: LinkedIn's terms forbid automated access.
});

/** LinkedIn (signed in and guest job lists). */
export const linkedIn: SiteAdapter = {
  ...base,
  // A card wrapper and the card inside it both match CARD: keep the outermost.
  findCards: (root) => base.findCards(root).filter((card) => !card.parentElement?.closest(CARD)),
};
