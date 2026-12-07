import { execFileSync } from 'node:child_process';
import console from 'node:console';
import { existsSync } from 'node:fs';
import process from 'node:process';

type Vendor = {
  readonly repository: string;
  readonly prefix: string;
  readonly releaseTag: (version: string) => string;
} & (
  | {
      /** A catalog dependency: the vendored release follows its catalog version. */
      readonly dependency: string;
    }
  | {
      /** Reference material only, never installed: the release is pinned here. */
      readonly name: string;
      readonly version: string;
    }
);

const vendors = {
  effect: {
    repository: 'https://github.com/Effect-TS/effect.git',
    dependency: 'effect',
    releaseTag: (version) => `effect@${version}`,
    prefix: 'vendor/effect',
  },
  'react-email': {
    repository: 'https://github.com/resend/react-email.git',
    name: 'react-email',
    version: '6.11.19',
    releaseTag: (version) => `react-email@${version}`,
    prefix: 'vendor/react-email',
  },
} satisfies Record<string, Vendor>;

function git(...args: string[]) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

const exactRelease = /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/;

function vendorRef(vendor: Vendor) {
  if ('version' in vendor) {
    if (!exactRelease.test(vendor.version)) {
      throw new Error(`Pin ${vendor.name} to an exact release in scripts/sync-vendor.ts.`);
    }
    return `refs/tags/${vendor.releaseTag(vendor.version)}`;
  }

  const version = execFileSync('pnpm', ['config', 'get', `catalog.${vendor.dependency}`], {
    encoding: 'utf8',
  }).trim();
  if (!exactRelease.test(version)) {
    throw new Error(`Pin ${vendor.dependency} to an exact release in the pnpm workspace catalog.`);
  }

  return `refs/tags/${vendor.releaseTag(version)}`;
}

function remoteCommit(repository: string, ref: string) {
  // An annotated tag lists its own object, then the commit it points to as `<ref>^{}`.
  const lines = git('ls-remote', repository, ref, `${ref}^{}`).split('\n');
  const entries = new Map(
    lines.flatMap((line) => {
      const [sha, name] = line.split('\t');
      return sha && name ? [[name, sha] as const] : [];
    }),
  );
  const commit = entries.get(`${ref}^{}`) ?? entries.get(ref);
  if (!commit || !/^[0-9a-f]{40}$/.test(commit)) {
    throw new Error(`${repository} has no ${ref}.`);
  }
  return commit;
}

function isAncestor(commit: string, of: string) {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', commit, of], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function syncVendor({ repository, prefix }: Vendor, ref: string) {
  const exists = existsSync(prefix);
  const split = () => {
    const message = git(
      'log',
      '-1',
      '--format=%B',
      '--extended-regexp',
      `--grep=^git-subtree-dir: ${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
      'HEAD',
    );
    return /^git-subtree-split: ([0-9a-f]{40})$/m.exec(message)?.[1];
  };
  const previous = split();
  if (exists && !previous) {
    throw new Error(`${prefix} exists without git subtree metadata.`);
  }

  // Resolve the release to a commit without reading FETCH_HEAD: any other git process, such as an
  // editor's background fetch, can rewrite FETCH_HEAD between our fetch and our read of it.
  const commit = remoteCommit(repository, ref);
  if (exists && previous === commit) {
    console.log(`${prefix} is already at ${ref} (${commit}).`);
    return;
  }

  console.log(`Fetching ${repository} at ${ref} for ${prefix}...`);
  execFileSync('git', ['fetch', '--depth=1', '--no-tags', '--progress', repository, ref], {
    stdio: 'inherit',
  });
  git('rev-parse', '--verify', `${commit}^{commit}`);
  // Upstream commits enter only as squashes, so a vendored release is never in our own history.
  // One that is would merge this repository into its own vendor folder.
  if (isAncestor(commit, 'HEAD')) {
    throw new Error(`${commit} is part of this repository's history, not ${repository} at ${ref}.`);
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
  if (split() !== commit) {
    throw new Error(`Expected ${prefix} to record subtree split ${commit}.`);
  }
  console.log(`Synced ${prefix} to ${ref} (${commit}).`);
}

function main() {
  const entries = Object.entries(vendors);
  const names = entries.map(([name]) => name);
  const usage = `Usage: pnpm run vendor:sync <${[...names, 'all'].join('|')}>`;
  const [requested, ...extra] = process.argv.slice(2);
  if (requested === '--help' || requested === '-h') {
    console.log(usage);
    return;
  }
  const selected = requested === 'all' ? entries : entries.filter(([name]) => name === requested);
  if (extra.length || selected.length === 0) {
    throw new Error(usage);
  }

  process.chdir(git('rev-parse', '--show-toplevel'));
  git('rev-parse', '--verify', 'HEAD');
  if (git('status', '--porcelain')) {
    throw new Error('Commit or stash your changes before syncing vendored sources.');
  }

  for (const [, vendor] of selected) {
    syncVendor(vendor, vendorRef(vendor));
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
