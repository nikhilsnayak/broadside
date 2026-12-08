# Product

Owns what Broadside and its packages are for, their scope and what they leave out.

Broadside renders effect/ui components to documents that are rendered once, not kept live. Each
output format is its own package under the `@broadside` scope, with its own vocabulary and renderer:
`@broadside/email` is the first, and a PDF package is planned. The packages share one version.

## Email

`@broadside/email` lets an Effect app write transactional email the way it writes UI: a template is an
effect/ui component, written with the builder `h`, no JSX. It is a port of react-email. Its
vocabulary and renderer are its own, as `@effect/ui-opentui` and `@effect/ui-native` have theirs; it
is not built on effect/ui's `Html`.

A user learns no new words. effect/ui supplies the framework's: component, view, `h`, head,
vocabulary, kit. react-email supplies the email's: Preview, Font, Container, Button and the other
components, with their props.

### Scope

- An element vocabulary of email-safe tags: [Vocabulary](library/vocabulary.md).
- Head entries for the preview, fonts, meta, styles, `lang` and `dir`: [Head](library/head.md).
- Rendering a template with its props to the HTML react-email produces: [Rendering](library/rendering.md).
- react-email's components as effect/ui kit view functions: [Kit](library/kit.md).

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
