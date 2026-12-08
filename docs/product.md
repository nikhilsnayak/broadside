# Product

Owns what effect-ui-email is for, its scope and what it leaves out.

effect-ui-email lets an Effect app write transactional email the way it writes UI: a template is an
effect/ui component, written with the builder `h`, no JSX. It is a port of react-email. Its
vocabulary and renderer are its own, as `@effect/ui-opentui` and `@effect/ui-native` have theirs; it
is not built on effect/ui's `Html`.

A user learns no new words. effect/ui supplies the framework's: component, view, `h`, head,
vocabulary, kit. react-email supplies the email's: Preview, Font, Container, Button and the other
components, with their props.

## Scope

- An element vocabulary of email-safe tags: [Vocabulary](library/vocabulary.md).
- Head entries for the preview, fonts, meta, styles, `lang` and `dir`: [Head](library/head.md).
- Rendering a template with its props to the HTML react-email produces: [Rendering](library/rendering.md).
- react-email's components as effect/ui kit view functions: [Kit](library/kit.md).
- A preview server as a Vite plugin, with sample data from effect/ui's `Case`. Unimplemented.

## Left out

- A CLI. The preview server and `vite build` cover what react-email's CLI does.
- `PreviewProps`. Sample data is a `Case`, which effect/ui's workbench already reads.
- Tailwind.
- Raw HTML. Every element is built through `h`.
- Data loaded during a render. A template gets its data through props, resolved before `render`.
