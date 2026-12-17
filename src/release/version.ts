/**
 * Release versioning from pull request titles (Conventional Commits 1.0.0, see
 * https://www.conventionalcommits.org). Every merge to main is squashed into one commit whose
 * subject is the PR title, so the title alone decides whether and how a release happens.
 *
 * Not part of the extension bundle: used by the release workflow and the PR title check.
 */

export type Bump = 'major' | 'minor' | 'patch';

/** Allowed types and the release each one triggers (`null`: merged without a release). */
export const TYPES: Readonly<Record<string, Bump | null>> = {
  feat: 'minor', // a new feature, e.g. a new job board
  fix: 'patch', // a bug fix
  perf: 'patch', // faster, same behaviour
  lists: 'patch', // company list changes: additions, corrections, aliases
  i18n: 'patch', // translations
  revert: 'patch', // undoes an earlier change
  docs: null,
  test: null,
  ci: null,
  build: null, // tooling and dependencies (Dependabot uses build(deps) and ci(deps))
  chore: null,
  refactor: null,
  style: null,
};

export interface Title {
  readonly type: string;
  readonly scope?: string;
  /** `!` after the type or scope: a breaking change, released as a new major version. */
  readonly breaking: boolean;
  readonly description: string;
}

const TITLE =
  /^(?<type>[a-z0-9]+)(?:\((?<scope>[\w./-]+)\))?(?<breaking>!)?: (?<description>\S.*)$/;

/** Parses `type(scope)!: description`; `null` when the title does not follow the format. */
export function parseTitle(title: string): Title | null {
  const groups = TITLE.exec(title.trim())?.groups;
  const { type, scope, breaking, description } = groups ?? {};
  if (type === undefined || description === undefined || !Object.hasOwn(TYPES, type)) return null;
  return { type, ...(scope ? { scope } : {}), breaking: breaking === '!', description };
}

/** The release a title triggers; `null` for no release. A breaking change always releases. */
export function bumpFor(title: Title): Bump | null {
  return title.breaking ? 'major' : (TYPES[title.type] ?? null);
}

/** A squash-merge commit subject is the PR title plus ` (#123)`. */
export function titleFromCommitSubject(subject: string): string {
  return subject.replace(/ \(#\d+\)$/, '');
}

type Semver = readonly [number, number, number];

const SEMVER = /^v?(\d+)\.(\d+)\.(\d+)$/;

function parseSemver(version: string): Semver | null {
  const m = SEMVER.exec(version);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** The highest `vX.Y.Z` tag, or `0.0.0` when there is none. */
export function latestVersion(tags: readonly string[]): string {
  const versions = tags.map(parseSemver).filter((v): v is Semver => v !== null);
  versions.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  return (versions.at(-1) ?? [0, 0, 0]).join('.');
}

export function nextVersion(current: string, bump: Bump): string {
  const v = parseSemver(current);
  if (!v) throw new Error(`Not a version: ${current}`);
  const [major, minor, patch] = v;
  if (bump === 'major') return `${major + 1}.0.0`;
  if (bump === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

export type Plan =
  | { readonly release: false; readonly reason: string }
  | { readonly release: true; readonly bump: Bump; readonly version: string };

/** Decides the release for a commit on main; `manual` is a bump chosen by hand. */
export function planRelease(commitSubject: string, tags: readonly string[], manual?: Bump): Plan {
  if (manual)
    return { release: true, bump: manual, version: nextVersion(latestVersion(tags), manual) };
  const title = parseTitle(titleFromCommitSubject(commitSubject));
  if (!title)
    return { release: false, reason: `not a Conventional Commits title: ${commitSubject}` };
  const bump = bumpFor(title);
  if (!bump) return { release: false, reason: `"${title.type}" changes are not released` };
  return { release: true, bump, version: nextVersion(latestVersion(tags), bump) };
}

/** Why a PR title is rejected, or `null` when it is fine. */
export function titleProblem(title: string): string | null {
  if (parseTitle(title)) return null;
  return (
    `"${title}" is not a valid title. Use "type: description" or "type(scope): description", ` +
    `with "!" before ":" for a breaking change. Types: ${Object.keys(TYPES).join(', ')}.`
  );
}
