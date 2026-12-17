<p align="center">
  <img src="public/icon/128.png" width="96" alt="B2Bye logo: a red rubber stamp with a waving hand">
</p>

<h1 align="center">B2Bye</h1>

<p align="center"><b>Wave bye to middlemen on job boards.</b><br>
A browser extension that removes offers from body-leasing firms, IT contracting brokers and
staffing agencies, so you only see companies that hire for themselves.</p>

<p align="center">
  <a href="https://github.com/maridor754/b2bye/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/maridor754/b2bye/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/maridor754/b2bye/actions/workflows/codeql.yml"><img alt="CodeQL" src="https://github.com/maridor754/b2bye/actions/workflows/codeql.yml/badge.svg"></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/maridor754/b2bye"><img alt="OpenSSF Scorecard" src="https://api.scorecard.dev/projects/github.com/maridor754/b2bye/badge"></a>
  <img alt="Coverage 100%" src="https://img.shields.io/badge/coverage-100%25-2f6b3a">
  <img alt="Licence: PolyForm Noncommercial" src="https://img.shields.io/badge/licence-PolyForm%20NC-b3261e">
  <a href="https://github.com/sponsors/maridor754"><img alt="Sponsor" src="https://img.shields.io/badge/sponsor-%E2%99%A5-b3261e"></a>
</p>

```text
  ┌──────────────────────────────────────────┐
  │  B2BYE · RECEIPT          justjoin.it    │
  │  ......................................  │
  │  hidden offers ..................... 21  │
  │  companies .......................... 6  │
  │    Example Staffing .............. ×7    │
  │    Sample Body Lease ............. ×5    │
  │    Demo Contractors .............. ×4    │
  │  ......................................  │
  │  waved bye, all time ............ 1 337  │
  └──────────────────────────────────────────┘
```

## Supported boards

| Board                                            | Notes                                                           |
| ------------------------------------------------ | --------------------------------------------------------------- |
| [justjoin.it](https://justjoin.it)               |                                                                 |
| [nofluffjobs.com](https://nofluffjobs.com)       | also detects "Agencja Pracy, nr KRAZ" in company names          |
| [theprotocol.it](https://theprotocol.it)         |                                                                 |
| [bulldogjob.pl](https://bulldogjob.pl)           |                                                                 |
| [czyjesteldorado.pl](https://czyjesteldorado.pl) | aggregator: covers offers from many other boards                |
| [LinkedIn](https://www.linkedin.com/jobs/)       | job lists, signed in or not; no automated checks run against it |

Want another board? It is one small file, see [docs/ADDING_A_SITE.md](docs/ADDING_A_SITE.md).

## What it does

- **Removes offers completely.** No greyed-out cards, no "hidden" placeholders, no gaps.
- **"bye" on every card.** Hover an offer and press the little stamp to hide every offer from
  that company, on every board. An _Undo_ toast appears for a few seconds.
- **A curated default list** in three switchable categories: staffing agencies, IT contracting /
  body leasing, and (off by default) large IT services vendors. See [the list policy](lists/README.md).
- **KRAZ detection.** Agencies that state their employment-agency registration in their name are
  hidden even if nobody listed them yet.
- **Never hide.** Disagree with the list? One click keeps a company visible forever.
- **English and Polish UI**, English by default, switchable in the popup.
- **Private by design.** No accounts, no analytics, no network requests. Permissions: `storage`
  plus the five boards above. Backup/restore your lists as JSON. [Privacy policy](PRIVACY.md).

## Install

| Browser                       | How                                                                                                                                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Firefox                       | [Firefox Add-ons](https://addons.mozilla.org/) listing (coming soon) or the signed `.xpi` from [Releases](https://github.com/maridor754/b2bye/releases)                                           |
| Edge                          | [Edge Add-ons](https://microsoftedge.microsoft.com/addons) listing (coming soon)                                                                                                                  |
| Chrome, Brave, Opera, Vivaldi | Download `b2bye-<version>-chrome.zip` from [Releases](https://github.com/maridor754/b2bye/releases), unzip, open `chrome://extensions`, enable _Developer mode_, _Load unpacked_, pick the folder |

Every release zip has a SHA-256 checksum and a [build provenance attestation](https://docs.github.com/en/actions/security-guides/using-artifact-attestations-to-establish-provenance-for-builds):
`gh attestation verify b2bye-<version>-chrome.zip --repo maridor754/b2bye`.

## How it decides

```mermaid
flowchart LR
  A[Board page] -->|SiteAdapter| B[Offer: company, title, url]
  B --> C{RuleSet}
  C -->|0 never hide| K[keep]
  C -->|10 your list| H[remove]
  C -->|20 default list, enabled categories| H
  C -->|30 KRAZ marker| H
  C -->|no opinion| K
```

Rules are consulted in priority order and the first verdict wins, so your "never hide" list always
has the last word. Company names are normalised first, so `SQUARE ONE RESOURCES sp. z o.o.`,
`Square One Resources` and `Square One Resources Polska` are one company.

## Built to be extended

Every moving part is an interface with a registry, documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md):

| Extension point  | Interface               | Add one by                                                     |
| ---------------- | ----------------------- | -------------------------------------------------------------- |
| Job board        | `SiteAdapter`           | one file in `src/sites/`, usually 15 lines of selectors        |
| Hiding logic     | `RuleProvider` / `Rule` | one file in `src/core/rules/`                                  |
| List origin      | `ListSource`            | e.g. a community list URL                                      |
| Hide behaviour   | `HideStrategy`          | e.g. "dim" instead of "remove"                                 |
| Card UI          | `CardDecorator`         | e.g. a salary badge                                            |
| Discovery signal | `Detector`              | one regex-backed object in `src/discovery/`                    |
| Language         | `Messages`              | one file in `src/i18n/locales/` ([guide](docs/TRANSLATING.md)) |

## Quality gates

Every pull request, including Dependabot's, must pass all of these before it can merge:

- TypeScript strict, ESLint (with Mozilla's `no-unsanitized`), Prettier;
- unit tests with **100% line, branch, function and statement coverage** (enforced);
- end-to-end tests that load the real built extension into Chromium against recorded board markup;
- Mozilla's add-ons linter on the Firefox build;
- `npm audit` (any severity) and `npm audit signatures`;
- CodeQL (`security-extended`) for TypeScript and for the workflows, dependency review, zizmor;
- weekly OpenSSF Scorecard. A daily live canary checks every adapter against the real boards.

Supply chain: every action is pinned to a commit SHA, every npm package to an exact version,
dependency install scripts are blocked, and Dependabot waits a few days before proposing a release.
Dependabot patch and minor updates merge automatically once everything above is green; major
updates wait for a review.

## Development

```sh
npm ci
npm run dev            # Chrome with hot reload (npm run dev:firefox for Firefox)
npm run check          # types, lint, format, unit tests with coverage
npm run build && npm run test:e2e   # end-to-end (npx playwright install chromium once)
npm run test:live      # canary against the real boards (network)
npx tsx scripts/discover.ts --dry-run   # what the weekly discovery would propose
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/RELEASING.md](docs/RELEASING.md).

### Building from source (add-on reviewers)

The sources zip attached to every release rebuilds the published packages byte for byte:

```sh
# Node.js 24 or 26 with npm 11 (tested: 24.24.0, 26.15.0; npm 11.21.3), Linux or macOS
npm ci
npm run zip:firefox   # -> .output/firefox-mv3/ and .output/b2bye-<version>-firefox.zip
npm run zip:edge      # -> .output/edge-mv3/ and .output/b2bye-<version>-edge.zip
```

All build tools are open source and run locally (WXT, Vite, TypeScript); versions are pinned in
`package-lock.json`. The output is minified, never obfuscated.

## Po polsku

B2Bye usuwa z JustJoin.it, No Fluff Jobs, theprotocol.it, Bulldogjob, Czy jest Eldorado i LinkedIna oferty
firm body leasingowych, pośredników kontraktorów IT i agencji rekrutacyjnych. Przycisk „bye”
na karcie oferty ukrywa wszystkie oferty danej firmy, a lista domyślna jest kuratorowana według
[jawnych kryteriów](lists/README.md). Interfejs jest po angielsku i po polsku. Błędny wpis na liście?
[Zgłoś poprawkę](https://github.com/maridor754/b2bye/issues/new?template=list-correction.yml).
B2Bye jest darmowe i bez reklam. Jeśli Ci się przydaje, możesz
[wesprzeć projekt](https://github.com/sponsors/maridor754).

## Support the project

B2Bye is free, with no ads, no tracking and no paid tier. If it saves you time, you can support
its development through [GitHub Sponsors](https://github.com/sponsors/maridor754), once or
monthly. Reporting a missing agency or a wrong entry helps just as much.

## Licence

Free to use. Code: [PolyForm Noncommercial 1.0.0](LICENSE.md): use, study, modify and share it for
any noncommercial purpose. Commercial use, including selling B2Bye or a derivative, needs the
maintainer's permission. Company lists: [CC BY-NC-SA 4.0](lists/LICENSE.md). Contributions are
accepted under the [Contributor License Agreement](CLA.md).

B2Bye is an independent project, not affiliated with or endorsed by any of the job boards it supports.
