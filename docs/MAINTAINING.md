# Maintaining

## Repository settings that the automation relies on

- **Ruleset on `main`**: require a pull request, require status checks
  `Lint, types & unit tests (100% coverage)`, `Build & lint extension packages`,
  `End-to-end tests (Chromium)`, `Dependency audit`, `Workflow security (zizmor)`,
  `Dependency review`, `CodeQL (javascript-typescript)`, `CodeQL (actions)`,
  `Contributor License Agreement`; block force pushes.
- **Allow auto-merge** (Dependabot PRs merge themselves once every required check is green).
- **Actions → Workflow permissions**: read-only default, _Allow GitHub Actions to create and
  approve pull requests_ on (the discovery job opens PRs).
- **Dependabot alerts and security updates** on; **private vulnerability reporting** on.

## Scheduled jobs

| Workflow                      | When    | On failure                                                                   |
| ----------------------------- | ------- | ---------------------------------------------------------------------------- |
| `canary.yml`                  | daily   | a board changed markup: update the adapter selectors and the fixture         |
| `discover.yml`                | Mondays | review the PR: merge good rows, move false positives to `lists/ignored.json` |
| `codeql.yml`, `scorecard.yml` | weekly  | read the Security tab                                                        |
