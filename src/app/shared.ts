import type { StateStore } from '../core/state';
import { h } from '../core/ui/dom';
import {
  applyTranslations,
  createTranslator,
  LOCALES,
  resolveLocale,
  type Locale,
  type Translator,
} from '../i18n';

/** Loads the language setting, translates static markup and returns the translator. */
export async function localize(
  root: Document,
  store: StateStore,
  languages: readonly string[],
): Promise<Translator> {
  const settings = await store.getSettings();
  const translator = createTranslator(resolveLocale(settings.language, languages));
  root.documentElement.lang = translator.locale;
  applyTranslations(root, translator.t);
  return translator;
}

/** A checkbox that calls `onToggle` with its new state. */
export function checkbox(
  checked: boolean,
  onToggle: (checked: boolean) => unknown,
  label?: string,
): HTMLInputElement {
  const input = h('input', {
    type: 'checkbox',
    'aria-label': label,
    onchange: (event: Event) => void onToggle((event.target as HTMLInputElement).checked),
  });
  input.checked = checked;
  return input;
}

/** EN | PL quick switch. */
export function languageButtons(store: StateStore, current: Locale): HTMLElement[] {
  return (Object.keys(LOCALES) as Locale[]).map((code) =>
    h(
      'button',
      {
        class: 'btn ghost',
        type: 'button',
        'aria-pressed': String(current === code),
        title: LOCALES[code].label,
        onclick: () => store.updateSettings({ language: code }),
      },
      code.toUpperCase(),
    ),
  );
}
