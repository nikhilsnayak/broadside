import { execFileSync } from 'node:child_process';
import console from 'node:console';
import { existsSync } from 'node:fs';
import process from 'node:process';

type Vendor = {
  readonly repository: string;
  readonly releaseTag: (version: string) => string;
} & ({ readonly catalogDependency: string } | { readonly pinnedVersion: string });

type Listed = { readonly version: string };
type Importer = Partial<Record<'dependencies' | 'devDependencies', Record<string, Listed>>>;

const vendors = {
  effect: {
    repository: 'https://github.com/Effect-TS/effect.git',
    catalogDependency: 'effect',
    releaseTag: (version) => `effect@${version}`,
  },
  'react-email': {
    repository: 'https://github.com/resend/react-email.git',
    catalogDependency: 'react-email',
    releaseTag: (version) => `react-email@${version}`,
  },
  'react-pdf': {
    repository: 'https://github.com/diegomura/react-pdf.git',
    catalogDependency: '@react-pdf/renderer',
    releaseTag: (version) => `@react-pdf/renderer@${version}`,
  },
  pdfkit: {
    repository: 'https://github.com/foliojs/pdfkit.git',
    pinnedVersion: '0.21.0',
    releaseTag: (version) => `v${version}`,
  },
} satisfies Record<string, Vendor>;

const exactRelease = /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/u;

function git(...args: Array<string>) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function lockedVersion(dependency: string) {
  const importers = JSON.parse(
    execFileSync(
      'pnpm',
      ['ls', dependency, '--recursive', '--depth', '0', '--json', '--lockfile-only'],
      { encoding: 'utf8' },
    ),
  ) as ReadonlyArray<Importer>;
  const versions = new Set(
    importers.flatMap((importer) =>
      [importer.dependencies, importer.devDependencies].flatMap(
        (listed) => listed?.[dependency]?.version ?? [],
      ),
    ),
  );
  const [version, ...others] = versions;
  if (others.length > 0) {
    throw new Error(`${dependency} is locked at several versions: ${[...versions].join(', ')}.`);
  }
  if (version === undefined || !exactRelease.test(version)) {
    throw new Error(
      `Install ${dependency} from the pnpm workspace catalog to lock an exact release.`,
    );
  }
  return version;
}

function releaseVersion(vendor: Vendor) {
  return 'catalogDependency' in vendor
    ? lockedVersion(vendor.catalogDependency)
    : vendor.pinnedVersion;
}

function remoteReleaseCommit(repository: string, ref: string) {
  const peeledRef = `${ref}^{}`;
  const shaByRef = new Map(
    git('ls-remote', repository, ref, peeledRef)
      .split('\n')
      .flatMap((line) => {
        const [sha, name] = line.split('\t');
        return sha && name ? [[name, sha] as const] : [];
      }),
  );
  const commit = shaByRef.get(peeledRef) ?? shaByRef.get(ref);
  if (!commit) {
    throw new Error(`${repository} has no ${ref}.`);
  }
  return commit;
}

function isInOwnHistory(commit: string) {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', commit, 'HEAD'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function recordedCommit(prefix: string) {
  const message = git(
    'log',
    '-1',
    '--format=%B',
    '--extended-regexp',
    `--grep=^git-subtree-dir: ${prefix}$`,
    'HEAD',
  );
  return /^git-subtree-split: ([0-9a-f]{40})$/mu.exec(message)?.[1];
}

function syncVendor(name: string, repository: string, ref: string) {
  const prefix = `vendor/${name}`;
  const exists = existsSync(prefix);
  const previous = recordedCommit(prefix);
  if (exists && !previous) {
    throw new Error(`${prefix} exists without git subtree metadata.`);
  }

  const commit = remoteReleaseCommit(repository, ref);
  if (exists && previous === commit) {
    console.log(`${prefix} is already at ${ref} (${commit}).`);
    return;
  }

  console.log(`Fetching ${repository} at ${ref} for ${prefix}...`);
  execFileSync('git', ['fetch', '--depth=1', '--no-tags', '--progress', repository, ref], {
    stdio: 'inherit',
  });
  if (isInOwnHistory(commit)) {
    throw new Error(`${commit} is in this repository's history, not ${repository} at ${ref}.`);
  }

  const modes = git('ls-tree', '-r', '--format=%(objectmode)', commit);
  if (modes.split('\n').includes('160000')) {
    throw new Error(
      `${ref} contains a submodule. The reference tree must contain regular Git content.`,
    );
  }

  execFileSync(
    'git',
    ['subtree', exists ? 'merge' : 'add', `--prefix=${prefix}`, commit, '--squash'],
    {
      stdio: 'inherit',
    },
  );
  if (recordedCommit(prefix) !== commit) {
    throw new Error(`Expected ${prefix} to record subtree split ${commit}.`);
  }
  console.log(`Synced ${prefix} to ${ref} (${commit}).`);
}

function main() {
  const entries = Object.entries(vendors);
  const names = entries.map(([name]) => name);
  const usage = `Usage: pnpm run vendor:sync <${[...names, 'all'].join('|')}>`;
  const [requested, ...extra] = process.argv.slice(2);
  const selected = requested === 'all' ? entries : entries.filter(([name]) => name === requested);
  if (extra.length > 0 || selected.length === 0) {
    throw new Error(usage);
  }

  process.chdir(git('rev-parse', '--show-toplevel'));
  if (git('status', '--porcelain')) {
    throw new Error('Commit or stash your changes before syncing vendored sources.');
  }

  for (const [name, vendor] of selected) {
    syncVendor(name, vendor.repository, `refs/tags/${vendor.releaseTag(releaseVersion(vendor))}`);
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
