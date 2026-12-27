# Examples

Owns the example templates under `examples/`: what they are for, how they're laid out and how they
compare with the projects ported. The precedent is `vendor/effect/examples/ui`: runnable examples
as private workspace packages, so the root checks type-check and lint them.

- Each output format has one private package, `examples/email` and `examples/pdf`, holding one
  folder per example. A folder holds the template written with Broadside, `broadside.ts`, and its
  twin written for the project ported, `react-email.tsx` or `react-pdf.tsx`, so the two read side
  by side. Data, styles and images they share live once, in `shared/` or the example's folder.
- Email examples are generic templates for a made-up company, in a neutral palette. They don't
  copy a real brand's emails, which rules out react-email's community templates; react-email's
  demo templates all need Tailwind, which is left out: [Product](../product.md).
- PDF examples port react-pdf's own examples that stay in scope, credited in each file, plus an
  invoice, one for font files and one per kit component. Other custom fonts become standard ones, a left-out feature is rewritten with what's in scope,
  such as media queries as explicit layout variants, and real names and URLs become made-up ones.
  Images and fonts are committed files, passed to both sides as the same `data:` URLs, which both embed once
  however often they're drawn.
- A parity test renders every example with both and asserts the same output. It runs with the
  package's tests, so the examples also check parity against the published projects, not only the
  goldens.
  - Email: the same HTML and plain text, after removing from react-email's output only the
    differences [Email rendering](../email/rendering.md#differences-from-react-email) lists.
  - PDF: the same bytes, compressed as react-pdf publishes them: [PDF rendering](../pdf/rendering.md#evidence).
    Four examples only have the same number of pages, since [layout](../pdf/layout.md) differs on
    purpose: `invoice` and `resume`, where react-pdf misplaces aligned text, prints one text over
    another, or breaks a row differently, and `page-wrap` and `watermark`, which it also draws empty
    pieces of text for.
- The projects ported and React are dev dependencies of the example and benchmarks packages only,
  pinned in the workspace catalog, and never dependencies of a published package. The catalog also
  sets the react-email and react-pdf versions vendored.
- A `render` script writes each example to `out/`, which isn't committed, for opening in a browser
  or a PDF viewer.
