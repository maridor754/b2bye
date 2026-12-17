# Store listing

Store settings for addons.mozilla.org, Microsoft Edge Add-ons and the Chrome Web Store. Images in this folder are
rendered by `npx tsx scripts/store-assets.ts` (after `npm run build`) from a demo board with
fictional companies.

| Field                    | Value                                                                                                                                              |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name                     | B2Bye                                                                                                                                              |
| Homepage                 | https://github.com/maridor754/b2bye                                                                                                                |
| Support site             | https://github.com/maridor754/b2bye/issues                                                                                                         |
| Privacy policy           | https://github.com/maridor754/b2bye/blob/main/PRIVACY.md                                                                                           |
| AMO categories (Firefox) | Search Tools                                                                                                                                       |
| AMO categories (Android) | Other                                                                                                                                              |
| AMO licence              | Other / custom: "PolyForm Noncommercial 1.0.0", text from `LICENSE.md`                                                                             |
| AMO tags                 | jobs, job board, recruitment, filter, privacy                                                                                                      |
| Edge category            | Productivity                                                                                                                                       |
| Chrome category          | Productivity → Tools                                                                                                                               |
| Images                   | `logo-300.png` (Edge logo), `<locale>/screenshot-1..4.png` (1280×800), `<locale>/promo-small.png` (440×280), `<locale>/promo-large.png` (1400×560) |

## Texts

Summary, description, screenshot captions and Edge search terms live in
[`listing.json`](listing.json). Edit them there; on merge to `main` the _Store listing_ workflow:

- updates addons.mozilla.org through its API (summary, description, captions; the screenshots
  too when `store/en/screenshot-*.png` changed);
- opens an issue with the changed Chrome and Edge texts, ready to paste: their APIs cannot edit
  listings.

Do not list the supported sites by domain in the descriptions: the Chrome Web Store rejected 0.2.1
for that as keyword spam. Link the project page instead; the check below enforces it.

`node scripts/store-listing.ts check` validates the store limits (also a unit test). Chrome and
Edge show the manifest description as the short summary (max 132 characters:
`public/_locales/*/messages.json`).

## Chrome Web Store: Privacy tab

**Single purpose**

```text
Hides job offers from body-leasing firms, IT contracting brokers and staffing agencies on supported job boards, using a company list the user can change.
```

**Permission justification: storage**

```text
Stores the user's settings, their own blocked and allowed companies, and local hide counters. Nothing leaves the browser.
```

**Host permission justification**

```text
Content scripts run only on the supported job boards, to read the company name on each offer card and hide offers from listed companies. No other sites are accessed and no requests are made.
```

**Are you using remote code?** No.

**Data usage:** tick none of the data types, then tick all three certifications (not sold to
third parties, not used for unrelated purposes, not used for creditworthiness or lending).

## Notes for reviewers (AMO "Notes to reviewer" / Edge "Notes for certification" / Chrome)

The extension is built with WXT (Vite). The uploaded sources zip rebuilds the exact package:

    Node.js 24 or 26 (tested: 24.24.0 and 26.15.0, npm 11.21.3), Linux or macOS
    npm ci
    npm run zip:firefox      # Edge/Chrome: npm run zip:edge
    # output: .output/firefox-mv3/ and .output/b2bye-<version>-firefox.zip

No remote code, no network requests, no obfuscation. Permissions: "storage" and content scripts on
the six supported job boards. To test: open https://justjoin.it, hover an offer, press the "bye"
stamp; all offers from that company disappear and the popup lists them.
