import { applyTranslations, createTranslator, LOCALES, resolveLocale } from '../../src/i18n';
import { en } from '../../src/i18n/locales/en';

describe('i18n', () => {
  it('every locale defines every key with the same placeholders', () => {
    const placeholders = (v: unknown) =>
      JSON.stringify(v)
        .match(/\{\w+\}/g)
        ?.sort() ?? [];
    for (const { messages } of Object.values(LOCALES)) {
      expect(Object.keys(messages).sort()).toEqual(Object.keys(en).sort());
      for (const key of Object.keys(en) as (keyof typeof en)[]) {
        expect([...new Set(placeholders(messages[key]))]).toEqual([
          ...new Set(placeholders(en[key])),
        ]);
      }
    }
  });

  it('resolves the language preference', () => {
    expect(resolveLocale('pl', ['en-US'])).toBe('pl');
    expect(resolveLocale('auto', ['pl-PL', 'en'])).toBe('pl');
    expect(resolveLocale('auto', ['de-DE'])).toBe('en');
  });

  it('interpolates and pluralises', () => {
    const { t } = createTranslator('pl');
    expect(t('toast.blocked', { company: 'Acme' })).toBe('Pożegnano: Acme');
    expect(t('options.defaults.entries', { count: 1 })).toBe('1 firma');
    expect(t('options.defaults.entries', { count: 3 })).toBe('3 firmy');
    expect(t('options.defaults.entries', { count: 5 })).toBe('5 firm');
    expect(createTranslator('en').t('options.defaults.entries', { count: 2 })).toBe('2 companies');
  });

  it('translates data-i18n markup', () => {
    document.body.replaceChildren();
    const heading = document.createElement('h1');
    heading.dataset.i18n = 'options.title';
    const input = document.createElement('input');
    input.setAttribute('data-i18n-placeholder', 'popup.addPlaceholder');
    document.body.append(heading, input);
    applyTranslations(document, createTranslator('pl').t);
    expect(heading.textContent).toBe('Ustawienia B2Bye');
    expect(input.placeholder).toBe('Nazwa firmy…');
  });
});
