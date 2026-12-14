# Examples

Owns the example templates under `examples/`: what they are for, how they're laid out and how they
compare with the projects ported. The precedent is `vendor/effect/examples/ui`: runnable examples
as private workspace packages, so the root checks type-check and lint them.

- `examples/email` is a private package holding one folder per example. A folder holds the
  template written with Broadside, `broadside.ts`, and its twin written with react-email,
  `react-email.tsx`, so the two read side by side. Data and props schemas they share live in
  `shared/`, once.
- The examples are generic templates for a made-up company, in a neutral palette. They don't copy
  a real brand's emails, which rules out react-email's community templates; react-email's demo
  templates all need Tailwind, which is left out: [Product](../product.md).
- A parity test renders every example with both and asserts the same HTML and plain text. It runs
  with the package's tests, so the examples also check parity against the published react-email,
  not only the goldens. Before comparing, it removes from react-email's output only the
  differences [Email rendering](../email/rendering.md#differences-from-react-email) lists.
- react-email and React are dev dependencies of the example package only, pinned in the workspace
  catalog, which also sets the react-email version vendored, and never dependencies of a
  published package.
- A `render` script writes each example to `out/`, which isn't committed, for opening in a
  browser.
