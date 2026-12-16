# Store listing

Copy-paste source for addons.mozilla.org, Microsoft Edge Add-ons and the Chrome Web Store. Images in this folder are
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
| Edge search terms        | job board, body leasing, B2B, recruitment, IT jobs, justjoin, nofluffjobs                                                                          |
| Chrome category          | Productivity → Tools                                                                                                                               |
| Images                   | `logo-300.png` (Edge logo), `<locale>/screenshot-1..4.png` (1280×800), `<locale>/promo-small.png` (440×280), `<locale>/promo-large.png` (1400×560) |

## English

**Summary** (AMO ≤ 250 characters; Edge and Chrome use the manifest description, max 132 characters: `public/_locales/*/messages.json`)

```text
Hide job offers from body-leasing firms, IT contracting brokers and staffing agencies on job boards, so you only see companies that hire for themselves.
```

**Description**

```text
B2Bye removes job offers posted by body-leasing firms, IT contracting brokers and staffing agencies from job boards, so you only see companies that hire for themselves.

Supported today: justjoin.it, nofluffjobs.com, theprotocol.it, bulldogjob.pl, the czyjesteldorado.pl aggregator and LinkedIn job lists. More boards, including international ones, are on the way: each board is a small adapter, and requests are welcome on GitHub.

• Offers are removed completely: no greyed-out cards, no gaps.
• A "bye" stamp on every offer hides all offers from that company on every board, with Undo.
• A curated default list in three categories you can switch off: staffing and recruitment agencies, IT contracting and body leasing, and (off by default) large IT services vendors. Every entry has a public basis, such as an employment-agency registration or the company's own description of its business. The criteria are published and any company can request a correction.
• Agencies that declare an employment-agency registration in their name (such as a number in Poland's KRAZ register) are hidden automatically.
• A "never hide" list always wins: keep any company visible.
• The popup shows a receipt of what was hidden on the current page.
• English and Polish interface.
• Private: no data collection, no analytics, no network requests. Only the "storage" permission and access to the supported boards.

Free and source-available (noncommercial licence): https://github.com/maridor754/b2bye

B2Bye is an independent project, not affiliated with or endorsed by any of the job boards it supports.
```

## Polski

**Krótki opis**

```text
Ukrywa oferty firm body leasingowych, pośredników kontraktorów IT i agencji rekrutacyjnych na portalach z ofertami pracy.
```

**Opis**

```text
B2Bye usuwa z portali z ofertami pracy ogłoszenia firm body leasingowych, pośredników kontraktorów IT i agencji rekrutacyjnych, żebyś widział tylko firmy, które zatrudniają dla siebie.

Obecnie obsługiwane: justjoin.it, nofluffjobs.com, theprotocol.it, bulldogjob.pl, agregator czyjesteldorado.pl oraz listy ofert na LinkedInie. Kolejne portale, także zagraniczne, są w drodze: każdy to mały adapter, a prośby o nowe portale można zgłaszać na GitHubie.

• Oferty znikają całkowicie: bez wyszarzonych kart i pustych miejsc.
• Pieczątka „bye” na każdej ofercie ukrywa wszystkie oferty tej firmy na każdym portalu, z opcją Cofnij.
• Kuratorowana lista domyślna w trzech kategoriach, które możesz wyłączyć: agencje rekrutacyjne i pracy, kontraktorzy IT i body leasing oraz (domyślnie wyłączeni) duzi dostawcy usług IT. Każdy wpis ma publiczną podstawę, np. wpis do rejestru agencji zatrudnienia albo opis działalności podany przez samą firmę. Kryteria są jawne, a każda firma może zgłosić korektę.
• Agencje, które podają w nazwie wpis do rejestru agencji zatrudnienia (np. polskiego KRAZ), są ukrywane automatycznie.
• Lista „nigdy nie ukrywaj” ma zawsze pierwszeństwo.
• Popup pokazuje „paragon” z tym, co ukryto na bieżącej stronie.
• Interfejs po angielsku i po polsku.
• Prywatność: zero zbierania danych, zero analityki, zero zapytań sieciowych. Tylko uprawnienie „storage” i dostęp do obsługiwanych portali.

Darmowe, kod dostępny publicznie (licencja niekomercyjna): https://github.com/maridor754/b2bye

B2Bye to niezależny projekt, niepowiązany z obsługiwanymi portalami.
```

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
the five supported job boards. To test: open https://justjoin.it, hover an offer, press the "bye"
stamp; all offers from that company disappear and the popup lists them.
