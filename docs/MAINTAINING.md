# Maintaining

## Repository settings that the automation relies on

- **Ruleset on `main`**: require a pull request, require status checks
  `Lint, types & unit tests (100% coverage)`, `Build & lint extension packages`,
  `End-to-end tests (Chromium)`, `Dependency audit`, `Workflow security (zizmor)`,
  `Dependency review`, `CodeQL (javascript-typescript)`, `CodeQL (actions)`,
  `Contributor License Agreement`, `Pull request title`; block force pushes.
- **Squash merge commit title = pull request title** (Settings → General → Pull Requests): the
  release reads the PR title from the squash commit.
- **`stores` environment**: deployment branch `main`, no required reviewers (merging is the
  approval).
- **Allow auto-merge** (Dependabot patch and minor PRs merge themselves once every required
  check is green; majors wait for a review). Runners are pinned to `ubuntu-24.04`: move to the
  next LTS by hand.
- **Actions → Workflow permissions**: read-only default, _Allow GitHub Actions to create and
  approve pull requests_ on (the discovery job opens PRs).
- **Dependabot alerts and security updates** on; **private vulnerability reporting** on.

## Scheduled jobs

| Workflow                      | When    | On failure                                                                   |
| ----------------------------- | ------- | ---------------------------------------------------------------------------- |
| `canary.yml`                  | daily   | a board changed markup: update the adapter selectors and the fixture         |
| `discover.yml`                | Mondays | review the PR: merge good rows, move false positives to `lists/ignored.json` |
| `codeql.yml`, `scorecard.yml` | weekly  | read the Security tab                                                        |

LinkedIn has no `discoveryUrls`, so neither the canary nor discovery ever visits it (its terms
forbid automated access). When LinkedIn changes its markup, users notice first: fix the selectors
in `src/sites/linkedin.ts` and the fixture from a page saved by hand in a signed-in browser.
