import type { OfferData } from './types';

/**
 * Everything B2Bye needs to know about one job board. Adding a board means writing one
 * object that implements this interface (usually via {@link defineSelectorAdapter}) and
 * registering it in src/sites/index.ts.
 */
export interface SiteAdapter {
  /** Stable id used in settings, e.g. `justjoinit`. */
  readonly id: string;
  /** Display name, e.g. `Just Join IT`. */
  readonly name: string;
  /** Hostnames the adapter handles; `www.` and other subdomains match automatically. */
  readonly hosts: readonly string[];
  /** Every offer card currently in the DOM (including ones without data yet). */
  findCards(root: ParentNode): HTMLElement[];
  /** Reads the offer from a card, or `null` while it is still a loading skeleton. */
  extract(card: HTMLElement): OfferData | null;
  /** The element to remove from view; often the card itself, sometimes a list-item wrapper. */
  hideTarget(card: HTMLElement): HTMLElement;
  /** Where the inline "bye" button is mounted; `null` to skip the button for this card. */
  buttonHost(card: HTMLElement): HTMLElement | null;
  /** Corner of the button host used for the "bye" button, so it never covers the board's own controls. */
  readonly buttonPosition: ButtonPosition;
  /** Public listing pages the scheduled discovery job scans for new agencies (see src/discovery). */
  readonly discoveryUrls: readonly string[];
}

/** CSS offsets of the "bye" button inside its host, e.g. `{ bottom: '10px', right: '12px' }`. */
export type ButtonPosition = Partial<Record<'top' | 'right' | 'bottom' | 'left', string>>;

export const DEFAULT_BUTTON_POSITION: ButtonPosition = { top: '8px', right: '8px' };

/** Text from an element, or an attribute of it. Tried in order until one yields text. */
export type FieldSource =
  | string
  | { readonly selector: string; readonly attr: string }
  | ((card: HTMLElement) => string | null | undefined);

export interface SelectorAdapterConfig {
  readonly id: string;
  readonly name: string;
  readonly hosts: readonly string[];
  /** CSS selector matching one card per offer. */
  readonly card: string;
  readonly company: readonly FieldSource[];
  readonly title?: readonly FieldSource[];
  /** Selector of the link to the offer, relative to the card (the card itself if it is an <a>). */
  readonly link?: string;
  /** Climb from the card to the element that should disappear. Defaults to the card. */
  readonly hideTarget?: (card: HTMLElement) => HTMLElement;
  readonly buttonHost?: (card: HTMLElement) => HTMLElement | null;
  readonly buttonPosition?: ButtonPosition;
  readonly discoveryUrls?: readonly string[];
}

const clean = (text: string | null | undefined) => text?.replace(/\s+/g, ' ').trim() ?? '';

export function readField(card: HTMLElement, sources: readonly FieldSource[]): string {
  for (const source of sources) {
    let value: string | null | undefined;
    if (typeof source === 'function') {
      value = source(card);
    } else if (typeof source === 'string') {
      value = card.querySelector(source)?.textContent;
    } else {
      value = card.querySelector(source.selector)?.getAttribute(source.attr);
    }
    const text = clean(value);
    if (text) return text;
  }
  return '';
}

/** Builds a {@link SiteAdapter} from declarative selectors: the common case. */
export function defineSelectorAdapter(config: SelectorAdapterConfig): SiteAdapter {
  return {
    id: config.id,
    name: config.name,
    hosts: config.hosts,
    findCards: (root) => [...root.querySelectorAll<HTMLElement>(config.card)],
    extract(card) {
      const company = readField(card, config.company);
      if (!company) return null;
      const title = config.title ? readField(card, config.title) : '';
      const linkEl = config.link
        ? card.matches(config.link)
          ? card
          : card.querySelector(config.link)
        : null;
      const href = linkEl?.getAttribute('href');
      return {
        site: config.id,
        company,
        ...(title ? { title } : {}),
        ...(href ? { url: new URL(href, card.ownerDocument.baseURI).href } : {}),
      };
    },
    hideTarget: config.hideTarget ?? ((card) => card),
    buttonHost: config.buttonHost ?? ((card) => card),
    buttonPosition: config.buttonPosition ?? DEFAULT_BUTTON_POSITION,
    discoveryUrls: config.discoveryUrls ?? [],
  };
}

/** True when `hostname` is one of `hosts` or a subdomain of one. */
export function hostMatches(hostname: string, hosts: readonly string[]): boolean {
  return hosts.some((h) => hostname === h || hostname.endsWith(`.${h}`));
}

/** Manifest match patterns for a set of adapters. */
export function matchPatterns(adapters: readonly SiteAdapter[]): string[] {
  return adapters.flatMap((a) => a.hosts.flatMap((h) => [`https://${h}/*`, `https://*.${h}/*`]));
}
