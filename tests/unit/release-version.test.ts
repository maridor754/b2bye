import {
  bumpFor,
  latestVersion,
  nextVersion,
  parseTitle,
  planRelease,
  titleFromCommitSubject,
  titleProblem,
} from '../../src/release/version';

const TAGS = ['v0.1.0', 'v0.1.3', 'v0.1.10', 'v0.1.2', 'not-a-version', ''];

describe('release versioning', () => {
  it.each([
    ['feat: add LinkedIn job lists', 'minor'],
    ['feat(sites): add LinkedIn job lists', 'minor'],
    ['fix: keep the bye button clear of the dismiss button', 'patch'],
    ['perf: hide cards in one pass', 'patch'],
    ['lists: add 16 companies', 'patch'],
    ['i18n: German interface', 'patch'],
    ['revert: sites: add LinkedIn job lists', 'patch'],
    ['feat!: new settings format', 'major'],
    ['fix(storage)!: drop the old list format', 'major'],
    ['docs!: anything breaking releases', 'major'],
    ['docs: explain the list criteria', null],
    ['build(deps): bump wxt from 0.21.5 to 0.21.6', null],
    ['ci(deps): bump the actions group', null],
    ['chore: tidy up', null],
  ])('%s → %s', (title, bump) => {
    expect(bumpFor(parseTitle(title)!)).toBe(bump);
  });

  it('reads type, scope, breaking mark and description', () => {
    expect(parseTitle('  fix(linkedin)!: new UI  ')).toEqual({
      type: 'fix',
      scope: 'linkedin',
      breaking: true,
      description: 'new UI',
    });
    expect(parseTitle('feat: x')).toEqual({ type: 'feat', breaking: false, description: 'x' });
  });

  it.each([
    'Add LinkedIn',
    'feature: unknown type',
    'Feat: upper case type',
    'feat:missing space',
    'feat: ',
    'feat(): empty scope',
    'Revert "feat: something"',
    '',
  ])('rejects %j', (title) => {
    expect(parseTitle(title)).toBeNull();
    expect(titleProblem(title)).toContain('Types: feat, fix');
  });

  it('accepts valid titles', () => {
    expect(titleProblem('lists: add Acme')).toBeNull();
  });

  it('strips the squash-merge PR number', () => {
    expect(titleFromCommitSubject('feat: add LinkedIn (#16)')).toBe('feat: add LinkedIn');
    expect(titleFromCommitSubject('feat: issue #16 fixed')).toBe('feat: issue #16 fixed');
  });

  it('finds the highest version tag numerically', () => {
    expect(latestVersion(TAGS)).toBe('0.1.10');
    expect(latestVersion([])).toBe('0.0.0');
  });

  it('bumps versions the semver way', () => {
    expect(nextVersion('1.2.3', 'major')).toBe('2.0.0');
    expect(nextVersion('1.2.3', 'minor')).toBe('1.3.0');
    expect(nextVersion('1.2.3', 'patch')).toBe('1.2.4');
    expect(nextVersion('v0.1.3', 'minor')).toBe('0.2.0');
    expect(() => nextVersion('1.2', 'patch')).toThrow('Not a version');
  });

  it('plans a release from the merge commit and the existing tags', () => {
    expect(planRelease('feat: add LinkedIn job lists (#16)', TAGS)).toEqual({
      release: true,
      bump: 'minor',
      version: '0.2.0',
    });
    expect(planRelease('lists: add Acme (#20)', TAGS)).toMatchObject({ version: '0.1.11' });
    expect(planRelease('feat!: new format', [])).toMatchObject({ version: '1.0.0' });
  });

  it('releases by hand with the chosen bump, whatever the commit says', () => {
    expect(planRelease('docs: readme (#3)', TAGS, 'minor')).toEqual({
      release: true,
      bump: 'minor',
      version: '0.2.0',
    });
  });

  it('explains why there is no release', () => {
    expect(planRelease('docs: readme (#3)', TAGS)).toEqual({
      release: false,
      reason: '"docs" changes are not released',
    });
    expect(planRelease('Merge branch x', TAGS)).toMatchObject({ release: false });
  });
});
