# Adding a job board

1. Open a listing page on the board and find, with the browser's inspector:
   - the element that wraps a whole offer (**card**),
   - the company name and the offer title inside it,
   - the link to the offer.
     Prefer stable hooks (`data-*` attributes, semantic tags) over generated class names.
2. Create `src/sites/<id>.ts`:

   ```ts
   import { defineSelectorAdapter } from '../core/site-adapter';

   export const exampleBoard = defineSelectorAdapter({
     id: 'exampleboard',
     name: 'example-board.pl',
     hosts: ['example-board.pl'], // subdomains are included
     card: 'article[data-offer]',
     company: ['[data-test="company"]', { selector: 'img.logo', attr: 'alt' }], // first hit wins
     title: ['h3'],
     link: 'a[href*="/offer/"]',
     // optional: hideTarget, buttonHost, buttonPosition (keep clear of the board's own buttons)
     discoveryUrls: ['https://example-board.pl/offers'],
   });
   ```

   Need logic instead of selectors? A field can be a function `(card) => string | null`, and you
   can implement `SiteAdapter` directly.

3. Register it in `src/sites/index.ts`. The manifest's host permissions are generated from the
   registry.
4. Save a trimmed listing page as `tests/fixtures/<id>.html` with **made-up companies**
   (`ACME STAFFING`, `Product Co`), add the board to the table in `tests/unit/sites.test.ts`
   and `tests/e2e/extension.spec.ts`.
5. `npm run check && npm run build && npm run test:e2e`, then `npm run test:live` against the real board.
6. Add the board to the README table.
