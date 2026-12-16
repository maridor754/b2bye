# Releasing

1. Bump `version` in `package.json` (and `npm install` to sync the lockfile), merge to `main`.
2. Tag and push: `git tag -a v0.2.0 -m "B2Bye 0.2.0" && git push origin v0.2.0`.
3. `release.yml` runs the tests, builds Chrome / Firefox / Edge packages and a sources zip, writes
   `SHA256SUMS.txt`, attests build provenance and publishes a GitHub Release with every file.
4. If store publishing is switched on (below), the store jobs wait for your approval in the
   `stores` environment (Actions → the run → _Review deployments_), then upload to the stores,
   where the version goes through each store's review.

## Store publishing

Both stores are free. Each needs a one-time manual setup; after that every tag publishes.

Where to put the values: **secrets** and ID variables go to the `stores` environment
(Settings → Environments → stores), so only approved release jobs started from a `v*.*.*` tag can
read them. The on/off switches (`PUBLISH_FIREFOX`, `PUBLISH_EDGE`, `SIGN_FIREFOX_XPI`) must be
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

Not wired up: a developer account costs a one-time fee. Chrome, Brave, Opera and Vivaldi users
install the `chrome.zip` from GitHub Releases.

## Store images

`npm run build && npx tsx scripts/store-assets.ts` re-renders everything in `store/` from the
real extension on a demo board with fictional companies (`store/demo-board.html`). Keep real
companies out of store images.
