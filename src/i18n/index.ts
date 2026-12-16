import { en, type MessageKey, type Messages, type PluralForms } from './locales/en';
import { pl } from './locales/pl';

/**
 * To add a language: create locales/<code>.ts typed as `Messages`, register it here and add
 * public/_locales/<code>/messages.json for the store listing. See docs/TRANSLATING.md.
 */
export const LOCALES = {
  en: { label: 'English', messages: en as Messages },
  pl: { label: 'Polski', messages: pl },
} as const satisfies Record<string, { label: string; messages: Messages }>;

export type Locale = keyof typeof LOCALES;
export type LanguagePreference = Locale | 'auto';
export const FALLBACK_LOCALE: Locale = 'en';

export type Params = Record<string, string | number>;
export type Translate = (key: MessageKey, params?: Params) => string;

export interface Translator {
  readonly locale: Locale;
  readonly t: Translate;
}

export function resolveLocale(
  preference: LanguagePreference,
  browserLanguages: readonly string[],
): Locale {
  if (preference !== 'auto') return preference;
  for (const tag of browserLanguages) {
    const base = tag.toLowerCase().split('-')[0];
    if (base && base in LOCALES) return base as Locale;
  }
  return FALLBACK_LOCALE;
}

const interpolate = (template: string, params: Params) =>
  template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );

/** Picks the plural form for a CLDR category, falling back to `other`. */
export const pluralForm = (forms: PluralForms, category: Intl.LDMLPluralRule): string =>
  forms[category] ?? forms.other;

export function createTranslator(locale: Locale): Translator {
  const messages = LOCALES[locale].messages;
  const plurals = new Intl.PluralRules(locale);
  const t: Translate = (key, params = {}) => {
    const value = messages[key] as string | PluralForms;
    if (typeof value === 'string') return interpolate(value, params);
    return interpolate(pluralForm(value, plurals.select(Number(params.count ?? 0))), params);
  };
  return { locale, t };
}

/**
 * Declarative translation of static markup:
 *   <h2 data-i18n="options.blocked.title"></h2>
 *   <input data-i18n-placeholder="popup.addPlaceholder">
 *   <button data-i18n-title="…" data-i18n-aria-label="…">
 */
const ATTRIBUTE_BINDINGS = {
  'data-i18n-placeholder': 'placeholder',
  'data-i18n-title': 'title',
  'data-i18n-aria-label': 'aria-label',
} as const;

export function applyTranslations(root: ParentNode, t: Translate): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as MessageKey);
  });
  for (const [source, target] of Object.entries(ATTRIBUTE_BINDINGS)) {
    root.querySelectorAll<HTMLElement>(`[${source}]`).forEach((el) => {
      el.setAttribute(target, t(el.getAttribute(source) as MessageKey));
    });
  }
}

export type { MessageKey, Messages };
