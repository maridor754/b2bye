import { Registry } from '../core/registry';
import { hostMatches, type SiteAdapter } from '../core/site-adapter';
import { bulldogJob } from './bulldogjob';
import { czyJestEldorado } from './czyjesteldorado';
import { justJoinIt } from './justjoinit';
import { noFluffJobs } from './nofluffjobs';
import { theProtocol } from './theprotocol';

/** Every supported job board. Add a new adapter here; see docs/ADDING_A_SITE.md. */
export const SITES = new Registry<SiteAdapter>([
  justJoinIt,
  noFluffJobs,
  theProtocol,
  bulldogJob,
  czyJestEldorado,
]);

export function siteForHost(hostname: string): SiteAdapter | undefined {
  return SITES.all().find((site) => hostMatches(hostname, site.hosts));
}
