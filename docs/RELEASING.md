# Releasing

Releases are automatic: **merging a pull request to `main` is the approval.** The squash commit's
subject is the PR title, written in [Conventional Commits](https://www.conventionalcommits.org)
form, and the type decides the release (checked on every PR by the required _Pull request title_
check, logic in `src/release/version.ts`):

| PR title                                                    | Release                    |
| ----------------------------------------------------------- | -------------------------- |
| `feat: …`                                                   | minor: 0.2.0 → 0.3.0       |
| `fix: …`, `perf: …`, `lists: …`, `i18n: …`, `revert: …`     | patch: 0.2.0 → 0.2.1       |
| any type with `!`, e.g. `feat!: …`, `fix(storage)!: …`      | major: 0.2.0 → 1.0.0       |
| `docs`, `test`, `ci`, `build`, `chore`, `refactor`, `style` | none (ships with the next) |

A scope is optional: `feat(sites): add LinkedIn job lists`. Dependabot titles are
`build(deps): …` and `ci(deps): …`, so dependency updates never release on their own.

`release.yml` then:

1. finds the latest `vX.Y.Z` tag and computes the next version;
2. stamps it into `package.json` in the build only (the file in git stays at `0.0.0`; tags are
   the source of truth), runs the tests, builds Chrome / Firefox / Edge packages and a sources
   zip, writes `SHA256SUMS.txt` and attests build provenance;
3. tags the merge commit and publishes a GitHub Release with every file;
4. uploads to every store that is switched on (below), without another approval. Each store
   still reviews the version. Chrome replaces a version still in review with the new one; Edge
   refuses a new version while one is in review, so its job fails until the review is done
   (_Re-run failed jobs_ then).

To release what is already on `main` by hand (for example after merging only `docs:` or `ci:` PRs):
Actions → Release → _Run workflow_ on `main`, pick the bump.

Releases run one at a time, in merge order. To ship several changes as one version, merge them
in one PR, or merge the non-releasing ones first.

## Store publishing

Firefox and Edge are free; the Chrome Web Store charges a one-time developer registration fee.
Each store needs a one-time manual setup; after that every release publishes.

Where to put the values: **secrets** and ID variables go to the `stores` environment
(Settings → Environments → stores), so only release jobs running on `main` can read them. The on/off switches (`PUBLISH_FIREFOX`, `PUBLISH_EDGE`, `PUBLISH_CHROME`, `SIGN_FIREFOX_XPI`) must be
**repository** variables (Settings → Secrets and variables → Actions → Variables), because
GitHub decides whether to start a job before it loads the environment.

### Firefox Add-ons (addons.mozilla.org)

1. Sign in at <https://addons.mozilla.org/developers/> with a Firefox account.
2. First version, by hand: _Submit a New Add-on_ → _On this site_ → upload
   `b2bye-<version>-firefox.zip` from the latest GitHub Release → _Yes, source code is needed_,
   upload `b2bye-<version>-sources.zip`. Fill in the listing from `store/LISTING.md`
   (licence: _Other_, name "PolyForm Noncommercial 1.0.0", text of `LICENSE.md`), upload
   `store/en/screenshot-*.png`, paste the reviewer notes.
3. API keys: <https://addons.mozilla.org/developers/addon/api/key/> → _Generate new credentials_.
4. In GitHub:
   - `stores` environment: secrets `AMO_JWT_ISSUER` (the "JWT issuer") and `AMO_JWT_SECRET`
     (the "JWT secret"), variable `FIREFOX_EXTENSION_ID` = `b2bye@maridor754.github.io`;
   - repository variable `PUBLISH_FIREFOX` = `true`.
5. Optional, a signed `.xpi` attached to each GitHub Release (installs in regular Firefox without
   the store): repository variable `SIGN_FIREFOX_XPI` = `true` and, in the `stores` environment,
   `SELF_HOSTED_GECKO_ID` = `b2bye-direct@maridor754.github.io` (a different ID, so it does not
   clash with the listing).

### Microsoft Edge Add-ons

1. Register (free, individual account) at
   <https://partner.microsoft.com/dashboard/microsoftedge/overview>.
2. First version, by hand: _Create new extension_ → upload `b2bye-<version>-edge.zip` → fill in
   _Properties_ (category Productivity, privacy policy URL from `store/LISTING.md`) and
   _Store listings_ for English and Polish (description, `store/logo-300.png`,
   `store/<locale>/screenshot-*.png`, `promo-small.png`, `promo-large.png`) → _Publish_.
3. Partner Center → Microsoft Edge → _Publish API_ → enable the new experience →
   _Create API credentials_. Note the Client ID, the API key and the key's expiry date.
4. In GitHub: `stores` environment secrets `EDGE_CLIENT_ID`, `EDGE_API_KEY` and variable
   `EDGE_PRODUCT_ID` (the extension's Product ID from Partner Center); repository variable
   `PUBLISH_EDGE` = `true`.
5. Renew the API key before it expires (Partner Center shows the date).

### Chrome Web Store

Brave, Opera and Vivaldi install from the Chrome Web Store too.

1. Register at <https://chrome.google.com/webstore/devconsole> (one-time fee), verify the
   contact email, and declare yourself a **non-trader** (B2Bye is non-commercial).
2. First version, by hand: _Add new item_ → upload `b2bye-<version>-chrome.zip` from the latest
   GitHub Release. Fill in _Store listing_ (English, plus Polish under _Add language_),
   _Privacy_ (answers in `store/LISTING.md`) and _Distribution_ (public, all regions) →
   _Submit for review_.
3. Note two IDs: the **extension ID** (the item's 32-letter ID) and the **publisher ID** (in the
   dashboard URL: `…/devconsole/<publisher-id>/…`).
4. Service account for the API (free Google Cloud project, no billing needed):
   <https://console.cloud.google.com> → new project → _APIs & Services_ → enable
   **Chrome Web Store API** → _IAM & Admin_ → _Service accounts_ → _Create service account_
   (no roles) → _Keys_ → _Add key_ → _Create new key_ → JSON. Then, in the Chrome Web Store
   dashboard → _Account_ → add the service account's email.
5. In GitHub: `stores` environment secrets `CHROME_SERVICE_ACCOUNT_CLIENT_EMAIL` (`client_email`
   from the JSON) and `CHROME_SERVICE_ACCOUNT_PRIVATE_KEY` (`private_key` from the JSON, as
   real line breaks: `gh secret set … < key.pem`), variables `CHROME_EXTENSION_ID` and
   `CHROME_PUBLISHER_ID`; repository variable `PUBLISH_CHROME` = `true`. Delete the JSON file
   afterwards.

## Store texts

Store texts live in `store/listing.json`. On merge, the _Store listing_ workflow updates
addons.mozilla.org through its API and opens an issue with the Chrome and Edge texts to paste:
neither store has an API for listings. See `store/LISTING.md`.

## Store images

`npm run build && npx tsx scripts/store-assets.ts` re-renders everything in `store/` from the
real extension on a demo board with fictional companies (`store/demo-board.html`). Keep real
companies out of store images.
