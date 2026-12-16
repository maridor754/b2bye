import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const LOCALES_DIR = resolve(process.cwd(), 'public/_locales');
const locales = readdirSync(LOCALES_DIR);

type Messages = Record<string, { message: string }>;
const read = (locale: string): Messages =>
  JSON.parse(readFileSync(resolve(LOCALES_DIR, locale, 'messages.json'), 'utf8')) as Messages;

// Limits enforced by Chrome Web Store and Edge Add-ons on manifest fields (Firefox is laxer,
// so web-ext lint does not catch these).
const LIMITS = { extName: 75, extDescription: 132 };

describe('manifest _locales', () => {
  it('has a matching UI locale for every manifest locale', () => {
    expect(locales.sort()).toEqual(['en', 'pl']);
  });

  it.each(locales)('%s: name and description fit store limits', (locale) => {
    const messages = read(locale);
    for (const [key, max] of Object.entries(LIMITS)) {
      const text = messages[key]?.message ?? '';
      expect(text.length, `${locale}.${key}: "${text}"`).toBeGreaterThan(0);
      expect(
        text.length,
        `${locale}.${key} is ${text.length} > ${max} characters`,
      ).toBeLessThanOrEqual(max);
    }
  });
});
