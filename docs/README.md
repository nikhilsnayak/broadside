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

| Task or question                                                    | Read                                      |
| ------------------------------------------------------------------- | ----------------------------------------- |
| What the project and its packages are for, scope, what's left out   | [Product](product.md)                     |
| Unfinished work, open questions                                     | [Status](status.md)                       |
| Code layout, naming, JSDoc, comments, tests, credits                | [Conventions](engineering/conventions.md) |
| Versions, the changelog, publishing to npm                          | [Releasing](engineering/releasing.md)     |
| Tags on `h`, `h.mso`, styles, classes, which CSS properties         | [Vocabulary](library/vocabulary.md)       |
| Head entries, merging, preview and title, fonts                     | [Head](library/head.md)                   |
| `render`'s output, differences from react-email, failures, evidence | [Rendering](library/rendering.md)         |
| react-email's components on the vocabulary                          | [Kit](library/kit.md)                     |

## Authority and maintenance

- An accepted constraint lives once, in its owning topic. Link to it rather than restating it.
- Code establishes what is implemented, and tests what is verified. Docs establish required
  behavior; a mismatch is examined, not silently erased.
- Vendored projects under `vendor/` are source evidence. Their own instruction files don't apply here.
- Keep these docs present-tense and concise: no progress diaries, resolved questions, copied
  signatures, export lists or file catalogues.
