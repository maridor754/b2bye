# Company lists

`default.json` ships inside the extension. It is **descriptive, not judgemental**: an entry says
what business model a company publicly describes for itself. It never says a company is good or
bad, and it never contains opinions, reviews, rumours or salary gossip.

## Inclusion policy

An entry is accepted only with a **public, verifiable basis** written in `basis`, one of:

1. **KRAZ registration**: the company is in the Polish register of employment agencies
   (Krajowy Rejestr Agencji Zatrudnienia), or its job listings state a KRAZ number.
   Check: <https://stor.praca.gov.pl/portal/#/kraz/wyszukiwarka>.
2. **Self-description**: the company's own website, careers page or listing describes its
   service as recruitment, staffing, body leasing, staff/team augmentation, IT contractor
   brokerage or outsourcing of specialists to clients.
3. **Self-declared name**: the company's own name contains such a term
   (e.g. "… Recruitment", "… IT Outsourcing"). The discovery job finds these automatically.
4. **Own job listings**: the company's listings state that it recruits for its clients
   ("Dla naszego klienta … poszukujemy", "for our client we are looking for") or quote its KRAZ
   number. Cite how many sampled listings say so and the date checked.
5. **Company-provided directory profiles**: service lines the company declares on Clutch,
   GoodFirms, DesignRush, The Manifest or LinkedIn (e.g. "80% staff augmentation").

Add a `source` URL wherever possible, so anyone can check the basis. Job listing URLs expire;
the date in `basis` records when the listing was checked.

Categories (users can switch each one off):

| Category             | Meaning                                                   | On by default |
| -------------------- | --------------------------------------------------------- | ------------- |
| `staffing-agency`    | Recruitment, staffing and temporary-work agencies         | yes           |
| `it-contracting`     | Body leasing, staff augmentation, IT contractor brokerage | yes           |
| `it-services-vendor` | Large IT services / outsourcing vendors                   | no            |

## Rules enforced by CI (`tests/unit/default-list.test.ts`)

- valid schema, unique ids, known categories, sorted by name;
- no name or alias maps to two entries, no redundant aliases;
- neutral language only (a word list blocks insults in any field).

## Corrections and removals

Companies can ask for a correction or removal by opening a
[list correction issue](https://github.com/maridor754/b2bye/issues/new?template=list-correction.yml).
If the basis no longer holds, the entry is removed. Rejected discovery candidates go to
`ignored.json` with a short reason, so the discovery job never proposes them again.

## Automatic discovery

`.github/workflows/discover.yml` runs weekly. It renders the public listing pages of every
supported board, extracts company names with the extension's own adapters and applies the
deterministic detectors in `src/discovery/detectors.ts`. New candidates arrive as a pull request
labelled `list-update`; a maintainer reviews every row before merging. Discovery PRs are never
auto-merged.
