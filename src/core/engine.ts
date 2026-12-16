import type { HideStrategy } from './actions/hide-strategy';
import type { RuleSet } from './rules';
import type { SiteAdapter } from './site-adapter';
import type { HiddenOffer, OfferData } from './types';

export interface CardDecorator {
  /** Called for every visible card with extracted data, e.g. to mount the "bye" button. */
  decorate(card: HTMLElement, offer: OfferData): void;
  /** Removes decorations, e.g. when the user turns the button off. */
  clear(root: ParentNode): void;
}

export interface EngineOptions {
  readonly adapter: SiteAdapter;
  readonly strategy: HideStrategy;
  readonly root?: ParentNode;
  readonly decorator?: CardDecorator;
  /** Called after each scan that changed the set of hidden offers. */
  readonly onChange?: (hidden: readonly HiddenOffer[], newlyHidden: number) => void;
}

interface CardState {
  signature: string;
  generation: number;
}

/**
 * Watches the page, asks the adapter for offers, asks the rules for a verdict and applies
 * the hide strategy. Knows nothing about any particular site or rule.
 */
export class Engine {
  readonly #opts: EngineOptions;
  readonly #root: ParentNode;
  #rules: RuleSet | null = null;
  #generation = 0;
  #states = new WeakMap<HTMLElement, CardState>();
  /** Hidden offers on this page, keyed by card element. */
  #hidden = new Map<HTMLElement, HiddenOffer>();
  /** Offers counted towards the lifetime stats, so re-renders are not counted twice. */
  #counted = new Set<string>();
  #observer: MutationObserver | null = null;
  #scheduled = false;

  constructor(options: EngineOptions) {
    this.#opts = options;
    this.#root = options.root ?? document;
  }

  /** Sets (or replaces) the rules and re-evaluates every card. `null` disables hiding. */
  setRules(rules: RuleSet | null): void {
    this.#rules = rules;
    this.#generation++;
    this.scan();
  }

  start(): void {
    this.scan();
    this.#observer = new MutationObserver(() => this.#schedule());
    // Observing the root (a Document is a Node too) catches SPA re-renders and infinite scroll.
    this.#observer.observe(this.#root as Node, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  stop(): void {
    this.#observer?.disconnect();
    this.#observer = null;
  }

  get hidden(): readonly HiddenOffer[] {
    return [...this.#hidden.values()];
  }

  #schedule(): void {
    if (this.#scheduled) return;
    this.#scheduled = true;
    const run = () => {
      this.#scheduled = false;
      this.scan();
    };
    requestAnimationFrame(run);
  }

  /** Synchronously processes every card. Public for tests and for explicit refreshes. */
  scan(): void {
    const { adapter, strategy, decorator } = this.#opts;
    let newlyHidden = 0;
    let changed = false;

    // Drop cards that left the DOM (virtualised lists recycle and discard nodes).
    for (const card of this.#hidden.keys()) {
      if (!card.isConnected) {
        this.#hidden.delete(card);
        changed = true;
      }
    }

    for (const card of adapter.findCards(this.#root)) {
      const offer = adapter.extract(card);
      if (!offer) continue;
      const signature = `${offer.company}\u0000${offer.url ?? offer.title ?? ''}`;
      const state = this.#states.get(card);
      if (state?.signature === signature && state.generation === this.#generation) continue;
      this.#states.set(card, { signature, generation: this.#generation });

      const target = adapter.hideTarget(card);
      const verdict = this.#rules?.evaluate(offer);
      if (verdict?.action === 'hide') {
        strategy.hide(target);
        this.#hidden.set(card, { company: offer.company, title: offer.title, verdict });
        if (!this.#counted.has(signature)) {
          this.#counted.add(signature);
          newlyHidden++;
        }
        changed = true;
      } else {
        if (strategy.isHidden(target)) strategy.reveal(target);
        if (this.#hidden.delete(card)) changed = true;
        decorator?.decorate(card, offer);
      }
    }

    if (changed) {
      this.#opts.onChange?.(this.hidden, newlyHidden);
    }
  }
}
