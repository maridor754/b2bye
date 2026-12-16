# Store listing

Copy-paste source for addons.mozilla.org and Microsoft Edge Add-ons. Images in this folder are
rendered by `npx tsx scripts/store-assets.ts` (after `npm run build`) from a demo board with
fictional companies.

| Field                    | Value                                                                                                                                              |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name                     | B2Bye                                                                                                                                              |
| Homepage                 | https://github.com/maridor754/b2bye                                                                                                                |
| Support site             | https://github.com/maridor754/b2bye/issues                                                                                                         |
| Privacy policy           | https://github.com/maridor754/b2bye/blob/main/PRIVACY.md                                                                                           |
| AMO categories (Firefox) | Search Tools, Other                                                                                                                                |
| AMO categories (Android) | Other                                                                                                                                              |
| AMO licence              | Other / custom: "PolyForm Noncommercial 1.0.0", text from `LICENSE.md`                                                                             |
| AMO tags                 | jobs, recruitment, privacy, filter, poland                                                                                                         |
| Edge category            | Productivity                                                                                                                                       |
| Edge search terms        | job board, body leasing, B2B, recruitment, IT jobs, justjoin, nofluffjobs                                                                          |
| Images                   | `logo-300.png` (Edge logo), `<locale>/screenshot-1..4.png` (1280×800), `<locale>/promo-small.png` (440×280), `<locale>/promo-large.png` (1400×560) |

## English

**Summary** (AMO ≤ 250 characters; Edge uses the manifest description)

> Hide job offers from body-leasing firms, IT contracting brokers and staffing agencies on Polish IT job boards.

**Description**

B2Bye removes job offers posted by body-leasing firms, IT contracting brokers and staffing
agencies from Polish IT job boards, so you only see companies that hire for themselves.

Supported boards: justjoin.it, nofluffjobs.com, theprotocol.it, bulldogjob.pl and the
czyjesteldorado.pl aggregator.

• Offers are removed completely: no greyed-out cards, no gaps.
• A "bye" stamp on every offer hides all offers from that company on every board, with Undo.
• A curated default list in three categories you can switch off: staffing and recruitment
agencies, IT contracting and body leasing, and (off by default) large IT services vendors.
Every entry has a public basis: a KRAZ registration or the company's own description of its
business. The criteria are published and any company can request a correction.
• Agencies that state a KRAZ number (Polish register of employment agencies) in their name are
hidden automatically.
• A "never hide" list always wins: keep any company visible.
• The popup shows a receipt of what was hidden on the current page.
• English and Polish interface.
• Private: no data collection, no analytics, no network requests. Only the "storage" permission
and access to the supported boards.

Free and open source (source-available, noncommercial licence): https://github.com/maridor754/b2bye

B2Bye is an independent project, not affiliated with or endorsed by any of the job boards it supports.

## Polski

**Krótki opis**

> Ukrywa oferty firm body leasingowych, pośredników kontraktorów IT i agencji rekrutacyjnych na polskich portalach z ofertami IT.

**Opis**

B2Bye usuwa z polskich portali z ofertami IT ogłoszenia firm body leasingowych, pośredników
kontraktorów IT i agencji rekrutacyjnych, żebyś widział tylko firmy, które zatrudniają dla siebie.

Obsługiwane portale: justjoin.it, nofluffjobs.com, theprotocol.it, bulldogjob.pl oraz agregator
czyjesteldorado.pl.

• Oferty znikają całkowicie: bez wyszarzonych kart i pustych miejsc.
• Pieczątka „bye” na każdej ofercie ukrywa wszystkie oferty tej firmy na każdym portalu, z opcją Cofnij.
• Kuratorowana lista domyślna w trzech kategoriach, które możesz wyłączyć: agencje rekrutacyjne
i pracy, kontraktorzy IT i body leasing oraz (domyślnie wyłączeni) duzi dostawcy usług IT.
Każdy wpis ma publiczną podstawę: wpis w KRAZ albo opis działalności podany przez samą firmę.
Kryteria są jawne, a każda firma może zgłosić korektę.
• Agencje podające w nazwie numer KRAZ (Krajowy Rejestr Agencji Zatrudnienia) są ukrywane automatycznie.
• Lista „nigdy nie ukrywaj” ma zawsze pierwszeństwo.
• Popup pokazuje „paragon” z tym, co ukryto na bieżącej stronie.
• Interfejs po angielsku i po polsku.
• Prywatność: zero zbierania danych, zero analityki, zero zapytań sieciowych. Tylko uprawnienie
„storage” i dostęp do obsługiwanych portali.

Darmowe, kod otwarty (licencja niekomercyjna): https://github.com/maridor754/b2bye

B2Bye to niezależny projekt, niepowiązany z obsługiwanymi portalami.

## Notes for reviewers (AMO "Notes to reviewer" / Edge "Notes for certification")

The extension is built with WXT (Vite). The uploaded sources zip rebuilds the exact package:

    Node.js 24 or 26 (tested: 24.24.0 and 26.15.0, npm 11.21.3), Linux or macOS
    npm ci
    npm run zip:firefox      # Edge/Chrome: npm run zip:edge
    # output: .output/firefox-mv3/ and .output/b2bye-<version>-firefox.zip

No remote code, no network requests, no obfuscation. Permissions: "storage" and content scripts on
the five supported job boards. To test: open https://justjoin.it, hover an offer, press the "bye"
stamp; all offers from that company disappear and the popup lists them.
