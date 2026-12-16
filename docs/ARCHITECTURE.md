# Architecture

B2Bye is a [WXT](https://wxt.dev) Manifest V3 extension. Everything that decides or changes
something is a small interface; browser APIs are injected at the edges so the core is testable
without a browser (unit tests run in happy-dom with 100% coverage).

```text
entrypoints/            thin shells: content.ts, background.ts, popup/, options/
src/app/                apps with injected dependencies (store, runtime, tabs, DOM root)
src/core/               engine, rules, state, storage, adapters' base, UI primitives
src/sites/              one SiteAdapter per job board + registry
src/i18n/               typed messages, plural rules, DOM localisation
src/discovery/          deterministic detectors for the scheduled discovery job
lists/                  default company list (CC BY-NC-SA), schema, ignore list
scripts/                icon rendering, discovery runner, shared live-board renderer
```

## Flow on a job board

```mermaid
sequenceDiagram
  participant P as Board page
  participant E as Engine
  participant A as SiteAdapter
  participant R as RuleSet
  participant H as HideStrategy
  participant S as StateStore
  E->>A: findCards(root)
  A-->>E: cards
  E->>A: extract(card)
  A-->>E: OfferData {company, title, url}
  E->>R: evaluate(offer)
  R-->>E: Verdict hide/keep + reason
  E->>H: apply(adapter.hideTarget(card))
  E->>S: addHidden (lifetime stats)
  P-->>E: MutationObserver (infinite scroll, SPA navigation)
```

## Extension points

| Interface               | File                                  | Responsibility                                                                                                                                       |
| ----------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SiteAdapter`           | `src/core/site-adapter.ts`            | find offer cards, extract company/title/url, choose what to hide and where the button goes. `defineSelectorAdapter` builds one from CSS selectors.   |
| `RuleProvider` → `Rule` | `src/core/rules/rule.ts`              | build a rule from settings and lists; `evaluate(offer)` returns a `Verdict` or `null` (no opinion). Lower `priority` runs first; first verdict wins. |
| `ListSource`            | `src/core/sources/list-source.ts`     | where a company list comes from (bundled JSON today; a remote list could be added).                                                                  |
| `HideStrategy`          | `src/core/actions/hide-strategy.ts`   | how an offer disappears. `removeStrategy` uses `display: none !important` and never detaches nodes (frameworks keep working).                        |
| `CardDecorator`         | `src/core/engine.ts`                  | UI attached to visible cards (the "bye" stamp, in a shadow root).                                                                                    |
| `KeyValueStore`         | `src/core/storage/key-value-store.ts` | persistence: `BrowserStore` (storage.local) or `MemoryStore` (tests).                                                                                |
| `Detector`              | `src/discovery/detectors.ts`          | a deterministic, self-declared signal used by discovery.                                                                                             |
| `Messages`              | `src/i18n/locales/en.ts`              | typed UI strings; a missing key in a locale is a compile error.                                                                                      |

All registries (`SITES`, `RULE_PROVIDERS`, `LOCALES`) are plain modules, so adding one is an
import plus one line.

## State

`StateStore` (`src/core/state.ts`) owns settings, the user's lists (block / never hide) and stats.
All writes go through one internal queue, so two quick clicks can't overwrite each other.
Content scripts subscribe to changes and re-evaluate the page immediately: a company added in the
popup disappears from every open tab.

## Security choices

- No `innerHTML` anywhere (ESLint rule + `no-unsanitized`); DOM is built with `h()`.
- Injected UI lives in shadow roots, so page CSS can't restyle or spoof it.
- Only the `storage` permission and the board hosts. No remote code, no network requests.
- The discovery job parses remote pages in happy-dom with JavaScript and sub-resources disabled.
