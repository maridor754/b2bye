import type { CompanyList } from '../lists';

/**
 * Where company lists come from. The bundled default list is one source; a future
 * "subscribe to a community list URL" feature would be another implementation.
 */
export interface ListSource {
  readonly id: string;
  load(): Promise<CompanyList>;
}
