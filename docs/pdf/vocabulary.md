# PDF vocabulary

Owns the elements `@broadside/pdf` puts on `h`, their props and where text may go. `h.document`,
`h.page`, `h.view`, `h.text`, `h.link` and `h.image` are built.

The precedent is `@effect/ui-native` (`vendor/effect/packages/ui/native/src/Native.ts`), which
declares its own `text` element. The reference is react-pdf's primitives and their types
(`vendor/react-pdf/packages/primitives`, `vendor/react-pdf/packages/types`).

- The vocabulary module is `Pdf.ts`, shaped like `Email.ts`.
- The elements are react-pdf's primitives under lower-case names: `h.document`, `h.page`, `h.view`,
  `h.text`, `h.image` and `h.link`. Their props keep react-pdf's names and values, with one prop
  per fact: an alias react-pdf accepts beside another prop, such as `href` beside `src` on a link
  or `source` beside `src` on an image, is left out, and props that only mean something together
  are one value, so a model can't state something invalid.
- `h.text` is react-pdf's `Text` element, replacing effect/ui's text-node helper, as `ui-native`'s
  `text` does. Strings go where react-pdf allows them; anywhere else is rejected when the view is
  built, as in `ui-native`.
- Props are set with `.prop(name, value)` or `.props({...})`, typed by each element's props, as
  `ui-native` types its props; any other name doesn't compile. `.style()` merges into the `style`
  prop, a later call overriding and `undefined` removing a property.
- A template's root is one `h.document`, whose children are pages. Pages, views and links hold
  views, texts and links, and a text holds strings, texts and links, as in react-pdf. A link may
  hold strings beside texts but not beside views, since react-pdf wraps them in a text; react-pdf
  drops such strings, and the port dies instead. The renderer dies on any other shape,
  since it's a programming error rather than a failure to report.
- `h.document` is the root. Its props are the document's metadata, with react-pdf's names: `title`,
  `author`, `subject`, `keywords`, `creator`, `producer`, `language`, `creationDate`,
  `modificationDate`, `pageMode` and `pageLayout`. There is no head module: react-pdf keeps metadata
  on `Document`, not in the tree.
- `.style()` takes react-pdf's style object, camelCase properties with numbers in points or unit
  strings, typed after react-pdf's style types. Its layout meaning is in [Layout](layout.md).
- `h.text` takes react-pdf's `hyphenationCallback` and `hyphenationPenalty` props. The callback
  receives the word and the built-in hyphenation, and returns parts as strings or
  `{ string, hyphen }`, as in react-pdf. A callback that throws is a defect, like a style that
  doesn't parse: the render dies with its error.
- `h.page`, `h.view` and `h.text` take react-pdf's `debug` prop, which shades the box model and
  labels the box with its size. A nested `text` has no box of its own, so it ignores `debug`, as
  in react-pdf.
- `h.link` takes react-pdf's `src` and `hitSlop` props. `src` is a URL, or `#id` to go to the
  element whose `id` prop names it; `h.page`, `h.view`, `h.text` and `h.link` take `id`. The
  destination is the box's top left relative to its parent, ignoring transforms, as in react-pdf.
  A nested text and a link inside a text have no box, so they ignore `id`, `debug` and `hitSlop`.
  A link is blue and underlined unless its style says otherwise. A link whose children include
  strings has them wrapped in a text, as react-pdf's link substitution does. Its
  clickable area is its box grown by `hitSlop`; inside a text, each run of its text is clickable.
- A link passes its styles on to its text as a view does, without `backgroundColor`, so linked text
  has no background unless a text inside the link sets one, as in react-pdf.
- `h.link` takes `debug` too, which also shades its `hitSlop`, as in react-pdf.
- `h.image` takes `src`: bytes, a `data:` URL, a URL or path, a request with react-pdf's `method`,
  `headers`, `body` and `credentials`, or an image set. The image set holds react-pdf's `srcSet`
  as a non-empty list of `{ src, width }` and its `sizes`, so `sizes` can't be given without a
  set. An image takes `id` and `debug` as a view does. An image inside a text isn't supported
  yet, and dies.
- `h.view`, `h.text`, `h.link` and `h.image` take react-pdf's `fixed`, `break`, `wrap` and
  `minPresenceAhead` props, except `wrap` on an image, which never splits. `h.text` takes
  `orphans` and `widows`, and `h.page` takes `wrap`. `h.view` and `h.text` take `render`, called
  with `PageNumbers`: [Layout](layout.md) owns how they paginate.
