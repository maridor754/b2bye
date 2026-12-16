/**
 * Site-independent description of a single job offer, as extracted by a {@link SiteAdapter}.
 * Rules only ever see this shape, never the DOM.
 */
export interface OfferData {
  /** Adapter id, e.g. `justjoinit`. */
  readonly site: string;
  /** Company name exactly as the job board shows it. */
  readonly company: string;
  readonly title?: string;
  readonly url?: string;
}

/** What a rule decided for one offer. `keep` wins over `hide` only through rule priority. */
export interface Verdict {
  readonly action: 'hide' | 'keep';
  /** Id of the rule that produced the verdict. */
  readonly ruleId: string;
  /** Human-oriented detail, e.g. the list entry or marker that matched. */
  readonly detail: string;
  /** Category of the matched list entry, if any. */
  readonly category?: string;
}

/** An offer that was hidden on the current page, for the popup and the badge. */
export interface HiddenOffer {
  readonly company: string;
  readonly title?: string;
  readonly verdict: Verdict;
}
