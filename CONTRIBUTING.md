# Contributing

Thanks for helping. Three kinds of contribution are especially welcome:

- **List corrections**: use the [list correction form](https://github.com/maridor754/b2bye/issues/new?template=list-correction.yml).
- **New companies**: use the [add company form](https://github.com/maridor754/b2bye/issues/new?template=add-company.yml)
  with a public source (KRAZ, the company's own website). Read [lists/README.md](lists/README.md) first.
- **New job boards and translations**: see [docs/ADDING_A_SITE.md](docs/ADDING_A_SITE.md) and
  [docs/TRANSLATING.md](docs/TRANSLATING.md).

## Ground rules

- Neutral, factual language about companies. No insults, no opinions, no "scam" claims.
- Code, comments and commit messages in English.
- PR titles follow Conventional Commits (`feat: …`, `fix: …`, `lists: …`); the title decides
  the release, see [docs/RELEASING.md](docs/RELEASING.md).
- `npm run check` must pass, and coverage stays at 100% (CI enforces it).
- Use made-up company names in test fixtures.
- New dependencies are pinned exactly; think twice before adding one.

## Contributor License Agreement

Before a contribution can be merged, you accept the [Contributor License Agreement](CLA.md) by
ticking its box in the pull request description (or in the issue form, for list suggestions).
In short: you keep the copyright in your work and give the maintainer a permanent, unrestricted
licence to use it, including commercially and under other licences. This keeps the project in
one hand, so it can stay free for users while the maintainer alone decides about any commercial
use. A required check (`Contributor License Agreement`) verifies the box.
