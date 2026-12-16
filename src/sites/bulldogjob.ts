import { defineSelectorAdapter } from '../core/site-adapter';

/**
 * bulldogjob.pl: Next.js with CSS-module class names (hash suffix changes on deploy),
 * so cards are matched by the offer URL pattern instead: /companies/jobs/<id>-<slug>.
 */
export const bulldogJob = defineSelectorAdapter({
  id: 'bulldogjob',
  name: 'Bulldogjob',
  hosts: ['bulldogjob.pl', 'bulldogjob.com'],
  card: 'a[href*="/companies/jobs/"]:has(h3)',
  company: [
    '[class*="JobListItem_item__title"] .uppercase',
    { selector: '[class*="JobListItem_item__logo"] img', attr: 'alt' },
    { selector: 'img[alt]', attr: 'alt' },
  ],
  title: ['h3'],
  link: 'a[href*="/companies/jobs/"]',
  discoveryUrls: [
    'https://bulldogjob.pl/companies/jobs',
    'https://bulldogjob.pl/companies/jobs/s/page,2',
  ],
});
