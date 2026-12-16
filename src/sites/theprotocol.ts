import { defineSelectorAdapter } from '../core/site-adapter';

/** theprotocol.it: stable `data-test` attributes on cards and fields. */
export const theProtocol = defineSelectorAdapter({
  id: 'theprotocol',
  name: 'theprotocol.it',
  hosts: ['theprotocol.it'],
  card: 'a[data-test="list-item-offer"]',
  company: ['[data-test="text-employerName"]'],
  title: ['[data-test="text-jobTitle"]'],
  link: 'a[data-test="list-item-offer"]',
  // Top-right holds the board's own "save offer" control.
  buttonPosition: { bottom: '10px', right: '14px' },
  discoveryUrls: [
    'https://theprotocol.it/filtry/praca',
    'https://theprotocol.it/filtry/praca?pageNumber=2',
    'https://theprotocol.it/filtry/praca?pageNumber=3',
  ],
});
