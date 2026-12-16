# Translating

UI strings live in `src/i18n/locales/`. `en.ts` is the source of truth and defines the
`MessageKey` type; every other locale is typed as `Messages`, so a missing or extra key fails
`npm run compile`.

1. Copy `src/i18n/locales/pl.ts` to `src/i18n/locales/<code>.ts` and translate the values.
   Keep `{placeholders}` as they are.
2. Plurals use [CLDR categories](https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html)
   (`zero`, `one`, `two`, `few`, `many`, `other`); `other` is required.
3. Register it in `LOCALES` in `src/i18n/index.ts` with its native label.
4. Add `public/_locales/<code>/messages.json` with `extName` and `extDescription`
   (the name shown by the browser and stores).
5. Run `npm run check`.

HTML pages mark translatable nodes with `data-i18n`, `data-i18n-placeholder`, `data-i18n-title`
and `data-i18n-aria-label`; `applyTranslations` fills them in.
