# Product

Owns what Broadside and its packages are for, their scope and what they leave out.

Broadside renders effect/ui components to documents that are rendered once, not kept live. Each
output format is its own package under the `@broadside` scope, with its own vocabulary and renderer:
`@broadside/email` for email and `@broadside/pdf` for PDF files. The packages share one version.

## Email

`@broadside/email` lets an Effect app write transactional email the way it writes UI: a template is an
effect/ui component, written with the builder `h`, no JSX. It is a port of react-email. Its
vocabulary and renderer are its own, as `@effect/ui-opentui` and `@effect/ui-native` have theirs; it
is not built on effect/ui's `Html`.

A user learns one new word, `template`: an effect/ui component without state. It is the only
constructor each package adds, because a document is rendered once, so an empty Model, messages,
`init` and `update` would be repeated in every one. A template that does need them, or a query, is
written with effect/ui's own `Component.define` and the package's vocabulary. effect/ui supplies the
framework's words: component, view, `h`, head, vocabulary, kit. react-email supplies the email's:
Preview, Font, Container, Button and the other components, with their props.

### Scope

- An element vocabulary of email-safe tags: [Vocabulary](email/vocabulary.md).
- Head entries for the preview, fonts, meta, styles, `lang` and `dir`: [Head](email/head.md).
- Rendering a template with its props to the HTML react-email produces: [Rendering](email/rendering.md).
- react-email's components as effect/ui kit view functions: [Kit](email/kit.md).

### Left out

- A CLI and a preview server. The library renders; a template is previewed by rendering it to a
  file, as the package README shows. A Vite preview plugin is deferred until someone needs live
  preview: it would sit on Vite internals and a UI of its own, and react-email's preview is mostly
  linting, spam checks and sending, which stay out.
- `PreviewProps`. Sample props are the template's own; effect/ui's `Case` holds them where a project
  already uses it.
- `CodeBlock`, deferred. react-email highlights with Prism, a dependency the library can't take;
  `Markdown` and `CodeInline` write unhighlighted code.
- Tailwind.
- Raw HTML. Every element is built through `h`.

## PDF

`@broadside/pdf` lets an Effect app generate PDF documents, such as invoices, receipts, statements
and reports, the way it writes UI. It is a port of react-pdf: its elements, their props, its styles
and its page breaking. It is built like `@broadside/email`: a vocabulary and renderer of its own,
written with the builder `h`, no JSX.

It runs on servers, in browsers and on Cloudflare Workers alike, under the platform rule in
[Conventions](engineering/conventions.md). [Status](status.md) tracks what is built.

### Scope

- react-pdf's elements, `Document`, `Page`, `View`, `Text`, `Image`, `ImageBackground` and `Link`,
  with their props: [Vocabulary](pdf/vocabulary.md).
- Flexbox layout, borders, backgrounds, units, the 12 standard PDF fonts, English hyphenation and
  page breaking: [Layout](pdf/layout.md).
- Font files, TrueType, OpenType and WOFF: [Assets](pdf/assets.md#fonts).
- Rendering a template with its props to the PDF react-pdf produces: [Rendering](pdf/rendering.md).
- Loading images from bytes, URLs or files: [Assets](pdf/assets.md).

### Left out

- Viewing PDFs in a browser: react-pdf's `PDFViewer`, `PDFDownloadLink`, `BlobProvider` and `usePDF`.
  The library produces bytes; a page shows or downloads them as it likes.
- WOFF2 fonts: fontkit can't write a subset of one with accented letters.
- The SVG elements and SVG images, which react-pdf draws with the same SVG engine, `Canvas`,
  `Note` and form fields.
- Emoji, right-to-left text and hyphenation in languages other than English.
- Encryption, PDF/A and react-pdf's experimental pagination engine.
- Streaming output. A document renders to bytes in memory.
