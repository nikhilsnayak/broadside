# PDF vocabulary

Owns the elements `@broadside/pdf` puts on `h`, their props and where text may go. `h.document`,
`h.page` and `h.view` are built; the rest are not yet: [Status](../status.md) tracks them.

The precedent is `@effect/ui-native` (`vendor/effect/packages/ui/native/src/Native.ts`), which
declares its own `text` element. The reference is react-pdf's primitives and their types
(`vendor/react-pdf/packages/primitives`, `vendor/react-pdf/packages/types`).

- The vocabulary module is `Pdf.ts`, shaped like `Email.ts`.
- The elements are react-pdf's primitives under lower-case names: `h.document`, `h.page`, `h.view`,
  `h.text`, `h.image` and `h.link`. Their props keep react-pdf's names and values.
- `h.text` is react-pdf's `Text` element, replacing effect/ui's text-node helper, as `ui-native`'s
  `text` does. Strings go where react-pdf allows them; anywhere else is rejected when the view is
  built, as in `ui-native`.
- Props are set with `.prop(name, value)` or `.props({...})`, typed by each element's props, as
  `ui-native` types its props; any other name doesn't compile. `.style()` merges into the `style`
  prop, a later call overriding and `undefined` removing a property.
- A template's root is one `h.document`, whose children are pages, whose children are views. The
  renderer dies on any other shape, since it's a programming error rather than a failure to report.
- `h.document` is the root. Its props are the document's metadata, with react-pdf's names: `title`,
  `author`, `subject`, `keywords`, `creator`, `producer`, `language`, `creationDate`,
  `modificationDate`, `pageMode` and `pageLayout`. There is no head module: react-pdf keeps metadata
  on `Document`, not in the tree.
- `.style()` takes react-pdf's style object, camelCase properties with numbers in points or unit
  strings, typed after react-pdf's style types. Its layout meaning is in [Layout](layout.md).
