import { isCategoryEnabled } from '../state';
import type { RuleProvider } from './rule';

/**
 * Polish employment agencies must be registered in KRAZ (Krajowy Rejestr Agencji Zatrudnienia)
 * and many boards show the registration in the company name, e.g.
 * "ACME (Agencja Pracy, nr KRAZ: 1234)". That is an objective, self-declared marker.
 */
export const AGENCY_MARKER =
  /\bKRAZ\b|agencj[ai]\s+(?:pracy|zatrudnienia)|agencja\s+pracy\s+tymczasowej/i;

export const agencyMarkerRule: RuleProvider = {
  id: 'agency-marker',
  priority: 30,
  create({ settings }) {
    if (!settings.detectAgencyMarkers || !isCategoryEnabled(settings, 'staffing-agency')) {
      return null;
    }
    return {
      id: 'agency-marker',
      evaluate(offer) {
        const match = AGENCY_MARKER.exec(offer.company);
        return match
          ? {
              action: 'hide',
              ruleId: 'agency-marker',
              detail: match[0],
              category: 'staffing-agency',
            }
          : undefined;
      },
    };
  },
};
