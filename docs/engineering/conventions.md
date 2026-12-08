# Engineering conventions

Owns accepted coding rules. When a rule and the code disagree, fix one of them in the same change.

`packages/email` publishes `@broadside/email`. effect/ui decides how it is built and named; react-email
decides what its email words mean and what they render. Before a change, read the vendored precedent
the owning topic names and follow it; say which one a change follows.

## Layout

- Modules follow effect/ui's packages: the vocabulary is `Email.ts`, and every other module is
  `Email<Concern>.ts`, as `Html` has `HtmlHead` and `HtmlServer`. Code no user imports lives in
  `internal/`.
- `package.json` `exports` and the entry files follow `@effect/ui-opentui` and `@effect/ui-native`.
  `exports` point at `src/` in the repository and `publishConfig.exports` at `dist/`, as theirs do.
- `vp pack` builds `dist/` unbundled, mirroring `src/`, with declaration and source maps. The
  package ships `dist/` and `src/`, so go-to-definition lands on the source.
- The catalog gives `effect` as a range, `^4.2.1`: `catalog:` publishes the catalog's text, so it
  is the peer range users see.
- Tests live in `test/` and import the package by its name, as effect's packages do.
- The library has no third-party runtime dependencies, as effect/ui has none.

## Names

- A concept both libraries have keeps effect/ui's name, from `Html` and `HtmlHead`. A concept only
  email has keeps react-email's name, down to component props.
- Functions take effect/ui's argument order: the component, its props, then options.

## Documentation and comments

- Every public export has JSDoc in effect/ui's form: a summary, then `**Details**`, `**Example**` and
  `**Gotchas**` as needed, with `@stability experimental`, `@category` and `@since`. `@since` is this
  package's version.
- There are no other comments, apart from lint directives and credits.
- Public docs, the JSDoc and the package `README.md`, describe the library's behaviour on its own
  terms. They don't name the projects it follows, such as react-email, React or `Html`; those
  belong in `docs/`. Credits are the exception.
- Code ported or copied from another project credits it where it lands, with its license and
  copyright: in the module's JSDoc, in the identifier's when only part of a module is ported, or in a
  comment heading an internal module. Following a pattern or matching output isn't copying.
- The READMEs credit react-email, whose components the library ports. effect/ui is what the library
  is built on, not a credit.
