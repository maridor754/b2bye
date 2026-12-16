import type { CategoryId } from '../core/lists';
import { AGENCY_MARKER } from '../core/rules/agency-marker-rule';

/**
 * A detector flags a company from what the company itself publishes, never from opinions,
 * reviews or heuristics about behaviour. Same input, same output: discovery is deterministic.
 */
export interface Detector {
  readonly id: string;
  readonly category: CategoryId;
  /** Returns the matched evidence (e.g. "KRAZ"), or null. */
  detect(companyName: string): string | null;
}

const regexDetector = (id: string, category: CategoryId, pattern: RegExp): Detector => ({
  id,
  category,
  detect: (name) => pattern.exec(name)?.[0] ?? null,
});

/** "ACME (Agencja Pracy, nr KRAZ: 1234)": a registered employment agency, by its own statement. */
export const krazDetector = regexDetector('kraz-marker', 'staffing-agency', AGENCY_MARKER);

/** The company's own name says it recruits or staffs people: "Acme Recruitment", "XYZ Staffing". */
export const staffingNameDetector = regexDetector(
  'staffing-name',
  'staffing-agency',
  /\b(?:recruit(?:ment|ing)|rekrutacj[aie]|rekrutacyjn\w*|staffing|personnel|headhunt\w*|executive\s+search|talent\s+(?:acquisition|solutions|services))\b/i,
);

/** The company's own name says it sells outsourced engineers: "Acme IT Outsourcing", "Body Leasing Sp. z o.o.". */
export const contractingNameDetector = regexDetector(
  'contracting-name',
  'it-contracting',
  /\b(?:outsourcing|body\s*leasing|staff\s+augmentation|team\s+augmentation|it\s+contractors?)\b/i,
);

export const DETECTORS: readonly Detector[] = [
  krazDetector,
  staffingNameDetector,
  contractingNameDetector,
];
