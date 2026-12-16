import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { CompanyList } from '../../src/core/lists';
import { RULE_PROVIDERS, RuleSet } from '../../src/core/rules';
import { DEFAULT_SETTINGS, type Settings, type UserLists } from '../../src/core/state';

export function loadFixture(name: string): void {
  const path = resolve(process.cwd(), 'tests/fixtures', `${name}.html`);
  document.body.replaceChildren();
  const parsed = new DOMParser().parseFromString(readFileSync(path, 'utf8'), 'text/html');
  document.body.append(...[...parsed.body.childNodes].map((n) => document.importNode(n, true)));
}

export const testList: CompanyList = {
  id: 'test',
  version: '2026.1.1',
  entries: [
    {
      id: 'acme',
      name: 'Acme Staffing',
      category: 'staffing-agency',
      basis: 'Test fixture entry.',
    },
    { id: 'lease', name: 'Body Lease', category: 'it-contracting', basis: 'Test fixture entry.' },
    { id: 'big', name: 'Big Vendor', category: 'it-services-vendor', basis: 'Test fixture entry.' },
  ],
};

export function rules(
  settings: Partial<Settings> = {},
  userLists: Partial<UserLists> = {},
  defaultList: CompanyList = testList,
): RuleSet {
  return new RuleSet(RULE_PROVIDERS, {
    settings: { ...DEFAULT_SETTINGS, ...settings },
    userLists: { blocked: [], allowed: [], ...userLists },
    defaultList,
  });
}

/** Loads an extension page's markup (e.g. entrypoints/popup/index.html) into the test document. */
export function loadPage(file: string): void {
  // Stylesheets are irrelevant here and happy-dom would try to fetch them.
  const html = readFileSync(resolve(process.cwd(), file), 'utf8').replace(/<link[^>]*>/g, '');
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  document.body.replaceChildren(
    ...[...parsed.body.children]
      .filter((n) => n.tagName !== 'SCRIPT')
      .map((n) => document.importNode(n, true)),
  );
}

/** Lets pending promises and zero-delay timers run. */
export const flush = async (times = 20): Promise<void> => {
  for (let i = 0; i < times; i++) await new Promise((r) => setTimeout(r, 0));
};

export const byId = <T extends HTMLElement = HTMLElement>(id: string): T =>
  document.getElementById(id) as T;

export const click = (el: Element | null | undefined): void => {
  (el as HTMLElement).click();
};

/** Sets an input/checkbox/select value and fires the matching event. */
export function change(
  el: HTMLElement,
  value: string | boolean,
  type: 'change' | 'input' = 'change',
): void {
  if (typeof value === 'boolean') (el as HTMLInputElement).checked = value;
  else (el as HTMLInputElement).value = value;
  el.dispatchEvent(new Event(type, { bubbles: true }));
}

export function submit(form: HTMLElement): void {
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}
