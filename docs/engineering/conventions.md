# Engineering conventions

Owns accepted coding rules. When a rule and the code disagree, fix one of them in the same change.

Each package under `packages/` publishes `@broadside/<name>`. effect/ui decides how a package is
built and named; the project it ports decides what its words mean and what they render: react-email
for `@broadside/email`, react-pdf and pdfkit for `@broadside/pdf`. Before a change, read the vendored
precedent the owning topic names and follow it; say which one a change follows.

## Layout

- Modules follow effect/ui's packages: the vocabulary is named for the format, `Email.ts` or
  `Pdf.ts`, and every other module is `<Format><Concern>.ts`, as `Html` has `HtmlHead` and
  `HtmlServer`. Code no user imports lives in `internal/`.
- `package.json` `exports` and the entry files follow `@effect/ui-opentui` and `@effect/ui-native`.
  `exports` point at `src/` in the repository and `publishConfig.exports` at `dist/`, as theirs do.
- `vp pack` builds `dist/` unbundled, mirroring `src/`, as effect's packages do, with declaration
  and source maps. The package ships `dist/` and `src/`, so go-to-definition lands on the source.
  `@broadside/pdf` also ships `workerd/`, its files for Cloudflare Workers.
- The catalog gives `effect` as a range, `^4.2.2`: `catalog:` publishes the catalog's text, so it
  is the peer range users see.
- Code imports Effect by module, `import * as Effect from 'effect/Effect'` or
  `effect/ui/Component`, never from a barrel such as `effect`, `effect/ui` or
  `@effect/platform-node`: a barrel loads every module it re-exports, which doubles the time to
  import a package. Type-only imports may name a barrel, since they're erased. JSDoc and Markdown
  snippets may use barrels, as effect's own docs do.
- Tests live in `test/` and import the package by its name, as effect's packages do.
- `@broadside/email` has no third-party runtime dependencies, as effect/ui has none.
  `@broadside/pdf` has two, both react-pdf's own: `yoga-layout`, its flexbox engine, since matching
  its layout needs it, and `fontkit`, which reads, shapes and subsets font files. Everything else
  it needs is ported.
- Packages use web-standard APIs only. Anything platform-specific goes through an effect service the
  user provides, such as `FileSystem` or `HttpClient`. The one exception is loading yoga's
  WebAssembly on Cloudflare Workers, which the package does itself so users don't supply a layout
  engine: [PDF layout](../pdf/layout.md).
- Code shared by packages moves into a package of its own once a second copy exists, not before.
  `RenderError` and `template` are the accepted exceptions: each package keeps its own copy until
  more is shared.

## Linting

- The rules live in `tooling/oxlint` and follow the CAVE Stack template's. `src/preset.ts` says why each
  rule that doesn't suit this repository is off.
- A convention that can be checked from syntax becomes a rule there, with a test.
- Turn a rule off where it doesn't apply, with the rule and the reason:
  `// oxlint-disable-next-line <rule> -- <reason>`. Turn it off in the preset only when it's wrong for a
  whole folder or the whole project.

## Names

- A concept both effect/ui and the ported project have keeps effect/ui's name, from `Html` and
  `HtmlHead`. A concept only the format has keeps the ported project's name, down to props.
- Functions take effect/ui's argument order: the component, its props, then options.

## Documentation and comments

- Every public export has JSDoc in effect/ui's form: a summary, then `**Details**`, `**Example**` and
  `**Gotchas**` as needed, with `@stability experimental`, `@category` and `@since`. `@since` is this
  package's version.
- There are no other comments, apart from lint directives and credits.
- Public docs, the JSDoc and the package `README.md`, describe the library's behaviour on its own
  terms. They don't name the projects it follows, such as react-email, React or `Html`; those
  belong in `docs/`. Credits are the exception.
- Code ported or copied from another project credits it where it lands: in the module's JSDoc, in the
  identifier's when only part of a module is ported, or in a comment heading an internal module.
  Following a pattern or matching output isn't copying.
- A credit has one line per project, listing only the source files that module uses, or their folder
  when it uses several of them. The copyright and license are in the package's `THIRD_PARTY_NOTICES.md`:

  ```ts
  // Ported from, with licenses in THIRD_PARTY_NOTICES.md:
  // - react-pdf: packages/render/src/primitives/renderBorders.ts
  // - pdfkit: lib/mixins/vector.js
  ```

  Font data, and other files whose terms ask for the notice in each copy, keep it in full.

- The READMEs credit the projects each package ports. effect/ui is what the packages are built on,
  not a credit.
