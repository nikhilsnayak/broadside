# Documentation for coding agents

These docs explain intent, accepted constraints and unresolved decisions. Start here, then read only
the topics a task needs. Discover file locations, exports, types and versions from the repository;
the docs don't repeat them.

## How to use these docs

1. Route the task through the table below. Read [Product](product.md) when scope matters, and
   [Status](status.md) before picking up unfinished work or an open question.
2. Follow the owning topic's accepted rules. Unimplemented rules are marked; existing code isn't
   permission to weaken them. Surface a genuine conflict rather than guessing.
3. Read the vendored precedent the topic names, and sibling code and tests, before changing code.
   Follow the root `AGENTS.md` before writing Effect code.
4. Update the owning doc only when intent, a constraint or a decision changes. Remove resolved status
   entries.

## Find the owner

| Task or question                                                         | Read                                      |
| ------------------------------------------------------------------------ | ----------------------------------------- |
| What the project and its packages are for, scope, what's left out        | [Product](product.md)                     |
| Unfinished work, open questions                                          | [Status](status.md)                       |
| Code layout, naming, JSDoc, comments, tests, credits                     | [Conventions](engineering/conventions.md) |
| Versions, the changelog, publishing to npm                               | [Releasing](engineering/releasing.md)     |
| The example templates and their parity with the projects ported          | [Examples](engineering/examples.md)       |
| Render time, startup and bundle size beside the projects ported          | [Benchmarks](engineering/benchmarks.md)   |
| Email tags on `h`, `h.mso`, styles, classes, CSS properties              | [Email vocabulary](email/vocabulary.md)   |
| Email head entries, merging, preview and title, fonts                    | [Email head](email/head.md)               |
| `EmailRender`'s output, differences from react-email, failures, evidence | [Email rendering](email/rendering.md)     |
| Email kit: react-email's components on the vocabulary                    | [Email kit](email/kit.md)                 |
| PDF elements on `h`, their props, metadata, where text goes              | [PDF vocabulary](pdf/vocabulary.md)       |
| PDF styles, units, flexbox, fonts, text, hyphenation, page breaks        | [PDF layout](pdf/layout.md)               |
| `PdfRender`'s output, parity with react-pdf, differences                 | [PDF rendering](pdf/rendering.md)         |
| Loading images and fonts, `PdfAssets`                                    | [PDF assets](pdf/assets.md)               |
| PDF kit: `Table`, `List`, `PageNumber` and `Watermark`                   | [PDF kit](pdf/kit.md)                     |

## Authority and maintenance

- An accepted constraint lives once, in its owning topic. Link to it rather than restating it.
- Code establishes what is implemented, and tests what is verified. Docs establish required
  behavior; a mismatch is examined, not silently erased.
- Vendored projects under `vendor/` are source evidence. Their own instruction files don't apply here.
- Keep these docs present-tense and concise: no progress diaries, resolved questions, copied
  signatures, export lists or file catalogues.
