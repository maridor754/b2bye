import type { CardDecorator } from '../engine';
import type { Translate } from '../../i18n';
import type { ButtonPosition } from '../site-adapter';
import type { OfferData } from '../types';
import { h, svgIcon, WAVE_ICON } from './dom';

export const BYE_HOST_TAG = 'b2bye-action';
export const VISIBLE_CLASS = 'b2bye-visible';

const STYLE = `
:host { all: initial; position: absolute; z-index: 2147483000; }
button {
  all: unset; box-sizing: border-box; cursor: pointer;
  display: inline-flex; align-items: center; gap: 4px;
  height: 22px; padding: 0 8px 0 6px; border-radius: 3px;
  font: 600 11px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  letter-spacing: .06em; text-transform: uppercase;
  color: #b3261e; background: #fffaf0; border: 1.5px dashed #b3261e;
  transform: rotate(-3deg); opacity: 0; transition: opacity .15s, transform .15s;
}
:host(.${VISIBLE_CLASS}) button, button:focus-visible { opacity: 1; }
button:hover { background: #b3261e; color: #fffaf0; transform: rotate(0deg); }
button:focus-visible { outline: 2px solid #1b1b1b; outline-offset: 2px; }
@media (hover: none) { button { opacity: .9; } }
`;

/** Events that must never reach the job board's own card handlers. */
const SWALLOWED = [
  'pointerdown',
  'pointerup',
  'mousedown',
  'mouseup',
  'auxclick',
  'touchstart',
  'click',
];

type HostElement = HTMLElement & { b2byeOffer?: OfferData };

export interface ByeButtonOptions {
  readonly t: Translate;
  readonly hostFor: (card: HTMLElement) => HTMLElement | null;
  readonly position: ButtonPosition;
  readonly onBye: (offer: OfferData) => void;
}

/**
 * Mounts a small stamp-like "bye" button on every visible offer card. It lives in a shadow
 * root so the board's CSS cannot restyle it, and it swallows pointer events so the
 * click never reaches the card's own link.
 */
export class ByeButtonDecorator implements CardDecorator {
  enabled = true;

  constructor(private readonly options: ByeButtonOptions) {}

  decorate(card: HTMLElement, offer: OfferData): void {
    if (!this.enabled) return;
    const host = this.options.hostFor(card);
    if (!host) return;
    const existing = host.querySelector<HostElement>(`:scope > ${BYE_HOST_TAG}`);
    if (existing) {
      existing.b2byeOffer = offer;
      return;
    }
    if (['', 'static'].includes(getComputedStyle(host).position)) host.style.position = 'relative';
    host.append(this.#create(host, offer));
  }

  clear(root: ParentNode): void {
    root.querySelectorAll(BYE_HOST_TAG).forEach((el) => el.remove());
  }

  #create(host: HTMLElement, offer: OfferData): HostElement {
    const { t, position, onBye } = this.options;
    const element: HostElement = document.createElement(BYE_HOST_TAG);
    element.b2byeOffer = offer;
    Object.assign(element.style, position);

    const label = t('button.byeTitle', { company: offer.company });
    const shadow = element.attachShadow({ mode: 'open' });
    shadow.append(
      h('style', {}, STYLE),
      h(
        'button',
        { type: 'button', title: label, 'aria-label': label },
        svgIcon(WAVE_ICON, 13),
        t('button.bye'),
      ),
    );

    for (const type of SWALLOWED) {
      element.addEventListener(type, (event) => {
        event.stopPropagation();
        event.stopImmediatePropagation();
        if (type.endsWith('click')) event.preventDefault();
        if (type === 'click') onBye(element.b2byeOffer as OfferData);
      });
    }
    host.addEventListener('mouseenter', () => element.classList.add(VISIBLE_CLASS));
    host.addEventListener('mouseleave', () => element.classList.remove(VISIBLE_CLASS));
    return element;
  }
}
