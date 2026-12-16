import { defineSelectorAdapter } from '../core/site-adapter';

/**
 * justjoin.it: React/MUI. Each offer is `.oc-container`; loading skeletons share the
 * class but have no company yet, so extract() returns null for them until they fill in.
 */
export const justJoinIt = defineSelectorAdapter({
  id: 'justjoinit',
  name: 'Just Join IT',
  hosts: ['justjoin.it'],
  card: '.oc-container',
  company: ['.oc-company-meta .oc-meta-text', { selector: 'img.oc-logo-image', attr: 'alt' }],
  title: ['.oc-title', { selector: 'a.offer-card', attr: 'title' }],
  link: 'a.offer-card, a[href*="/job-offer/"]',
  // Each card sits in its own MUI Stack wrapper; hide the wrapper so the list keeps no gap.
  hideTarget: (card) => {
    const wrapper = card.parentElement;
    return wrapper?.matches('.MuiStack-root') && wrapper.childElementCount === 1 ? wrapper : card;
  },
  buttonHost: (card) => card.querySelector<HTMLElement>('.oc-card') ?? card,
  // Top-right holds the board's own "save offer" control.
  buttonPosition: { bottom: '14px', right: '16px' },
  discoveryUrls: [
    'https://justjoin.it/',
    'https://justjoin.it/job-offers/all-locations?orderBy=DESC&sortBy=published',
  ],
});
