import { defineSelectorAdapter } from '../core/site-adapter';

/**
 * nofluffjobs.com: Angular. Cards are `<a nfj-postings-item>`; the company sits in the span
 * after the "job_offer" icon. Some agencies append "(Agencja Pracy, nr KRAZ: …)".
 */
export const noFluffJobs = defineSelectorAdapter({
  id: 'nofluffjobs',
  name: 'No Fluff Jobs',
  hosts: ['nofluffjobs.com'],
  card: 'a[nfj-postings-item], a.posting-list-item',
  company: [
    'inline-icon[commonicon="job_offer"] + span',
    '[data-cy="company name on the job offer listing"]',
  ],
  title: ['[data-cy="title position on the job offer listing"]'],
  link: 'a[href*="/job/"]',
  discoveryUrls: [
    'https://nofluffjobs.com/pl',
    'https://nofluffjobs.com/pl?page=2',
    'https://nofluffjobs.com/pl?page=3',
  ],
});
