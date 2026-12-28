import { execFileSync, spawnSync } from 'node:child_process';
import console from 'node:console';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { parseArgs } from 'node:util';

const changelogPath = 'CHANGELOG.md';
const listingCheckSeconds = 15;
const listingLimitMinutes = 30;
const usage = 'Usage: pnpm release <version|patch|minor|major> [--dry-run] [--otp <code>]';

type Bump = 'patch' | 'minor' | 'major';
type Version = readonly [major: number, minor: number, patch: number];
type Package = {
  readonly dir: string;
  readonly manifestPath: string;
  readonly manifestText: string;
  readonly name: string;
  readonly version: string;
};
type Release = {
  readonly packages: Array<Package>;
  readonly version: string;
  readonly tag: string;
};

function capture(command: string, args: Array<string>) {
  return execFileSync(command, args, { encoding: 'utf8', stdio: 'pipe' }).trim();
}

function succeeds(command: string, args: Array<string>) {
  return spawnSync(command, args, { stdio: 'ignore' }).status === 0;
}

function leaveInterruptToCommand() {}

function stream(command: string, args: Array<string>, cwd = '.') {
  console.log(`\n$ ${[command, ...args].join(' ')}`);
  process.on('SIGINT', leaveInterruptToCommand);
  try {
    execFileSync(command, args, { cwd, stdio: 'inherit' });
  } finally {
    process.off('SIGINT', leaveInterruptToCommand);
  }
}

function readArgs(args: Array<string>) {
  const { positionals, values } = parseArgs({
    args: args.filter((arg) => arg !== '--'),
    allowPositionals: true,
    options: { 'dry-run': { type: 'boolean', default: false }, otp: { type: 'string' } },
  });
  const [requested, ...extra] = positionals;
  if (!requested || extra.length > 0 || values.otp === '') {
    throw new Error(usage);
  }
  return { requested, dryRun: values['dry-run'], otp: values.otp };
}

function parseVersion(text: string): Version | undefined {
  const match = /^(\d+)\.(\d+)\.(\d+)$/u.exec(text);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : undefined;
}

function compare(a: Version, b: Version) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

function bump([major, minor, patch]: Version, kind: Bump): Version {
  switch (kind) {
    case 'major':
      return [major + 1, 0, 0];
    case 'minor':
      return [major, minor + 1, 0];
    case 'patch':
      return [major, minor, patch + 1];
  }
}

function nextVersion(requested: string, current: Version) {
  if (requested === 'patch' || requested === 'minor' || requested === 'major') {
    return bump(current, requested).join('.');
  }
  const exact = parseVersion(requested);
  if (!exact) {
    throw new Error(
      `${requested} is not a version like 1.2.3, nor patch, minor or major.\n${usage}`,
    );
  }
  if (compare(exact, current) < 0) {
    throw new Error(`${requested} is lower than the current version, ${current.join('.')}.`);
  }
  return requested;
}

function publishedPackages(): Array<Package> {
  return readdirSync('packages', { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const dir = `packages/${entry.name}`;
      const manifestPath = `${dir}/package.json`;
      const manifestText = readFileSync(manifestPath, 'utf8');
      const manifest = JSON.parse(manifestText) as {
        name: string;
        version: string;
        private?: boolean;
      };
      return manifest.private
        ? undefined
        : { dir, manifestPath, manifestText, name: manifest.name, version: manifest.version };
    })
    .filter((pkg) => pkg !== undefined);
}

function namesOf(packages: Array<Package>) {
  return packages.map((pkg) => pkg.name).join(', ');
}

function currentVersion(packages: Array<Package>) {
  const versions = new Set(packages.map((pkg) => pkg.version));
  const [only] = versions;
  if (versions.size !== 1 || !only) {
    throw new Error(
      `Every package must have the same version:\n${packages.map((pkg) => `${pkg.name} ${pkg.version}`).join('\n')}`,
    );
  }
  const version = parseVersion(only);
  if (!version) {
    throw new Error(`The packages have version ${only}, not one like 1.2.3.`);
  }
  return version;
}

function isPublished(name: string, version: string) {
  const result = spawnSync('pnpm', ['view', `${name}@${version}`, 'version'], { encoding: 'utf8' });
  if (result.status === 0) {
    return true;
  }
  if (/ERR_PNPM_FETCH_404|ERR_PNPM_PACKAGE_NOT_FOUND/u.test(result.stdout + result.stderr)) {
    return false;
  }
  throw new Error(`Couldn't ask npm about ${name}@${version}:\n${result.stdout}${result.stderr}`);
}

function isPushed(tag: string) {
  return capture('git', ['ls-remote', '--tags', 'origin', `refs/tags/${tag}`]) !== '';
}

function pause(seconds: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, seconds * 1000);
}

function waitUntilListed(packages: Array<Package>, version: string) {
  const deadline = Date.now() + listingLimitMinutes * 60_000;
  let unlisted = packages.filter((pkg) => !isPublished(pkg.name, version));
  if (unlisted.length > 0) {
    console.log(
      `\nUploaded. Waiting for npm to scan and list ${namesOf(unlisted)}, usually about five minutes.`,
    );
  }
  while (unlisted.length > 0) {
    if (Date.now() > deadline) {
      throw new Error(
        `npm hasn't listed ${namesOf(unlisted)} after ${listingLimitMinutes} minutes. Look for an email from npm: it may be reviewing or blocking the version.`,
      );
    }
    pause(listingCheckSeconds);
    unlisted = unlisted.filter((pkg) => !isPublished(pkg.name, version));
  }
  console.log(`\nnpm lists ${version} of ${namesOf(packages)}.`);
}

function releaseNotes(version: string) {
  const lines = readFileSync(changelogPath, 'utf8').split('\n');
  const start = lines.indexOf(`## ${version}`);
  if (start === -1) {
    throw new Error(`${changelogPath} has no "## ${version}" section. Write it before releasing.`);
  }
  const end = lines.findIndex((line, index) => index > start && line.startsWith('## '));
  const notes = lines
    .slice(start + 1, end === -1 ? undefined : end)
    .join('\n')
    .trim();
  if (!notes) {
    throw new Error(`The "## ${version}" section of ${changelogPath} is empty.`);
  }
  return notes;
}

function checkBranch() {
  const branch = capture('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
  if (branch !== 'main') {
    throw new Error(`Release from main, not ${branch}.`);
  }
  capture('git', ['fetch', 'origin', 'main']);
}

function checkChanges(allowed: Array<string>) {
  const unexpected = execFileSync('git', ['status', '--porcelain', '-z', '--untracked-files=all'], {
    encoding: 'utf8',
  })
    .split('\0')
    .filter(Boolean)
    .map((line) => line.slice(3))
    .filter((path) => !allowed.includes(path));
  if (unexpected.length > 0) {
    throw new Error(`Commit or stash these changes first:\n${unexpected.join('\n')}`);
  }
}

function checkFreshStart() {
  checkChanges([changelogPath]);
  const unfinished = capture('git', ['tag', '--points-at', 'HEAD', '--list', 'v*'])
    .split('\n')
    .find((tag) => tag && !isPushed(tag));
  if (unfinished) {
    throw new Error(
      `${unfinished} is tagged here but not pushed. Finish it with pnpm release ${unfinished.slice(1)}.`,
    );
  }
  if (capture('git', ['rev-parse', 'HEAD']) !== capture('git', ['rev-parse', 'origin/main'])) {
    throw new Error('main and origin/main differ. Pull or push first.');
  }
}

function checkUnpublished(packages: Array<Package>, version: string) {
  const published = packages.filter((pkg) => isPublished(pkg.name, version));
  if (published.length > 0) {
    throw new Error(
      `Already on npm: ${published.map((pkg) => `${pkg.name}@${version}`).join(', ')}.`,
    );
  }
}

function checkResume(tag: string) {
  checkChanges([]);
  if (capture('git', ['rev-parse', `${tag}^{commit}`]) !== capture('git', ['rev-parse', 'HEAD'])) {
    throw new Error(`${tag} already exists and isn't the current commit.`);
  }
  if (!succeeds('git', ['merge-base', '--is-ancestor', 'origin/main', 'HEAD'])) {
    throw new Error('origin/main has commits that main lacks. Sort that out by hand first.');
  }
}

function checkLogins() {
  if (!succeeds('pnpm', ['whoami'])) {
    throw new Error('Not logged in to npm. Run pnpm login.');
  }
  if (!succeeds('gh', ['auth', 'status'])) {
    throw new Error('Not logged in to GitHub. Run gh auth login.');
  }
}

function setVersion(packages: Array<Package>, version: string) {
  for (const pkg of packages) {
    writeFileSync(
      pkg.manifestPath,
      pkg.manifestText.replace(`"version": "${pkg.version}"`, `"version": "${version}"`),
    );
  }
}

function restoreVersion(packages: Array<Package>) {
  capture('git', [
    'restore',
    '--staged',
    '--worktree',
    '--',
    ...packages.map((pkg) => pkg.manifestPath),
  ]);
}

function commitAndTag({ packages, version, tag }: Release) {
  setVersion(packages, version);
  try {
    stream('pnpm', ['run', 'ready']);
    stream('git', ['add', changelogPath, ...packages.map((pkg) => pkg.manifestPath)]);
    if (!succeeds('git', ['diff', '--cached', '--quiet'])) {
      stream('git', ['commit', '--no-verify', '--message', `chore: release ${tag}`]);
    }
  } catch (error) {
    restoreVersion(packages);
    capture('git', ['restore', '--staged', '--', changelogPath]);
    console.error(
      `\nThe release stopped before tagging; the package versions match the last commit. Run pnpm release ${version} again; if the last commit is the release commit, push main first.`,
    );
    throw error;
  }
  stream('git', ['tag', '--annotate', tag, '--message', tag]);
}

function publish({ packages, version, tag }: Release, notes: string, otp: string | undefined) {
  try {
    if (!isPushed(tag)) {
      if (packages.some((pkg) => !isPublished(pkg.name, version))) {
        stream('pnpm', [
          '--recursive',
          'publish',
          '--no-git-checks',
          ...(otp ? ['--otp', otp] : []),
        ]);
      }
      stream('git', ['push', '--atomic', 'origin', 'main', tag]);
    }
    waitUntilListed(packages, version);
    if (!succeeds('gh', ['release', 'view', tag])) {
      stream('gh', ['release', 'create', tag, '--verify-tag', '--title', tag, '--notes', notes]);
    }
  } catch (error) {
    console.error(
      `\n${tag} is tagged but not fully released. Fix the cause and run pnpm release ${version} again to continue. If npm answers that a version already exists, it is still scanning it: wait until npm lists it, then run it again.`,
    );
    throw error;
  }
  console.log(`\nReleased ${version} of ${namesOf(packages)}.`);
}

function dryRunRelease({ packages, version, tag }: Release) {
  checkFreshStart();
  checkUnpublished(packages, version);
  const notes = releaseNotes(version);
  console.log(`Releasing ${version} of ${namesOf(packages)} (dry run).`);
  setVersion(packages, version);
  try {
    stream('pnpm', ['run', 'ready']);
    for (const pkg of packages) {
      stream('pnpm', ['pack', '--dry-run'], pkg.dir);
    }
  } finally {
    restoreVersion(packages);
  }
  console.log(`\nDry run done. ${tag} would be released with these notes:\n\n${notes}`);
}

function startRelease(release: Release, otp: string | undefined) {
  checkFreshStart();
  checkUnpublished(release.packages, release.version);
  checkLogins();
  const notes = releaseNotes(release.version);
  console.log(`Releasing ${release.version} of ${namesOf(release.packages)}.`);
  commitAndTag(release);
  publish(release, notes, otp);
}

function resumeRelease(release: Release, otp: string | undefined) {
  checkResume(release.tag);
  checkLogins();
  const notes = releaseNotes(release.version);
  console.log(`Continuing ${release.version} of ${namesOf(release.packages)}.`);
  publish(release, notes, otp);
}

function main() {
  const { requested, dryRun, otp } = readArgs(process.argv.slice(2));
  process.chdir(capture('git', ['rev-parse', '--show-toplevel']));

  const packages = publishedPackages();
  const version = nextVersion(requested, currentVersion(packages));
  const tag = `v${version}`;
  const release = { packages, version, tag };
  const tagged = capture('git', ['tag', '--list', tag]) !== '';
  checkBranch();

  if (dryRun && tagged) {
    throw new Error(`${tag} already exists; a dry run only checks a new release.`);
  } else if (dryRun) {
    dryRunRelease(release);
  } else if (tagged) {
    resumeRelease(release, otp);
  } else {
    startRelease(release, otp);
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
