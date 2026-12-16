import { defineSelectorAdapter } from '../core/site-adapter';

/**
 * czyjesteldorado.pl: an aggregator, so it shows offers from all the other boards too.
 * Cards carry `data-offer-id`; the company follows the lucide "building-2" icon.
 */
export const czyJestEldorado = defineSelectorAdapter({
  id: 'czyjesteldorado',
  name: 'Czy jest Eldorado',
  hosts: ['czyjesteldorado.pl'],
  card: '[data-offer-id]',
  company: [
    (card) =>
      card.querySelector('svg.lucide-building2, svg.lucide-building-2')?.nextElementSibling
        ?.textContent,
    { selector: 'img[alt]', attr: 'alt' },
  ],
  title: ['h3'],
  link: 'a[href*="/praca/"]',
  discoveryUrls: [
    'https://czyjesteldorado.pl/search',
    'https://czyjesteldorado.pl/search?page=2',
    'https://czyjesteldorado.pl/search?page=3',
  ],
});
