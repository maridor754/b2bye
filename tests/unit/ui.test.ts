import { BYE_HOST_TAG, ByeButtonDecorator, VISIBLE_CLASS } from '../../src/core/ui/bye-button';
import { h, svgIcon, WAVE_ICON } from '../../src/core/ui/dom';
import { showToast } from '../../src/core/ui/toast';
import { createTranslator } from '../../src/i18n';

const offer = { site: 'test', company: 'Acme' };

describe('h()', () => {
  it('builds elements with attributes, listeners and text children', () => {
    const onclick = vi.fn();
    const el = h(
      'button',
      { id: 'x', 'data-on': true, hidden: false, title: null, tabindex: 3, onclick },
      'a',
      1,
      null,
      false,
      undefined,
      h('b', {}, 'c'),
    );
    expect(el.outerHTML).toBe('<button id="x" data-on="" tabindex="3">a1<b>c</b></button>');
    el.click();
    expect(onclick).toHaveBeenCalled();
  });

  it('never parses text as HTML', () => {
    expect(h('p', {}, '<img src=x onerror=alert(1)>').children).toHaveLength(0);
  });

  it('builds icons', () => {
    const svg = svgIcon(WAVE_ICON);
    expect(svg.getAttribute('width')).toBe('14');
    expect(svg.querySelectorAll('path')).toHaveLength(WAVE_ICON.length);
  });
});

describe('ByeButtonDecorator', () => {
  const t = createTranslator('en').t;
  let card: HTMLElement;
  beforeEach(() => {
    document.body.replaceChildren();
    card = h('a', { href: '/offer' }, h('div', { class: 'host' }));
    document.body.append(card);
  });

  const make = (
    onBye = vi.fn(),
    hostFor = (c: HTMLElement) => c.querySelector<HTMLElement>('.host'),
  ) => new ByeButtonDecorator({ t, hostFor, onBye, position: { bottom: '4px', left: '5px' } });

  it('mounts one positioned button per host and keeps the latest offer', () => {
    const onBye = vi.fn();
    const decorator = make(onBye);
    decorator.decorate(card, offer);
    decorator.decorate(card, { ...offer, company: 'Beta' });
    const hosts = card.querySelectorAll<HTMLElement>(BYE_HOST_TAG);
    expect(hosts).toHaveLength(1);
    expect(hosts[0]!.style.bottom).toBe('4px');
    expect(hosts[0]!.style.left).toBe('5px');
    expect(card.querySelector<HTMLElement>('.host')!.style.position).toBe('relative');
    expect(hosts[0]!.shadowRoot!.querySelector('button')!.getAttribute('aria-label')).toBe(
      'Hide all offers from Acme',
    );

    hosts[0]!.click();
    expect(onBye).toHaveBeenCalledWith({ ...offer, company: 'Beta' });
  });

  it('keeps a host that is already positioned', () => {
    card.querySelector<HTMLElement>('.host')!.style.position = 'absolute';
    make().decorate(card, offer);
    expect(card.querySelector<HTMLElement>('.host')!.style.position).toBe('absolute');
  });

  it('swallows pointer events so the card link never fires', () => {
    const onBye = vi.fn();
    const cardClick = vi.fn();
    card.addEventListener('click', cardClick);
    card.addEventListener('mousedown', cardClick);
    make(onBye).decorate(card, offer);
    const host = card.querySelector(BYE_HOST_TAG)!;

    const mousedown = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    host.dispatchEvent(mousedown);
    expect(mousedown.defaultPrevented).toBe(false);

    const aux = new MouseEvent('auxclick', { bubbles: true, cancelable: true });
    host.dispatchEvent(aux);
    expect(aux.defaultPrevented).toBe(true);
    expect(onBye).not.toHaveBeenCalled();

    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    host.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(onBye).toHaveBeenCalledTimes(1);
    expect(cardClick).not.toHaveBeenCalled();
  });

  it('shows the button while the card is hovered', () => {
    make().decorate(card, offer);
    const hostEl = card.querySelector<HTMLElement>('.host')!;
    const button = card.querySelector(BYE_HOST_TAG)!;
    hostEl.dispatchEvent(new Event('mouseenter'));
    expect(button.classList.contains(VISIBLE_CLASS)).toBe(true);
    hostEl.dispatchEvent(new Event('mouseleave'));
    expect(button.classList.contains(VISIBLE_CLASS)).toBe(false);
  });

  it('does nothing when disabled or when the adapter has no host', () => {
    const disabled = make();
    disabled.enabled = false;
    disabled.decorate(card, offer);
    make(vi.fn(), () => null).decorate(card, offer);
    expect(card.querySelector(BYE_HOST_TAG)).toBeNull();
  });

  it('clears every button', () => {
    const decorator = make();
    decorator.decorate(card, offer);
    decorator.clear(document);
    expect(document.querySelector(BYE_HOST_TAG)).toBeNull();
  });
});

describe('showToast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.runAllTimers();
    vi.useRealTimers();
  });

  const toasts = () => document.querySelectorAll('b2bye-toast');

  it('shows one toast at a time and hides it after a while', () => {
    showToast('first');
    showToast('second');
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0]!.shadowRoot!.textContent).toContain('second');
    vi.advanceTimersByTime(6000);
    expect(toasts()).toHaveLength(0);
  });

  it('runs the action and closes', () => {
    const run = vi.fn();
    showToast('bye', { label: 'Undo', run });
    toasts()[0]!.shadowRoot!.querySelector('button')!.click();
    expect(run).toHaveBeenCalled();
    expect(toasts()).toHaveLength(0);
  });
});
