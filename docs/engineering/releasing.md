# Releasing

Owns how Broadside's packages are versioned and published. Releases are manual, run by
`scripts/release.ts`; there is no release automation in CI and no npm provenance.

## Versions

- Every package under `packages/` that isn't private is published under the `@broadside` scope, and
  all share one version, as Effect's packages do.
- The packages are experimental while on 0.x: a breaking change bumps the minor version, anything
  else the patch version. 1.0 waits until effect/ui is stable.
- Tags are `v<version>`. Every release has a GitHub release whose notes are its changelog section.

## The changelog

The root `CHANGELOG.md` is written by hand. Before a release, add a `## <version>` section saying what
changed for users since the last tag, by package. The script refuses a version without one and never
writes it.

## Running a release

Log in once with `pnpm login` and `gh auth login`; `npm` refuses to run in this pnpm workspace.
Then, on `main`, in step with `origin`, with only the changelog changed:

```sh
pnpm release <version|patch|minor|major> [--dry-run] [--otp <code>]
```

The script checks the branch, the tree, both logins, that every package has the same version, and
that the new one is neither tagged nor on npm. It then sets every package to the new version, runs
`pnpm run ready`, commits `chore: release v<version>` with the changelog, and tags it. When nothing
changed, as when the version is already set, it tags the current commit without a new one. Last, it
publishes every package not yet on npm at that version, pushes the commit and the tag, waits until npm
lists every package, and creates the GitHub release.

npm scans each new version for malware before listing it, which
[usually takes about five minutes](https://github.blog/changelog/2026-07-28-npm-publish-time-malware-scanning-and-dual-use-metadata/)
and can take 15 or more. Until then, npm answers as if the version was never published. The script
therefore pushes the tag as soon as every upload succeeded: when the tag is on `origin`, a re-run
uploads nothing and only waits. It gives up after 30 minutes, without a GitHub release.

If `ready` or the commit fails, or Ctrl-C stops them, every package's `package.json` goes back to the
last commit, so an edit made to one while the script runs is lost. When Ctrl-C comes just after the
release commit is recorded, that commit stays, untagged: push `main` and run the exact version again
to tag and publish it. Once tagged, a failure is fixed by running the same command again with the
exact version, on a clean tree: the script finds the tag on the current commit and does only the
steps left. An expired two-factor code costs one re-run, and what it publishes is always the tagged
commit. If only some packages were uploaded, npm refuses them again until it lists them: wait for that
before the re-run.

- `--dry-run` runs the checks, skipping the logins, then `ready`, and lists the files each package
  would ship with `pnpm pack --dry-run`. It puts each `package.json` back the same way and commits,
  tags, publishes and pushes nothing.
- `--otp` passes npm's two-factor code to `pnpm publish`. Without it, npm asks for the code.

## Checking Cloudflare Workers

No automated test covers Workers. When `@broadside/pdf` changed, before releasing, install its packed
tarball (`pnpm pack`) in an empty project and render a PDF with `wrangler dev`. Cloudflare's Vitest
plugin doesn't count: it allows compiling WebAssembly, so a package that fails on Workers passes there.

## Asking an agent to release

"Publish `<version>`" asks for the whole release. The agent drafts the changelog section from the
commits since the last tag and waits for the user's approval of it; that approval covers the commit,
tag, push, npm publish and GitHub release. The agent runs the script with a fresh `--otp` code from
the user, or the user runs it with `! pnpm release …`.
