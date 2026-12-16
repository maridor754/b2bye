/**
 * CLI for the release workflow (logic and tests: src/release/version.ts).
 *   tsx scripts/release.ts check-title   PR title from $PR_TITLE; exits 1 if invalid
 *   tsx scripts/release.ts plan          commit message from $COMMIT_SUBJECT, tags from git;
 *                                        writes release/version/bump to $GITHUB_OUTPUT
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { planRelease, titleProblem } from '../src/release/version';

const command = process.argv[2];

if (command === 'check-title') {
  const problem = titleProblem(process.env.PR_TITLE ?? '');
  if (problem) {
    console.log(`::error title=Pull request title::${problem}`);
    process.exit(1);
  }
  console.log('Title OK.');
} else if (command === 'plan') {
  const tags = execFileSync('git', ['tag', '--list', 'v*'], { encoding: 'utf8' }).split('\n');
  // The env holds the whole commit message; the subject is its first line.
  const subject = (process.env.COMMIT_SUBJECT ?? '').split('\n')[0] ?? '';
  const bump = process.env.BUMP;
  const manual = bump === 'major' || bump === 'minor' || bump === 'patch' ? bump : undefined;
  const plan = planRelease(subject, tags, manual);
  const lines = plan.release
    ? [`release=true`, `version=${plan.version}`, `bump=${plan.bump}`]
    : [`release=false`];
  console.log(
    plan.release ? `Releasing ${plan.version} (${plan.bump}).` : `No release: ${plan.reason}`,
  );
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join('\n')}\n`);
} else {
  console.error('Usage: tsx scripts/release.ts check-title|plan');
  process.exit(2);
}
