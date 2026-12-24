import { execFileSync, spawnSync } from 'node:child_process';
import console from 'node:console';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';

const changelogPath = 'CHANGELOG.md';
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

function run(command: string, args: Array<string>, cwd = '.') {
  return execFileSync(command, args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();
}

function succeeds(command: string, args: Array<string>) {
  return spawnSync(command, args, { stdio: 'ignore' }).status === 0;
}

function step(command: string, args: Array<string>, cwd = '.') {
  console.log(`\n$ ${[command, ...args].join(' ')}`);
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

function parseArgs(args: Array<string>) {
  const positional: Array<string> = [];
  let dryRun = false;
  let otp: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') {
      continue;
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--otp') {
      otp = args[++i];
      if (!otp || otp.startsWith('-')) {
        throw new Error(usage);
      }
    } else if (arg?.startsWith('-')) {
      throw new Error(usage);
    } else if (arg) {
      positional.push(arg);
    }
  }
  const [requested, ...extra] = positional;
  if (!requested || extra.length > 0) {
    throw new Error(usage);
  }
  return { requested, dryRun, otp };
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
  const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
  if (branch !== 'main') {
    throw new Error(`Release from main, not ${branch}.`);
  }
  run('git', ['fetch', 'origin', 'main']);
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
  const unfinished = run('git', ['tag', '--points-at', 'HEAD', '--list', 'v*'])
    .split('\n')
    .find((tag) => tag && !run('git', ['ls-remote', '--tags', 'origin', `refs/tags/${tag}`]));
  if (unfinished) {
    throw new Error(
      `${unfinished} is tagged here but not pushed. Finish it with pnpm release ${unfinished.slice(1)}.`,
    );
  }
  if (run('git', ['rev-parse', 'HEAD']) !== run('git', ['rev-parse', 'origin/main'])) {
    throw new Error('main and origin/main differ. Pull or push first.');
  }
}

function checkResume(tag: string) {
  checkChanges([]);
  if (run('git', ['rev-parse', `${tag}^{commit}`]) !== run('git', ['rev-parse', 'HEAD'])) {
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
  for (const pkg of packages) {
    writeFileSync(pkg.manifestPath, pkg.manifestText);
  }
}

function prepare(packages: Array<Package>, version: string, tag: string) {
  setVersion(packages, version);
  try {
    step('pnpm', ['run', 'ready']);
    step('git', ['add', changelogPath, ...packages.map((pkg) => pkg.manifestPath)]);
    if (!succeeds('git', ['diff', '--cached', '--quiet'])) {
      step('git', ['commit', '--message', `chore: release ${tag}`]);
    }
  } catch (error) {
    restoreVersion(packages);
    run('git', [
      'reset',
      '--quiet',
      '--',
      changelogPath,
      ...packages.map((pkg) => pkg.manifestPath),
    ]);
    console.error('\nThe release stopped before committing; the versions are put back.');
    throw error;
  }
  step('git', ['tag', '--annotate', tag, '--message', tag]);
}

function finish(
  packages: Array<Package>,
  version: string,
  tag: string,
  notes: string,
  otp?: string,
) {
  const resume = `Fix the cause and run pnpm release ${version} again to continue.`;
  try {
    if (packages.some((pkg) => !isPublished(pkg.name, version))) {
      step('pnpm', ['--recursive', 'publish', '--no-git-checks', ...(otp ? ['--otp', otp] : [])]);
    }
    step('git', ['push', '--atomic', 'origin', 'main', tag]);
    if (!succeeds('gh', ['release', 'view', tag])) {
      step('gh', ['release', 'create', tag, '--verify-tag', '--title', tag, '--notes', notes]);
    }
  } catch (error) {
    console.error(`\n${tag} is tagged but not fully released. ${resume}`);
    throw error;
  }
}

function main() {
  const { requested, dryRun, otp } = parseArgs(process.argv.slice(2));
  process.chdir(run('git', ['rev-parse', '--show-toplevel']));

  const packages = publishedPackages();
  const version = nextVersion(requested, currentVersion(packages));
  const tag = `v${version}`;
  const resuming = run('git', ['tag', '--list', tag]) !== '';

  checkBranch();
  if (resuming) {
    if (dryRun) {
      throw new Error(`${tag} already exists; a dry run only checks a new release.`);
    }
    checkResume(tag);
  } else {
    checkFreshStart();
    const published = packages.filter((pkg) => isPublished(pkg.name, version));
    if (published.length > 0) {
      throw new Error(
        `Already on npm: ${published.map((pkg) => `${pkg.name}@${version}`).join(', ')}.`,
      );
    }
  }
  if (!dryRun) {
    checkLogins();
  }
  const notes = releaseNotes(version);
  const names = packages.map((pkg) => pkg.name).join(', ');

  if (dryRun) {
    console.log(`Releasing ${version} of ${names} (dry run).`);
    setVersion(packages, version);
    try {
      step('pnpm', ['run', 'ready']);
      for (const pkg of packages) {
        step('pnpm', ['pack', '--dry-run'], pkg.dir);
      }
    } finally {
      restoreVersion(packages);
    }
    console.log(`\nDry run done. ${tag} would be released with these notes:\n\n${notes}`);
    return;
  }

  console.log(`${resuming ? 'Continuing' : 'Releasing'} ${version} of ${names}.`);
  if (!resuming) {
    prepare(packages, version, tag);
  }
  finish(packages, version, tag, notes, otp);
  console.log(`\nReleased ${version} of ${names}.`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
