import { HIDDEN_ATTR, removeStrategy } from '../../src/core/actions/hide-strategy';
import { Engine, type CardDecorator } from '../../src/core/engine';
import { SITES } from '../../src/sites';
import { loadFixture, rules } from './helpers';

const visibleCompanies = () =>
  [...document.querySelectorAll<HTMLElement>('[data-test="list-item-offer"]')]
    .filter((el) => !el.hasAttribute(HIDDEN_ATTR))
    .map((el) => el.querySelector('[data-test="text-employerName"]')?.textContent);

describe('Engine', () => {
  const adapter = SITES.get('theprotocol')!;

  beforeEach(() => loadFixture('theprotocol'));

  it('hides matching offers completely and reports them', () => {
    const onChange = vi.fn();
    const engine = new Engine({ adapter, strategy: removeStrategy, onChange });
    engine.setRules(rules());

    expect(visibleCompanies()).toEqual(['Product Co']);
    const hidden = document.querySelector<HTMLElement>(`[${HIDDEN_ATTR}]`)!;
    expect(hidden.style.getPropertyValue('display')).toBe('none');
    expect(engine.hidden).toEqual([
      expect.objectContaining({
        company: 'Body Lease Sp. z o.o.',
        verdict: expect.objectContaining({ ruleId: 'default-list' }),
      }),
    ]);
    expect(onChange).toHaveBeenLastCalledWith(engine.hidden, 1);
  });

  it('reveals offers again when rules change or are switched off', () => {
    const engine = new Engine({ adapter, strategy: removeStrategy });
    engine.setRules(rules());
    expect(visibleCompanies()).toEqual(['Product Co']);

    engine.setRules(rules({}, { allowed: [{ name: 'Body Lease', addedAt: 0 }] }));
    expect(visibleCompanies()).toEqual(['Body Lease Sp. z o.o.', 'Product Co']);

    engine.setRules(rules({}, { blocked: [{ name: 'Product Co', addedAt: 0 }] }));
    expect(visibleCompanies()).toEqual([]);

    engine.setRules(null);
    expect(visibleCompanies()).toHaveLength(2);
    expect(engine.hidden).toEqual([]);
  });

  it('decorates visible offers only and counts each offer once', () => {
    const decorate = vi.fn();
    const decorator: CardDecorator = { decorate, clear: vi.fn() };
    const onChange = vi.fn();
    const engine = new Engine({ adapter, strategy: removeStrategy, decorator, onChange });
    engine.setRules(rules());
    expect(decorate).toHaveBeenCalledTimes(1);
    expect(decorate.mock.calls[0]![1]).toMatchObject({ company: 'Product Co' });

    engine.setRules(rules()); // same verdicts, new generation
    const newlyHidden = onChange.mock.calls.map((call) => call[1]);
    expect(newlyHidden.reduce((a, b) => a + b, 0)).toBe(1);
  });

  it('re-evaluates recycled cards whose content changed', async () => {
    const engine = new Engine({ adapter, strategy: removeStrategy });
    engine.setRules(rules());
    engine.start();
    const product = [...document.querySelectorAll('[data-test="text-employerName"]')].find(
      (el) => el.textContent === 'Product Co',
    )!;
    product.textContent = 'Acme Staffing';
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(visibleCompanies()).toEqual([]);
    engine.stop();
  });
});
