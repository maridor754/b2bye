/**
 * How a matched offer disappears. Swap the strategy to change behaviour site-wide
 * (e.g. a future "dim" or "collapse with reason" mode) without touching rules or adapters.
 */
export interface HideStrategy {
  readonly id: string;
  hide(element: HTMLElement): void;
  reveal(element: HTMLElement): void;
  isHidden(element: HTMLElement): boolean;
}

export const HIDDEN_ATTR = 'data-b2bye-hidden';

/**
 * Removes the offer from view completely. The node stays in the DOM (display: none) because
 * React/Angular/Next own these lists: detaching their nodes breaks re-renders and scrolling.
 */
export const removeStrategy: HideStrategy = {
  id: 'remove',
  hide(element) {
    element.setAttribute(HIDDEN_ATTR, '');
    element.style.setProperty('display', 'none', 'important');
  },
  reveal(element) {
    if (!element.hasAttribute(HIDDEN_ATTR)) return;
    element.removeAttribute(HIDDEN_ATTR);
    element.style.removeProperty('display');
  },
  isHidden: (element) => element.hasAttribute(HIDDEN_ATTR),
};
